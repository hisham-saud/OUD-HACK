import {PPQ,sequence,soundingMidi} from './music.js'

// Per-voice makeup gain after the original click envelope. The darbuka
// shares the rhythm slider but never passes through this stage.
export const clickGain={Electronic:4,Woodblock:6.2,Snare:5,Tom:4.2,Mechanical:8.5}

// Coordinates are quarter beats relative to the first selected attack.
// An offbeat start leaves the corresponding fraction of a beat after pre-count.
// Integrate seconds per written beat. The timeline remains in units of
// base-tempo beats, shared by the scheduler, playhead and practice clock.
function phrasing(lesson,items){
  const marks=lesson.expressionMarks
  if(!marks)return x=>x
  const {tempoRatio,holdRatio}=lesson.performance
  const start=marks.rit?lesson.bars[marks.rit-1].onset/PPQ:0
  const last=lesson.bars.at(-1)
  const finish=(lesson.bars[(marks.end??marks.fermata)-1]?.onset??last.onset+last.span)/PPQ
  const rates=[]
  for(const b of lesson.bars)rates[b.number]=marks.tempi?.[b.number]??rates[b.number-1]??1
  const times=[0]
  for(const a of items){
    const at=a.onset/PPQ,span=a.duration/PPQ
    // Integrate in 1/96 beat steps, sampling a smoothstep tempo curve.
    const count=Math.round(span*96)
    const written=lesson.bars[a.bar-1].onset/PPQ+a.beat-1
    for(let j=0;j<count;j++){
      const x=Math.max(0,Math.min(1,(written+(j+.5)/96-start)/(finish-start)))
      const rate=rates[a.bar]*(marks.rit?1+(tempoRatio-1)*x*x*(3-2*x):1)
      const held=a.bar===marks.fermata||marks.holds?.includes(a.bar+'.'+a.slot)
      times[Math.round(at*96)+j+1]=(times[Math.round(at*96)+j]??at)+(held?holdRatio:1)/(96*rate)
    }
  }
  return x=>times[Math.round(x*96)]??x
}
export function plan(lesson,s){
  const items=sequence(lesson,s.range)
  const start=items[0].onset,end=items.at(-1).onset+items.at(-1).duration
  const warp=phrasing(lesson,items)
  const time=t=>warp(t/PPQ)-warp(start/PPQ)
  const length=time(end)
  // A notated pickup begins at its written beat, independent of absolute ticks.
  const hasPickup=lesson.measures.some(m=>m.beatOffset)
  const pickup=hasPickup?(items[0].beat-1)%1:(start%PPQ)/PPQ
  const lead=s.count?s.count+pickup-(hasPickup&&pickup?1:0):0
  const {loop,each}=s
  const stride=length+(each?lead:0)
  const music=items.map(a=>({t:time(a.onset),a,span:time(a.onset+a.duration)-time(a.onset),
    sustain:time(a.onset+(a.hold||a.duration))-time(a.onset)}))
  const pulse=PPQ*4/lesson.meter[1]
  const inc=s.subdivide?pulse/2:pulse
  // Local bar time survives an anacrusis, a return and a mid-bar loop.
  for(const a of items){
    if(lesson.unmetered||lesson.freeBars?.includes(a.bar))continue
    const local=Math.round((a.beat-1)*PPQ)
    const base=a.onset-local
    for(let i=Math.ceil(local/inc)*inc;i<local+a.duration;i+=inc)
      music.push({t:time(base+i),click:true,accent:!i&&lesson.bars[a.bar-1].span===lesson.barTicks,sub:i%pulse!==0})
    for(const [tick,drum] of lesson.pattern?.beats??[])
      if(tick>=local&&tick<local+a.duration)music.push({t:time(base+tick),drum})
  }
  music.sort((a,b)=>a.t-b.t)
  const count=Array.from({length:s.count},(_,i)=>({t:i-lead,count:i+1,accent:i===0}))
  function at(t){
    if(t< -lead || (!loop&&t>=length))return {}
    const lap=loop?Math.max(0,Math.floor((t+stride-length)/stride+1e-9)):0
    const beat=t-lap*stride
    if(beat< -1e-8)return {lap,count:Math.min(s.count,Math.floor(beat+lead)+1)}
    const event=music.findLast(e=>e.a&&e.t<=beat+1e-8)
    return event?{lap,a:event.a,part:(beat-event.t)/event.span,span:event.span,sustain:event.sustain,t:event.t}:{}
  }
  // Half-open windows prevent attacks at a scheduling boundary appearing twice.
  function between(from,to){
    const list=[]
    const min=Math.max(0,Math.floor(from/stride))
    const max=loop?Math.floor((to+lead)/stride):0
    for(let lap=min;lap<=max;lap++){
      const append=e=>{
        const t=e.t+lap*stride
        if(t>=from&&t<to)list.push({...e,t,lap})
      }
      if(!lap||each)count.forEach(append)
      music.forEach(append)
    }
    return list
  }
  return {at,between,length,stride,lead,items}
}
export class Player {
  tuning=0
  tune(value){
    this.tuning=Math.max(-2,Math.min(2,Math.round(value)||0))
    for(const src of this.nodes){
      if(!src.pitched)continue
      const t=this.ctx.currentTime
      src.detune.cancelAndHoldAtTime(t)
      src.detune.linearRampToValueAtTime(this.tuning*100,t+.012)
    }
  }
  state='idle'
  buffers=new Map()
  voices=[]
  samples={}
  custom={}
  nodes=new Set()
  async prepare(){
    if(!this.ctx){
      const c=this.ctx=new AudioContext({latencyHint:'interactive'})
      c.addEventListener('statechange',()=>{
        if(c.state!=='running'&&this.state==='running')this.stop()
      })
      this.channels={}
      for(const key of ['melody','click','voice','pulse','drum'])this.channels[key]=c.createGain()
      const {melody,click,voice,pulse,drum}=this.channels
      // Keep the percussion and metronome paths independent through the
      // last summing stage. Both use the single click level and mute.
      this.metronome=c.createGain()
      pulse.connect(this.metronome)
      drum.connect(click)
      this.loaded=Promise.all([this.connectOutput(c,melody,voice,click),...['dom','tak'].map(async key=>{
        const own=await window.local.sample(key,'load')
        await this.decode(key,own)
      }),window.local.voice().then(async bytes=>{
        try{this.voices=await Promise.all(bytes.map(b=>c.decodeAudioData(new Uint8Array(b).buffer)))}
        catch{this.voices=[]}
      })])
    }
    await Promise.all([this.loaded,this.ctx.resume()])
  }
  async connectOutput(c,melody,voice,drums){
    await c.audioWorklet.addModule('./peak-guard.js')
    this.output=new AudioWorkletNode(c,'peak-guard',{numberOfInputs:2,numberOfOutputs:1,outputChannelCount:[2]})
    this.preview=(c.renderQuantumSize||128)/c.sampleRate
    for(const bus of [melody,voice,drums])bus.connect(this.output,0,0)
    this.metronome.connect(this.output,0,1)
    this.output.connect(c.destination)
  }
  async decode(key,own){
    const low=key==='dom'
    const buffer=own?await this.ctx.decodeAudioData(new Uint8Array(own).buffer):
      this.sound('skin-'+key,low?.65:.29,t=>{
        const cycle=2*Math.PI*t,noise=Math.random()-.5
        const tone=Math.sin(cycle*(low?126:445)+3*(1-Math.exp(-90*t)))
        const edge=Math.sin(cycle*(low?235:960))+.6*Math.sin(cycle*(low?310:1440))
        return .58*tone*Math.exp(-t*(low?10:34))+.19*edge*Math.exp(-32*t)+
          (low?.34:.84)*noise*Math.exp(-t*(low?138:68))
      })
    if(buffer.duration<.025)throw Error('WAV is too short.')
    this.samples[key]=buffer
    this.custom[key]=!!own
  }
  async replace(key,reset=false){
    await this.prepare()
    const bytes=reset?null:await window.local.sample(key,'choose')
    if(!bytes&&!reset)return
    await this.decode(key,bytes)
    await window.local.sample(key,reset?'reset':'apply')
  }
  mix(){
    const mode=this.lesson?.pattern?this.s.mode||'click':'click'
    const now=this.ctx.currentTime
    const ramp=(channel,value)=>{
      channel.gain.cancelAndHoldAtTime(now)
      channel.gain.linearRampToValueAtTime(value,now+.007)
    }
    for(const key of ['melody','click','voice']){
      const value=this.mixer.muted[key]?0:this.mixer[key]/100
      ramp(this.channels[key],value)
      if(key==='click')ramp(this.metronome,value)
    }
    ramp(this.channels.pulse,Number(mode!=='iqa'))
    ramp(this.channels.drum,Number(mode!=='click'))
  }
  // A paired-course plucked string. Modal decay is faster for upper partials.
  sound(key,seconds,sample){
    if(!this.buffers.has(key)){
      const rate=this.ctx.sampleRate
      const buffer=this.ctx.createBuffer(1,Math.ceil(seconds*rate),rate)
      const data=buffer.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=sample(i/rate)
      this.buffers.set(key,buffer)
    }
    return this.buffers.get(key)
  }
  pluck(note){
    const w=2*Math.PI*440*2**((note-69)/12)
    return this.sound('p'+note,3.1,t=>{
      const v=w*t
      let out=0
      for(let k=1;k<=9;k++){
        const p=k*v
        out+=Math.sin(k*.65)*Math.exp(-t*(1.75+k*.8))*(Math.sin(p)+.6*Math.sin(p*1.0009))/k
      }
      return .4*(1-Math.exp(-t*850))*(out+.22*Math.exp(-t*190)*(Math.random()-.5))
    })
  }
  tick(type){
    return this.sound(type,1,t=>{
      const v=2*Math.PI*t,noise=Math.random()-.5
      switch(type){
        case 'Electronic':return .48*Math.sin(v*1210)
        case 'Woodblock':return .38*Math.sin(v*805)+.22*Math.sin(v*1425)
        case 'Snare':return .87*noise+.24*Math.sin(v*190)
        case 'Tom':return .72*Math.sin(v*146+6*(1-Math.exp(-50*t)))
        default:return .7*noise*Math.exp(-110*t)+.35*Math.sin(v*2520)*Math.exp(-38*t)
      }
    })
  }
  playBuffer(buffer,channel,time,duration,rate=1,volume=1,percussion=false,offset=0,pitched=false){
    const c=this.ctx,src=c.createBufferSource(),env=c.createGain()
    src.buffer=buffer
    if(pitched){src.pitched=true;src.detune.value=this.tuning*100}
    src.playbackRate.value=rate
    // The guard releases this block exactly at the original onset.
    time-=this.preview
    src.connect(env)
    if(percussion){
      const makeup=c.createGain()
      makeup.gain.value=clickGain[this.mixer.timbre]
      env.connect(makeup).connect(channel==='click'?this.metronome:this.channels.pulse)
    }else env.connect(this.channels[channel])
    env.gain.setValueAtTime(0,time)
    env.gain.linearRampToValueAtTime(volume,time+.0015)
    if(percussion)env.gain.exponentialRampToValueAtTime(.0001,time+duration)
    else{
      env.gain.setValueAtTime(volume,time+Math.max(.002,duration-.022))
      env.gain.linearRampToValueAtTime(0,time+duration)
    }
    this.nodes.add(src)
    src.onended=()=>{this.nodes.delete(src);src.disconnect();env.disconnect()}
    src.start(time,offset)
    src.stop(time+duration+.001)
  }
  schedule(e,time,offset=0){
    const s=this.s,sec=this.sec
    if(e.a){
      const a=e.a
      if(a.rest||a.tie&&!a.hold||this.lesson?.drumStudy&&s.mode!=='click')return
      // Relative to the standard 86% pluck, retain the user's length control.
      const gate=a.gate?Math.min(1,a.gate*s.articulation/86):s.articulation/100
      const dur=(e.sustain??(a.hold||a.duration)/PPQ)*sec*gate-offset
      if(dur>.006){
        const buffer=a.pulse?this.tick('Woodblock'):a.percussion?this.samples[a.written.toLowerCase()]:this.pluck(soundingMidi(a,s.octave))
        this.playBuffer(buffer,'melody',time,a.pulse?Math.min(.06,dur):dur,1,a.velocity/88,false,offset,!a.pulse&&!a.percussion)
      }
    }else if(e.drum){
      const b=this.samples[e.drum]
      this.playBuffer(b,'drum',time,Math.min(b.duration,sec*1.8),1,e.drum==='dom'?.87:1.18)
    }else if(e.count&&s.spoken&&this.voices[e.count-1]){
      const b=this.voices[e.count-1]
      this.playBuffer(b,'voice',time,sec*.98,Math.max(1,b.duration/(sec*.95)))
    }else{
      const accent=s.accent&&e.accent
      this.playBuffer(this.tick(this.mixer.timbre),e.count?'click':'pulse',time,Math.min(s.decay/1000,sec*.9),accent?1.38:e.sub?.84:1,e.sub?.34:accent?1:.72,true)
    }
    this.onSchedule?.(e,time,offset)
  }
  heardTime(){
    const c=this.ctx,ts=c.getOutputTimestamp?.()
    if(ts?.performanceTime&&ts.contextTime>0)return Math.min(c.currentTime,ts.contextTime+(performance.now()-ts.performanceTime)/1000)
    return c.currentTime-(c.baseLatency||0)-(c.outputLatency||0)
  }
  beat(){return this.state==='running'?(this.heardTime()-this.origin)/this.sec:this.frozen}
  location(){
    const beat=this.beat()
    if(this.state==='running'&&beat<this.initial)return {}
    return this.plan.at(beat)
  }
  pump=()=>{
    const now=this.ctx.currentTime
    const until=(now+.16-this.origin)/this.sec
    for(const e of this.plan.between(this.next,until)){
      const t=this.origin+e.t*this.sec
      if(t>=now-.018)this.schedule(e,Math.max(now,t))
    }
    this.next=Math.max(this.next,until)
    if(!this.s.loop&&this.beat()>=this.plan.length)this.stop()
  }
  run(pos,delay=.046){
    this.clear()
    this.mix()
    this.state='running'
    this.sec=60/this.s.tempo
    this.initial=this.next=pos
    this.origin=this.ctx.currentTime+delay-pos*this.sec
    const {a,part,span,sustain}=this.plan.at(pos)
    if(a&&part>1e-7)this.schedule({a,sustain},this.ctx.currentTime+delay,part*span*this.sec)
    this.pump()
    if(this.state==='running'){
      this.onRun?.()
      this.timer=setInterval(()=>{
        try{this.pump()}catch(error){this.stop();throw error}
      },22)
    }
  }
  async start(lesson,s){
    this.stop()
    this.state='loading'
    const token=this.token
    this.lesson=lesson
    this.s=s
    await this.prepare()
    if(this.token!==token)return
    if(this.ctx.state!=='running')throw Error('Audio is unavailable')
    this.plan=plan(lesson,s)
    for(const n of new Set(this.plan.items.map(a=>soundingMidi(a,s.octave)).filter(Number.isFinite)))this.pluck(n)
    this.tick(this.mixer.timbre)
    if(this.pauseOnLoad){
      this.frozen=-this.plan.lead
      this.state='paused'
    }else this.run(-this.plan.lead)
  }
  replan(){
    if(!['running','paused'].includes(this.state))return
    const old=this.plan
    const beat=this.state==='paused'?this.frozen:Math.max(this.initial,(this.ctx.currentTime-this.origin)/this.sec)
    const location=old.at(beat)
    this.plan=plan(this.lesson,this.s)
    const relative=beat-(location.lap??0)*old.stride
    const pos=Math.max(relative,-this.plan.lead)
    if(this.state==='paused')this.frozen=pos
    else this.run(pos,.006)
  }
  pause(){
    if(this.state==='loading')this.pauseOnLoad=!this.pauseOnLoad
    else if(this.state==='running'){
      this.frozen=Math.max(this.initial,this.beat())
      this.clear()
      this.state='paused'
    }else if(this.state==='paused')this.run(this.frozen)
  }
  clear(){
    clearInterval(this.timer)
    if(this.state==='running')this.onHalt?.()
    for(const src of this.nodes){src.stop();src.disconnect()}
    this.nodes.clear()
  }
  stop(){
    this.pauseOnLoad=false
    this.token=(this.token||0)+1
    this.clear()
    this.frozen=0
    this.state='idle'
  }
}

