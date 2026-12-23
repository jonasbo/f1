const {app,dialog}=require('electron'),fs=require('fs'),path=require('path')
const dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'f1-smoke-'))
app.setPath('appData',dir)
dialog.showOpenDialog=async()=>({filePaths:[path.resolve('userdata/F1-2026.json')]})
dialog.showSaveDialog=async()=>({filePath:path.join(dir,'sample.pdf')})
dialog.showMessageBox=async()=>({response:1})
app.once('browser-window-created',(_,win)=>{
 win.hide()
 win.webContents.on('console-message',(_,d)=>console.log(d.message))
 win.webContents.once('did-finish-load',async()=>{
  const js=code=>win.webContents.executeJavaScript(code)
  const wait=async q=>{for(let i=0;i<80;i++){if(await js(q))return;await new Promise(r=>setTimeout(r,100))}throw Error(q+' '+await js('document.body.innerText.slice(-400)'))}
  const click=async act=>{await wait('!busy');await js('document.querySelector(\'[data-act="'+act+'"]\').click()')}
  try{
   await wait('!!document.querySelector("article")')
   await click('import');await wait('dialog.open&&!busy');await js('form.requestSubmit()')
   await wait('document.querySelectorAll("tbody tr").length===26')
   await wait('!document.querySelector("#through") && document.querySelector(".score th:last-child").textContent==="Punten" && getComputedStyle(document.querySelector(".score td:last-child")).position==="sticky"')
   await js('document.querySelector(".panel").style.width="760px";document.querySelector(".panel").scrollLeft=150')
   await wait('document.querySelector(".panel").scrollLeft===150 && Math.abs(document.querySelector("td.person").getBoundingClientRect().left-document.querySelector(".panel").getBoundingClientRect().left)<3')
   await wait('Math.abs(document.querySelector(".score td:last-child").getBoundingClientRect().right-document.querySelector(".panel").getBoundingClientRect().right)<25')
   await click('pdf');await wait('!busy')
   console.log('PDF bytes',fs.statSync(path.join(dir,'sample.pdf')).size)
   await click('tab1');await click('copy:0');await js('form.requestSubmit()');await wait('s.entries.length===27')
   await click('tab2');await click('race:0')
   for(const i of [1,2]){
    await js('var picker=form.elements.p0.previousElementSibling;picker.selectedIndex='+i+';picker.dispatchEvent(new Event("change",{bubbles:true}))')
    await wait('picker.options.length===s.drivers.length+1 && form.elements.p0.value===s.drivers['+(i-1)+']')
   }
   await js('form.elements.p0.value=s.races[0].top10[0];form.elements.pole.value="Example";form.requestSubmit()')
   await wait('s.races[0].pole==="Example"')
   await click('missing');await wait('!busy')
   await js('location.reload()');await new Promise(r=>setTimeout(r,600))
   await wait('s.entries.length===27 && s.races[0].pole==="Example"')
   await click('tab3');await click('new');await js('form.requestSubmit()')
   await wait('s.entries.length===0')
   await click('tab1');await click('entry')
   await js('form.elements.namedItem("name").value="Test";for(let i=0;i<10;i++)form.elements["p"+i].value="Driver "+i;form.elements.pole.value="Driver 1";form.requestSubmit()')
   await wait('s.entries.length===1')
   await click('tab2');await click('race')
   await js('form.elements.namedItem("name").value="Race";form.elements.date.value=s.year+"-01-01";for(let i=0;i<10;i++)form.elements["p"+i].value="Driver "+i;form.elements.pole.value="Driver 1";form.elements.done.checked=true;form.requestSubmit()')
   await wait('standings(s).rows[0].total===11')
   await click('delete:0:1');await click('close');await wait('s.races.length===1')
   await click('delete:0:1');await js('form.requestSubmit()');await wait('s.races.length===0 && standings(s).rows[0].total===0')
   await click('tab1');await click('delete:0:0');await js('form.requestSubmit()');await wait('s.entries.length===0')
   await js('location.reload()');await new Promise(r=>setTimeout(r,600))
   await wait('s.races.length===0 && s.entries.length===0')
   console.log('UI smoke passed',dir);app.exit(0)
  }catch(e){console.error(e);app.exit(1)}
 })
})
require(process.argv.includes('--packaged-test')?'./release/win-unpacked/resources/app.asar/app/main.js':'./app/main')


