"""Report unpainted resources or restore proven missing image invocations.
Only inspect trusted local editions. Never edit either input in place.
"""
import argparse
import hashlib
import json
from difflib import SequenceMatcher
from pathlib import Path
from pypdf import PdfReader, PdfWriter
from pypdf.generic import ContentStream

def inspect_stream(stream, resources, pdf, label, warnings, seen):
    objects = resources.get("/XObject", {})
    if hasattr(objects, "get_object"):
        objects = objects.get_object()
    called = set()
    for args, op in stream.operations if stream is not None else ():
        if op != b"Do":
            continue
        key = args[0]
        called.add(key)
        if key not in objects:
            warnings.append(f"{label} missing resource {key}")
            continue
        obj = objects[key].get_object()
        if obj is None:
            warnings.append(f"{label} unresolved {key}")
        elif obj.get("/Subtype") == "/Form" and id(obj) not in seen:
            seen.add(id(obj))
            inspect_stream(ContentStream(obj, pdf), obj.get("/Resources", resources).get_object(),
                           pdf, label+str(key), warnings, seen)
        elif obj.get("/Subtype") == "/Image" and not obj.get_data():
            warnings.append(f"{label} empty image {key}")
    for key in set(objects) - called:
        warnings.append(f"{label} uncalled XObject {key} (may be shared)")

def audit(reader):
    pages = []
    for n, page in enumerate(reader.pages, 1):
        warnings = []
        try:
            stream = page.get_contents()
            if stream is None or not stream.operations:
                warnings.append("empty content stream")
            inspect_stream(stream, page["/Resources"], reader, "page", warnings, set())
        except Exception as error:
            warnings.append("unreadable resource: "+str(error))
        pages.append({"page": n, "review": warnings})
    return pages

def equal_image(a, b):
    # Restrict automatic repair to simple images with identical interpretation.
    keys = ["/Width", "/Height", "/ColorSpace", "/BitsPerComponent", "/Decode", "/Interpolate"]
    return (a.get("/Subtype") == b.get("/Subtype") == "/Image"
            and a.get("/ColorSpace") in ("/DeviceRGB", "/DeviceGray", "/DeviceCMYK")
            and not any(k in obj for k in ("/SMask", "/Mask", "/ImageMask", "/OC") for obj in (a,b))
            and all(a.get(k) == b.get(k) for k in keys)
            and bool(a.get_data()) and a.get_data() == b.get_data())

def recover(original, donor, target):
    if len(original.pages) != len(donor.pages):
        raise ValueError("Page count differs")
    writer = PdfWriter(clone_from=original)
    restored = []
    for n, (a,b,dest) in enumerate(zip(original.pages, donor.pages, writer.pages), 1):
        if any(getattr(a,k)!=getattr(b,k) for k in ("mediabox","cropbox","rotation","user_unit")):
            raise ValueError(f"Page {n} geometry differs")
        def ops(page):
            data = page.get_contents()
            return data.operations if data is not None else []
        src, ref = ops(a), ops(b)
        if src == ref:
            continue
        revised = dest.get_contents()
        if revised is None:
            raise ValueError(f"No intact placement evidence on page {n}")
        patched = list(revised.operations)
        diff = SequenceMatcher(None, list(map(repr,src)), list(map(repr,ref)), autojunk=False)
        for tag, i, j, u, v in reversed(diff.get_opcodes()):
            if tag == "equal":
                continue
            if (tag != "insert" or v != u+1 or ref[u][1]!=b"Do" or i==0 or i==len(src)
                    or src[i-1][1]!=b"cm" or src[i][1]!=b"Q" or src.count(src[i-1])!=1):
                raise ValueError(f"Page {n} differs beyond an unambiguous missing image call")
            name = ref[u][0][0]
            if not equal_image(a["/Resources"]["/XObject"][name],b["/Resources"]["/XObject"][name]):
                raise ValueError(f"Unverified image {name} on page {n}")
            patched.insert(i,ref[u])
            restored.append({"page":n,"name":str(name),"matrix":list(src[i-1][0])})
        if patched!=ref:
            raise ValueError("Operation comparison failed")
        revised.operations = patched
        dest.replace_contents(revised)
    if not restored:
        raise ValueError("No eligible missing calls")
    with target.open("xb") as out:
        writer.write(out)
    return restored

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source",type=Path)
    parser.add_argument("--donor",type=Path)
    parser.add_argument("--output",type=Path)
    args=parser.parse_args()
    if bool(args.donor)!=bool(args.output):
        parser.error("--donor and --output must be used together")
    reader=PdfReader(args.source)
    result={"sha256":hashlib.sha256(args.source.read_bytes()).hexdigest(),"pages":audit(reader)}
    if args.donor:
        result["restored"]=recover(reader,PdfReader(args.donor),args.output)
        result["after"]=audit(PdfReader(args.output))
    print(json.dumps(result,indent=2))

if __name__=="__main__":
    main()

