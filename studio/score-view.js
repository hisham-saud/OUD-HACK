// Analyze only a song's unmodified, unrotated page. Bounds are in the same
// top-left PDF units as the score maps, never in device or CSS pixels.
const clean=s=>s.normalize('NFKC').toLowerCase().replaceAll('ی','ي').replaceAll('ک','ك').replace(/[\p{M}\p{Z}\p{Cf}\sـ]/gu,'')
const attribution=/©|℗|copyright|allrightsreserved|(?:https?:\/\/|www\.)|[\w-]+\.(?:com|org|net|edu|music)\b|publishedby|publisher|musiclibrary|sheetmusiclibrary|transcri(?:ption|bedby)|musicengraving|engravedby|typesetby|مكتبةالموسيقى|تدوينموسيق[ىي]|تدوين[:：]|جميعالحقوق|حقوقالطبع|حقوق(?:النشر|النسخ)|الناشر|الموقعالإلكتروني/iu
const instruction=/\b(?:tempo|allegro|adagio|andante|moderato|largo|bpm|rit\.?|coda|fine|simile)\b|[♩♪♫𝅘𝅥𝅘𝅥𝅮]|=\s*\d|إيقاع|مقام|غناء|لازمة/iu

// Many engraving applications export Arabic as separate presentation glyphs.
// Read each line in both directions, without rewriting the displayed text.
function printedLines(items,pageBox,titles){
  const lines=[]
  for(const c of items){
    if(!c.str?.trim()||!c.transform)continue
    const [,,,h,x,y]=c.transform,base=pageBox[3]-y
    const height=Math.abs(c.height||h)||8
    let line=lines.find(l=>Math.abs(l.base-base)<Math.min(height,l.height)*.24)
    if(!line){line={base,height,words:[]};lines.push(line)}
    line.words.push({x,text:c.str})
    line.height=Math.max(line.height,height)
  }
  const names=titles.filter(Boolean).map(clean).filter(Boolean)
  for(const l of lines){
    const words=l.words.sort((a,b)=>a.x-b.x).map(w=>w.text)
    const versions=[words.join(' '),words.reverse().join(' ')]
    l.title=versions.some(s=>names.some(t=>clean(s).includes(t)))
    l.credit=!l.title&&!versions.some(s=>instruction.test(s))&&versions.some(s=>attribution.test(clean(s)))
    l.center=l.base-l.height*.36
  }
  return lines
}

// Locate actual embedded graphics. Do not mistake an entire scanned page
// or a graphic crossing a staff, heading or lyrics for a margin logo.
function graphics(list,ops,box){
  const out=[],stack=[]
  let matrix=new DOMMatrix()
  list.fnArray.forEach((op,i)=>{
    const args=list.argsArray[i]
    if(op===ops.save||op===ops.paintFormXObjectBegin){
      stack.push(matrix)
      if(op===ops.paintFormXObjectBegin&&args?.[0])matrix=matrix.multiply(new DOMMatrix(args[0]))
    }
    else if(op===ops.restore||op===ops.paintFormXObjectEnd)matrix=stack.pop()??matrix
    else if(op===ops.transform)matrix=matrix.multiply(new DOMMatrix(args))
    else if(op===ops.paintImageXObject||op===ops.paintInlineImageXObject){
      const points=[[0,0],[0,1],[1,0],[1,1]].map(([x,y])=>matrix.transformPoint({x,y}))
      const xs=points.map(p=>p.x-box[0]),ys=points.map(p=>box[3]-p.y)
      out.push([Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)])
    }
  })
  return out
}

export function scoreFrame({pixels,scale,box,maps,text=[],images=[],titles=[]}){
  const w=box[2]-box[0],h=box[3]-box[1]
  const {width,height,data}=pixels
  const keep=[]
  for(const m of maps){
    keep.push(...(m.headers??[]),...(m.noteTargets??[]))
    for(const bar of m.measures){
      const sys=m.systems[bar.system-1]
      if(sys)keep.push([bar.left,sys.top,bar.right,sys.bottom])
    }
  }
  if(!keep.length)return null
  let x0=Math.min(...keep.map(a=>a[0])),y0=Math.min(...keep.map(a=>a[1]))
  let x1=Math.max(...keep.map(a=>a[2])),y1=Math.max(...keep.map(a=>a[3]))
  const lines=printedLines(text,box,titles)
  // Identify bands separated by blank paper. All music, text and side
  // instructions inside the mapped envelope stay in the displayed rectangle.
  const bands=[]
  for(let y=0;y<height;y++){
    let left=width,right=-1
    for(let x=0,k=y*width*4;x<width;x++,k+=4){
      if(data[k+3]<32||data[k]+data[k+1]+data[k+2]>682)continue
      if(x<left)left=x
      right=x
    }
    if(right<left)continue
    let b=bands.at(-1)
    if(!b||y/scale-b.bottom>1.5){
      b={top:y/scale,left:w,right:0,lines:[]}
      bands.push(b)
    }
    b.bottom=(y+1)/scale
    b.left=Math.min(b.left,left/scale)
    b.right=Math.max(b.right,(right+1)/scale)
  }
  if(!bands.length)return null
  for(const line of lines){
    const distance=b=>Math.max(b.top-line.center,line.center-b.bottom,0)
    const band=bands.reduce((a,b)=>distance(b)<distance(a)?b:a)
    if(distance(band)<line.height*.7)band.lines.push(line)
  }
  const title=bands.find(b=>b.lines.some(line=>line.title))
  const margin=b=>{
    if(b.lines.length)return b.lines.every(line=>line.credit)
    // A vector emblem may consist of paths alone. Require a separately
    // identified title beneath it and a clear gap before removing the band.
    if(title&&b.bottom+4<title.top&&b.top<h*.16&&b.bottom-b.top>=12&&
       b.right-b.left<w*.65&&b.left>w*.1&&b.right<w*.9)return true
    return images.some(([l,t,r,bottom])=>bottom-t<h*.23&&r-l<w*.95&&
      b.left>=l-1&&b.right<=r+1&&b.top>=t-1&&b.bottom<=bottom+1)
  }
  // Trim only from the two outer edges, never through an unknown text line.
  let first=0,last=bands.length-1,above=0,below=h
  while(first<=last&&bands[first].bottom<y0&&margin(bands[first]))above=bands[first++].bottom+1
  while(last>=first&&bands[last].top>y1&&margin(bands[last]))below=bands[last--].top-1
  if(first>last)return null
  for(const b of bands.slice(first,last+1)){
    x0=Math.min(x0,b.left);x1=Math.max(x1,b.right)
    y0=Math.min(y0,b.top);y1=Math.max(y1,b.bottom)
  }
  const pad=Math.min(7,w*.014)
  const result=[Math.max(0,Math.floor(x0-pad)),Math.max(above,Math.floor(y0-pad)),
                Math.min(w,Math.ceil(x1+pad)),Math.min(below,Math.ceil(y1+pad))]
  if(result.some(v=>!Number.isFinite(v))||result[3]<=result[1]||result[2]<=result[0])return null
  return result
}

const cache=new WeakMap()
export function songFrame(page,book,maps,ops){
  if(book?.kind!=='composition')return null
  if(!cache.has(page))cache.set(page,analyze(page,book,maps,ops).catch(err=>{
    console.warn('Using full page because score margins could not be measured.',err.message)
    return null
  }))
  return cache.get(page)
}
async function analyze(page,book,maps,ops){
  const index=page.pageNumber-1
  const local=maps.map(m=>({...m,headers:m.pageIndex===index?m.headers:[],
    noteTargets:m.noteTargets?.filter(t=>m.events[t[4]]?.pageIndex===index),
    measures:(m.measures||[]).filter(b=>(m.systems[b.system-1].pageIndex??m.pageIndex)===index)
  })).filter(m=>m.measures.length)
  if(!local.length)return null
  const box=page.view
  const scale=Math.min(2,2200/Math.max(box[2]-box[0],box[3]-box[1]))
  const viewport=page.getViewport({scale:scale/page.userUnit,rotation:0})
  const canvas=document.createElement('canvas')
  canvas.width=Math.ceil(viewport.width)
  canvas.height=Math.ceil(viewport.height)
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  try{
    await page.render({canvas,canvasContext:ctx,viewport}).promise
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height)
    const {items}=await page.getTextContent()
    const images=graphics(await page.getOperatorList(),ops,box)
    return scoreFrame({pixels,scale,box,maps:local,text:items,images,titles:[book.originalTitle,book.title]})
  }finally{canvas.width=canvas.height=0}
}

// Project the retained rectangle through PDF.js, including page rotation,
// nonzero CropBox origins and UserUnit. The resulting viewport is shared by
// rasterization, SVG transforms, inverse pointer lookup and scroll following.
export function framedViewport(page,scale,frame){
  const full=page.getViewport({scale})
  if(!frame)return full
  const [x,,,y]=page.view
  const [l,t,r,b]=frame
  const [x0,y0]=full.convertToViewportPoint(x+l,y-t)
  const [x1,y1]=full.convertToViewportPoint(x+r,y-b)
  const view=page.getViewport({scale,offsetX:-Math.min(x0,x1),offsetY:-Math.min(y0,y1)})
  view.width=Math.abs(x1-x0)
  view.height=Math.abs(y1-y0)
  return view
}
