const {grid,key}=require('./core')
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function request(path){
 for(let i=0;i<3;i++){
  await wait(i?3000*i:550)
  const res=await fetch('https://api.jolpi.ca/ergast/f1/'+path+'.json?limit=100',{signal:AbortSignal.timeout(15000)})
  if(res.ok)return (await res.json()).MRData.RaceTable.Races
  if(res.status!==429&&res.status<500)break
 }
 throw Error('Ophalen mislukt. Controleer het seizoen of probeer het later opnieuw.')
}
async function updates(s,mode,progress=()=>{},get=request,today=new Date().toLocaleDateString('sv-SE')){
 const out=[]
 if(mode==='calendar'){
  for(const a of await get(String(s.year))){
   const round=Number(a.round),old=s.races.find(r=>r.round===round)
   const next={top10:[],pole:null,completed:false,...old,round,name:a.raceName,date:a.date,country:a.Circuit.Location.country}
   if(!old||['name','date','country'].some(k=>old[k]!==next[k]))out.push({old,next})
  }
  return out
 }
 const due=s.races.filter(r=>r.date<=today&&(mode==='all'||!r.completed))
 for(const [i,r] of due.entries()){
  progress((i+1)+' / '+due.length+' · '+r.name)
  const path=s.year+'/'+r.round+'/'
  const [a]=await get(path+'results')
  if(!a?.Results?.length){out.push({old:r,warning:'Nog geen uitslag'});continue}
  const [q]=await get(path+'qualifying')
  const first=q?.QualifyingResults?.find(x=>x.position==='1')
  const pole=(first||a.Results.find(x=>x.grid==='1'))?.Driver.familyName
  const top10=a.Results.slice(0,10).map(x=>x.Driver.familyName)
  try{grid(top10,pole,true)}catch{out.push({old:r,warning:'Onvolledige uitslag'});continue}
  const conflict=a.raceName!==r.name||a.date!==r.date
  if(!r.completed||key(r.pole)!==key(pole)||top10.some((d,j)=>key(d)!==key(r.top10[j])))
   out.push({old:r,next:{...r,top10,pole,completed:true,source:first?'Jolpica':'Jolpica (startgrid)'},conflict:conflict?a.raceName+' · '+a.date:null})
 }
 return out
}
module.exports=updates
