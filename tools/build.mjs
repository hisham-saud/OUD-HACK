import fs from 'node:fs'
import {build} from 'esbuild'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {NtExecutable,NtExecutableResource} from 'pe-library'
import {Resource,Data} from 'resedit'
const pkg=JSON.parse(fs.readFileSync('package.json'))
function copy(a,b){
 if(fs.statSync(a).isDirectory()){
  fs.mkdirSync(b,{recursive:true})
  for(const child of fs.readdirSync(a))copy(a+'/'+child,b+'/'+child)
 }else if(!fs.existsSync(b)||!fs.readFileSync(a).equals(fs.readFileSync(b)))fs.copyFileSync(a,b)
}
const out='app/'
fs.mkdirSync(out+'build',{recursive:true})
fs.writeFileSync(out+'package.json',JSON.stringify({name:pkg.name,productName:pkg.productName,main:pkg.main,version:pkg.version}))
for(const f of ['main.cjs','catalog.cjs','speech.cjs','library.cjs','preload.cjs','peak-guard.js','index.html','style.css','update.css','practice.css','history.css','method.css','brand.svg'])copy('studio/'+f,out+f)
for(const f of ['wasm','cmaps','standard_fonts','iccs','build/pdf.min.mjs','build/pdf.worker.min.mjs'])copy('node_modules/pdfjs-dist/'+f,out+f)
for(const m of ['lucide','pdfjs-dist'])copy('node_modules/'+m+'/LICENSE',out+'LICENSE-'+m)
copy('THIRD_PARTY.md',out+'THIRD_PARTY.md')
await build({entryPoints:['studio/ui.js'],outfile:out+'ui.js',bundle:true,format:'esm',target:'chrome140',external:['./build/pdf.min.mjs']})
const logo=await loadImage('studio/brand.svg')
const canvas=createCanvas(256,256)
canvas.getContext('2d').drawImage(logo,0,0,256,256)
const png=canvas.toBuffer('image/png')
fs.writeFileSync(out+'icon.png',png)
if(process.argv.includes('package')){
 const dest='Windows/'
 fs.mkdirSync(dest,{recursive:true})
 const dist='node_modules/electron/dist/'
 for(const f of fs.readdirSync(dist))if(f!=='electron.exe' && f!=='resources')copy(dist+f,dest+f)
 copy(out,dest+'resources/app')
 const exe=NtExecutable.from(fs.readFileSync(dist+'electron.exe'),{ignoreCert:true})
 const r=NtExecutableResource.from(exe)
 const header=Buffer.from([0,0,1,0,1,0,0,0,0,0,1,0,32,0,0,0,0,0,22,0,0,0])
 header.writeUInt32LE(png.length,14)
 fs.writeFileSync(dest+'resources/app/oud-sky.ico',Buffer.concat([header,png]))
 const icons=Data.IconFile.from(Buffer.concat([header,png])).icons.map(i=>i.data)
 for(const g of Resource.IconGroupEntry.fromEntries(r.entries))Resource.IconGroupEntry.replaceIconsForResource(r.entries,g.id,g.lang,icons)
 const vi=Resource.VersionInfo.fromEntries(r.entries)[0]
 vi.setFileVersion(...pkg.version.split('.').map(Number),0,1033)
 vi.setProductVersion(...pkg.version.split('.').map(Number),0,1033)
 vi.setStringValues({lang:1033,codepage:1200},{CompanyName:'',FileDescription:pkg.productName,ProductName:pkg.productName,InternalName:pkg.name,OriginalFilename:pkg.productName+'.exe',LegalCopyright:'Oud-Hack contributors'})
 vi.outputToResourceEntries(r.entries)
 r.outputResource(exe)
 fs.writeFileSync(dest+pkg.productName+'.exe',Buffer.from(exe.generate()))
 console.log('Packaged',dest+pkg.productName+'.exe')
}

