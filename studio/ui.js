import {clearPractice} from './library.cjs'
import {methodPanel,phaseNames,paintPitch} from './method.js'
import {defaultMixer,migrateMixer} from './mixer.js'
import {Ellipsis,Sun,Moon,Monitor,Settings} from 'lucide'
import {applyColors} from './colors.js'
import {ArrowDown,ArrowUp,ArrowRight,BookOpen,CalendarDays,Check,ChevronDown,ChevronLeft,ChevronRight,CircleCheck,Download,Eye,EyeOff,Gauge,Keyboard,ListMusic,Metronome,Mic,Minus,Music2,NotebookPen,PanelRightClose,PanelRightOpen,Pause,Play,Plus,Repeat2,RotateCcw,SkipBack,SlidersHorizontal,Square,Timer,VolumeX,X} from 'lucide'
import {onPage,compile,newPhase,selected,today,extend,midi,mark,transposed,pitchLabel} from './music.js'
import {historyFor,PracticeClock,attachClock,createCalendar} from './history.js'
import {Player} from './audio.js'
import {Reader,openPdf} from './reader.js'
import {verify} from '../tests/renderer.js'
const icons={Ellipsis,Sun,Moon,Monitor,Settings,ArrowDown,ArrowUp,ArrowRight,BookOpen,CalendarDays,Check,ChevronDown,ChevronLeft,ChevronRight,CircleCheck,Download,Eye,EyeOff,Gauge,Keyboard,ListMusic,Metronome,Mic,Minus,Music2,NotebookPen,PanelRightClose,PanelRightOpen,Pause,Play,Plus,Repeat2,RotateCcw,SkipBack,SlidersHorizontal,Square,Timer,VolumeX,X}
const escapeText=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const $=id=>document.getElementById(id)
function icon(name){
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${icons[name].map(([tag,a])=>`<${tag} ${Object.entries(a).map(([k,v])=>k+'="'+v+'"').join(' ')}/>`).join('')}</svg>`
}
for(const i of document.querySelectorAll('[data-i]'))i.outerHTML=icon(i.dataset.i)
for(const b of document.querySelectorAll('button[title]'))b.setAttribute('aria-label',b.title)
// The score clock supplies both note position and the current beat.
// The count-in can be any length. It never changes the displayed meter.
function beatNumber(meter,beat,part,duration,ppq){
  const elapsed=(beat-1)+(part||0)*duration/ppq
  return Math.min(meter[0],1+Math.floor(elapsed*meter[1]/4+1e-8))
}
function paintBeat(meter,beat){
  const dots=$('dots')
  const signature=meter.join('/')
  if(dots.dataset.meter!==signature){
    dots.dataset.meter=signature
    $('meter').textContent='Beat ('+signature+')'
    dots.replaceChildren(...Array.from({length:meter[0]},()=>document.createElement('i')))
    delete dots.dataset.beat
  }
  if(dots.dataset.beat===String(beat))return
  dots.dataset.beat=beat
  dots.setAttribute('aria-label',beat?'Beat '+beat+' of '+meter[0]:signature+' time')
  Array.from(dots.children).forEach((dot,i)=>dot.classList.toggle('lit',i+1===beat))
}

const phases=['Read','Play','Play & Sing']
const channels=[['melody','Melody','Music2'],['click','Click / Rhythm','Metronome'],['voice','Count-in voice','Mic']]
const player=new Player()
let mixer,db,book,lessons,l,p,s,reader,qa,busy=false,hover,panel,lastCue,saveTimer,toastTimer,changed=false
let practiceClock,calendar
const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const click=(id,f)=>$(id).onclick=f
const number=(v,min,max)=>Math.max(min,Math.min(max,Math.round(+v)))
const current=()=>selected(l,s.range)[0]
const guided=()=>!!l?.events.length&&onPage(l,db.page-1)
const stroke=a=>a.rest||a.tie?null:db.edits[a.id]??a.stroke
function toast(t){clearTimeout(toastTimer);$('notice').hidden=false;$('notice').textContent=t;toastTimer=setTimeout(()=>$('notice').hidden=true,2600)}
function flush(){
  if(changed&&db&&!local.save(library)){toast('Unable to save progress. Check local storage.');return}
  changed=false
}
function save(){changed=true;clearTimeout(saveTimer);saveTimer=setTimeout(flush,240)}
function error(err){
  console.error(err.stack||err)
  if(qa)local.check('result',{error:err.stack||String(err)})
  if(!$('loading').hidden){$('message').textContent='Could not open this PDF. '+err.message;$('locate').hidden=false}
  else toast(err.message)
}
window.addEventListener('unhandledrejection',e=>error(e.reason))
window.addEventListener('error',e=>{if(e.error)error(e.error)})
window.addEventListener('beforeunload',()=>{tickTime();flush()})
function active(){
  const list=lessons.filter(a=>onPage(a,db.page-1))
  l=list.find(a=>a.id===db.id)??list.find(a=>a.id===db.last[db.page])??list[0]
  if(l)db.id=db.last[db.page]=l.id
  p=l&&db.parts[l.id]
  s=p?.phases[p.phase]
  reader.lesson=l
  $('controls').classList.toggle('pieceOpen',!!l?.sections)
  reader.range=s?.range
}
function paintSlide(input){input.style.setProperty('--pct',((input.value-input.min)/(input.max-input.min)*100)+'%')}
function syncBpm(){
  $('bpm').value=$('speed').value=s.tempo
  paintSlide($('speed'))
}
function updateDates(){calendar.paint()}
function bindHistory(){
  local.onSleep(()=>{stop();flush()})
  practiceClock=new PracticeClock(historyFor(library))
  attachClock({player,clock:practiceClock,
    context:()=>({book,db,lesson:player.lesson,phase:p.phase,settings:player.s}),
    commit:()=>{save();updateDates()}
  })
  calendar=createCalendar({library,getBooks:()=>books,icon,visit:async(bookId,itemId)=>{
    if(busy)return
    stop()
    if(book.id!==bookId)await init(bookId)
    const lesson=book.id===bookId&&lessons.find(a=>a.id===itemId)
    if(!lesson){toast('Item unavailable. Relink the original book.');return}
    await activate(lesson,true)
  }})
  updateDates()
}
function muteButtons(){updateMix()}
function exerciseMenu(open){
  $('lessons').hidden=!open
  $('exerciseTitle').setAttribute('aria-expanded',open)
  if(open)$('lessons').querySelector('.active')?.focus({preventScroll:true})
}
function toggleMute(key){
  mixer.muted[key]=!mixer.muted[key]
  if(player.channels&&player.s===s)player.mix()
  save();muteButtons()
  if(panel==='settings')drawer('settings')
}
function setRange(range){
  s.range=range
  reader.range=range
  sections()
  reader.draw()
  const notes=selected(l,range),a=notes[0],b=notes.at(-1)
  const h=range?notes.length===1?`Bar ${a.displayBar} · Beat ${a.beat} · ${pitchLabel(a.written)}`:`${a.bar===b.bar?'Bar '+a.displayBar:'Bars '+a.displayBar+'–'+b.displayBar} · ${notes.length} notes`:(l.sections||book.kind==='composition'?'Full piece · ':'Full exercise · ')+l.bars.length+(l.bars.length===1?' bar':' bars')
  $('selectionName').textContent=l.unmetered?(range?(a===b?'Note '+(a.index+1):'Notes '+(a.index+1)+'–'+(b.index+1))+' / '+l.events.length:'Full sequence'):h
  $('selectionName').title=$('selectionName').textContent
  for(const button of $('bars').children){
    const bar=+button.dataset.bar
    button.classList.toggle('inrange',!!range&&bar>=a.bar&&bar<=b.bar)
  }
  $('clear').disabled=!range
  $('shrink').disabled=notes.length===1
  $('extend').disabled=b===l.events.at(-1)
  lastCue=null
  save()
}
async function pickItem(item){
  exerciseMenu(false)
  await activate(item,true)
  if(item.mode==='listen'){setRange(null);start()}
}
function chooseNote(i){
  selection([i,i])
  reader.follow(current())
  if(l.mode==='listen')start()
}
function refresh(){
  active()
  const list=lessons.filter(a=>onPage(a,db.page-1))
  $('controls').querySelector('h1').textContent=guided()?'Practice':'Reading'
  for(const key of ['settings','notes','export'])$(key).hidden=!guided()
  $('original').disabled=!guided()&&!reader.song
  $('unmapped').hidden=!!l
  methodPanel({l,list,lessons,db,pick:pickItem,note:chooseNote,icon})
  exerciseMenu(false)
  $('practice').hidden=!guided()
  $('piece').hidden=$('sections').hidden=true
  if(!guided()){
    $('bars').replaceChildren()
    $('cursor').replaceChildren()
    $('selection').replaceChildren()
    $('arrow').replaceChildren()
    $('destinations').innerHTML=l?'':lessons.map(a=>`<button data-go="${a.id}">p. ${a.pageIndex+1} · ${escapeText(a.title)}</button>`).join('')
    for(const b of $('destinations').children)b.onclick=()=>activate(lessons.find(a=>a.id===b.dataset.go),true)
    save()
    return
  }
  $('bars').classList.toggle('sixteen',l.bars.length>12)
  $('bars').innerHTML=l.bars.map(m=>`<button data-bar="${m.number}">${m.number+(l.barOffset||0)}</button>`).join('')
  let anchor
  function pickBars(i,j){
    const from=l.bars[Math.min(i,j)-1],to=l.bars[Math.max(i,j)-1]
    selection([from.attacks[0].index,to.attacks.at(-1).index])
    reader.follow(l.bars[j-1].attacks[0])
  }
  for(const b of $('bars').children){
    const n=+b.dataset.bar
    b.onpointerdown=e=>{
      if(e.button!==0)return
      e.preventDefault()
      anchor=e.shiftKey&&s.range?current().bar:n
      pickBars(anchor,n)
    }
    b.onpointerenter=e=>{if(anchor&&e.buttons===1)pickBars(anchor,n)}
    b.onclick=e=>{if(!e.detail)pickBars(n,n)}
  }
  window.onpointerup=()=>anchor=null
  $('unmapped').hidden=guided()
  for(const id of ['settings','notes','export','original'])$(id).disabled=!guided()
  $('phases').innerHTML=phaseNames(l).map((name,i)=>`<div class="${p.phase===i?'active':''}"><input type="checkbox" aria-label="${name} mastered" title="Mark ${name} complete" ${p.phases[i].complete?'checked':''}><button>${name}</button></div>`).join('')
  Array.from($('phases').children).forEach((div,i)=>{
    div.firstChild.onchange=e=>{p.phases[i].complete=e.target.checked;refresh()}
    div.lastChild.onclick=()=>phase(i)
  })
  $('phases').hidden=l.mode==='listen'
  $('carry').hidden=phaseNames(l).length===1
  $('barTools').hidden=!!l.unmetered
  $('eye').hidden=l.mode==='listen'||!l.events.some(a=>a.stroke)&&l.schema===2
  $('dots').hidden=!!l.unmetered
  $('review').disabled=l.mode==='listen'||l.category==='rhythm'
  $('carry').disabled=p.phase===2
  $('loop').classList.toggle('on',s.loop)
  $('loop').setAttribute('aria-pressed',s.loop)
  $('eye').innerHTML=icon(s.arrow?'Eye':'EyeOff')
  $('eye').setAttribute('aria-pressed',s.arrow)
  syncBpm()
  countUI()
  muteButtons()
  updateDates()
  const pending=l.mode==='listen'||l.unmetered||l.category==='rhythm'?0:l.events.filter(a=>!a.tie&&!a.rest&&!stroke(a)).length
  const proposal=l.events.find(a=>a.proposal&&!stroke(a))
  $('pending').classList.toggle('subtle',!proposal)
  $('pending').hidden=!pending
  $('pending').textContent=(proposal?'Bar '+proposal.bar+' · Review ':'Review ')+pending+' unassigned stroke'+(pending===1?'':'s')
  setRange(s.range)
}
function countUI(){
  const custom=![0,2,4].includes(s.count)
  $('custom').value=custom?s.count:''
  $('custom').classList.toggle('active',custom)
  for(const b of document.querySelectorAll('[data-count]'))b.classList.toggle('active',Number(b.dataset.count)===s.count)
}
let spacePending=false
function stop(){spacePending=false;player.stop();lastCue=null;reader.playhead(null)}
function start(){
  if(busy||!guided()||!reader.ready)return
  stop()
  player.start(l,s).catch(err=>{stop();error(err)})
}
function play(){player.state==='idle'?start():stop()}
function pause(){player.pause();lastCue=null}

// Handle the transport before a focused button, range input or selector can
// consume Space. Keep normal editing and IME composition in text fields.
function playPending(){
  if(!spacePending||busy||!reader?.ready)return
  spacePending=false
  if(!guided())refresh()
  if(guided()&&reader.page.pageNumber===db.page)start()
}
window.addEventListener('keydown',e=>{
  if($('resetDialog').open||e.target.id==='resetHistory')return
  if(e.code!=='Space'&&e.key!==' '&&e.key!=='Spacebar')return
  if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target.isContentEditable)return
  if(e.target.closest?.('textarea,[role="textbox"],input:not([type="range"]):not([type="checkbox"]):not([type="button"]):not([type="color"]):not([type="radio"])'))return
  e.preventDefault()
  e.stopImmediatePropagation()
  if(e.repeat)return
  if(player.state==='running'||player.state==='paused'){pause();return}
  if(player.state==='loading'){player.pause();return}
  spacePending=!spacePending
  playPending()
},true)
function selection(range){
  stop();setRange(range)
}
function phase(i,carry=false){
  stop()
  if(carry)p.phases[i].range=s.range?.slice()??null
  p.phase=i
  refresh()
  if(carry)toast('Phrase copied to '+phases[i])
}
function original(value,rerender=true){
  const button=$('original')
  button.classList.toggle('on',value)
  button.setAttribute('aria-pressed',value)
  button.title=reader.song?(value?'Return to Clean Score View · O':'Original page with source credits · O'):'Hide all overlays · O'
  button.setAttribute('aria-label',button.title)
  button.querySelector('span').textContent=reader.song&&value?'Clean score':'Original page'
  return reader.showOriginal(value,rerender)
}
async function activate(lesson,jump=false,range){
  stop()
  close()
  db.id=lesson.id
  original(false)
  if(!onPage(lesson,db.page-1))await navigate(lesson.pageIndex+1)
  refresh()
  if(range)setRange(range)
  hover=null
  if(jump&&guided())reader.follow(current())
}
async function navigate(page){
  stop();close()
  if(busy)return
  db.page=number(page,1,reader.pdf.numPages)
  hover=null
  reader.drag=null
  $('arrow').replaceChildren()
  $('direction').textContent='Ready'
  $('controls').scrollTop=0
  db.scroll=[0,0]
  original(false,false)
  refresh()
  await reader.render(true)
}
function tempo(n){
  s.tempo=number(n||s.tempo,20,240)
  player.replan()
  syncBpm();save()
}
function count(n){
  s.count=number(n,0,16)
  player.replan()
  countUI();save();lastCue=null
}
function adjust(amount,measure){
  selection(extend(l,s.range,amount,measure))
  reader.follow(l.events[s.range[1]])
}
function toggleLoop(){
  s.loop=!s.loop
  player.replan()
  $('loop').classList.toggle('on',s.loop)
  $('loop').setAttribute('aria-pressed',s.loop)
  save()
}
let lastState
function tickTime(){
  if(practiceClock?.sample())changed=true
}
function animate(){
  if(!guided()){requestAnimationFrame(animate);return}
  const state=player.state
  const running=state==='running',paused=state==='paused'
  if(state!==lastState||$('play').dataset.item!==l.id){
    $('play').dataset.item=l.id
    $('play').innerHTML=icon(state==='idle'?'Play':'Square')+(state==='idle'?l.mode==='listen'?'Listen':'Play':'Stop')
    $('pause').setAttribute('aria-label',paused?'Resume · Space':'Pause · Space')
    $('play').setAttribute('aria-label',state==='idle'?(l.mode==='listen'?'Listen · Enter':'Play · Enter'):'Stop · Enter')
    $('pause').innerHTML=icon(paused?'Play':'Pause')
    $('pause').disabled=!running&&!paused
    lastState=state
    lastCue=null
  }
  const loc=(running||paused)?player.location():{}
  const a=loc.a??((state==='idle'&&hover?.lesson===l&&hover.a)||current())
  const key=[state,a.id,loc.t,loc.lap,loc.count,!!loc.a,s.arrow,stroke(a)].join(':')
  const update=key!==lastCue
  if((running||paused)&&loc.a)reader.playhead(a,a.parts?(a.sub+loc.part)/a.parts:loc.part,update&&running)
  else if(update)reader.playhead(null)
  if(update){
    lastCue=key
    const show=running&&loc.a&&s.arrow&&stroke(a)
    const counting=running&&loc.count
    const dir=show||(state==='idle'&&s.arrow&&stroke(a))
    $('risha').dataset.state=state
    $('risha').dataset.stroke=dir||''
    $('arrow').innerHTML=dir?icon(dir==='D'?'ArrowDown':'ArrowUp'):counting?String(loc.count):''
    $('standing').innerHTML=!dir&&!counting?icon(paused?'Pause':running?'Music2':'Metronome'):''
    const status=dir?(dir==='D'?'Down':'Up'):counting?'Count-in':paused?'Paused':running&&loc.a?(a.rest?'Rest':a.tie?'Hold':a.percussion?a.written:l.mode==='listen'?'Listen':l.unmetered||stroke(a)?'Playing':'Unassigned'):state==='idle'?'Ready':'Starting'
    $('direction').textContent=status
    const occ=a.repeatOf?' · ×'+a.occurrence:''
    paintPitch(l,a,counting,loc.count,s.count,occ,running)
    $('position').title=l.unmetered?pitchLabel(a.written)+' / '+pitchLabel(transposed(a.written,s.octave)):`Bar ${a.displayBar}, occurrence ${a.occurrence}, beat ${a.beat}, written ${pitchLabel(a.written)}, sounds ${pitchLabel(transposed(a.written,s.octave))}`
    if((running&&loc.a&&!a.tie&&!a.rest||counting)&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const ring=$('ring')
      for(const animation of ring.getAnimations())animation.cancel()
      ring.animate([{transform:'scale(.96)',filter:'brightness(1.12)'},{transform:'scale(1)',filter:'brightness(1)'}],{duration:Math.min(145,player.sec*320),easing:'ease-out'})
    }
  }
  let beat=loc.a?beatNumber(l.meter,a.beat,loc.part,a.duration,l.ppq):0
  if(loc.count){
    // Align a partial lead-in to the beat immediately preceding the selection.
    const index=Math.floor(a.beat-1)+loc.count-1-s.count+(l.measures[0]?.beatOffset&&a.beat%1?1:0)
    beat=1+((index%l.meter[0])+l.meter[0])%l.meter[0]
  }
  if(!l.unmetered)paintBeat(l.meter,beat)
  else delete $('dots').dataset.meter
  requestAnimationFrame(animate)
}

function close(){
  panel=null
  $('drawer').hidden=true
}
function collapse(hide){
  document.querySelector('aside').hidden=hide
  db.collapsed=hide
  $('collapse').innerHTML=icon(hide?'PanelRightOpen':'PanelRightClose')
  save()
}
function edit(a,value,all){
  const affected=all?l.events.filter(b=>a.sourceId===b.sourceId):[a]
  for(const b of affected){
    if(value)db.edits[b.id]=value
    else delete db.edits[b.id]
  }
  save();refresh()
}
async function exportMidi(range){
  const name=l.id+(range?'-'+(range[0]+1)+'-'+(range[1]+1):'')+'.mid'
  if(await local.midi(name,midi(l,range,s.tempo,s.octave)))toast('MIDI saved')
}
let all=false
function drawer(name,focus){
  if(db.collapsed)collapse(false)
  const old=panel===name?$('drawer').scrollTop:0
  panel=name
  $('drawerTitle').textContent=({settings:'Sound & practice',notes:'Phase notes',review:'Risha review',history:'Practice history',export:'Export MIDI',help:'Reader guide'})[name]
  $('drawer').hidden=false
  const content=$('content')
  $('historyContent').hidden=name!=='history'
  content.hidden=name==='history'
  const detail=!l||!s||!p?'':`<p>${escapeText(l.title)} &nbsp; / &nbsp; ${phaseNames(l)[p.phase]} · ${fmt(s.seconds)} practiced</p>`
  const settings=key=>Object.hasOwn(mixer,key)?mixer:s
  const slider=(key,label,min,max)=>`<div class="line"><label for="v-${key}">${label}</label><input type="range" data-setting="${key}" id="v-${key}" min="${min}" max="${max}" value="${settings(key)[key]}"><output>${settings(key)[key]}</output></div>`
  const check=(key,label)=>`<div class="line"><label><input type="checkbox" data-setting="${key}" ${settings(key)[key]?'checked':''}>${label}</label></div>`
  const list=(key,label,items)=>`<div class="line"><label for="v-${key}">${label}</label><select id="v-${key}" data-setting="${key}">${items.map(([v,text])=>`<option value="${v}" ${settings(key)[key]===v?'selected':''}>${text}</option>`).join('')}</select></div>`
  if(name==='settings'){
    content.innerHTML=detail+'<h3>Levels</h3>'+channels.map(([key,text])=>'<div class="mixerLine">'+slider(key,text,0,100)+`<button title="Toggle ${text}" class="plain ${mixer.muted[key]?'off':''}" id="mute-${key}">${icon(mixer.muted[key]?'VolumeX':'Check')}</button></div>`).join('')+
    '<h3>Plucked strings</h3><div class="line"><label for="tuning">Oud tuning</label><div class="row"><button id="tuneDown" aria-label="Lower a semitone">−</button><output id="tuning"></output><button id="tuneUp" aria-label="Raise a semitone">+</button></div></div><p>Semitones · melody audio only</p>'+slider('articulation','Length %',20,100)+list('octave','Sound & MIDI',[[-12,'Octave below'],[0,'As written']])+
    '<p>The sounding octave is a practice choice. The score leaves that choice open.</p><h3>Metronome</h3>'+
    list('timbre','Sound',['Electronic','Woodblock','Snare','Tom','Mechanical'].map(x=>[x,x]))+slider('decay','Decay · ms',25,390)+check('accent','Accent the first beat')+check('subdivide','Eighth-note subdivisions')+
    '<h3>Count-in</h3>'+list('spoken','Cue',[[true,'English voice'],[false,'Instrumental click']])+check('each','Count before every loop')+
    '<p>Instrumental count-in uses the click channel. Offbeat phrases keep their pickup.</p><button class="wide plain" id="inspect">Review risha strokes</button>'
    const tune=step=>{
      player.tune(player.tuning+step)
      const value=library.tuning=player.tuning
      $('tuning').textContent=(value>0?'+':'')+value
      $('tuneDown').disabled=value<=-2
      $('tuneUp').disabled=value>=2
      if(step)save()
    }
    click('tuneDown',()=>tune(-1));click('tuneUp',()=>tune(1));tune(0)
    if(l.pattern)sampleSettings()
    $('inspect').hidden=l.mode==='listen'||l.category==='rhythm'
    for(const [key] of channels)click('mute-'+key,()=>toggleMute(key))
    click('inspect',()=>drawer('review',current()))
    for(const input of content.querySelectorAll('[data-setting]')){
      const key=input.dataset.setting
      if(input.type==='range'){
        paintSlide(input)
        input.oninput=()=>{
          input.nextElementSibling.value=input.value
          settings(key)[key]=+input.value
          paintSlide(input)
          updateMix()
          if(player.s===s&&player.channels)player.mix()
          save()
        }
      }
      input.onchange=()=>{
        settings(key)[key]=input.type==='checkbox'?input.checked:key==='spoken'?input.value==='true':typeof settings(key)[key]==='number'?Number(input.value):input.value
        if(channels.some(([k])=>k===key)){
          updateMix()
          if(player.s===s&&player.channels)player.mix()
        }else player.replan()
        save()
      }
    }
  }else if(name==='history'){
    content.replaceChildren()
    tickTime()
    calendar.show()
  }else if(name==='notes'){
    content.innerHTML=detail+'<textarea dir="auto" aria-label="Practice notes" maxlength="30000" placeholder="Add a reminder for this phase…"></textarea><p>Saved locally for this exercise and phase.</p>'
    const ta=content.querySelector('textarea')
    ta.value=s.notes
    ta.oninput=()=>{s.notes=ta.value;save()}
    ta.focus()
  }else if(name==='export'){
    content.innerHTML=detail+`<p>Standard MIDI · ${s.tempo} BPM · ${l.unmetered?'Free timing':l.meter.join('/')} · ${s.octave?'Octave below':'As written'}</p><p>Includes expanded repeats${l.events.some(a=>a.gate)?' and marked articulation':' at full note lengths'}. Rests and ties retain their written time. Half accidentals use pitch bend. Count-in and clicks are omitted.</p><button class="wide primary" id="phrase" ${!s.range?'disabled':''}>${icon('Download')}Selection · ${selected(l,s.range).length} notes</button><button class="wide plain" id="full">${book.kind==='composition'?'Entire piece':'Entire exercise'} · ${l.events.length} notes</button>`
    click('phrase',()=>exportMidi(s.range));click('full',()=>exportMidi(null))
  }else if(name==='review'){
    content.innerHTML=`<p>${escapeText(l.title)} · Written → sounding pitches</p><p>${l.suggestedStrokes?'The score has no printed risha. Arrows are practice suggestions. ':''}Changes apply across phases. A dot marks your edits. Reset restores the source or the pending state.</p>
      <label><input type="checkbox" id="all" ${all?'checked':''}>Apply to source and its repeats</label>`+
      l.bars.map(m=>`<div class="bar ${focus?.bar===m.number?'focus':''}" id="m${m.number}"><b>Bar ${m.number+(l.barOffset||0)} ${m.repeatOf?'· repeat of '+(m.repeatOf.split('.').at(-1)):''}</b>
       ${m.attacks.map(a=>`<div class="line"><button title="Bar ${a.displayBar} · attack ${a.slot} · beat ${a.beat}" data-pick="${a.index}">${a.displayBar}.${a.slot} · ${pitchLabel(a.written)} → ${pitchLabel(transposed(a.written,s.octave))}${db.edits[a.id]?' •':''}</button><div class="row">${['D','U',''].map((v,i)=>`<button ${a.rest||a.tie?'disabled':''} data-edit="${a.index}" data-value="${v}" title="${['Down','Up','Reset'][i]}" class="${v===stroke(a)?'on':''}">${icon(['ArrowDown','ArrowUp','RotateCcw'][i])}</button>`).join('')}</div></div>`).join('')}</div>`).join('')
    $('all').onchange=e=>all=e.target.checked
    for(const b of content.querySelectorAll('[data-edit]'))b.onclick=()=>{edit(l.events[b.dataset.edit],b.dataset.value,all);drawer('review')}
    for(const b of content.querySelectorAll('[data-pick]'))b.onclick=()=>{
      const n=+b.dataset.pick
      selection([n,n]);reader.follow(l.events[n]);close()
    }
  }else if(name==='help'){
    content.innerHTML=`<p>Click a note or drag along a phrase. Start in the space just above a staff or on an empty part of a printed bar for whole bars. In a repeat, point inside the staff to choose a beat. Drag onto the next system to continue. Turn the page and Shift-click the last note to extend a phrase across pages.</p>
     <p>Bar and Beat follow the score. Choose a pitch key to hear it, then clear the selection to hear the full sequence. Open Teaching notes for the source and performance details.</p>`+
     [['Play or stop','Enter'],['Play, pause or resume','Space'],['Stop and reset','Esc'],['Restart','R'],['Loop','L'],['Mute melody','M'],['Previous / next page','← / →'],['Shrink / extend a bar','Shift + ← / →'],['Tempo ±5','− / +'],['Original page','O'],['Clear selection','C'],['Toggle anchors','F8']].map(([label,key])=>`<div class="line">${label}<kbd>${key}</kbd></div>`).join('')+
     `<h3>Library</h3><p>Use the library menu to switch books and songs, add a PDF or relink a moved edition. Open a mapped item to practice. Songs open in Clean Score View. Press O to see the full original page and source credits, then press O again to return. Teaching notes identify sources and interpretation limits.</p><p>Drag a level slider or scroll over it. Double-click to reset. Select the channel name to mute or unmute it. The rhythm slider controls both click and darbuka. Teaching notes distinguish suggested strokes from printed directions.</p><button id="relink" class="wide plain">Add or relink PDF</button>`
    click('relink',()=>init('add'))
  }
  $('drawer').scrollTop=old
  if(name==='review'&&focus&&focus.bar>1)$('m'+focus.bar).scrollIntoView({block:'center'})
}

function bind(){
  click('exerciseTitle',()=>{if($('lessons').childElementCount===1&&l.mode==='listen')pickItem(l);else exerciseMenu($('lessons').hidden)})
  for(const event of ['pointerdown','focusin'])document.addEventListener(event,e=>{
    if(!$('lessons').hidden&&!e.target.closest('#exercisePicker'))exerciseMenu(false)
  })
  $('exercisePicker').onkeydown=e=>{
    if(e.key==='Escape'&&!$('lessons').hidden){
      e.stopPropagation()
      exerciseMenu(false)
      $('exerciseTitle').focus({preventScroll:true})
    }
  }
  reader.pick=(lesson,range)=>{
    close()
    if(lesson.mode==='listen'){activate(lesson,false,range).then(start);return}
    if(l!==lesson)activate(lesson,false,range)
    else selection(range)
  }
  reader.activate=lesson=>pickItem(lesson)
  reader.onHover=hit=>hover=hit
  click('original',()=>original(!reader.original))
  click('prev',()=>navigate(db.page-1))
  click('next',()=>navigate(db.page+1))
  $('page').onchange=e=>navigate(+e.target.value||db.page)
  $('zoom').onchange=e=>{reader.zoom(e.target.value);e.target.blur()}
  click('plus',()=>reader.zoomBy(1))
  click('minus',()=>reader.zoomBy(-1))
  click('carry',()=>phase(p.phase+1,true))
  click('play',play);click('restart',start);click('pause',pause)
  click('loop',toggleLoop)
  click('eye',()=>{s.arrow=!s.arrow;refresh()})
  click('clear',()=>selection(null))
  click('extend',()=>adjust(1,true));click('shrink',()=>adjust(-1,true))
  $('bpm').onchange=e=>tempo(+e.target.value)
  for(const [id,n] of Object.entries({slower:-5,less:-1,more:1,faster:5}))click(id,()=>tempo(s.tempo+n))
  $('speed').oninput=e=>{paintSlide(e.target);$('bpm').value=e.target.value}
  $('speed').onchange=e=>tempo(+e.target.value)
  $('speed').onpointerup=e=>e.target.blur()
  for(const b of document.querySelectorAll('[data-count]'))b.onclick=()=>count(+b.dataset.count)
  $('custom').onchange=e=>count(+e.target.value)
  for(const id of ['notes','history','help','settings','export'])click(id,()=>drawer(id))
  click('review',()=>drawer('review',current()))
  click('pending',()=>drawer('review',l.events.find(a=>!a.tie&&!a.rest&&!stroke(a))))
  click('close',close)
  click('collapse',()=>collapse(!db.collapsed))
  const dialog=$('resetDialog')
  click('resetHistory',()=>{
    if(busy||dialog.open)return
    dialog.showModal()
    $('cancelReset').focus()
  })
  click('cancelReset',()=>dialog.close())
  click('confirmReset',()=>{
    if(!dialog.open||busy)return
    stop()
    practiceClock.stop()
    clearTimeout(saveTimer)
    // The main process backs up the final measured snapshot before committing.
    if(!local.resetPractice(library)){
      dialog.close()
      toast('Could not back up and reset practice. Records kept.')
      return
    }
    clearPractice(library)
    changed=false
    dialog.close()
    refresh()
    calendar.show()
    flush()
    toast('Practice history reset. Local backup saved.')
  })
  click('finish',()=>{
    stop()
    const date=today()
    if(!db.days.includes(date))db.days.push(date)
    save();flush();updateDates();toast('Practice finished for today')
  })
  document.addEventListener('pointerdown',e=>{
    if(!e.target.closest('input,textarea,select'))document.activeElement?.blur()
  },true)
  document.addEventListener('click',e=>{
    if(e.detail>0&&e.target.closest('button,input[type=checkbox]'))e.target.closest('button,input[type=checkbox]').blur()
  })
  document.querySelectorAll('input[type=number]').forEach(i=>{
    i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();i.blur()}}
    i.onfocus=()=>i.select()
  })
  window.onkeydown=e=>{
    if($('resetDialog').open)return
    if(e.key==='Escape'&&(!$('libraryMenu').hidden||!$('colorMenu').hidden)){popups();return}
    if(busy)return
    if(e.defaultPrevented||e.isComposing||e.target.closest?.('input,textarea,select,[role="slider"],[contenteditable]')||e.altKey||e.metaKey)return
    if(e.target.closest?.('button')&&e.key==='Enter')return
    const k=e.key.toLowerCase()
    if(e.ctrlKey){
      if(['+','=','-'].includes(k))reader.zoomBy(k==='-'?-1:1)
      return
    }
    const arrow=n=>e.shiftKey?(guided()&&adjust(n,true)):navigate(db.page+n)
    const actions={...(reader.song||guided()?{o:()=>original(!reader.original)}:{}),arrowleft:()=>arrow(-1),arrowright:()=>arrow(1),escape:()=>{stop();close()},pageup:()=>navigate(db.page-1),pagedown:()=>navigate(db.page+1),
      ...(guided()?{enter:play,r:start,l:toggleLoop,m:()=>toggleMute('melody'),c:()=>selection(null),

      f8:()=>{reader.debug=!reader.debug;reader.draw()},
      '+':()=>tempo(s.tempo+5),'=':()=>tempo(s.tempo+5),'-':()=>tempo(s.tempo-5)}:{})}
    if(Object.hasOwn(actions,k)){
      e.preventDefault()
      if(!e.repeat||['arrowleft','arrowright','+','=','-'].includes(k))actions[k]()
    }
  }
}
let library,books=[],colorFrame
function color(name){
  if(name)library.theme.name=name
  const theme=library.theme
  $('swatch').style.background=theme.paper
  $('swatch').style.color=theme.ink
  $('paperColor').value=theme.paper
  $('inkColor').value=theme.ink
  applyColors(theme,reader)
  save()
}
function popups(id){
  for(const [b,popup] of [['library','libraryMenu'],['colors','colorMenu']]){
    const menu=$(popup),show=id===b&&menu.hidden
    menu.hidden=!show
    $(b).setAttribute('aria-expanded',show)
    if(show)menu.style.left=Math.max(8,Math.min($(b).getBoundingClientRect().left,innerWidth-menu.offsetWidth-14))+'px'
  }
}
function bookMenu(){
  $('reader').setAttribute('aria-label',book.title)
  $('bookName').textContent=book.title
  $('library').title=book.title
  $('library').classList.toggle('song',book.kind==='composition')
  $('volumeList').replaceChildren()
  $('songList').replaceChildren()
  for(const b of books){
    const item=document.createElement('button')
    item.textContent=b.title
    item.setAttribute('aria-pressed',book.id===b.id)
    item.onclick=()=>{popups();if(b.id!==book.id)init(b.id)}
    item.dataset.libraryId=b.id
    $(b.kind==='composition'?'songList':'volumeList').append(item)
  }
}
function updateMix(){
  if(!s)return
  for(const [key,name,symbol] of channels.slice(0,2)){
    const dial=$('dial-'+key),row=dial.parentElement,button=row.firstElementChild
    const label=key==='click'?'Click / Rhythm':name
    const muted=mixer.muted[key]
    row.classList.toggle('off',muted)
    button.title=(muted?'Unmute ':'Mute ')+label
    button.setAttribute('aria-pressed',!muted)
    button.setAttribute('aria-label',button.title)
    const visual=label+muted
    if(button.dataset.visual!==visual){
      button.dataset.visual=visual
      button.innerHTML=icon(muted?'VolumeX':symbol)+label
    }
    dial.value=mixer[key]
    paintSlide(dial)
    dial.setAttribute('aria-label',label+' volume')
    dial.setAttribute('aria-valuenow',mixer[key])
    dial.setAttribute('aria-valuetext',mixer[key]+'%'+(muted?' muted':''))
    dial.nextElementSibling.value=mixer[key]+'%'
  }
  $('modes').hidden=!l.pattern
  for(const button of $('modes').children){
    const active=button.dataset.mode===(s.mode||'click')
    button.classList.toggle('active',active)
    button.setAttribute('aria-pressed',active)
  }
}
function level(key,n){
  mixer[key]=number(n,0,100)
  updateMix()
  if(player.s===s&&player.channels)player.mix()
  save()
}
function bindPanelTheme(){
  const root=$('practicePanel')
  const follow=matchMedia('(prefers-color-scheme: dark)')
  const modes={light:'Sun',dark:'Moon',system:'Monitor'}
  const menu=$('panelThemes'),button=$('themeButton')
  const selected=()=>Object.hasOwn(modes,library.panelTheme)?library.panelTheme:'light'
  function apply(){
    const mode=selected()
    root.dataset.appearance=mode==='system'?(follow.matches?'dark':'light'):mode
    button.innerHTML=icon(modes[mode])
    button.title='Panel theme · '+mode[0].toUpperCase()+mode.slice(1)
    button.setAttribute('aria-label',button.title)
    for(const option of menu.children)option.setAttribute('aria-pressed',option.dataset.appearanceMode===mode)
  }
  function show(open){
    button.setAttribute('aria-expanded',open)
    menu.hidden=!open
    if(open)menu.querySelector('[aria-pressed="true"]').focus({preventScroll:true})
  }
  follow.addEventListener('change',()=>{if(selected()==='system')apply()})
  button.onclick=()=>show(menu.hidden)
  for(const option of menu.children)option.onclick=()=>{
    library.panelTheme=option.dataset.appearanceMode
    apply();show(false);save()
  }
  document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!e.target.closest('#appearance'))show(false)})
  document.addEventListener('focusin',e=>{if(!menu.hidden&&!e.target.closest('#appearance'))show(false)})
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!menu.hidden){
      e.stopPropagation()
      e.preventDefault()
      show(false)
      button.focus({preventScroll:true})
    }
  },true)
  apply()
}
function bindMixer(){
  for(const [key,label] of channels.slice(0,2)){
    const row=document.createElement('div')
    row.className='volume'
    row.innerHTML='<button data-channel="'+key+'"></button>'+
      '<input id="dial-'+key+'" type="range" min="0" max="100" step="1" title="Drag, scroll or double-click to reset">'+
      '<output for="dial-'+key+'"></output>'
    $('mutes').append(row)
    row.firstElementChild.onclick=()=>toggleMute(key)
    const dial=$('dial-'+key)
    dial.setAttribute('aria-label',label+' volume')
    dial.oninput=()=>level(key,dial.value)
    dial.addEventListener('wheel',e=>{
      e.preventDefault()
      level(key,mixer[key]-Math.sign(e.deltaY)*2)
    },{passive:false})
    dial.ondblclick=()=>level(key,defaultMixer()[key])
    // The readout also retains the previous vertical fine adjustment.
    const readout=row.lastElementChild
    readout.title='Drag vertically, scroll or double-click to reset'
    let last
    readout.onpointerdown=e=>{
      if(e.button!==0)return
      e.preventDefault()
      readout.setPointerCapture(e.pointerId)
      last={y:e.clientY,value:mixer[key]}
    }
    readout.onpointermove=e=>{if(last)level(key,last.value+(last.y-e.clientY)*.75)}
    readout.onpointerup=readout.onpointercancel=readout.onlostpointercapture=()=>last=null
    readout.addEventListener('wheel',e=>{
      e.preventDefault()
      level(key,mixer[key]-Math.sign(e.deltaY)*2)
    },{passive:false})
    readout.ondblclick=dial.ondblclick
    dial.onpointerup=()=>dial.blur()
    dial.onkeydown=e=>{
      const v={ArrowUp:mixer[key]+1,ArrowRight:mixer[key]+1,ArrowDown:mixer[key]-1,ArrowLeft:mixer[key]-1,Home:0,End:100}[e.key]
      if(v!==undefined){e.preventDefault();e.stopPropagation();level(key,v)}
    }
  }
}
function bindUpdate(){
  for(const b of ['library','colors'])click(b,()=>popups(b))
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.popup,#library,#colors'))popups()})
  click('addBook',()=>{popups();init('add')})
  click('resetColors',()=>color('original'))
  for(const btn of document.querySelectorAll('[data-theme]'))btn.onclick=()=>color(btn.dataset.theme)
  for(const key of ['paper','ink'])$(key+'Color').oninput=e=>{
    library.theme[key]=e.target.value
    cancelAnimationFrame(colorFrame)
    colorFrame=requestAnimationFrame(()=>color('custom'))
  }
  bindPanelTheme()
  bindMixer()
  for(const button of $('modes').children)button.onclick=()=>{
    s.mode=button.dataset.mode
    updateMix();muteButtons();save()
    if(player.s===s&&player.channels)player.mix()
  }
}
function sections(){
  const box=$('sections')
  box.hidden=!l?.sections
  $('piece').hidden=box.hidden
  if(box.hidden){box.replaceChildren();return}
  $('piece').innerHTML=escapeText(l.title)+'<small>'+(l.composer?escapeText(l.composer)+' · ':'')+l.tempo+' BPM</small>'
  const a=selected(l,s.range)
  box.innerHTML=l.sections.map((sec,i)=>{
    const on=a[0].bar>=sec.first&&a.at(-1).bar<=sec.last&&
      (i===l.sections.length-1?!l.sections.slice(0,-1).some(x=>a[0].bar>=x.first&&a.at(-1).bar<=x.last):true)
    return `<button class="${on?'active':''}" data-section="${i}" title="Bars ${sec.first}–${sec.last}">${escapeText(sec.title)}</button>`
  }).join('')
  Array.from(box.children).forEach((b,i)=>b.onclick=()=>{
    const sec=l.sections[i]
    selection(sec.first===1&&sec.last===l.fine?null:[l.bars[sec.first-1].attacks[0].index,l.bars[sec.last-1].attacks.at(-1).index])
    reader.follow(current())
  })
}
function sampleSettings(){
  const holder=document.createElement('section')
  holder.id='drumSamples'
  holder.innerHTML='<h3>Darbuka · Dom & Tak</h3><p>Synthesized locally or choose your own samples.</p>'+['dom','tak'].map(key=>`<div class="line"><b>${key==='dom'?'Dom':'Tak'}</b><span id="source-${key}">Built-in</span><button class="plain" id="load-${key}">Load WAV</button><button id="reset-${key}">Reset</button></div>`).join('')
  $('inspect').before(holder)
  for(const key of ['dom','tak']){
    const show=async()=>{const own=await local.sample(key,'load');holder.querySelector('#source-'+key).textContent=own?'Custom':'Built-in'}
    show()
    for(const action of ['load','reset'])click(action+'-'+key,async()=>{
      try{await player.replace(key,action==='reset');await show()}catch{toast('Could not load WAV. Choose a valid one-shot.')}
    })
  }
}
async function init(id){
 if(busy)return
 busy=true
 if(reader){stop();close();flush()}
 try{
  const payload=await local.open(id)
  if(!payload)return
  qa=payload.qa
  if(!payload.data){
    $('message').textContent='Your library is empty. Add a PDF to read it here, or give it to your coding agent with the Oud-Hack skill for interactive practice.'
    $('welcome').hidden=false
    $('library').onclick=()=>popups('library')
    $('addBook').onclick=()=>{popups();init('add')}
    if(qa)await local.check('result',{empty:qa==='empty'&&!payload.library.length&&!Object.keys(payload.progress).length&&!$('welcome').hidden})
    $('locate').hidden=false
    return
  }
  const pdf=await openPdf(payload.data)
  for(const [index,expected] of Object.entries(payload.book.pages)){
    const page=await pdf.getPage(+index+1)
    if(page.rotate!==expected.rotation||page.view.some((v,i)=>Math.abs(v-expected.box[i])>.01))throw Error('Different page geometry')
  }
  const first=!reader
  const previous=reader?.pdf
  book=payload.book
  books=payload.library
  library??={schema:2,books:{},theme:{name:'original',paper:'#fff6dc',ink:'#2b302e'},...payload.progress}
  if(first){
    player.mixer=mixer=migrateMixer(library)
    player.tune(library.tuning??0)
  }
  library.selected=book.id
  lessons=payload.maps.map(m=>compile(m,book.defaultTranspose))
  const existing=library.books[book.id]
  db=library.books[book.id]={id:lessons[0]?.id,parts:{},page:book.pdfPageIndex+1,zoom:'page',scroll:[0,0],edits:{},days:[],time:{},...existing}
  db.last??={}
  if(payload.firstItem){
    const first=lessons.filter(a=>a.events.length).sort((a,b)=>a.pageIndex-b.pageIndex)[0]
    if(first)Object.assign(db,{page:first.pageIndex+1,id:first.id,zoom:'page',collapsed:false,scroll:[0,0]})
  }
  for(const a of lessons){
    if(!a.events.length)continue
    db.parts[a.id]??={phase:0,phases:phaseNames(a).map(()=>({...newPhase(a.tempo,book.defaultTranspose),...(a.mode==='listen'||a.unmetered?{count:0}:{})}))}
    const part=db.parts[a.id]
    if(!part.phases[part.phase]||part.phase>=phaseNames(a).length)part.phase=0
    phaseNames(a).forEach((_,i)=>{part.phases[i]??=newPhase(a.tempo,book.defaultTranspose)})
    for(const v of part.phases){
      v.mode??='click'
      if(v.range&&v.range[1]>=a.events.length)v.range=null
    }
  }
  if(first){
    reader=new Reader(pdf,db,lessons,save)
    reader.after=()=>{
      if(l&&l.systems?.some(sys=>sys.pageIndex!==l.pageIndex)){
        const list=lessons.filter(a=>onPage(a,db.page-1))
        methodPanel({l,list,lessons,db,pick:pickItem,note:chooseNote,icon})
      }
      lastCue=null;playPending()
    }
    bind();bindUpdate();bindHistory()
  }else{
    ++reader.serial;reader.task?.cancel();reader.cache?.clear()
    Object.assign(reader,{pdf,db,maps:lessons,lessons:[],ready:false,page:null,source:null,drag:null,debug:false})
    $('total').textContent=$('page').max=pdf.numPages
  }
  reader.song=book.kind==='composition'?book:null
  original(false,false)
  reader.photos=book.photos
  bookMenu();color()
  collapse(!!db.collapsed)
  refresh()
  await reader.render()
  if(previous)await previous.loadingTask.destroy()
  document.body.classList.remove('opening')
  $('loading').hidden=true
  if(first){
    requestAnimationFrame(animate)
    setInterval(()=>{tickTime();updateDates();flush()},1000)
  }
  save();flush()
  busy=false
  playPending()
  if(first&&qa)await verify({qa,reader,db,lessons,player,active:()=>({s,p,l,db,book,lessons,library,mixer}),flush,turn:navigate,activate,phase,tempo,toggleLoop,selection,edit,original,start,stop,pause,drawer,close,exportMidi,refresh,open:init,level,color})
 }finally{busy=false}
}
click('locate',()=>init('add'))
init().catch(error)

