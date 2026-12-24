import fs from 'node:fs'
import {readPdf} from './pdf.mjs'
import {validate} from './validate.mjs'
import catalog from '../studio/catalog.cjs'

const [file,map,option]=process.argv.slice(2)
if(!file||!map||option&&option!=='--check')throw Error('Usage: node tools/register.mjs input.pdf mapping.json [--check]')
const bytes=fs.readFileSync(file)
const row=validate(JSON.parse(fs.readFileSync(map,'utf8').replace(/^\uFEFF/,'')),await readPdf(bytes))
console.log('Validated',row.entry.id,row.maps.length,'items')
for(const lesson of row.maps)console.log(' ',lesson.id,lesson.fine,'bars',lesson.issues?.length||0,'review flags')
if(!option){
  catalog.register(row,bytes)
  console.log('Registered in',catalog.home(),'\nRestart Oud-Hack to load the catalog.')
}

