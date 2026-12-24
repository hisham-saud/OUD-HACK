// Both the CLI and the desktop use this directory. No discovery outside it.
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto')
const digest=data=>crypto.createHash('sha256').update(data).digest('hex')
function home(){
  const root=process.env.OUD_HACK_HOME||path.join(process.env.APPDATA||'', 'Oud-Hack')
  if(!path.isAbsolute(root))throw Error('Set OUD_HACK_HOME to an absolute directory.')
  return path.resolve(root)
}
const validId=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(id)&&
  !Object.hasOwn(Object.prototype,id)&&! /^(add|con|aux|nul|prn|com\d|lpt\d)$/.test(id)
const source=hash=>{
  if(!/^[a-f0-9]{64}$/.test(hash))throw Error('Invalid PDF fingerprint')
  return path.join(home(),'sources',hash+'.pdf')
}
function collections(){
  const dir=path.join(home(),'catalog')
  const records=new Map()
  if(!fs.existsSync(dir))return records
  for(const file of fs.readdirSync(dir).filter(n=>n.endsWith('.json'))){
    const row=JSON.parse(fs.readFileSync(path.join(dir,file),'utf8'))
    if(!validId(row.entry.id)||row.entry.id+'.json'!==file)throw Error('Invalid catalog entry')
    source(row.entry.sha256)
    records.set(row.entry.id,row)
  }
  // A mapped edition takes precedence over an earlier reader-only alias.
  for(const {entry:e} of records.values())if(e.id!==e.sha256&&records.get(e.sha256)?.entry.readOnly)records.delete(e.sha256)
  return records
}
function atomic(file,bytes){
  fs.mkdirSync(path.dirname(file),{recursive:true})
  const tmp=file+'.'+crypto.randomUUID()+'.new'
  fs.writeFileSync(tmp,bytes,{flag:'wx',flush:true})
  fs.renameSync(tmp,file)
}
function register(row,bytes){
  const {entry:e}=row,all=collections()
  if(!validId(e.id)||digest(bytes)!==e.sha256)throw Error('Invalid ID or PDF fingerprint')
  const old=all.get(e.id)
  if(old&&(old.entry.sha256!==e.sha256||old.entry.kind!==e.kind))throw Error('Different edition or category. Assign a new ID.')
  for(const {entry:b} of all.values())if(b.sha256===e.sha256&&!b.readOnly&&b.id!==e.id)throw Error('Already registered as '+b.id)
  const file=source(e.sha256)
  if(!fs.existsSync(file)||digest(fs.readFileSync(file))!==e.sha256)atomic(file,bytes)
  const target=path.join(home(),'catalog',e.id+'.json')
  if(old)atomic(path.join(home(),'revisions',e.id+'-'+crypto.randomUUID()+'.json'),JSON.stringify(old))
  atomic(target,JSON.stringify(row))
  return e.id
}
module.exports={digest,validId,home,collections,source,register,atomic}

