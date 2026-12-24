import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {getDocument,OPS} from 'pdfjs-dist/legacy/build/pdf.mjs'
import {createCanvas} from '@napi-rs/canvas'
import catalog from '../studio/catalog.cjs'

const asset=name=>fileURLToPath(new URL('../node_modules/pdfjs-dist/'+name+'/',import.meta.url)).split(path.sep).join('/')
export const assets=()=>({isEvalSupported:false,enableXfa:false,
    cMapPacked:true,cMapUrl:asset('cmaps'),standardFontDataUrl:asset('standard_fonts'),
    wasmUrl:asset('wasm'),iccUrl:asset('iccs')})
export async function readPdf(bytes,out){
  const pdf=await getDocument({...assets(),data:new Uint8Array(bytes)}).promise
  const report={sha256:catalog.digest(bytes),pages:{}}
  try{
    for(let i=0;i<pdf.numPages;i++){
      const p=await pdf.getPage(i+1),row=report.pages[i]={box:p.view,rotation:p.rotate,userUnit:p.userUnit}
      if(!out)continue
      try{
        const width=p.view[2]-p.view[0],height=p.view[3]-p.view[1]
        const scale=Math.min(3,3500/Math.max(width,height))
        const viewport=p.getViewport({scale:scale/p.userUnit,rotation:0})
        const canvas=createCanvas(Math.ceil(viewport.width),Math.ceil(viewport.height))
        const ctx=canvas.getContext('2d')
        await p.render({canvas,canvasContext:ctx,viewport}).promise
        const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data
        let start=0,ink=0
        row.blankBands=[]
        for(let y=0;y<=canvas.height;y++){
          let dark=0
          for(let x=0,k=y*canvas.width*4;x<canvas.width;x++,k+=4)
            if(pixels[k]+pixels[k+1]+pixels[k+2]<650)dark++
          ink+=dark
          if(dark>1||y===canvas.height){
            if(y-start>canvas.height*.12)row.blankBands.push([start/scale,y/scale])
            start=y+1
          }
        }
        row.scale=scale
        row.image='page-'+(i+1)+'.png'
        fs.writeFileSync(path.join(out,row.image),canvas.toBuffer('image/png'),{flag:'wx'})
        row.inkFraction=ink/(canvas.width*canvas.height)
        row.text=(await p.getTextContent()).items.filter(t=>t.str?.trim()).map(t=>({
          text:t.str,x:t.transform[4]-p.view[0],y:p.view[3]-t.transform[5],height:t.height}))
        row.imageCalls=(await p.getOperatorList()).fnArray.filter(op=>[OPS.paintImageXObject,OPS.paintInlineImageXObject].includes(op)).length
        row.review=ink===0?'blank page':row.blankBands.length?'inspect open areas':'compare against source'
      }catch(err){row.error=err.message}
      finally{p.cleanup()}
    }
    return report
  }finally{await pdf.loadingTask.destroy()}
}

