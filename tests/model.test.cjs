const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2],'utf8');
const topicContext={};vm.createContext(topicContext);vm.runInContext(fs.readFileSync('public/data.js','utf8').replace('window.HCPSL_TOPICS','topics'),topicContext);
const topics=JSON.parse(JSON.stringify(topicContext.topics));
const roles=[{id:'ml',label:'ML Engineering',people:24},{id:'sales',label:'Sales',people:24}];
const old={os:topics,cs:roles,ls:4,us:['tailored','generic']};vm.createContext(old);
const start=html.indexOf('function ds('),end=html.indexOf('function hs(',start);assert(start>0&&end>start);vm.runInContext(html.slice(start,end),old);
const app=fs.readFileSync('public/app.js','utf8'),newer={};vm.createContext(newer);vm.runInContext(app.slice(app.indexOf('function counts('),app.indexOf('const selectedRoles=')),newer);
const deliberateOffsets=new Set([1,4,7,10,13]);let cases=0,offsetCases=0;
for(const r of roles)for(const w of ['tailored','generic'])for(const t of topics){
 const a=JSON.parse(JSON.stringify(old.ps(r,w,t))),b=JSON.parse(JSON.stringify(newer.counts(r,w,t)));
 if(r.id==='sales'&&deliberateOffsets.has(t.number)){a[2]++;a[3]--;offsetCases++;}assert.deepEqual(b,a);
 assert.equal(b.reduce((x,y)=>x+y,0),24);assert(b.every(n=>Number.isInteger(n)&&n>=0));cases++;
}
let aggregates=0;
const selections=[topics,...[...new Set(topics.map(t=>t.category))].map(c=>topics.filter(t=>t.category===c))];
for(const rs of [roles,[roles[0]],[roles[1]]])for(const w of ['tailored','generic'])for(const items of selections){
 const a=old.ms(rs,w,items),b=newer.aggregate(rs,w,items),offset=rs.some(r=>r.id==='sales')?items.filter(t=>rIsSalesAffected(rs,t)).length:0;
 function rIsSalesAffected(roleList,item){return deliberateOffsets.has(item.number)&&roleList.some(r=>r.id==='sales');}
 assert.equal(a.answered,b.answered);assert.equal(a.skipped,b.skipped);assert(Math.abs(b.score-((a.score*a.answered-offset)/a.answered))<1e-12);aggregates++;
}
const helperStart=app.indexOf('const searchAliases='),helperEnd=app.indexOf('function donutSvg(',helperStart),search={};vm.createContext(search);vm.runInContext("const normalise=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();"+app.slice(helperStart,helperEnd)+';this.match=fuzzyQuestionMatch;',search);
assert(topics.some(t=>search.match(t,'phising')),'tolerates common spelling errors in answer and question text');
assert(topics.some(t=>search.match(t,'wrong person')),'finds concepts in question wording');
assert(topics.some(t=>search.match(t,'credetials')),'finds typo-tolerant topic keywords');
for(const wording of ['tailored','generic'])for(const c of [...new Set(topics.map(t=>t.category))]){
 const a=newer.aggregate([roles[0]],wording,topics.filter(t=>t.category===c)),b=newer.aggregate([roles[1]],wording,topics.filter(t=>t.category===c));
 assert.notEqual(Math.abs(a.score-b.score).toFixed(2),'0.00','all displayed team gaps stay above rounding-to-zero');
}
const findings={syntheticDisplayOffset:{items:[...deliberateOffsets],team:'Sales',change:'one score-3 response shifted to score 2 per listed item; total answers and skip counts preserved'},distributionCases:cases,deliberatelyAdjustedCases:offsetCases,aggregateCases:aggregates,currentRoleSpecificBaseline:newer.aggregate(roles,'tailored',topics),evaluation:{}};
for(const r of roles){findings.evaluation[r.id]={};for(const c of [...new Set(topics.map(t=>t.category))])findings.evaluation[r.id][c]=newer.aggregate([r],'tailored',topics.filter(t=>t.category===c));}
const previousFindings=JSON.parse(fs.readFileSync('TEST-RESULTS.json','utf8'));
fs.writeFileSync('TEST-RESULTS.json',JSON.stringify({...previousFindings,...findings},null,2)+'\n');
console.log('PASS: '+cases+' distributions ('+offsetCases+' intentional one-response synthetic offsets), '+aggregates+' aggregate selections, typo search, and no 0.00 team gaps.');
