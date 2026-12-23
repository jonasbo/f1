// Installs the app, updates it by clicking in the app and uninstalls it, while a season is saved.
// Usage: node test-installer.js setup.exe folder-with-a-newer-version that-version
// It uses the real folders of the account it runs in, so it only runs on GitHub.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {spawn,execFileSync}=require('node:child_process')
const [setup,updates,next]=process.argv.slice(2)
if(!process.env.GITHUB_ACTIONS)throw Error('This test removes an installed F1 Klassement. It only runs on GitHub.')
const root=path.join(process.env.LOCALAPPDATA,'F1Klassement'),exe=path.join(root,'current','F1 Klassement.exe')
const season=path.join(process.env.APPDATA,'F1 Klassement','seasons','2026.json')
const port=9335
async function wait(what,check){
 let last
 for(let i=0;i<120;i++){
  try{const value=await check();if(value){console.log('OK',what);return value}}catch(err){last=err}
  await new Promise(r=>setTimeout(r,500))
 }
 throw Error('timed out: '+what,{cause:last})
}
const installed=()=>fs.readFileSync(path.join(root,'current','sq.version'),'utf8').match(/<version>(.*?)<\/version>/)[1]
const processes=()=>execFileSync('powershell',['-NoProfile','-Command',"(Get-Process 'F1 Klassement' -ErrorAction Ignore).Id"],{encoding:'utf8'}).trim()
// The updater also starts the app for a moment without a window.
const hasWindow=()=>execFileSync('powershell',['-NoProfile','-Command',"(Get-Process 'F1 Klassement' -ErrorAction Ignore | Where-Object MainWindowTitle -eq 'F1 Klassement').Id"],{encoding:'utf8'}).trim()
// Runs the installed app and returns functions to use its page with.
async function open(){
 const app=spawn(exe,['--remote-debugging-port='+port],{env:{...process.env,F1_UPDATES:path.resolve(updates)},stdio:'ignore'})
 const page=await wait('the window opens',async()=>(await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t=>t.type==='page'&&t.url.endsWith('index.html')))
 const socket=new WebSocket(page.webSocketDebuggerUrl)
 await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail})
 let id=0
 const send=(method,params={})=>new Promise((ok,fail)=>{
  const n=++id
  const listen=e=>{
   const m=JSON.parse(e.data)
   if(m.id!==n)return
   socket.removeEventListener('message',listen)
   const error=m.error||m.result.exceptionDetails
   error?fail(Error(JSON.stringify(error))):ok(m.result)
  }
  socket.addEventListener('message',listen)
  socket.send(JSON.stringify({id:n,method,params}))
 })
 const js=async expression=>(await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})).result.value
 const shot=async name=>{
  fs.mkdirSync('screenshots',{recursive:true})
  fs.writeFileSync(`screenshots/${name}.png`,Buffer.from((await send('Page.captureScreenshot')).data,'base64'))
 }
 return {app,js,shot}
}
async function test(){
 assert(!fs.existsSync(root)&&!fs.existsSync(season),'F1 Klassement is already used on this computer')
 execFileSync(setup,['--silent'],{timeout:120000})
 await wait('the app is installed',()=>fs.existsSync(exe))
 const old=installed()
 assert.notEqual(old,next)

 let {app,js,shot}=await open()
 await wait('the page is ready',()=>js('!busy&&tab===3&&!!version'))
 assert.equal(await js('version'),old)
 await js('save({version:1,year:2026,entries:[],races:[],drivers:["Test"]})')
 const saved=fs.readFileSync(season,'utf8')
 await wait('the update is offered',()=>js(`!$('#update').hidden&&$('#update').textContent==='Bijwerken naar ${next}'`))
 await shot('update')
 await js("$('#update').click()")
 await wait('the app closes for the update',()=>app.exitCode!==null)
 await wait('the update is installed',()=>installed()===next)
 await wait('the new version opens',hasWindow)
 assert.equal(fs.readFileSync(season,'utf8'),saved)

 // Again with the debugging port, to look inside the new version.
 execFileSync('taskkill',['/F','/IM','F1 Klassement.exe'])
 await wait('the app has ended',()=>!processes())
 ;({app,js,shot}=await open())
 await wait('the new version has the season',()=>js(`!busy&&version==='${next}'&&s?.year===2026&&s.drivers[0]==='Test'`))
 await js("tab=3;render();document.querySelector('[data-act=check]').click()")
 await wait('there is no newer version',()=>js("$('#update').hidden&&$('#toast').textContent==='Je hebt de nieuwste versie.'"))
 await shot('updated')
 // A long season, which is not saved: only the table may scroll, not the page around it.
 await js(`s=validate({version:1,year:2026,drivers:[],races:[],entries:Array.from({length:60},(_,i)=>({id:i+1,name:'Test',pole:'A',picks:[...'ABCDEFGHIJ']}))})`)
 for(const i of [0,1]){
  await js(`tab=${i};render()`)
  assert(await js("$('.panel').scrollHeight>$('.panel').clientHeight"),'the table scrolls')
  assert(await js("[document.documentElement,$('main')].every(x=>x.scrollHeight<=x.clientHeight&&x.scrollWidth<=x.clientWidth)"),'the page does not scroll')
  await shot('long-'+i)
 }
 // Not app.kill(): that ends only the main process, and Electron's other processes stay.
 await js('void setTimeout(()=>close())')
 await wait('closing the window ends the app',()=>!processes())

 execFileSync(path.join(root,'Update.exe'),['--silent','uninstall'],{timeout:120000})
 await wait('the app is uninstalled',()=>!fs.existsSync(exe))
 assert.equal(fs.readFileSync(season,'utf8'),saved)
 console.log('OK the season is still there')
}
test().then(()=>process.exit(0),err=>{
 console.error(err)
 const log=path.join(root,'velopack.log')
 if(fs.existsSync(log))console.error(fs.readFileSync(log,'utf8').slice(-6000))
 process.exit(1)
})
