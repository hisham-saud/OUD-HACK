import test from 'node:test'
import assert from 'node:assert/strict'
import {parseMidi} from 'midi-file'
import {fixture} from './fixture.mjs'
import {validate} from '../tools/validate.mjs'
import {compile,hitTest,midi,sequence,extend,fixedDo,soundingMidi} from '../studio/music.js'
import {plan} from '../studio/audio.js'
import {PracticeClock,summary} from '../studio/history.js'
import library from '../studio/library.cjs'
import {scoreFrame} from '../studio/score-view.js'

const normalized=change=>{
  const {row}=fixture()
  const meta={sha256:row.entry.sha256,pages:Array.from({length:2},()=>({box:[0,0,420,520]}))}
  change?.(row.maps[0],row)
  return validate(row,meta).maps[0]
}
const lesson=change=>compile(normalized(change))
test('numeric book volumes, unnumbered books, then alphabetic songs',()=>{
  const sorted=library.orderedLibrary([{title:'Zulu',kind:'composition'},{title:'Tutor',volume:10},
    {title:'First',volume:2},{title:'Book V'},{title:'Zither'},{title:'Alto',kind:'composition'}])
  assert.deepEqual(sorted.map(b=>b.title),['First','Book V','Tutor','Zither','Alto','Zulu'])
})
test('independent page targets, partial loop, measure extension',()=>{
  const l=lesson()
  assert.equal(hitTest(l,75,194,0).a.index,0)
  assert.equal(hitTest(l,75,179,1).a.index,4)
  assert.deepEqual(hitTest(l,45,139,1).range,[4,5])
  assert.deepEqual(extend(l,[2,3],1,true),[2,5])
  const p=plan(l,{count:2,loop:true,range:[3,4]})
  assert.equal(p.at(1).a.index,4)
  assert.equal(p.at(2).a.index,3)
  assert.equal(p.at(2).lap,1)
  assert.deepEqual(p.between(-2,2).filter(e=>e.drum).map(e=>e.drum),['tak','dom'])
})
test('letter spelling, one-octave transposition, MIDI bends and reset',()=>{
  const l=lesson(m=>{m.measures[0].notes[0].pitch='E~4';m.measures[0].notes[1].pitch='F+4'})
  assert.equal(soundingMidi(l.events[0],-12),51.5)
  assert.equal(soundingMidi(l.events[1],-12),53.5)
  assert.ok(fixedDo('E~4').includes('نصف'))
  const track=parseMidi(midi(l,[0,1],100,-12)).tracks[0]
  assert.deepEqual(track.filter(e=>e.type==='pitchBend').map(e=>e.value),[-2048,0,2048,0])
})
test('ties, numbered alternatives and repeatedly articulated notes',()=>{
  const tied=lesson(m=>Object.assign(m.measures[0].notes[1],{pitch:'E4',tie:true,stroke:null}))
  assert.equal(sequence(tied)[0].hold,960)
  assert.equal(parseMidi(midi(tied,null,100,-12)).tracks[0].filter(e=>e.type==='noteOn').length,7)
  const visits=sequence(lesson(m=>{m.playOrder=[1,2,1,3,4];m.firstPassRest=[1]}))
  assert.equal(visits[0].written,'R')
  assert.equal(visits[4].written,'E4')
  const parts=sequence(lesson(m=>m.measures[0].notes[0].reiterate=120))
  assert.equal(parts.length,11)
  assert.deepEqual(parts.slice(0,4).map(e=>e.stroke),['D','U','D','U'])
})
test('timing, expressive defaults, articulation, pulse and pickups',()=>{
  const l=lesson(m=>{
    m.expressionMarks={rit:2,end:4,holds:['4.2']}
    m.measures[0].notes[0].articulation='short'
    m.performance={short:.5}
  })
  assert.equal(l.events[0].gate,.5)
  const p=plan(l,{count:0})
  assert.ok(p.length>8)
  assert.ok(Math.abs(p.at(p.length-.01).span-1.875)<1e-6)
  const eighth=lesson(m=>m.meter=[4,8])
  assert.equal(plan(eighth,{count:0}).between(0,2).filter(e=>e.click).length,4)
  const pickup=lesson(m=>{m.partial=[1];m.measures[0].beatOffset=240;m.measures[0].notes[0].duration=240})
  assert.equal(pickup.events[0].beat,1.5)
  assert.equal(plan(pickup,{count:2}).lead,1.5)
})
test('reject wrong hashes, missing music, wrong totals, out-of-page notes and bad returns',()=>{
  for(const change of [(_,r)=>r.entry.sha256='0'.repeat(64),m=>m.measures[1].notes=[],
    m=>m.measures[0].notes[0].duration=240,m=>m.measures[2].notes[0].x=900,
    m=>m.playOrder=[1,5],m=>m.id='../file',m=>m.measures[0].notes[0].pitch='?'])
    assert.throws(()=>lesson(change))
})
test('midnight split, practice reset and stale snapshot guard',()=>{
  const history={sessions:[]},settings={complete:true,notes:'keep'},db={time:{},days:['2026-01-01'],parts:{a:{phases:[settings]}}}
  const clock=new PracticeClock(history,()=>new Date(2026,0,2,0,0,1).getTime())
  clock.start({book:{id:'book'},lesson:lesson(),phase:0,db,settings},()=>2)
  clock.stop()
  assert.equal(history.sessions.length,2)
  assert.equal(summary(history,'2026-01-02').total,2000)
  const state={books:{book:db},history},old=structuredClone(state)
  library.clearPractice(state)
  assert.equal(library.currentSnapshot(old,state),false)
  assert.equal(settings.notes,'keep')
  assert.equal(settings.complete,false)
  assert.deepEqual(history.sessions,[])
})
test('retain titles and directions and trim a separated credit',()=>{
  const data=new Uint8ClampedArray(400*500*4).fill(255)
  for(const y of [50,100,150,480])for(let x=70;x<250;x++)data.fill(0,(y*400+x)*4,(y*400+x)*4+3)
  const text=['A title','Allegro','Music','Copyright'].map((str,i)=>({str,height:10,transform:[1,0,0,10,70,500-[54,104,154,484][i]]}))
  const frame=scoreFrame({pixels:{data,width:400,height:500},scale:1,box:[0,0,400,500],maps:[normalized()],text,titles:['A title']})
  assert.ok(frame[1]<50&&frame[3]>=213&&frame[3]<480)
})

