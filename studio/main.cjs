const {app,powerMonitor,BrowserWindow,dialog,ipcMain,session}=require('electron')
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {orderedLibrary,clearPractice,currentSnapshot,adoptSource}=require('./library.cjs')
const {home,collections,digest,source,register,atomic}=require('./catalog.cjs')
const dir=home()
app.setName('Oud-Hack')
app.setAppUserModelId('OudHack.Desktop')
fs.mkdirSync(dir,{recursive:true})
app.setPath('userData',dir)
const qa=process.argv.find(x=>/^--verify-oud=(empty|practice|restart|cleared)$/.test(x))?.split('=')[1]
if(qa&&(!process.env.OUD_HACK_HOME||!path.basename(dir).startsWith('oud-test-')||
  !fs.existsSync(path.join(dir,'.disposable'))))throw Error('Use npm run verify with a disposable test profile.')
const proof=dir
app.commandLine.appendSwitch('disable-background-networking')
app.commandLine.appendSwitch('disable-component-update')
app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required')
const stateFile=path.join(dir,'practice.json'),pending={}
let win,progress={}
function save(next){
  atomic(stateFile,JSON.stringify({progress:next}))
  progress=next
}
const records=collections()
if(fs.existsSync(stateFile))progress=JSON.parse(fs.readFileSync(stateFile,'utf8')).progress
for(const {entry} of records.values())adoptSource(entry,progress)
async function addPdf(){
  const pick=await dialog.showOpenDialog(win,{properties:['openFile'],title:'Add or relink a local PDF',filters:[{name:'PDF',extensions:['pdf']}]})
  if(pick.canceled)return
  const file=pick.filePaths[0],bytes=fs.readFileSync(file),sha256=digest(bytes)
  if(!bytes.subarray(0,1024).includes('%PDF-'))throw Error('Select a PDF file.')
  const match=[...records.values()].find(row=>row.entry.sha256===sha256)
  if(match){atomic(source(sha256),bytes);return match.entry.id}
  const {response}=await dialog.showMessageBox(win,{type:'question',message:'Where should this PDF appear?',
    detail:'Add it for reading. Use the Oud-Hack skill with this same PDF to enable interactive practice.',buttons:['Books','Songs','Cancel'],cancelId:2})
  if(response===2)return
  const row={entry:{id:sha256,sha256,kind:response?'composition':'book',title:path.parse(file).name,
    readOnly:true,pages:{},pdfPageIndex:0,defaultTranspose:-12},maps:[]}
  const id=register(row,bytes)
  records.set(id,row)
  return id
}
if(!app.requestSingleInstanceLock())app.quit()
else {
  app.on('second-instance',()=>{if(win){win.restore();win.show();win.focus()}})
  app.whenReady().then(()=>{
    let networkAttempts=0
    session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},(_d,cb)=>{networkAttempts++;cb({cancel:true})})
    session.defaultSession.setPermissionRequestHandler((_w,_p,callback)=>callback(false))
    win=new BrowserWindow({title:app.name,width:qa?1340:1440,height:qa?940:980,minWidth:940,minHeight:680,show:false,
      backgroundColor:'#e9edee',icon:path.join(__dirname,'icon.png'),titleBarStyle:'hidden',
      titleBarOverlay:{color:'#ffffff',symbolColor:'#243247',height:51},autoHideMenuBar:true,
      webPreferences:{offscreen:!!qa,preload:path.join(__dirname,'preload.cjs'),sandbox:true,nodeIntegration:false,contextIsolation:true,backgroundThrottling:false}})
    if(qa)win.webContents.setFrameRate(60)
    powerMonitor.on('suspend',()=>win?.webContents.send('sleep'))
    win.removeMenu()
    win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
    win.webContents.on('will-navigate',e=>e.preventDefault())
    win.webContents.on('before-input-event',(e,input)=>{if(input.control&&['=','-','+','0'].includes(input.key))e.preventDefault()})
    ipcMain.handle('open',async(_e,id)=>{
      if(id==='add'){id=await addPdf();if(!id)return null}
      const requested=!id&&process.argv.find(a=>/^--open=[a-z0-9-]+$/.test(a))?.split('=')[1]
      const ordered=orderedLibrary([...records.values()].map(row=>row.entry))
      id=id||(records.has(requested)?requested:records.has(progress.selected)?progress.selected:ordered[0]?.id)
      if(!records.has(id))return {qa,library:[],progress}
      const {entry:book,maps}=records.get(id)
      const data=fs.readFileSync(source(book.sha256))
      if(digest(data)!==book.sha256)throw Error('PDF changed. Relink the exact original edition.')
      return {book,maps,progress,data,qa,firstItem:!!requested,library:ordered.map(b=>({id:b.id,title:b.title,kind:b.kind,
        items:records.get(b.id).maps.filter(m=>m.mode!=='guide').map(({id,title,number,pageIndex})=>({id,title,number,pageIndex}))}))}
    })
    let counts
    ipcMain.handle('voice',()=>counts??=require('./speech.cjs').counts())
    ipcMain.on('title',(_e,color,symbolColor)=>{
      if([color,symbolColor].every(x=>/^#[0-9a-f]{6}$/i.test(x)))win.setTitleBarOverlay({color,symbolColor})
    })
    ipcMain.handle('sample',async(_e,key,action)=>{
      if(!['dom','tak'].includes(key))return
      const target=path.join(dir,key+'.wav')
      if(action==='load')return fs.existsSync(target)?fs.readFileSync(target):null
      if(action==='choose'){
        const file=(await dialog.showOpenDialog(win,{title:'Choose '+key+' one-shot',filters:[{name:'WAV',extensions:['wav']}],properties:['openFile']})).filePaths[0]
        if(!file)return
        if(fs.statSync(file).size>24*1024*1024)throw Error('Use a WAV one-shot up to 24 MB.')
        const bytes=fs.readFileSync(file)
        if(bytes.toString('ascii',8,12)!=='WAVE')throw Error('Choose a WAV recording.')
        pending[key]=bytes
        return bytes
      }
      if(action==='apply'&&pending[key]){
        fs.writeFileSync(target+'.new',pending[key])
        fs.renameSync(target+'.new',target)
        delete pending[key]
      }
      if(action==='reset'&&fs.existsSync(target))fs.unlinkSync(target)
    })
    ipcMain.on('save',(e,state)=>{
      try{
        if(!currentSnapshot(state,progress)){e.returnValue=false;return}
        save(state)
        e.returnValue=true
      }catch{e.returnValue=false}
    })
    ipcMain.on('reset-practice',(e,state)=>{
      // Sync IPC prevents a periodic save from racing the backup and atomic replace.
      try{
        if(!currentSnapshot(state,progress))throw Error('Outdated snapshot')
        const folder=path.join(dir,'Practice backups')
        fs.mkdirSync(folder,{recursive:true})
        const backup=path.join(folder,'practice-'+new Date().toISOString().replaceAll(':','-')+'-'+crypto.randomUUID()+'.json')
        const before=JSON.stringify({progress:state})
        fs.writeFileSync(backup,before,{flag:'wx',flush:true})
        if(fs.readFileSync(backup,'utf8')!==before)throw Error('Backup verification failed')
        clearPractice(state)
        save(state)
        e.returnValue=true
      }catch{e.returnValue=false}
    })
    ipcMain.handle('midi',async(_e,{name,bytes})=>{
      if(!/^[a-z0-9-]+\.mid$/i.test(name)||!(bytes instanceof Uint8Array)||bytes.length>2000000)return false
      const file=qa?path.join(proof,name):(await dialog.showSaveDialog(win,{defaultPath:name,filters:[{name:'Standard MIDI',extensions:['mid']}]})).filePath
      if(file){
        if(!/\.mid$/i.test(file))throw Error('Choose a .mid file for this export.')
        fs.writeFileSync(file,bytes)
        return true
      }
      return false
    })
    if(qa){
      session.defaultSession.enableNetworkEmulation({offline:true})
      win.webContents.setAudioMuted(true)
      win.webContents.on('console-message',details=>fs.appendFileSync(path.join(proof,qa+'.log'),details.message+'\n'))
      ipcMain.handle('check',async(_e,op,arg)=>{
        if(op==='size'){win.setContentSize(arg[0],arg[1]);return}
        if(op==='capture'&&/^[a-z0-9-]+$/.test(arg)){
          const img=await win.webContents.capturePage()
          fs.writeFileSync(path.join(proof,arg+'.png'),img.toPNG())
        }
        if(op==='result'){
          arg.networkAttempts=networkAttempts
          arg.offlineEmulation=true
          fs.writeFileSync(path.join(proof,'result-'+qa+'.json'),JSON.stringify(arg,null,2))
          setTimeout(()=>app.exit(arg.error?1:0),200)
        }
      })
      setTimeout(()=>app.exit(2),60000).unref()
    }
    win.once('ready-to-show',()=>{if(!qa){win.maximize();win.show()}})
    win.loadFile(path.join(__dirname,'index.html'))
  })
  app.on('window-all-closed',()=>app.quit())
}

