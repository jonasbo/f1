pool.progress(t=>{if($('#progress'))$('#progress').textContent=t})
async function checkVersion(){
 const next=await run('check'),b=$('#update')
 b.hidden=!next
 b.textContent='Bijwerken naar '+next
 return next
}
async function fetchUpdates(mode){
 const cal=mode==='calendar'
 modal('Jolpica · '+s.year,'<p id="progress">Gegevens ophalen…</p>')
 const list=await run('fetch',s,mode)
 dialog.close()
 if(!list.length)return toast(cal?'Geen nieuwe races of wijzigingen.':mode==='missing'?'Geen ontbrekende uitslagen tot vandaag.':'Geen wijzigingen gevonden.')
 const body=list.map(({old,next,warning,conflict},i)=>{
  if(warning)return '<p>'+esc(label(old))+' · '+warning+'</p>'
  const checked=!old||(!cal&&!conflict&&!old.completed&&!old.top10.some(Boolean)&&!old.pole)
  const fields=cal?['Naam','Datum','Land']:Array.from({length:10},(_,i)=>'P'+(i+1)).concat('Pole')
  const vals=r=>cal?[r?.name,r?.date,r?.country]:fields.map((_,j)=>j===10?r?.pole:r?.top10[j])
  const a=vals(old),b=vals(next)
  return `<label class="check"><input type="checkbox" name="accept" value="${i}" ${checked?'checked':''}>R${next.round} · ${esc(next.name)} · ${cal?next.date:esc(next.source)}</label>
  ${conflict?'<p class="danger">Andere race of datum bij Jolpica: '+esc(conflict)+'</p>':''}
  <details ${checked?'':'open'}><summary>Vergelijk met ${esc(old?.source||'opgeslagen gegevens')}</summary><table><thead><tr>${heads(['','Huidig','Nieuw'])}</tr></thead><tbody>${fields.map((f,j)=>'<tr class="'+(key(a[j])!==key(b[j])?'changed':'')+'">'+[f,esc(a[j]||'—'),esc(b[j]||'—')].map(cell).join('')+'</tr>').join('')}</tbody></table></details>`
 }).join('')
 modal('Wijzigingen controleren','<p>Alleen aangevinkte wijzigingen worden opgeslagen.</p>'+body,'Selectie toepassen',async f=>{
  const data=structuredClone(s),ids=f.getAll('accept')
  if(!ids.length)return dialog.close()
  for(const id of ids){
   const {next}=list[id]
   data.races=data.races.filter(r=>r.round!==next.round).concat(next)
  }
  await save(data)
 })
}
form.oninput=e=>{
 if(e.target.matches('.picker input')){
  const select=e.target.previousElementSibling
  select.value=s.drivers.find(d=>key(d)===key(e.target.value))||''
 }
}
document.onchange=e=>guard(async()=>{
 if(e.target.id==='year')await load(+e.target.value)
 if(e.target.matches('.picker select')){
  const input=e.target.nextElementSibling
  input.value=e.target.value
  input.focus()
  input.select()
 }
})
document.onclick=e=>{
 const act=e.target.dataset.act
 if(!act)return
 guard(async()=>{
  const [op,n,r]=act.split(':')
  if(op.startsWith('tab')){
   if(!s&&op!=='tab3')return toast('Maak of importeer eerst een seizoen.')
   tab=Number(op.slice(3));render();return
  }
  switch(op){
  case 'close':return dialog.close()
  case 'pdf':return run('pdf',s)
  case 'check':if(!await checkVersion())toast('Je hebt de nieuwste versie.');return
  case 'update':{
   const b=$('#update'),text=b.textContent
   b.disabled=true;b.textContent='Downloaden…'
   // After a download the app closes and opens again as the new version.
   try{await run('update')}catch(err){b.disabled=false;b.textContent=text;throw err}
   return
  }
  case 'export':if(await run('export',s))toast('Back-up opgeslagen');return
  case 'import':case 'folder':{
   const data=await run('import',op)
   if(data)ask('Seizoen '+data.year+' importeren?',`<p>${data.entries.length} lijnen · ${data.races.length} races · ${data.races.filter(x=>x.completed).length} uitslagen</p>${years.includes(data.year)?'<p class="danger">Dit vervangt het bestaande seizoen. Er wordt eerst een back-up gemaakt.</p>':''}`,async()=>{await save(data);tab=0;render()})
   return
  }
  case 'new':return modal('Nieuw seizoen',field('Jaar','year',Math.max(new Date().getFullYear(),...years.map(y=>y+1)),'number','min="1950" max="9999" required')+(s?'<label class="check"><input type="checkbox" name="copy" checked>Coureurs overnemen uit '+s.year+'</label>':''),'Aanmaken',f=>{
   const year=Number(f.get('year'))
   check(!years.includes(year),'Dit seizoen bestaat al.')
   return save({version:1,year,entries:[],races:[],drivers:f.has('copy')?s.drivers:[]})
  })
  case 'driver':return modal('Coureur toevoegen',field('Achternaam','driver'),'Toevoegen',f=>{
   const d=f.get('driver').trim()
   check(word(d)&&!s.drivers.some(x=>key(x)===key(d)),'Vul een unieke naam in.')
   return save({...s,drivers:s.drivers.concat(d)})
  })
  case 'race':case 'entry':case 'copy':return edit(op==='race',Number(n),op==='copy')
  case 'delete':{
   const data=structuredClone(s),[x]=data[Number(r)?'races':'entries'].splice(+n,1)
   const item=Number(r)?'Race '+x.round:'Lijn '+x.id
   return modal(item+' verwijderen?',esc(x.name)+' wordt uit seizoen '+s.year+' verwijderd. Het klassement wordt opnieuw berekend.','Verwijderen',()=>save(data))
  }
  case 'all':return ask('Alle uitslagen opnieuw controleren?','Ook bekende en handmatig ingevulde uitslagen worden vergeleken met Jolpica. Je kiest zelf welke wijzigingen je overneemt.',()=>fetchUpdates('all'))
  case 'calendar':case 'missing':return fetchUpdates(op)
  }
 })
}
guard(async()=>{
 const list=await run('list')
 years=list.years
 version=await run('version')
 await load(years.includes(list.last)?list.last:years[0])
})
// Without a connection the next start tries again.
checkVersion().catch(()=>{})
