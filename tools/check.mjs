// Exercise actual page transforms and decode the performed MIDI without a desktop or profile.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {getDocument,OPS} from 'pdfjs-dist/legacy/build/pdf.mjs'
import {createCanvas,DOMMatrix} from '@napi-rs/canvas'
import {parseMidi} from 'midi-file'
import {validate} from './validate.mjs'
import {readPdf,assets} from './pdf.mjs'
import {compile,hitTest,midi,sequence} from '../studio/music.js'
import {songFrame,framedViewport} from '../studio/score-view.js'
import {plan} from '../studio/audio.js'

const [file,map]=process.argv.slice(2)
if(!file||!map)throw Error('Usage: node tools/check.mjs input.pdf mapping.json')
const bytes=fs.readFileSync(file)
const {entry,maps}=validate(JSON.parse(fs.readFileSync(map,'utf8').replace(/^\uFEFF/,'')),await readPdf(bytes))
const lessons=maps.map(m=>compile(m,entry.defaultTranspose))
globalThis.DOMMatrix??=DOMMatrix
globalThis.document={createElement:()=>createCanvas(1,1)}
const pdf=await getDocument({...assets(),data:new Uint8Array(bytes)}).promise
let points=0
try{
  for(let i=0;i<pdf.numPages;i++){
    const local=lessons.filter(l=>l.events.some(a=>a.pageIndex===i))
    if(!local.length)continue
    const p=await pdf.getPage(i+1)
    const frame=await songFrame(p,entry,local,OPS)
    console.log('Page',i+1,'practice frame',frame??'full')
    for(const crop of frame?[frame,null]:[null])for(const zoom of [.7,1,2]){
      const view=framedViewport(p,zoom,crop)
      for(const l of local)for(const a of l.events){
        if(a.pageIndex!==i)continue
        const [x,y]=view.convertToViewportPoint(p.view[0]+a.x,p.view[3]-a.y)
        assert.ok(x>=0&&x<=view.width&&y>=0&&y<=view.height,a.id+' outside view')
        const [u,v]=view.convertToPdfPoint(x,y)
        const hit=hitTest(l,u-p.view[0],p.view[3]-v,i)
        if(!l.derived&&l.mode!=='listen')assert.equal(hit?.a?.index,a.index,a.id)
        points++
      }
    }
    p.cleanup()
  }
}finally{await pdf.loadingTask.destroy()}
for(const l of lessons){
  if(!l.events.length)continue
  const ranges=[null,[0,0],[Math.max(0,l.events.length-2),l.events.length-1]]
  const boundary=l.events.findIndex(a=>a.pageIndex!==l.pageIndex)
  if(boundary>0)ranges.push([boundary-1,boundary])
  for(const range of ranges){
    const items=sequence(l,range)
    const track=parseMidi(midi(l,range,l.tempo,entry.defaultTranspose)).tracks[0]
    assert.equal(track.reduce((s,e)=>s+e.deltaTime,0),items.reduce((s,e)=>s+e.duration,0),l.id+' MIDI length')
    assert.equal(track.filter(e=>e.type==='noteOn').length,items.filter(a=>!a.rest&&(!a.tie||a.hold)).length)
    const transport=plan(l,{count:2,loop:true,range})
    assert.equal(transport.at(transport.length+.00001).a.id,items[0].id)
  }
  console.log(l.id,l.events.length,'written targets',ranges.length,'MIDI and loop checks')
}
console.log('Verified',points,'viewport projections. Compare musical content with the page separately.')

