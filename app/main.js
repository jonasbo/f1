// Must run first: the installer and uninstaller start the app for a moment, and then this ends it.
// Applying updates at startup would stop a copy that is already running.
require('velopack').VelopackApp.build().setAutoApplyOnStartup(false).run()
const {app,BrowserWindow,dialog,ipcMain,shell}=require('electron')
const fs=require('node:fs'),path=require('node:path')
const {validate}=require('./core'),updates=require('./api'),report=require('./report'),updater=require('./update')
const root=path.join(app.getPath('appData'),'F1 Klassement')
app.setPath('userData',root)
app.setAppUserModelId('nl.klassement.f1') // the same as in pack.ps1
const seasons=path.join(root,'seasons'),backups=path.join(root,'backups'),settings=path.join(root,'settings.json')
const read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))
function write(file,data){
 const tmp=file+'.tmp'
 fs.writeFileSync(tmp,JSON.stringify(data,null,2),{flush:true})
 fs.renameSync(tmp,file)
}
const years=()=>fs.readdirSync(seasons).filter(x=>/^\d{4}\.json$/.test(x)).map(x=>Number(x.slice(0,4))).sort().reverse()
function fileFor(year){
 if(!Number.isInteger(year)||year<1950||year>9999)throw Error('Ongeldig jaar')
 return path.join(seasons,year+'.json')
}
let win,prefs={}
function save(s){
 validate(s)
 const file=fileFor(s.year)
 if(fs.existsSync(file)){
  fs.copyFileSync(file,path.join(backups,s.year+'-'+Date.now()+'.json'))
  const old=fs.readdirSync(backups).filter(x=>x.startsWith(s.year+'-')).sort().reverse().slice(30)
  for(const name of old)fs.unlinkSync(path.join(backups,name))
 }
 write(file,s)
 prefs.year=s.year
 write(settings,prefs)
 return s
}
async function pdf(s,round){
 const {file,html}=report(validate(s),round)
 const pick=await dialog.showSaveDialog(win,{defaultPath:path.join(prefs.folder||app.getPath('documents'),file),filters:[{name:'PDF',extensions:['pdf']}]})
 if(pick.canceled)return false
 const view=new BrowserWindow({show:false,webPreferences:{sandbox:true}})
 try{
  await view.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent(html))
  const bytes=await view.webContents.printToPDF({preferCSSPageSize:true,printBackground:true})
  fs.writeFileSync(pick.filePath,bytes)
  prefs.folder=path.dirname(pick.filePath)
  write(settings,prefs)
  if((await dialog.showMessageBox(win,{message:'PDF opgeslagen',detail:pick.filePath,buttons:['Openen','Sluiten']})).response===0)await shell.openPath(pick.filePath)
  return true
 }finally{view.destroy()}
}
async function run(e,op,s,arg){
 switch(op){
 case 'list':return {years:years(),last:prefs.year}
 case 'load':{
  const data=validate(read(fileFor(s)))
  if(data.year!==s)throw Error('Jaartal klopt niet.')
  prefs.year=s;write(settings,prefs);return data
 }
 case 'save':return save(s)
 case 'pdf':return pdf(s,arg)
 case 'fetch':return updates(validate(s),arg,msg=>e.sender.send('progress',msg))
 case 'version':return updater.version()
 case 'check':return updater.check()
 case 'update':return updater.install()
 case 'export':{
  const {filePath}=await dialog.showSaveDialog(win,{defaultPath:'F1-'+s.year+'.json',filters:[{name:'Seizoen',extensions:['json']}]})
  if(filePath){write(filePath,validate(s));return true}
  return false
 }
 case 'import':{
  const folder=s==='folder'
  const {filePaths}=await dialog.showOpenDialog(win,{properties:[folder?'openDirectory':'openFile'],defaultPath:folder?app.getPath('documents'):backups,filters:[{name:'Seizoen',extensions:['json']}]})
  const file=filePaths[0]
  if(!file)return null
  if(!folder)return validate(read(file))
  const names=fs.readdirSync(file).filter(x=>/^races-\d{4}\.json$/.test(x))
  if(names.length!==1)throw Error('Kies een map met precies één races-JAAR.json en een bijbehorend deelnemersbestand.')
  const {season:year,races}=read(path.join(file,names[0]))
  fileFor(year)
  return validate({version:1,year,entries:read(path.join(file,'deelnemers-'+year+'.json')),drivers:[],races})
 }
 }
}
if(!app.requestSingleInstanceLock())app.quit()
else{
 app.on('second-instance',()=>{win?.restore();win?.focus()})
 app.whenReady().then(()=>{
  for(const dir of [seasons,backups])fs.mkdirSync(dir,{recursive:true})
  try{prefs=read(settings)||{}}catch{}
  win=new BrowserWindow({width:1320,height:875,minWidth:930,minHeight:660,icon:path.join(__dirname,'icon.ico'),autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.js'),sandbox:true}})
  win.removeMenu()
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  win.webContents.on('will-navigate',e=>e.preventDefault())
  ipcMain.handle('pool',async(e,...args)=>{
   if(e.sender!==win.webContents)return
   try{return {data:await run(e,...args)}}catch(err){return {error:err.message==='fetch failed'?'Geen verbinding met Jolpica. Probeer later opnieuw.':err.message}}
  })
  win.loadFile(path.join(__dirname,'index.html'))
 })
}
