// Regression: execute the real entry point against IDs from the shipped HTML.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'../public'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const nodes=new Map();
function parse(markup){
 for(const m of markup.matchAll(/<(\w+)\b([^>]*\bid="([^"]+)"[^>]*)>([\s\S]*?)(?=<\/\1>)/g)){
  const id=m[3];if(nodes.has(id))continue;const attrs=m[2],content=m[4],options=[...content.matchAll(/<option value="([^"]*)"([^>]*)>(.*?)<\/option>/g)].map(o=>({value:o[1],textContent:o[3],selected:/selected/.test(o[2])}));
  const n=new Element(id);n.options=options;n.selectedIndex=Math.max(0,options.findIndex(o=>o.selected));n.value=options[n.selectedIndex]?.value||'';n.hidden=/\bhidden\b/.test(attrs);nodes.set(id,n);
 }
 // Nested IDs need a second, simple pass.
 for(const m of markup.matchAll(/\bid="([^"]+)"/g))if(!nodes.has(m[1]))nodes.set(m[1],new Element(m[1]));
}
class Element{
 constructor(id){this.id=id;this.value='';this.hidden=false;this.listeners={};this.dataset={};this.style={};this.options=[];this.selectedIndex=0;this.classList={add(){},remove(){},toggle(){}};}
 set innerHTML(s){this.markup=s;parse(s);}get innerHTML(){return this.markup||'';}
 showModal(){this.open=true;}close(){this.open=false;this.listeners.close?.();}removeAttribute(){}addEventListener(k,f){this.listeners[k]=f;}setAttribute(){}getAttribute(){return null;}focus(){}scrollIntoView(){}checkValidity(){return true;}
 querySelector(){return null;}querySelectorAll(){return [];}closest(){return null;}
}
parse(html);
for(const m of html.matchAll(/<select[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){
 const n=nodes.get(m[1]);n.options=[...m[2].matchAll(/<option value="([^"]*)"([^>]*)>(.*?)<\/option>/g)].map(o=>({value:o[1],textContent:o[3],selected:/selected/.test(o[2])}));
 n.selectedIndex=Math.max(0,n.options.findIndex(o=>o.selected));n.value=n.options[n.selectedIndex].value;
}
const context={console,URL,Blob,document:{body:new Element("body"),getElementById:id=>nodes.get(id)||null,activeElement:null,addEventListener(){},querySelector:selector=>selector==='dialog[open]'?[...nodes.values()].find(n=>n.open):null,querySelectorAll:selector=>selector.startsWith('dialog')?[...nodes.values()].filter(n=>n.id.endsWith('-dialog')&&(!selector.includes('[open]')||n.open)):[]},location:{hash:'',search:''},sessionStorage:{getItem:()=>null,setItem(){}},setTimeout,clearTimeout,AbortController,TextDecoder,URLSearchParams,fetch:async()=>({ok:true,json:async()=>({})}),navigator:{},requestAnimationFrame:fn=>fn()};
context.window=context;vm.createContext(context);
for(const file of ['data.js','report-preview.js','app.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
assert.equal((nodes.get('summary-stats').innerHTML.match(/class="metric-card"/g)||[]).length,3);
assert.equal((nodes.get('topic-grid').innerHTML.match(/class="topic-card"/g)||[]).length,9);
assert.equal(nodes.get('question-list').innerHTML,'','question bank is not rendered by default');
assert.equal((nodes.get('team-comparison').innerHTML.match(/class="comparison-row"/g)||[]).length,3);
assert.equal((nodes.get('initial-findings').innerHTML.match(/class="finding"/g)||[]).length,3);
for(const wording of ['tailored','generic']){
 vm.runInContext(`changeWording(${JSON.stringify(wording)})`,context);
 for(const team of ['all','ml','sales'])for(const category of ['all',...vm.runInContext('categories',context)]){
  vm.runInContext(`state.team=${JSON.stringify(team)};openQuestions(${JSON.stringify(category)})`,context);
  assert.equal(nodes.get('questions-dialog').open,true);
  const expected=category==='all'?30:context.HCPSL_TOPICS.filter(t=>t.category===category).length;
  assert.equal((nodes.get('question-list').innerHTML.match(/class="question-card"/g)||[]).length,expected);
  assert.doesNotMatch(nodes.get('topic-detail').innerHTML,/NaN|undefined|Infinity/);
  nodes.get('questions-dialog').close();
 }
 for(const intensity of ['cautious','balanced','ambitious'])for(const shape of ['few-large','many-small','pilot'])for(const scope of ['organisation','team','both'])for(const team of ['ml','sales']){
  for(const [id,value] of [['manager-intensity',intensity],['manager-shape',shape],['manager-scope',scope],['manager-team',team]])nodes.get(id).value=value;
  vm.runInContext('reportSelectionChanged();generateReport()',context);
  assert.equal(nodes.get('report-result').hidden,false);
  assert.ok(nodes.get('report-preview').value.length>200);
  assert.doesNotMatch(nodes.get('report-preview').value,/NaN|undefined/);
 }
}
vm.runInContext("state.category='all';state.search='phishing';renderQuestions()",context);
assert.ok((nodes.get('question-list').innerHTML.match(/class="question-card"/g)||[]).length>0);
vm.runInContext("state.search='zzzznoresults';renderQuestions()",context);assert.equal(nodes.get('question-empty').hidden,false);
for(const file of ['app.js','index.html','styles.css'])assert.equal(fs.readFileSync(path.join(root,file),'utf8'),fs.readFileSync(path.join(root,'..',file),'utf8'),'root/public mirrors agree');
console.log('PASS: compact comparisons, hidden initial question bank, all 60 topic/team/wording views, local search, 108 report combinations and synchronized assets.');
