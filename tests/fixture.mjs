// Original geometry probes generated only in memory or a temporary profile.
import catalog from '../studio/catalog.cjs'
const stream=(body,dict='')=>'<< '+dict+' /Length '+Buffer.byteLength(body)+' >>\nstream\n'+body+'\nendstream'
export function fixture(song=true,missing=false){
  const title=song?'Two Leaves':'Pulse Lab'
  const count=song?2:1,objects=[
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids ['+(song?'5 0 R 7 0 R':'5 0 R')+'] /Count '+count+' >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    stream('00ff00>', '/Type /XObject /Subtype /Image /Width 3 /Height 1 /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /ASCIIHexDecode')
  ]
  const lesson={id:song?'leaves':'pulse',mode:'melody',title,pageIndex:0,systems:[],measures:[],
    meter:[2,4],tempo:120,headers:[[148,68,290,100]],suggestedStrokes:true,cue:'Suggested strokes. Keep a relaxed hand.',
    pattern:{name:'Test pulse',beats:[[0,'dom'],[480,'tak']]}}
  for(let pageIndex=0;pageIndex<count;pageIndex++){
    let body='BT /F1 19 Tf 160 432 Td ('+title+') Tj ET\nBT /F1 9 Tf 160 20 Td (Copyright test) Tj ET\n'
    body+='q 10 0 0 5 30 328 cm '+(missing?'':'/Dot Do ')+'Q\n'
    for(let y=326;y<=366;y+=10)body+='30 '+y+' m 390 '+y+' l S\n'
    for(const x of [30,210,390])body+=x+' 326 m '+x+' 366 l S\n'
    lesson.systems.push({pageIndex,top:133,bottom:213,baseline:194})
    for(let bar=0;bar<2;bar++){
      const left=30+180*bar,right=left+180,notes=[]
      for(let i=0;i<2;i++){
        const x=left+45+90*i,k=pageIndex?3-2*bar-i:2*bar+i,y=194-5*k
        notes.push({x,y,pitch:['E4','F4','G4','A4'][k],duration:480,stroke:i?'U':'D',finger:String(k)})
        body+=(x-5)+' '+(516-y)+' 10 8 re f '+(x+5)+' '+(520-y)+' m '+(x+5)+' '+(551-y)+' l S\n'
      }
      lesson.measures.push({system:pageIndex+1,left,right,notes})
    }
    objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 420 520] /Resources << /Font << /F1 3 0 R >> /XObject << /Dot 4 0 R >> >> /Contents '+(6+2*pageIndex)+' 0 R >>',stream(body))
  }
  let pdf='%PDF-1.5\n'
  const offsets=['0000000000 65535 f \n']
  objects.forEach((o,i)=>{
    offsets.push((''+pdf.length).padStart(10,'0')+' 00000 n \n')
    pdf+=(i+1)+' 0 obj\n'+o+'\nendobj\n'
  })
  const xref=pdf.length
  const bytes=Buffer.from(pdf+'xref\n0 '+offsets.length+'\n'+offsets.join('')+'trailer\n<< /Root 1 0 R /Size '+offsets.length+' >>\nstartxref\n'+xref+'\n%%EOF\n')
  const entry={id:song?'test-song':'test-book',kind:song?'composition':'book',title,sha256:catalog.digest(bytes)}
  const maps=[lesson]
  if(!song)maps.push({id:'guide',mode:'guide',pageIndex:0,title:'Reading',detail:'Locate the bar lines.'},
    {...structuredClone(lesson),id:'slow',mode:'listen',tempo:60,derived:'Slower listening pass',variant:'Slow',baseTitle:'Pulse Lab'})
  return {bytes,row:{entry,maps}}
}

