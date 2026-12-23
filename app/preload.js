const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('pool',{
 run:(op,...args)=>ipcRenderer.invoke('pool',op,...args),
 progress:fn=>ipcRenderer.on('progress',(_,text)=>fn(text))
})
