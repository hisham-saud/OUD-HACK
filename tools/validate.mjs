import {compile,hitTest,midi,midiNumber,sequence} from '../studio/music.js'
import {plan} from '../studio/audio.js'
import catalog from '../studio/catalog.cjs'

const check=(ok,message)=>{if(!ok)throw Error(message)}
const integer=(n,lo,hi)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi
const text=s=>typeof s==='string'&&!!s.trim()
const levels=['p','mf','f']
export function validate(input,report){
  const {entry:e,maps}=structuredClone(input)
  check(e?.sha256===report.sha256,'Fingerprint mismatch. Inspect this edition first.')
  check(catalog.validId(e.id)&&text(e.title)&&['book','composition'].includes(e.kind),'Entry needs stable ID, title and kind')
  check(!e.readOnly&&e.id!==e.sha256,'Use a distinct mapped ID')
  check(!e.volume||integer(e.volume,1,9999),'Invalid volume')
  check(Array.isArray(maps)&&maps.length,'Supply at least one lesson or review guide')
  e.pages=report.pages
  e.pdfPageIndex??=e.kind==='book'?0:maps[0].pageIndex
  e.defaultTranspose??=-12
  check([-12,0].includes(e.defaultTranspose),'Use written pitch or one octave below')
  const bounds=i=>{
    check(integer(i,0,Object.keys(e.pages).length-1),'Invalid page index '+i)
    const [x,y,r,b]=e.pages[i].box
    return [r-x,b-y]
  }
  bounds(e.pdfPageIndex)
  const rectangle=(a,i)=>{
    const [w,h]=bounds(i),[l,t,r,b]=a
    check([l,t,r,b].every(Number.isFinite)&&l>=0&&t>=0&&r>l&&r<=w&&b>t&&b<=h,'Invalid rectangle on PDF page '+(i+1))
  }
  for(const [i,photos] of Object.entries(e.photos||{}))for(const r of photos)rectangle(r,+i)
  const ids=new Set()
  for(const m of maps){
    check(catalog.validId(m.id)&&!ids.has(m.id)&&text(m.title),'Missing or duplicate lesson identity')
    ids.add(m.id)
    check(['guide','melody','listen','practice'].includes(m.mode),'Unknown mode '+m.id)
    check(!m.image&&!m.hiddenScore,'Map the visible source. Keep external images outside the catalog.')
    m.schema??=2
    m.ppq??=480
    m.headers??=[]
    m.measures??=[]
    m.systems??=[]
    check(m.schema===2&&m.ppq===480,'Use schema 2 and 480 ticks per quarter')
    bounds(m.pageIndex)
    if(m.issues)check(Array.isArray(m.issues)&&m.issues.every(text),'Describe each uncertainty')
    for(const r of m.headers)rectangle(r,m.pageIndex)
    for(const link of m.links||[])for(const r of link.headers)rectangle(r,link.page-1)
    if(m.mode==='guide'){
      check(!m.measures.length&&!!(m.detail||m.cue||m.issues?.length),'A guide needs guidance or a review flag, without music')
      m.meter=[4,4];m.fine=0
      continue
    }
    check(integer(m.tempo,20,240)&&integer(m.meter?.[0],1,32)&&[2,4,8,16].includes(m.meter[1]),'Check tempo and meter on '+m.id)
    check(m.measures.length&&m.systems.length,'Empty exercise '+m.id)
    check(!m.barOffset||integer(m.barOffset,-1,99999),'Invalid bar label offset')
    m.fine??=m.measures.length
    const bar=n=>integer(n,1,m.measures.length)
    for(const [i,sys] of m.systems.entries()){
      sys.pageIndex??=m.pageIndex
      const [,height]=bounds(sys.pageIndex)
      check(i||sys.pageIndex===m.pageIndex,'Start on the first mapped system')
      check([sys.top,sys.bottom,sys.baseline].every(Number.isFinite)&&sys.top>=0&&sys.bottom<=height&&
        sys.baseline>=sys.top&&sys.baseline<=sys.bottom,'Invalid system '+(i+1))
    }
    for(const [i,b] of m.measures.entries()){
      b.number??=i+1
      b.id??=m.id+'.'+b.number
      const sys=m.systems[b.system-1]
      check(integer(b.system,1,m.systems.length)&&[b.left,b.right].every(Number.isFinite)&&b.left>=0&&b.right<=bounds(sys.pageIndex)[0],'Bar outside page '+b.id)
      if(b.repeatOf)continue
      check(Array.isArray(b.notes)&&b.notes.length,'Missing notes '+b.id)
      for(const n of b.notes){
        check([n.x,n.y].every(Number.isFinite)&&text(n.pitch)&&integer(n.duration,1,480*128),'Invalid note '+b.id)
        if(n.reiterate!=null)check(integer(n.reiterate,1,n.duration)&&n.duration%n.reiterate===0,'Invalid subdivisions '+b.id)
        if(n.pitch==='R'||n.tie)check(!n.stroke&&!n.reiterate,'No attack on a rest or continuation')
      }
    }
    if(m.playOrder)check(m.playOrder.length&&m.playOrder.every(bar),'Invalid play order')
    for(const list of [m.partial,m.firstPassRest,m.alwaysRest,m.freeBars])if(list)check(list.every(bar),'Unknown bar reference')
    for(const sec of m.sections||[])check(bar(sec.first)&&bar(sec.last)&&sec.first<=sec.last&&text(sec.title),'Bad section')
    if(m.expressionMarks){
      const a=m.expressionMarks
      m.performance={tempoRatio:.8,holdRatio:1.5,...m.performance}
      check([m.performance.tempoRatio,m.performance.holdRatio,...Object.values(a.tempi||{})].every(v=>Number.isFinite(v)&&v>0&&v<=8),'Bad performance ratio')
      for(const i of [a.rit,a.end,a.fermata,...Object.keys(a.tempi||{}).map(Number)])if(i!=null)check(bar(i),'Invalid expression bar')
      check(!a.rit||a.rit<(a.end??a.fermata??m.fine+1),'Ritardando needs a positive span')
    }
    const key=k=>m.measures[Number(k.split('.')[0])-1]
    const slot=k=>{
      const b=key(k),source=b?.repeatOf?m.measures.find(v=>v.id===b.repeatOf):b
      return /^\d+\.\d+$/.test(k)&&!!source?.notes?.[Number(k.split('.')[1])-1]
    }
    for(const k of m.expressionMarks?.holds||[])check(slot(k),'Invalid fermata '+k)
    for(const [k,v] of Object.entries(m.dynamics||{}))check(slot(k)&&levels.includes(v),'Invalid dynamic')
    for(const [a,b,,level] of m.hairpins||[])check(slot(a)&&slot(b)&&a.localeCompare(b,'en',{numeric:true})<0&&levels.includes(level),'Invalid hairpin')
    const l=compile(m,e.defaultTranspose)
    if(m.pattern)check(text(m.pattern.name)&&m.pattern.beats.length&&m.pattern.beats.every(([tick,hit])=>
      integer(tick,0,l.barTicks-1)&&['dom','tak'].includes(hit)),'Invalid iqa')
    for(const t of m.noteTargets||[]){
      const a=l.events[t[4]]
      check(a,'Unknown target');rectangle(t,a.pageIndex)
    }
    for(const a of l.events){
      if(a.rest||a.tie)check(!a.stroke,'Direction on silent note '+a.id)
      const pitch=midiNumber(a.written)+e.defaultTranspose
      if(Number.isFinite(pitch))check(integer(pitch,0,127),'MIDI pitch out of range')
      const hit=hitTest(l,a.x,a.y,a.pageIndex)
      check(hit?.a===a||m.derived||m.mode==='listen','Ambiguous note geometry '+a.id)
    }
    const items=sequence(l)
    check(items.length&&items.length<100000,'Check expanded sequence')
    const timeline=plan(l,{range:null,count:0})
    check(Number.isFinite(timeline.length)&&timeline.length>0,'Invalid playback length')
    check(midi(l,null,m.tempo,e.defaultTranspose).length<=2000000,'MIDI export too large')
  }
  return {entry:e,maps}
}

