import {streak,today} from './music.js'

const positiveMs=seconds=>Number.isFinite(seconds)&&seconds>0?Math.round(seconds*1000):0
const sum=records=>records.reduce((s,r)=>s+r.ms,0)
const asDate=key=>new Date(key+'T12:00:00')
const itemName=({number,title})=>number!=null&&number!==''?'Exercise '+number+' · '+title:title

export function elapsed(ms){
  if(ms===0)return '00:00'
  if(ms>0&&ms<1000)return '<1s'
  const s=Math.floor(ms/1000),pad=n=>String(n).padStart(2,'0')
  return (s>=3600?Math.floor(s/3600)+':'+pad(Math.floor(s/60)%60):Math.floor(s/60))+':'+pad(s%60)
}

// Original profiles have independent totals by day and by phase. Only join them
// when the two totals agree and at least one dimension has a single value.
// Snapshot once. Later sessions also update the old counters for compatibility.
export function historyFor(library){
  if(library.history)return library.history
  const sessions=[]
  for(const [book,db] of Object.entries(library.books)){
    const dates=Object.entries(db.time||{}).map(([date,s])=>({date,ms:positiveMs(s)})).filter(x=>x.ms)
    const items=Object.entries(db.parts||{}).map(([item,p])=>({
      item,ms:positiveMs(p.phases.reduce((total,v)=>total+(v.seconds||0),0))
    })).filter(x=>x.ms)
    const difference=sum(items)-sum(dates)
    const agree=Math.abs(difference)<=(items.length+dates.length)/2
    if(agree&&dates.length===1&&items.length){
      // Resolve milliseconds of rounding on the longest entry.
      items.sort((a,b)=>b.ms-a.ms)[0].ms-=difference
      for(const item of items)sessions.push({book,legacy:true,date:dates[0].date,...item})
    }else{
      for(const date of dates)sessions.push({book,legacy:true,item:agree&&items.length===1?items[0].item:null,...date})
      if(!agree&&difference>0)sessions.push({book,legacy:true,date:null,item:null,ms:difference})
    }
  }
  return library.history={version:1,sessions}
}

export function summary(history,date){
  const grouped=new Map(),days=new Map()
  let total=0,undated=0
  for(const r of history.sessions){
    if(!(r.ms>0))continue
    total+=r.ms
    if(!r.date){undated+=r.ms;continue}
    days.set(r.date,(days.get(r.date)||0)+r.ms)
    if(r.date!==date)continue
    const key=JSON.stringify([r.book,r.item])
    let row=grouped.get(key)
    if(!row){
      row={book:r.book,item:r.item,title:r.title,number:r.number,page:r.page,ms:0}
      grouped.set(key,row)
    }
    row.ms+=r.ms
  }
  return {total,undated,days,rows:[...grouped.values()].sort((a,b)=>b.ms-a.ms)}
}

// Local midnight is a civil boundary (a day need not be exactly 24 hours).
function split(start,end,append){
  while(start<end){
    const day=new Date(start)
    const stop=Math.min(end,new Date(day.getFullYear(),day.getMonth(),day.getDate()+1).getTime())
    append(today(day),start,stop-start)
    start=stop
  }
}

// A run starts after audio loading succeeds. Use the same monotonic playhead
// used by the transport, including negative count-in beats and all loop laps.
// Wall time only labels the samples. No open session survives a restart.
export class PracticeClock {
  constructor(history,now=Date.now){
    this.history=history
    this.now=now
  }
  start({book,db,lesson,phase,settings},position){
    this.stop()
    const {id,title,number,pageIndex}=lesson
    this.run={db,settings,position,seen:0,meta:{book:book.id,item:id,title,number,page:pageIndex+1,phase}}
  }
  sample(){
    const run=this.run
    if(!run)return false
    const position=positiveMs(run.position())
    if(position<=run.seen)return false
    const delta=position-run.seen
    run.seen=position
    const wall=this.now()
    if(run.end==null||Math.abs(wall-run.end-delta)>1000)run.end=wall-delta
    split(run.end,run.end+delta,(date,start,ms)=>{
      if(run.row?.date!==date){
        run.row={...run.meta,date,start,ms:0}
        this.history.sessions.push(run.row)
      }
      run.row.ms+=ms
      run.db.time[date]=(run.db.time[date]||0)+ms/1000
    })
    run.end+=delta
    run.settings.seconds=(run.settings.seconds||0)+delta/1000
    return true
  }
  stop(){
    const changed=this.sample()
    this.run=null
    return changed
  }
}

export function attachClock({player,clock,context,commit}){
  player.onRun=()=>{
    const {initial,plan,sec,s}=player
    const limit=s.loop?Infinity:plan.length
    clock.start(context(),()=>Math.max(0,Math.min(limit,player.beat())-initial)*sec)
  }
  player.onHalt=()=>{
    const active=!!clock.run
    clock.stop()
    if(active)commit()
  }
}

const $=id=>document.getElementById(id)
const set=(el,value)=>{if(el.textContent!==value)el.textContent=value}
const plural=n=>n+(n===1?' day':' days')

export function createCalendar({library,getBooks,visit,icon}){
  const history=historyFor(library)
  let selectedDate=today(),todayKey=selectedDate,monthKey,rowIds
  function select(key){
    selectedDate=key
    paint()
  }
  $('historyDate').onchange=e=>select(e.target.value||today())
  $('jumpToday').onclick=()=>select(today())
  for(const [id,amount] of [['earlierMonth',-1],['laterMonth',1]]){
    $(id).onclick=()=>{
      const date=asDate(selectedDate)
      date.setDate(1)
      date.setMonth(date.getMonth()+amount)
      select(today(date))
    }
  }
  function calendar(days,finished){
    const first=asDate(selectedDate)
    first.setDate(1)
    const month=today(first)
    if(monthKey!==month){
      monthKey=month
      set($('month'),first.toLocaleDateString('en',{month:'long',year:'numeric'}))
      const children=[],offset=first.getDay()
      const d=new Date(first)
      while(d.getMonth()===first.getMonth()){
        const b=document.createElement('button'),key=today(d)
        if(!children.length)b.style.gridColumnStart=String(1+offset)
        b.textContent=d.getDate()
        b.dataset.date=key
        b.onclick=()=>select(key)
        children.push(b)
        d.setDate(d.getDate()+1)
      }
      $('calendarDays').replaceChildren(...children)
    }
    for(const b of $('calendarDays').children){
      const key=b.dataset.date
      b.classList.toggle('done',finished.has(key))
      b.classList.toggle('timed',days.has(key))
      b.setAttribute('aria-pressed',String(key===selectedDate))
      b.title=key+' · '+elapsed(days.get(key)||0)+(finished.has(key)?' · Finished':'')
      b.setAttribute('aria-label',b.title)
    }
  }
  function list(rows){
    const books=getBooks()
    const ids=JSON.stringify(rows.map(r=>[r.book,r.item]))
    const box=$('historyRows')
    if(rowIds!==ids){
      rowIds=ids
      box.replaceChildren()
      if(!rows.length){
        const p=document.createElement('p')
        p.textContent='No recorded practice for this date.'
        box.append(p)
      }
      for(const row of rows){
        const book=books.find(b=>b.id===row.book)
        const lesson=book?.items?.find(l=>l.id===row.item)
        const label=lesson??row
        const page=lesson?lesson.pageIndex+1:row.page
        const active=!!(row.item&&book&&(!book.items||lesson))
        const el=document.createElement(active?'button':'div')
        const text=document.createElement('div'),name=document.createElement('b'),context=document.createElement('span')
        name.textContent=label.title?itemName(label):'Legacy time · Item unknown'
        context.textContent=(book?.title||'Book '+row.book.toUpperCase())+(page?' · PDF p. '+page:'')+
          (row.item&&!active?' · Unavailable':'')
        text.append(name,context)
        el.append(text,document.createElement('strong'))
        el.className='historyRow'
        if(active){
          el.dataset.book=row.book
          el.dataset.item=row.item
          el.onclick=()=>visit(row.book,row.item)
        }
        box.append(el)
      }
    }
    rows.forEach((r,i)=>set(box.children[i].lastElementChild,elapsed(r.ms)))
  }
  function paint(){
    const now=today()
    if(todayKey!==now&&selectedDate===todayKey)selectedDate=now
    todayKey=now
    const finished=new Set(Object.values(library.books).flatMap(b=>b.days||[]))
    const {current,best,done}=streak([...finished],now)
    const {days,total,undated,rows}=summary(history,selectedDate)
    const time=elapsed(days.get(now)||0),all=elapsed(total)
    set($('today'),time)
    set($('totalPractice'),all)
    set($('streak'),plural(current))
    $('history').title='Practice history · Best streak '+plural(best)
    $('history').setAttribute('aria-label','Practice history. Today '+time+', total practice '+all+', streak '+plural(current))
    if($('finish').disabled!==done||!$('finish').textContent){
      $('finish').innerHTML=icon(done?'CircleCheck':'Check')+(done?'Finished today':'Finish today')
      $('finish').disabled=done
    }
    if($('historyContent').hidden||$('drawer').hidden)return
    set($('streakSummary'),plural(current)+' in a row\nBest '+plural(best))
    if($('historyDate').value!==selectedDate&&document.activeElement!==$('historyDate'))$('historyDate').value=selectedDate
    set($('dayTotal'),elapsed(days.get(selectedDate)||0))
    $('undated').hidden=!undated
    if(undated)set($('undated'),'Total Practice includes '+elapsed(undated)+' of legacy time with no recorded date.')
    calendar(days,finished)
    list(rows)
  }
  return {paint,show(){rowIds=null;select(today())}}
}
