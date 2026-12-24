"""Generate synthetic PDF pairs and verify recovery by decoded operations and rendered pixels."""
from pathlib import Path
from tempfile import TemporaryDirectory
import hashlib
import subprocess
import json
import sys
import unittest
from pypdf import PdfReader

class Repair(unittest.TestCase):
    def test_evidence(self):
        with TemporaryDirectory(prefix="oud-recovery-") as temp:
            def generate(name, song, missing):
                p=Path(temp)/name
                expression=("import {fixture} from './tests/fixture.mjs';"
                            "import fs from 'node:fs';fs.writeFileSync(process.argv[1],fixture("
                            +json.dumps(song)+","+json.dumps(missing)+").bytes)")
                subprocess.run(["node","--input-type=module","-e",expression,str(p)],check=True)
                return p
            damaged=generate("damaged.pdf",True,True)
            donor=generate("donor.pdf",True,False)
            other=generate("other.pdf",False,False)
            original=hashlib.sha256(damaged.read_bytes()).digest()
            candidate=Path(temp)/"candidate.pdf"
            command=[sys.executable,"tools/integrity.py",damaged,"--output",candidate,"--donor"]
            fail=subprocess.run(command+[other],capture_output=True)
            self.assertNotEqual(fail.returncode,0)
            self.assertFalse(candidate.exists())
            result=json.loads(subprocess.check_output(command+[donor]))
            self.assertEqual(len(result["restored"]),2)
            self.assertTrue(all("uncalled" in page["review"][0] for page in result["pages"]))
            self.assertTrue(all(not page["review"] for page in result["after"]))
            self.assertEqual(original,hashlib.sha256(damaged.read_bytes()).digest())
            self.assertNotEqual(subprocess.run(command+[donor],capture_output=True).returncode,0)
            for pdf in (donor,candidate):
                subprocess.run(["node","tools/inspect.mjs",pdf,pdf.with_suffix("")],check=True)
            for i,(a,b) in enumerate(zip(PdfReader(donor).pages,PdfReader(candidate).pages),1):
                self.assertEqual(a.get_contents().operations,b.get_contents().operations)
                png=f"page-{i}.png"
                self.assertEqual((donor.with_suffix("")/png).read_bytes(),(candidate.with_suffix("")/png).read_bytes())

if __name__=="__main__":
    unittest.main()

