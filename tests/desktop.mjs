import {mkdtempSync,writeFileSync,readFileSync,readdirSync} from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {parseMidi} from 'midi-file'
import {fixture} from './fixture.mjs'

const home=mkdtempSync(path.join(os.tmpdir(),'oud-test-'))
console.log('Disposable profile',home)
const file=name=>path.join(home,name)
const json=name=>JSON.parse(readFileSync(file(name),'utf8'))
writeFileSync(file('.disposable'),'')
function run(bin,...args){
  const proc=spawnSync(bin,args,{windowsHide:true,env:{...process.env,OUD_HACK_HOME:home},timeout:75000,encoding:'utf8'})
  if(proc.stdout)console.log(proc.stdout.trim())
  if(proc.error)throw proc.error
  assert.equal(proc.status,0,proc.stderr)
}
function boot(stage){
  run(path.resolve('Windows/Oud-Hack.exe'),'--studio-check='+stage,'--verify-oud='+stage)
  const report=json('result-'+stage+'.json')
  console.log(stage,report)
  assert.equal(report.networkAttempts,0)
  assert.equal(stage==='empty'?report.empty:report.ok,true)
}
boot('empty')
for(const song of [true,false]){
  const {bytes,row}=fixture(song),id=row.entry.id
  const pdf=file(id+'.pdf'),map=file(id+'.json'),out=file(id+'-inspection')
  writeFileSync(pdf,bytes)
  writeFileSync(map,JSON.stringify(row))
  run(process.execPath,'tools/inspect.mjs',pdf,out)
  const inspection=json(id+'-inspection/inspection.json')
  assert.equal(inspection.sha256,row.entry.sha256)
  assert.ok(Object.values(inspection.pages).every(p=>p.imageCalls&&p.inkFraction>0&&!p.error))
  run(process.execPath,'tools/register.mjs',pdf,map,'--check')
  run(process.execPath,'tools/check.mjs',pdf,map)
  run(process.execPath,'tools/register.mjs',pdf,map)
}
boot('practice')
assert.equal(parseMidi(readFileSync(file('leaves.mid'))).tracks[0].filter(x=>x.type==='noteOn').length,8)
boot('restart')
const backup=readdirSync(file('Practice backups'))
assert.equal(backup.length,1)
assert.ok(json('Practice backups/'+backup[0]).progress.history.sessions.length)
boot('cleared')
assert.deepEqual(json('practice.json').progress.history.sessions,[])
console.log('Packaged desktop checks passed.')

