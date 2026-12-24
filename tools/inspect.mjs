import fs from 'node:fs'
import path from 'node:path'
import {readPdf} from './pdf.mjs'

const [file,out]=process.argv.slice(2)
if(!file||!out)throw Error('Usage: node tools/inspect.mjs input.pdf NEW_DIRECTORY')
fs.mkdirSync(out)
const report=await readPdf(fs.readFileSync(file),out)
fs.writeFileSync(path.join(out,'inspection.json'),JSON.stringify(report,null,2))
console.log('SHA-256',report.sha256)
for(const [i,p] of Object.entries(report.pages)){
  console.log('Page',+i+1,p.error||p.review)
  if(p.error)process.exitCode=1
}

