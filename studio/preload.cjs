const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('local',{
  onSleep:f=>ipcRenderer.on('sleep',()=>f()),
  open:id=>ipcRenderer.invoke('open',id),
  voice:()=>ipcRenderer.invoke('voice'),
  sample:(key,action)=>ipcRenderer.invoke('sample',key,action),
  title:(color,symbolColor)=>ipcRenderer.send('title',color,symbolColor),
  resetPractice:progress=>ipcRenderer.sendSync('reset-practice',progress),
  save:progress=>ipcRenderer.sendSync('save',progress),
  midi:(name,bytes)=>ipcRenderer.invoke('midi',{name,bytes}),
  check:(op,arg)=>ipcRenderer.invoke('check',op,arg)
})

