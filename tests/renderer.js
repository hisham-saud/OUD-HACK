// Invoked only when the main process has verified the disposable profile marker.
const $=id=>document.getElementById(id)
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const check=(ok,label)=>{if(!ok)throw Error(label)}
async function until(f,label){
  const end=Date.now()+18000
  while(!f()){check(Date.now()<end,label);await wait(18)}
}
export async function verify({qa,reader,player,active,open,turn,selection,original,drawer,close,exportMidi,phase,tempo,level,color,flush,start,stop,toggleLoop}){
  const report={ok:true}
  await until(()=>reader.ready,'page load')
  check($('songList').childElementCount===1&&$('volumeList').childElementCount===1,'sections')
  const {library}=active()
  if(qa==='practice'){
    check(active().book.kind==='book'&&!reader.frame&&active().lessons.length===3,'book view')
    check(!library.history.sessions.length,'empty history')
    await open('test-song')
    await until(()=>reader.ready,'song')
    check(reader.frame&&reader.frame[3]<500&&reader.frame[1]<88,'clean frame')
    await original(true)
    await until(()=>reader.ready&&!reader.frame,'original page')
    await original(false)
    await reader.zoom('150')
    await until(()=>reader.ready,'zoom')
    const {l,s}=active()
    const locate=(x,y)=>{
      const box=$('surface').getBoundingClientRect()
      const [u,v]=reader.view.convertToViewportPoint(x,520-y)
      return reader.lookup(box.left+u*box.width/reader.view.width,box.top+v*box.height/reader.view.height)
    }
    check(locate(75,194)?.note&&locate(55,143)?.range.join()==='0,1','note and bar')
    selection([2,2])
    await turn(2)
    check(locate(75,179)?.a.index===4,'repeated geometry')
    const xy=reader.view.convertToViewportPoint(165,520-184)
    const box=$('surface').getBoundingClientRect()
    $('surface').dispatchEvent(new PointerEvent('pointerdown',{shiftKey:true,clientX:box.left+xy[0],clientY:box.top+xy[1]}))
    check(s.range.join()==='2,5','cross-page selection')
    await reader.zoom('page')
    await turn(1)
    phase(1);phase(2);phase(0)
    check(s.range.join()==='2,5'&&$('phases').childElementCount===3,'phases')
    const scheduled=[]
    player.onSchedule=e=>scheduled.push(e)
    tempo(156)
    toggleLoop()
    document.querySelector('[data-count="2"]').click()
    document.querySelector('[data-mode="both"]').click()
    drawer('settings');$('tuneUp').click();close()
    start()
    await until(()=>player.state==='running'&&$('risha').dataset.stroke&&$('cursor').childElementCount,'audio or risha')
    await until(()=>reader.ready&&reader.page.pageNumber===2&&$('cursor').childElementCount,'cursor on next page')
    await local.check('capture','practice')
    await until(()=>reader.ready&&reader.page.pageNumber===1&&player.location().lap>=1,'loop return')
    check(scheduled.some(e=>e.count)&&scheduled.some(e=>e.drum)&&scheduled.some(e=>e.click)&&scheduled.some(e=>e.a),'rhythm schedule')
    check(player.ctx.state==='running'&&player.nodes.size&&player.tuning===1,'output')
    report.voiceBuffers=player.voices.length
    report.loops=player.location().lap
    stop()
    check(s.seconds>1&&library.history.sessions.length,'time saved')
    await exportMidi(null)
    level('melody',57)
    color('charcoal')
    s.notes='Temporary test';s.complete=true
    $('finish').click()
    flush()
    report.seconds=s.seconds
    check(l.events.length===8,'song length')
  }else{
    const {book,s,db,mixer}=active()
    check(book.kind==='composition'&&mixer.melody===57&&library.theme.name==='charcoal'&&player.tuning===1&&s.tempo===156,'settings persisted')
    check(s.notes==='Temporary test','notes')
    if(qa==='restart'){
      check(s.complete&&s.seconds>1&&db.days.length&&library.history.sessions.length,'history persisted')
      drawer('history');$('resetHistory').click();$('cancelReset').click()
      check(s.complete&&library.history.sessions.length,'cancel')
      close();start()
      await until(()=>player.state==='running','resume')
      drawer('history');$('resetHistory').click();$('confirmReset').click()
      await wait(1400)
      check(player.state==='idle','playback stop')
    }
    check(!s.complete&&!s.seconds&&!db.days.length&&!library.history.sessions.length&&$('totalPractice').textContent==='00:00','cleared')
    flush()
  }
  await local.check('result',report)
}
