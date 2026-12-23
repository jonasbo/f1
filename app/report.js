const {esc,dutch}=require('./names')
const {standings,key}=require('./core')
const label=r=>r.label||dutch[r.name]||r.name
function report(s,through){
 const {rows,races}=standings(s,through),last=races.at(-1)
 const slug=key(last?label(last):'start').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'ronde-'+last?.round
 const pages=[]
 for(let i=0;i<Math.max(s.races.length,1);i+=24){
  const cols=s.races.slice(i,i+24)
  pages.push(`<section><header><b>F1 ${s.year} – klassement</b><span>Na ${last?esc(label(last))+' (ronde '+last.round+')':'—'}</span></header>
  <table><thead><tr><th style="width:32px">#</th><th class="name">Naam</th>${cols.map(r=>'<th class="race">'+esc(label(r))+'</th>').join('')}<th style="width:55px">Totaal</th></tr></thead>
  <tbody>${rows.map(x=>`<tr><td>${x.rank}</td><td class="name">${esc(x.name)} ${x.id}</td>${cols.map(r=>'<td>'+(x.scores[races.indexOf(r)]??'')+'</td>').join('')}<td>${x.total}</td></tr>`).join('')}</tbody></table></section>`)
 }
 return {file:'kampioenschap-'+s.year+'-'+slug+'.pdf',html:`<!doctype html><meta charset="utf-8"><style>
 @page{size:A4 landscape;margin:8mm 10mm}body{margin:0;font:10pt Calibri,Arial}section+section{break-before:page}
 header{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px}b{font-size:16pt}
 table{width:100%;border-collapse:collapse;table-layout:fixed}td,th{border:1px solid #999;padding:1px 4px;text-align:center;overflow-wrap:anywhere}
 tr{break-inside:avoid}.race{writing-mode:vertical-rl;transform:rotate(180deg);height:105px;font-size:9pt;text-align:left}
 .name{text-align:left;width:190px}td:last-child,th:last-child{font-weight:bold;background:#ddd}
 </style>${pages.join('')}`}
}
module.exports=report
