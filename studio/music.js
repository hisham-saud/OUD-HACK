export const PPQ=480
const tones={C:0,D:2,E:4,F:5,G:7,A:9,B:11}
export function midiNumber(name) {
  const match=/^([A-G])([#b~+]?)(\d)$/.exec(name)
  return match?(Number(match[3])+1)*12+tones[match[1]]+({'#':1,b:-1,'':0,'~':0,'+':0})[match[2]]:NaN
}
export function transposed(name,offset){return Number.isFinite(midiNumber(name))?name.slice(0,-1)+(Number(name.at(-1))+offset/12):name}
export function pitchLabel(name){
  return ({X:'Pulse',R:'Rest'})[name]??name.replace('~','½♭').replace('+','½♯').replace('b','♭').replace('#','♯')
}
export function fixedDo(name){
  if(!Number.isFinite(midiNumber(name)))return ({X:'نبضة',R:'سكتة',Dom:'دم',Tak:'تك'})[name]||''
  const syllable={C:'دو',D:'ري',E:'مي',F:'فا',G:'صول',A:'لا',B:'سي'}[name[0]]
  return syllable+({'~':' نصف بيمول','+':' نصف دييز','#':' ♯',b:' ♭'}[name[1]]||'')+' '+name.at(-1)
}
export const soundingMidi=(a,octave)=>midiNumber(a.written)+octave+(a.cents||0)/100
function expression(map,events){
  const levels={p:58,mf:86,f:110}
  let v=88
  for(const a of events){
    const dynamic=map.dynamics?.[a.bar+'.'+a.slot]
    if(dynamic){v=levels[dynamic];a.dynamic=dynamic}
    a.velocity=v
  }
  for(const [start,end,type,target] of map.hairpins||[]){
    const find=k=>events.find(a=>a.id===map.id+'.'+k)
    const from=find(start),to=find(end)
    const initial=from.velocity
    for(const a of events.slice(from.index)){
      if(a.index>to.index&&a.dynamic)break
      const fraction=Math.min(1,(a.onset-from.onset)/(to.onset-from.onset))
      if(a.index<=to.index)a.hairpin=type
      a.velocity=Math.round(initial+(levels[target]-initial)*fraction)
    }
  }
}
export const mark=s=>s==='D'?'↓':s==='U'?'↑':'—'
export function compile(map,transpose=-12){
  const bars=[],events=[]
  const assert=(ok,why)=>{if(!ok)throw Error(map.id+' '+why)}
  assert([1,2].includes(map.schema) && map.ppq===PPQ && [2,4,8,16].includes(map.meter[1]),'unsupported lesson')
  const barTicks=map.meter[0]*PPQ*4/map.meter[1]
  let onset=0
  if(map.mode==='guide')return {...map,bars,events,barTicks}
  for(const m of map.measures){
    const index=bars.length,sys=map.systems[m.system-1]
    assert(m.number===index+1 && m.id===map.id+'.'+m.number && sys && m.right>m.left,'bar '+m.number)
    const prev=bars[index-1]
    if(prev?.system===m.system)assert(m.left===prev.right,'barline '+m.id)
    const copy=m.repeatOf&&bars.find(b=>b.id===m.repeatOf)
    if(m.repeatOf)assert(copy && !m.notes,'invalid repeat '+m.id)
    const source=copy?copy.source:m
    const rule=map.teaching?.exceptions?.[source.id]
    const strokes=rule?.strokes??map.teaching?.regular??source.notes.map(n=>n.stroke??null)
    assert(strokes.length===source.notes.length,'stroke count '+m.id)
    let beatTick=0
    const occurrence=copy?copy.occurrence+1:1
    const span=map.unmetered||map.partial?.includes(m.number)?source.notes.reduce((d,n)=>d+n.duration,0):barTicks
    const beatOffset=m.beatOffset??0
    assert(Number.isInteger(beatOffset)&&beatOffset>=0&&(map.unmetered||!beatOffset||beatOffset+span<=barTicks),'beat offset '+m.id)
    const attacks=source.notes.map((n,i)=>{
      const start=beatTick,end=beatTick+=n.duration
      const repeat=Boolean(m.repeatOf),w=m.right-m.left
      const left=repeat?m.left+w*start/span:i?(source.notes[i-1].x+n.x)/2:m.left
      const right=repeat?m.left+w*end/span:source.notes[i+1]?(source.notes[i+1].x+n.x)/2:m.right
      const x=repeat?(left+right)/2:n.x,y=repeat?sys.baseline-9:n.y
      const rest=n.pitch==='R',pulse=n.pitch==='X',percussion=['Dom','Tak'].includes(n.pitch)
      assert(n.duration>0 && Number.isInteger(n.duration) && x>left && x<right && y>sys.top && y<sys.bottom && (rest||pulse||percussion||Number.isFinite(midiNumber(n.pitch))),'note '+m.id)
      if(n.tie)assert(events.at(-1)?.written===n.pitch&&!rest&&!strokes[i],'invalid tie '+m.id)
      const a={id:m.id+'.'+(i+1),sourceId:source.id+'.'+(i+1),barId:m.id,repeatOf:m.repeatOf,occurrence,system:m.system,pageIndex:sys.pageIndex??map.pageIndex,
        index:events.length,bar:m.number,displayBar:m.number+(map.barOffset||0),slot:i+1,onset:onset+start,duration:n.duration,beat:1+(beatOffset+start)/PPQ,written:n.pitch,
        sounding:transposed(n.pitch,transpose),cents:n.pitch.includes('~')?-50:n.pitch.includes('+')?50:0,stroke:strokes[i],proposal:rule?.proposal?.[i],
        rest,pulse,percussion,course:n.course,reiterate:n.reiterate,tie:n.tie,finger:n.finger,accidental:n.accidental,beam:n.beam,evidence:rule?.evidence??map.teaching?.evidence??map.evidence,x,y,left,right,top:sys.top,bottom:sys.bottom}
      if(n.articulation||n.slur){
        a.articulation=n.articulation
        a.slur=n.slur
        a.gate=map.performance?.[n.articulation??'slur']
        assert(a.gate===undefined||a.gate>0&&a.gate<=1,'gate '+a.id)
      }
      assert(['D','U',null].includes(a.stroke),'unknown direction')
      events.push(a)
      return a
    })
    assert(beatTick===span,'incomplete '+m.id)
    bars.push({...m,source,occurrence,attacks,sys,onset,span})
    onset+=span
  }
  assert(map.fine===bars.length,'Fine')
  expression(map,events)
  return {...map,bars,events,barTicks}
}
export const onPage=(l,i)=>l.pageIndex===i||l.systems?.some(s=>s.pageIndex===i)
export function hitTest(lesson,x,y,pageIndex=lesson.pageIndex){
  const target=lesson.noteTargets?.find(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b)
  if(target){
    const i=target[4],a=lesson.events[i]
    if(a?.pageIndex===pageIndex)return {lesson,m:lesson.bars[a.bar-1],a,note:true,range:[i,i]}
  }
  if(!lesson.hiddenScore)for(const m of lesson.bars){
    if(m.attacks[0].pageIndex!==pageIndex)continue
    if(y<m.sys.top||y>m.sys.bottom||x<m.left||x>m.right)continue
    const a=m.attacks.find(a=>x<=a.right)
    if(a&&Math.abs(a.x-x)<8.5&&Math.abs(a.y-y)<11)return {lesson,m,a,note:true,range:[a.index,a.index]}
  }
  if(pageIndex===lesson.pageIndex&&lesson.headers.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b))return {lesson,heading:true}
  if(lesson.hiddenScore)return
  for(const m of lesson.bars){
    if(m.attacks[0].pageIndex!==pageIndex)continue
    if(y<m.sys.top || y>m.sys.bottom || x<m.left || x>m.right)continue
    const a=m.attacks.find(a=>x<=a.right)??m.attacks.at(-1)
    const note=m.repeatOf? y>m.sys.top+7 && y<m.sys.bottom-3:
      Math.abs(a.x-x)<8.5 && Math.abs(a.y-y)<11
    return {lesson,m,a,note,range:note?[a.index,a.index]:[m.attacks[0].index,m.attacks.at(-1).index]}
  }
}
export function selected(l,range){return range?l.events.slice(range[0],range[1]+1):l.events}
// Playback order can revisit a printed bar. Keep one selectable score range,
// then expand the road map for full-piece audio and MIDI only.
export function sequence(l,range){
  let items=selected(l,range)
  const visit=(a,pass)=>{
    if(a.slot===1&&(l.alwaysRest?.includes(a.bar)||pass===1&&l.firstPassRest?.includes(a.bar))){
      return {...a,pass,written:'R',sounding:'R',cents:0,rest:true,stroke:null,finger:null,course:null,reiterate:null}
    }
    return {...a,pass}
  }
  if(!range&&l.playOrder){
    let t=0
    const passes=new Map()
    items=l.playOrder.flatMap(i=>{
      const pass=(passes.get(i)||0)+1
      passes.set(i,pass)
      return l.bars[i-1].attacks.map(a=>{
        const onset=t;t+=a.duration
        return {...visit(a,pass),onset}
      })
    })
  }else if(l.firstPassRest||l.alwaysRest)items=items.map(a=>visit(a,1))
  // A slash adds attacks to a single written note. Retain its PDF target.
  if(items.some(a=>a.reiterate))items=items.flatMap(a=>{
    if(!a.reiterate)return [a]
    const duration=a.reiterate,parts=a.duration/duration
    return Array.from({length:parts},(_,sub)=>({...a,parts,sub,duration,
      onset:a.onset+sub*duration,beat:a.beat+sub*duration/PPQ,stroke:sub%2?'U':'D'}))
  })
  if(!items.some(a=>a.tie))return items
  let prior
  return items.map(a=>{
    if(a.tie&&prior?.written===a.written){prior.hold+=a.duration;return a}
    prior={...a,hold:a.duration}
    return prior
  })
}
export function extend(l,range,amount,byBar){
  const [a,b]=range??[0,l.events.length-1]
  const m=l.events[b].bar
  const end=byBar?(amount>0?l.bars[Math.min(m,l.bars.length-1)].attacks.at(-1).index:l.bars[m-1].attacks[0].index-1):b+amount
  return [a,Math.max(a,Math.min(end,l.events.length-1))]
}
export function newPhase(tempo,octave){
  return {range:null,tempo,octave,mode:'click',loop:false,count:2,spoken:true,each:false,arrow:true,articulation:86,
    decay:85,accent:true,subdivide:false,seconds:0,notes:'',complete:false}
}
export function today(date=new Date()){
  return [date.getFullYear(),date.getMonth()+1,date.getDate()].map(x=>String(x).padStart(2,'0')).join('-')
}
export function streak(days,now=today()){
  const dateNumber=s=>Date.parse(s+'T00:00:00Z')/86400000
  let prev,run=0,best=0
  for(const day of [...new Set(days)].sort()){
    const t=dateNumber(day)
    if(t>dateNumber(now))continue
    run=t===prev+1?run+1:1
    best=Math.max(run,best)
    prev=t
  }
  return {current:dateNumber(now)-prev<=1?run:0,best,done:days.includes(now)}
}
function vlq(x){
  const bytes=[x&127]
  while((x>>=7)>0)bytes.unshift((x&127)|128)
  return bytes
}
export function midi(lesson,range,bpm,octave){
  const tempo=Math.round(60000000/bpm)
  const data=[0,255,81,3,tempo>>16,tempo>>8&255,tempo&255]
  if(!lesson.unmetered)data.push(0,255,88,4,lesson.meter[0],Math.log2(lesson.meter[1]),24,8)
  const items=sequence(lesson,range)
  if(items.some(a=>a.cents))data.push(0,176,101,0,0,176,100,0,0,176,6,2,0,176,38,0,0,176,101,127,0,176,100,127)
  let wait=0
  for(const a of items){
    if(a.rest||a.tie&&!a.hold){if(a.rest)wait+=a.duration;continue}
    const drum=a.pulse||a.percussion
    const pitch=drum?({X:37,Dom:36,Tak:38})[a.written]:midiNumber(a.written)+octave
    data.push(...vlq(wait));wait=0
    if(a.cents)data.push(224,0,64+a.cents*32/100,0)
    const span=a.hold||a.duration
    const gate=Math.max(1,Math.round(span*(a.gate??1)))
    data.push(drum?153:144,pitch,a.velocity,...vlq(gate),drum?137:128,pitch,0)
    wait=span-gate
    if(a.cents)data.push(0,224,0,64)
  }
  data.push(...vlq(wait),255,47,0)
  const n=data.length
  return new Uint8Array([77,84,104,100,0,0,0,6,0,0,0,1,PPQ>>8,PPQ&255,77,84,114,107,n>>24,n>>16,n>>8,n,...data])
}

