import {songFrame,framedViewport} from './score-view.js'
import {colored} from './colors.js'
import * as lib from './build/pdf.min.mjs'
import {hitTest,selected,onPage} from './music.js'
lib.GlobalWorkerOptions.workerSrc='./build/pdf.worker.min.mjs'
const el=id=>document.getElementById(id)
const area=el('reader'),svg=el('surface'),paper=el('paper')
const rect=(x,y,w,h,style)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${style}/>`
const url=path=>new URL(path+'/',location.href).href
export async function openPdf(data){
  return lib.getDocument({data,cMapUrl:url('cmaps'),cMapPacked:true,standardFontDataUrl:url('standard_fonts'),wasmUrl:url('wasm'),iccUrl:url('iccs'),isEvalSupported:false,enableXfa:false,verbosity:0}).promise
}
export class Reader{
  serial=0
  debug=false
  original=false
  constructor(pdf,db,maps,save){
    Object.assign(this,{pdf,db,maps,save})
    el('total').textContent=el('page').max=pdf.numPages
    area.onscroll=()=>{
      if(!this.ready)return
      const scroll=[area.scrollLeft/this.scale,area.scrollTop/this.scale]
      if(this.song&&this.original){this.sourceScroll=scroll;return}
      this.db.scroll=scroll
      save()
    }
    let timer
    const resize=()=>{
      clearTimeout(timer)
      timer=setTimeout(()=>this.render(),80)
    }
    this.observer=new ResizeObserver(resize)
    this.observer.observe(area)
    window.addEventListener('resize',resize)
    const point=e=>this.lookup(e.clientX,e.clientY)
    svg.onpointerdown=e=>{
      if(e.button||!this.ready)return
      const hit=point(e)
      if(!hit)return
      e.preventDefault()
      if(hit.heading){this.activate(hit.lesson);return}
      if(e.shiftKey&&this.lesson===hit.lesson&&this.range){
        this.pick(hit.lesson,[Math.min(this.range[0],hit.range[0]),Math.max(this.range[0],hit.range[1])])
        return
      }
      this.drag={hit,x:e.clientX,y:e.clientY,last:hit}
      svg.setPointerCapture(e.pointerId)
      this.pick(hit.lesson,hit.range)
    }
    svg.onpointermove=e=>{
      const hit=point(e),d=this.drag
      if(d){
        if(Math.hypot(d.x-e.clientX,d.y-e.clientY)<3)return
        if(!hit?.a||hit.lesson!==d.hit.lesson)return
        if(d.hit.note){
          this.pick(hit.lesson,[d.hit.a.index,hit.a.index].sort((a,b)=>a-b))
        }else{
          const m=d.hit.m.number<hit.m.number?[d.hit.m,hit.m]:[hit.m,d.hit.m]
          this.pick(hit.lesson,[m[0].attacks[0].index,m[1].attacks.at(-1).index])
        }
      }else this.hover(hit)
    }
    svg.onpointerleave=()=>this.hover()
    svg.onlostpointercapture=svg.onpointercancel=svg.onpointerup=()=>{this.drag=null;this.hover()}
    area.addEventListener('wheel',e=>{
      if(!e.ctrlKey)return
      e.preventDefault()
      this.zoomBy(e.deltaY<0?1:-1)
    },{passive:false})
  }
  showOriginal(value,rerender=true){
    const changed=this.original!==value
    this.original=value
    this.drag=null
    this.hover()
    if(this.song&&changed&&rerender){
      if(value){this.sourceZoom='page';this.sourceScroll=[0,0]}
      return this.render()
    }
    this.draw()
  }
  paint(){
    if(!this.source)return
    const canvas=colored(this.source,this.theme,this.photos?.[this.page.pageNumber-1],this.view)
    canvas.id='pdf'
    if(el('pdf')!==canvas)el('pdf').replaceWith(canvas)
  }
  async render(reset=false){
    const run=++this.serial
    this.ready=false
    this.task?.cancel()
    let page
    try{page=await this.pdf.getPage(this.db.page)}catch(err){if(run!==this.serial)return;throw err}
    if(run!==this.serial)return
    const frame=this.song&&!this.original?await songFrame(page,this.song,this.maps,lib.OPS):null
    if(run!==this.serial)return
    const base=framedViewport(page,1,frame)
    const mode=this.song&&this.original?this.sourceZoom:this.db.zoom
    const fit=(area.clientWidth-(frame?24:44))/base.width
    const scale=mode==='page'?Math.min(fit,(area.clientHeight-(frame?24:40))/base.height):mode==='width'?(area.offsetWidth-(frame?40:60))/base.width:Number(mode)*.01*96/72
    const view=framedViewport(page,scale,frame)
    const dpr=Math.min(Math.max(devicePixelRatio,1.75),Math.sqrt(30000000/view.width/view.height))
    // Cache the adjacent render for short loops straddling a page turn.
    // Match the PDF page object as well as viewport geometry and pixel density.
    const key=[scale,dpr,frame?.join(',')].join(':')
    const cache=this.cache??=new Map()
    const cached=cache.get(page)
    let canvas=cached?.key===key?cached.canvas:null
    if(!canvas){
      canvas=document.createElement('canvas')
      canvas.width=Math.ceil(view.width*dpr)
      canvas.height=Math.ceil(view.height*dpr)
      const task=this.task=page.render({canvas,viewport:view,transform:[canvas.width/view.width,0,0,canvas.height/view.height,0,0]})
      try{await task.promise}catch(err){if(err.name==='RenderingCancelledException')return;throw err}
      if(run!==this.serial)return
    }
    cache.delete(page)
    cache.set(page,{key,canvas})
    while(cache.size>2)cache.delete(cache.keys().next().value)
    if(this.page&&this.page!==page)this.page.cleanup()
    this.page=page
    this.frame=frame
    area.classList.toggle('cleanScore',!!frame)
    this.view=view
    this.scale=scale
    this.lessons=this.maps.filter(l=>onPage(l,page.pageNumber-1))
    this.references=this.maps.flatMap(lesson=>(lesson.links||[]).filter(link=>link.page===page.pageNumber).map(link=>({lesson,headers:link.headers})))
    el('page').value=this.db.page
    el('prev').disabled=this.db.page<=1
    el('next').disabled=this.db.page>=this.pdf.numPages
    el('zoom').value=mode
    el('zoomvalue').textContent=mode==='page'?'Fit page':mode==='width'?'Fit width':mode+'%'
    paper.style.width=view.width+'px'
    paper.style.height=view.height+'px'
    this.source=canvas
    this.paint()
    svg.setAttribute('viewBox',`0 0 ${view.width} ${view.height}`)
    const [a,b,c,d,e,f]=view.transform,[left,,,top]=page.view
    for(const g of svg.children)g.setAttribute('transform',`matrix(${a} ${b} ${-c} ${-d} ${e+a*left+c*top} ${f+b*left+d*top})`)
    this.ready=true
    this.draw()
    this.hover()
    const [x,y]=reset?[0,0]:(this.song&&this.original?this.sourceScroll:this.db.scroll)??[0,0]
    area.scrollTo(x*scale,y*scale)
    this.after?.()
  }
  zoomBy(step){
    const pct=Math.round(this.scale*75)
    this.zoom(Math.min(300,Math.max(35,pct+step*10)))
  }
  zoom(mode){
    if(this.song&&this.original)this.sourceZoom=mode
    else{this.db.zoom=mode;this.save()}
    return this.render()
  }
  lookup(x,y){
    if(!this.ready||this.original)return
    const r=svg.getBoundingClientRect()
    const [px,py]=this.view.convertToPdfPoint((x-r.left)*this.view.width/r.width,(y-r.top)*this.view.height/r.height)
    const u=px-this.page.view[0],v=this.page.view[3]-py
    const ref=this.references.find(link=>link.headers.some(([l,t,r,b])=>u>=l&&u<=r&&v>=t&&v<=b))
    if(ref)return {lesson:ref.lesson,heading:true}
    const sorted=this.lesson?.variant?[this.lesson,...this.lessons.filter(l=>l!==this.lesson)]:this.lessons
    const hits=sorted.map(l=>hitTest(l,u,v,this.page.pageNumber-1)).filter(Boolean)
    return hits.find(h=>h.note)??hits.find(h=>h.heading)??hits[0]
  }
  hover(hit){
    svg.style.cursor=hit?'pointer':'default'
    let html=''
    if(hit?.a&&!this.drag){
      const [a,b]=hit.range.map(n=>hit.lesson.events[n])
      html=rect(a.left,a.top,b.right-a.left,a.bottom-a.top,'fill="#2f75d9" fill-opacity=".08" stroke="#3976ba" stroke-dasharray="2 2" stroke-width=".55" rx="2"')
    }
    el('hover').innerHTML=html
    this.onHover?.(hit)
  }
  draw(){
    svg.style.display=(this.original||!this.lessons?.length)?'none':'block'
    if(!this.ready)return
    const list=this.range&&this.lesson&&!this.lesson.hiddenScore?selected(this.lesson,this.range).filter(a=>a.pageIndex===this.page.pageNumber-1):[]
    let sel='',debug=''
    for(const system of new Set(list.map(a=>a.system))){
      const notes=list.filter(a=>a.system===system),a=notes[0],b=notes.at(-1)
      sel+=rect(a.left,a.top,b.right-a.left,a.bottom-a.top,'rx="2.5" fill="#2475e7" fill-opacity=".15" stroke="#2373d5" stroke-width=".65" stroke-opacity=".76"')
    }
    if(this.debug)for(const l of this.lessons){
      if(l.pageIndex===this.page.pageNumber-1)for(const [x,y,r,b] of l.headers)debug+=rect(x,y,r-x,b-y,'fill="#70BCE844"')
      if(l.hiddenScore)continue
      for(const m of l.bars){
        if(m.attacks[0].pageIndex!==this.page.pageNumber-1)continue
        debug+=`<text x="${m.left+1}" y="${m.sys.top-1}" fill="#b52146" font-size="5.5">${m.id}</text>`
        for(const a of m.attacks){
          debug+=rect(a.left,a.top,a.right-a.left,a.bottom-a.top,'fill="none" stroke="#e26828" stroke-width=".45"')
          const x=m.repeatOf?a.left:Math.max(a.left,a.x-8.5),y=m.repeatOf?a.top+7:a.y-11
          debug+=rect(x,Math.max(y,a.top),m.repeatOf?a.right-a.left:Math.min(a.right,a.x+8.5)-x,m.repeatOf?a.bottom-y-3:Math.min(y+22,a.bottom)-Math.max(y,a.top),'fill="#8050d429"')
          debug+=`<circle cx="${a.x}" cy="${a.y}" r="1.5" fill="#d21650"/>`
        }
      }
    }
    el('selection').innerHTML=sel
    el('debug').innerHTML=debug
  }
  turnTo(a){
    if(!a||this.original||a.pageIndex==null||this.db.page===a.pageIndex+1)return false
    // Follow the same lesson without stopping the transport or changing its selection.
    this.db.page=a.pageIndex+1
    this.db.scroll=[0,0]
    this.db.last[this.db.page]=this.lesson.id
    this.save()
    el('cursor').replaceChildren()
    this.render(true)
    return true
  }
  playhead(a,part,follow){
    if(this.turnTo(a)||a&&!this.ready)return
    if(!a||!this.lessons?.length||this.lesson?.hiddenScore){el('cursor').replaceChildren();return}
    const next=this.lesson.events[a.index+1]
    const end=next?.system===a.system&&next.bar===a.bar&&!a.repeatOf?next.x:a.right
    const x=a.repeatOf?a.left+(a.right-a.left)*part:a.x+(end-a.x)*part
    el('cursor').innerHTML=`<line x1="${x}" x2="${x}" y1="${a.top}" y2="${a.bottom}" stroke="#0060c6" stroke-width="2" vector-effect="non-scaling-stroke"/><circle cx="${x}" cy="${a.top}" r="1.8" fill="#0060c6"/>`
    if(follow&&!this.original)this.follow(a)
  }
  follow(a){
    if(this.turnTo(a))return
    if(!this.ready||!this.view||!a||this.lesson?.hiddenScore||this.song&&this.original)return
    const box=area.getBoundingClientRect(),r=paper.getBoundingClientRect()
    const [x,y]=this.view.convertToViewportPoint(this.page.view[0]+a.x,this.page.view[3]-(a.top+a.bottom)/2)
    const yy=r.top+y-box.top,xx=r.left+x-box.left,pad=(a.bottom-a.top)*this.scale/2+14
    if(yy<pad||yy>area.clientHeight-pad)area.scrollTop+=yy-area.clientHeight*.45
    if(xx<24||xx>area.clientWidth-24)area.scrollLeft+=xx-area.clientWidth*.35
  }
}

