const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const c={window:{}};vm.createContext(c);vm.runInContext(fs.readFileSync('public/data.js','utf8'),c);
c.topics=c.window.HCPSL_TOPICS;c.roles=[{id:'ml',people:24},{id:'sales',people:24}];
const app=fs.readFileSync('public/app.js','utf8');vm.runInContext(app.slice(app.indexOf('function counts('),app.indexOf('const selectedRoles=')),c);
assert.equal(c.topics.length,30);
for(const role of c.roles)for(const wording of ['tailored','generic'])for(const item of c.topics){
 const n=c.counts(role,wording,item);assert.equal(n.length,5);assert.ok(n.every(v=>Number.isInteger(v)&&v>=0));assert.equal(n.reduce((a,b)=>a+b,0),24);
}
const all=c.aggregate(c.roles,'tailored',c.topics);assert.equal(all.total,1440);assert.equal(all.answered,1320);assert.equal(all.skipped,120);assert.equal(all.score.toFixed(2),'1.91');
const group=c.roles.map(r=>c.aggregate([r],'tailored',c.topics));assert.ok(Math.abs(all.score-(group[0].score*group[0].answered+group[1].score*group[1].answered)/all.answered)<1e-12);
console.log('PASS: all synthetic counts, totals, opt-outs and weighted pooled means.');
