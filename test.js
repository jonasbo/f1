const assert=require('node:assert/strict')
const {validate,standings}=require('./app/core')
const updates=require('./app/api')
const report=require('./app/report')
const s=validate({version:1,year:2026,drivers:[],entries:require('./userdata/deelnemers-2026.json'),races:require('./userdata/races-2026.json').races})
const expected=require('./userdata/standings-2026.json').standings
const {rows,races}=standings(s)
assert.equal(rows.length,26)
rows.forEach((x,i)=>{
 const y=expected[i]
 assert.equal(x.id,y.id)
 assert.equal(x.total,y.total)
 assert.deepEqual(x.scores,races.map(r=>y.perRace[r.name]))
})
assert.equal(report(s).file,'kampioenschap-2026-abu-dhabi.pdf')
assert.equal(standings(s,1).races.length,1)
assert.throws(()=>validate({...s,entries:s.entries.concat(s.entries[0])}))
const perfect={...s.entries[0],picks:races[0].top10,pole:races[0].pole}
assert.equal(standings({...s,entries:[perfect]},1).rows[0].total,11)
async function test(){
 let calls=[]
 const mock=async path=>{
  calls.push(path)
  const r=races[0]
  return [{raceName:r.name,date:r.date,Results:r.top10.map(familyName=>({Driver:{familyName}})),QualifyingResults:[{position:'1',Driver:{familyName:'Changed'}}]}]
 }
 const fetchMode=(data,mode)=>updates(data,mode,()=>{},mock,'2026-12-18')
 assert.deepEqual(await fetchMode(s,'missing'),[])
 assert.equal(calls.length,0)
 const extra={...races[0],completed:false,round:24,top10:[],pole:null}
 await fetchMode({...s,races:races.concat(extra,{...extra,round:25,date:'2027-01-01'})},'missing')
 assert.deepEqual(calls,['2026/24/results','2026/24/qualifying'])
 const changes=await fetchMode(s,'all')
 assert.equal(changes.length,23)
 assert.notEqual(changes[0].next.pole,races[0].pole)
 console.log('598 scores, ranking, totals, PDF name, validation, fetch modes passed')
}
test().catch(err=>{console.error(err);process.exitCode=1})
