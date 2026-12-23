const $=q=>document.querySelector(q),dialog=$('dialog'),form=$('form')
const tabs=['Klassement','Deelnemers','Races','Seizoen']
let version,s,years=[],tab=0,timer,submit,busy=false
const label=r=>r.label||dutch[r.name]||r.name
const btn=(act,text,cls='')=>`<button type="button" class="${cls}" data-act="${act}">${text}</button>`
const opts=(a,value)=>a.map(([v,t])=>`<option value="${v}" ${v===value?'selected':''}>${esc(t)}</option>`).join('')
const cell=v=>'<td>'+v+'</td>'
const table=(heads,rows,cls='')=>`<div class="panel"><table class="${cls}"><thead><tr>${heads}</tr></thead><tbody>${rows}</tbody></table></div>`
const heads=a=>a.map(t=>'<th>'+t+'</th>').join('')
const tr=a=>'<tr>'+a.map(cell).join('')+'</tr>'
const empty=(text,action)=>'<article class="empty"><p>'+text+'</p>'+action+'</article>'
const field=(title,name,value='',type='text',extra='required')=>`<label>${title}<input type="${type}" name="${name}" value="${esc(value??'')}" maxlength="100" ${extra}></label>`
function toast(t){
 clearTimeout(timer);$('#toast').hidden=false;$('#toast').textContent=t
 timer=setTimeout(()=>$('#toast').hidden=true,4200)
}
async function run(...args){
 const res=await pool.run(...args)
 if(res.error)throw Error(res.error)
 return res.data
}
function modal(title,body,ok,fn,del=''){
 submit=fn
 form.innerHTML='<h2>'+esc(title)+'</h2>'+body+'<p id="error"></p>'+(ok?'<footer>'+del+btn('close','Annuleren')+'<button class="red">'+ok+'</button></footer>':'')
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function ask(title,body,fn){modal(title,body,'Bevestigen',fn)}
async function guard(fn){
 if(busy)return
 busy=true
 try{await fn()}catch(err){
  if(dialog.open&&$('footer'))$('#error').textContent=err.message
  else{dialog.close();toast(err.message)}
 }finally{busy=false}
}
form.onsubmit=e=>{e.preventDefault();guard(()=>submit(new FormData(form)))}
dialog.oncancel=e=>{if(busy)e.preventDefault()}
async function save(data){
 s=await run('save',data)
 years=(await run('list')).years
 dialog.close();render();toast('Seizoen '+s.year+' opgeslagen')
}
async function load(year){
 s=null
 try{if(year)s=await run('load',year)}finally{if(!s)tab=3;render()}
}
function render(){
 $('nav').innerHTML=tabs.map((name,i)=>btn('tab'+i,name,i===tab?'active':'')).join('')
 $('#year').innerHTML=opts([...(s?[]:[['','Kies seizoen']]),...years.map(y=>[y,y])],s?.year)
 $('#pdf').disabled=!s?.entries.length
 const {races,rows}=s?standings(s):{races:[],rows:[]}
 const complete=s?.races.filter(r=>r.completed)||[]
 const last=races.at(-1)
 let actions='',body='',info=''
 if(tab===3){
  info='Gegevens worden automatisch op deze computer bewaard.'
  body=`<div class="cards"><article><h2>Nieuw seizoen</h2><p>Begin met een leeg klassement en voeg zelf deelnemers en races toe.</p>${btn('new','+ Seizoen maken','red')}</article>
  <article><h2>Seizoen importeren</h2><p>Kies een seizoenbestand of de oorspronkelijke map met deelnemers en races.</p><div class="actions">${btn('import','JSON openen')+btn('folder','Oude map kiezen')}</div></article>
  ${s?`<article><h2>Back-up van ${s.year}</h2><p>${s.entries.length} lijnen · ${s.races.length} races · ${complete.length} uitslagen. Bewaar een kopie om het seizoen te delen of te herstellen.</p>${btn('export','Back-up maken')}</article><article><h2>Coureurs</h2><p>${s.drivers.map(esc).join(' · ')||'Voeg coureurs toe tijdens het invoeren van een lijn of uitslag.'}</p>${btn('driver','+ Coureur toevoegen')}</article>`:''}${version?`<article><h2>Versie ${esc(version)}</h2><p>De app zoekt bij het starten naar een nieuwe versie. Je seizoenen blijven bij het bijwerken bewaard.</p>${btn('check','Zoeken naar updates')}</article>`:''}</div>`
 }else if(tab===0){
  info=(last?'Na '+esc(label(last))+' · ':'')+races.length+' van '+s.races.length+' races meegeteld · '+rows.length+' lijnen'
  body=rows.length?table('<th>#</th><th class="person">Deelnemer</th>'+races.map(r=>'<th title="'+esc(label(r))+'">'+esc(label(r).slice(0,3).toUpperCase())+'<small>R'+r.round+'</small></th>').join('')+'<th>Punten</th>',rows.map(x=>`<tr><td>${x.rank}</td><td class="person"><b>${esc(x.name)}</b> <span class="muted">#${x.id}</span></td>${x.scores.map(n=>cell(n||'<span class="muted">0</span>')).join('')}<td>${x.total}</td></tr>`).join(''),'score'):empty('Voeg de eerste voorspelling toe.',btn('entry','+ Nieuwe lijn','red'))
 }else if(tab===1){
  info=s.entries.length+' lijnen · '+new Set(s.entries.map(x=>x.name)).size+' namen'
  actions=btn('entry','+ Nieuwe lijn','red')
  body=s.entries.length?table(heads(['Lijn','Naam','Acties','Pole',...Array.from({length:10},(_,i)=>'P'+(i+1))]),s.entries.map((x,i)=>tr([x.id,esc(x.name),btn('entry:'+i,'Wijzig')+' '+btn('copy:'+i,'Kopieer')+' '+btn('delete:'+i+':0','Verwijderen','danger'),esc(x.pole),...x.picks.map(esc)])).join('')):empty('Nog geen lijnen.',btn('entry','Nieuwe lijn'))
 }else{
  info=complete.length+' van '+s.races.length+' races afgerond'
  actions=btn('calendar','Kalender ophalen')+btn('missing','Ontbrekende uitslagen ophalen')+btn('race','+ Race','red')
  body=s.races.length?table(heads(['Ronde','Grand Prix','Datum','Status','Winnaar','Pole','']),s.races.map((r,i)=>{
   const draft=r.top10.some(Boolean)||r.pole
   return tr([r.round,esc(label(r))+'<small>'+esc(r.country||'')+'</small>',r.date.split('-').reverse().join('-'),r.completed?'<span class="tag ok">Afgerond</span><small>'+esc(r.source||'Import')+'</small>':draft?'<span class="tag draft">Concept</span>':'<span class="tag">Gepland</span>',esc(r.top10[0]||'—'),esc(r.pole||'—'),btn('race:'+i,'Race en uitslag')+' '+btn('delete:'+i+':1','Verwijderen','danger')])
  }).join('')):empty('Voeg een race toe of haal de kalender op.',btn('race','+ Race'))
  body+='<div class="bar"><small>Controleer ook bestaande uitslagen bij straffen of diskwalificaties.</small>'+btn('all','Alle uitslagen opnieuw controleren')+'</div>'
 }
 $('main').innerHTML=`<div class="bar"><div><h1>${tabs[tab]} ${s?s.year:''}</h1><p>${info}</p></div><div class="actions">${actions}</div></div>${body}`
}
function edit(isRace,i,copy){
 const list=isRace?s.races:s.entries,id=isRace?'round':'id'
 const x=list[i]||{},next=Math.max(0,...list.map(a=>a[id]))+1
 const a=x.top10||x.picks||[]
 const driver=(title,k,v='')=>{
  const choices=s.drivers.map(d=>'<option value="'+esc(d)+'" '+(key(d)===key(v)?'selected':'')+'>'+esc(d)+'</option>').join('')
  return '<div class="driver"><label for="'+k+'">'+title+'</label><div class="picker">'+
   '<select aria-label="'+title+' · alle coureurs"><option value="">Geen coureur</option>'+choices+'</select>'+
   '<input id="'+k+'" name="'+k+'" maxlength="100" autocomplete="off" placeholder="Kies of typ een naam" value="'+esc(v??'')+'" '+(isRace?'':'required')+'></div></div>'
 }
 const body='<div class="grid">'+field(isRace?'Ronde':'Lijnnummer',id,copy?next:x[id]||next,'number','min="1" required')+field(isRace?'Grand Prix':'Naam','name',x.name)+(isRace?field('Datum','date',x.date,'date')+field('Land','country',x.country,'text','')+field('Naam op PDF (optioneel)','label',x.label,'text',''):'')+'</div><hr><p>Kies een coureur of typ een nieuwe naam.</p><div class="grid">'+Array.from({length:10},(_,j)=>driver('P'+(j+1),'p'+j,a[j])).join('')+driver('Poleposition','pole',x.pole)+'</div>'+(isRace?'<label class="check"><input type="checkbox" name="done" '+(x.completed?'checked':'')+'> Uitslag definitief · meetellen in klassement</label><small>Zonder vinkje blijft een ingevulde uitslag een concept.</small>':'<small>De voorspelling geldt voor alle races in dit seizoen.</small>')
 const index=copy||!list[i]?list.length:i
 modal(isRace?'Race en uitslag':copy?'Lijn kopiëren':'Voorspelling',body,'Opslaan',async f=>{
  const get=k=>f.get(k).trim(),picks=Array.from({length:10},(_,j)=>get('p'+j))
  const item={[id]:Number(get(id)),name:get('name'),pole:get('pole')}
  if(isRace)Object.assign(item,{country:get('country'),label:get('label'),date:get('date'),completed:f.has('done'),top10:picks,source:JSON.stringify(a)===JSON.stringify(picks)&&x.pole===item.pole?x.source:'Handmatig'})
  else item.picks=picks
  const data=structuredClone(s)
  data[isRace?'races':'entries'][index]=item
  validate(data)
  if(x.completed&&!item.completed)ask('Uitslag heropenen?','De punten voor deze race vervallen tot de uitslag weer definitief is.',()=>save(data))
  else await save(data)
 },list[index]?btn('delete:'+index+':'+Number(isRace),'Verwijderen','danger'):'')
}
