const key=s=>String(s||'').trim().normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
const unique=a=>new Set(a).size===a.length
const word=s=>typeof s==='string'&&s.trim()&&s.length<=100
const number=n=>Number.isSafeInteger(n)&&n>0
function check(ok,msg){if(!ok)throw Error(msg)}
function grid(a,pole,required){
 check(Array.isArray(a)&&a.length<=10&&a.every(x=>x===''||word(x))&&(!pole||word(pole)),'Controleer de coureurs.')
 const filled=a.filter(Boolean)
 check(unique(filled.map(key)),'Een coureur mag maar één keer in de top 10 staan.')
 if(required)check(filled.length===10&&word(pole),'Vul de volledige top 10 en poleposition in.')
}
function validate(s){
 check(s.version===1&&number(s.year)&&s.year>=1950&&s.year<=9999&&Array.isArray(s.entries)&&Array.isArray(s.races)&&Array.isArray(s.drivers)&&s.drivers.every(word),'Ongeldig seizoen of bestandsformaat.')
 check(unique(s.entries.map(x=>x.id))&&unique(s.races.map(x=>x.round)),'Dit lijnnummer of rondenummer bestaat al.')
 for(const x of s.entries){
  check(number(x.id)&&word(x.name),'Controleer lijnnummer en naam.')
  grid(x.picks,x.pole,true)
 }
 for(const r of s.races){
  check(number(r.round)&&word(r.name)&&(!r.label||word(r.label))&&(!r.country||word(r.country))&&typeof r.completed==='boolean'&&/^\d{4}-\d\d-\d\d$/.test(r.date)&&Number.isFinite(Date.parse(r.date))&&new Date(r.date).toISOString().startsWith(r.date),'Controleer de racegegevens en datum.')
  grid(r.top10,r.pole,r.completed)
 }
 s.races.sort((a,b)=>a.round-b.round)
 s.entries.sort((a,b)=>a.id-b.id)
 const drivers=[...s.drivers,...s.entries.flatMap(x=>[...x.picks,x.pole]),...s.races.flatMap(x=>[...x.top10,x.pole])]
 s.drivers=[...new Map(drivers.filter(Boolean).map(d=>[key(d),d])).values()].sort()
 return s
}
function standings(s,through=Infinity){
 const races=s.races.filter(r=>r.completed&&r.round<=through)
 const rows=s.entries.map(x=>{
  const scores=races.map(r=>x.picks.filter((d,i)=>key(d)===key(r.top10[i])).length+Number(key(x.pole)===key(r.pole)))
  return {...x,scores,total:scores.reduce((a,b)=>a+b,0)}
 }).sort((a,b)=>b.total-a.total||a.id-b.id)
 rows.forEach((x,i)=>x.rank=i&&rows[i-1].total===x.total?rows[i-1].rank:i+1)
 return {rows,races}
}
if(typeof module!=='undefined')module.exports={key,validate,standings,grid}
