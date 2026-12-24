import {fixedDo,pitchLabel} from './music.js'
const $=id=>document.getElementById(id)
export function phaseNames(item){
  return item?.mode==='practice'?['Practice']:item?.mode==='listen'?['Listen']:item?.mode==='guide'?[]:['Read','Play','Play & Sing']
}
export function titleFor(item){
  return (item.number?'Exercise '+item.number+' · ':'')+(item.baseTitle||item.title)
}
export function methodPanel({l,list,lessons,db,pick,note,icon}){
  const listening=l?.mode==='listen'
  const page=db.page
  const panel=$('practicePanel')
  panel.dataset.lesson=l?.mode||'melody'
  panel.classList.toggle('free',!!l?.unmetered)
  const related=$('related'),keys=$('pitchKeys')
  const frame=$('embedded'),img=$('scoreImage')
  frame.hidden=!l?.image
  $('scoreMark').hidden=true
  if(l?.image){
    const {path,w,h,x,y}=l.image
    img.src=path
    img.alt=l.baseTitle+' from the PDF image resources'
    img.style.aspectRatio=w+' / '+h
    img.onclick=e=>{
      const r=img.getBoundingClientRect()
      const nx=x+w*(e.clientX-r.left)/r.width,ny=y+h*(e.clientY-r.top)/r.height
      const distance=a=>Math.abs(a.x-nx)+Math.abs(a.y-ny)*3
      const event=l.events.find(a=>ny>=a.top&&ny<a.bottom&&nx>=a.left&&nx<a.right)
        ??l.events.reduce((a,b)=>distance(a)<distance(b)?a:b)
      note(event.index)
    }
  }else{
    img.removeAttribute('src')
    img.onclick=null
  }
  $('context').hidden=l?.schema!==2
  const group=list.filter(a=>a.variant&&a.baseTitle===l?.baseTitle&&a.number===l?.number)
  const variants=$('variants')
  variants.hidden=group.length<2
  variants.replaceChildren(...group.map(a=>new Option((a.derived?'Derived · ':'')+a.variant,a.id,false,a===l)))
  variants.onchange=()=>pick(group.find(a=>a.id===variants.value))
  const menu=$('lessons')
  const choices=list.filter(a=>!a.variant||!list.some(v=>v.variant&&v.baseTitle===a.baseTitle&&v.number===a.number&&list.indexOf(v)<list.indexOf(a)))
  const title=$('exerciseTitle')
  $('exercisePicker').hidden=!l||!!l?.sections
  title.firstElementChild.textContent=l?titleFor(l):''
  title.disabled=choices.length<=1&&!list.some(a=>a.mode==='listen')
  title.lastElementChild.hidden=choices.length<=1
  menu.replaceChildren()
  for(const a of choices){
    const chosen=a===l||a.variant&&group.includes(a)
    const b=document.createElement('button')
    b.dataset.lesson=a.id
    b.classList.toggle('active',!!chosen)
    b.setAttribute('aria-pressed',!!chosen)
    const label=document.createElement('span')
    const complete=db.parts[a.id]?.phases.every(x=>x.complete)
    if(complete)label.innerHTML=icon('Check')
    else if(a.number)label.textContent=a.number
    else label.innerHTML=icon(a.mode==='guide'?'BookOpen':a.mode==='listen'?'Music2':'ListMusic')
    b.append(label,document.createTextNode(a.baseTitle||a.title))
    b.onclick=()=>pick(chosen?l:a)
    menu.append(b)
  }
  related.replaceChildren()
  keys.replaceChildren()
  keys.hidden=!listening
  if(!l)return
  const prose=l.mode==='guide'
  const sources=lessons.filter(a=>a.links?.some(k=>k.page===page)).sort((a,b)=>a.pageIndex-b.pageIndex)
  const continuation=l.nextPage&&lessons.find(a=>a.pageIndex+1===l.nextPage&&a.category==='composition')
  const suggestions=prose?choices.filter(a=>a!==l):continuation?[continuation]:[]
  for(const a of [...new Set([...sources,...suggestions])]){
    const b=document.createElement('button')
    b.textContent=(a.pageIndex+1!==page?'p. '+(a.pageIndex+1)+' · ':'')+titleFor(a)
    b.onclick=()=>pick(a)
    related.append(b)
  }
  $('tip').textContent=l.cue||''
  const method=$('method')
  if(method.dataset.item!==l.id){method.open=prose;method.dataset.item=l.id}
  method.firstElementChild.textContent='PDF '+page+(l.printed!=null&&l.pageIndex+1===page?' · p. '+l.printed:'')+
    (l.hiddenScore?' · Embedded image':'')+(l.derived?' · Derived':'')+(l.issues?.length?' · Review':!l.hiddenScore&&!l.derived?' · Teaching notes':'')
  const micro=l.events.some(a=>a.cents)
  const lines=[l.hiddenScore?'The supplied PDF leaves this image blank on the page. The panel shows its embedded original. Select a note on the image or use the pitch keys.':'',l.derived,l.detail,l.evidence,micro?'Half-flats and half-sharps use an equal 50-cent approximation. Match the intonation by ear.':'',...(l.issues||[])]
  method.lastElementChild.replaceChildren(...[...new Set(lines.filter(Boolean))].map(s=>{
    const p=document.createElement('p')
    p.dir='auto'
    p.textContent=s
    return p
  }))
  const reused=l.derived&&new Set(l.systems.map(s=>s.baseline)).size<l.systems.length
  keys.classList.toggle('byMeasure',!!reused)
  if(listening||l.hiddenScore||reused){
    keys.hidden=false
    l.events.forEach((a,i)=>{
      const b=document.createElement('button')
      b.title=(l.unmetered?'Note '+(i+1):'Bar '+a.displayBar+' · Beat '+Number(a.beat.toFixed(3)))+' · '+fixedDo(a.written)
      b.textContent=pitchLabel(a.written)
      if(reused||a.finger!=null){
        const sub=document.createElement('small')
        sub.textContent=reused?a.bar+' · '+a.beat:a.finger==='0'?'Open':'Finger '+a.finger
        b.append(sub)
      }
      b.onclick=()=>note(i)
      keys.append(b)
    })
  }
}
export function paintPitch(l,a,counting,count,total,occ,playing){
  const pos=$('position')
  if(counting){pos.textContent=count+' of '+total+' beats';$('finger').textContent='';$('scoreMark').hidden=true;return}
  if(l.image){
    const m=$('scoreMark'),{x,y,w,h}=l.image
    m.hidden=false
    m.style.left=(a.x-x)*100/w+'%'
    m.style.top=(a.y-y)*100/h+'%'
  }
  const pitch=document.createElement('b'),arabic=document.createElement('span')
  pitch.textContent=pitchLabel(a.written)
  arabic.lang='ar'
  arabic.dir='rtl'
  arabic.textContent=fixedDo(a.written)
  pos.replaceChildren(l.unmetered?'Note '+(a.index+1)+' / '+l.events.length:'Bar '+a.displayBar+' · Beat '+Number(a.beat.toFixed(3)),pitch,arabic)
  const detail=$('finger')
  detail.textContent=a.finger==null?'':a.finger==='0'?'Open string':'Finger '+a.finger
  if(l.unmetered){
    $('meter').textContent=a.finger!=null?'Fingering':'Listen'
    detail.textContent=a.finger!=null?(a.finger==='0'?'Open string':'Finger '+a.finger):occ||'Sequence'
  }
  if(a.course)detail.textContent+=' · '+a.course+' string'
  if(!$('pitchKeys').hidden){
    const b=$('pitchKeys').children[a.index]
    for(const key of $('pitchKeys').children)key.classList.toggle('current',key===b)
    if(b&&playing){
      const r=b.getBoundingClientRect(),host=$('pitchKeys'),box=host.getBoundingClientRect()
      if(r.bottom>box.bottom||r.top<box.top)host.scrollTop+=r.top-box.top
    }
  }
}
