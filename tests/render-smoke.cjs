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
 addEventListener(k,f){this.listeners[k]=f;}setAttribute(){}getAttribute(){return null;}focus(){}scrollIntoView(){}checkValidity(){return true;}
 querySelector(){return null;}querySelectorAll(){return [];}closest(){return null;}
}
parse(html);
for(const m of html.matchAll(/<select[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){
 const n=nodes.get(m[1]);n.options=[...m[2].matchAll(/<option value="([^"]*)"([^>]*)>(.*?)<\/option>/g)].map(o=>({value:o[1],textContent:o[3],selected:/selected/.test(o[2])}));
 n.selectedIndex=Math.max(0,n.options.findIndex(o=>o.selected));n.value=n.options[n.selectedIndex].value;
}
const context={console,document:{body:new Element("body"),getElementById:id=>nodes.get(id)||null,querySelector:()=>null,querySelectorAll:()=>[]},location:{hash:'',search:''},sessionStorage:{getItem:()=>null,setItem(){}},setTimeout,clearTimeout,AbortController,TextDecoder,URLSearchParams,fetch:async()=>({ok:true,json:async()=>({})}),navigator:{},requestAnimationFrame:fn=>fn()};
context.window=context;vm.createContext(context);
for(const file of ['data.js','quiz-data.js','report-preview.js','app.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
(async()=>{
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal((nodes.get('topic-grid').innerHTML.match(/class="topic-card"/g)||[]).length,9);
 assert.equal((nodes.get('question-list').innerHTML.match(/class="question-card"/g)||[]).length,30);
 for(const id of ['summary-stats','overall-donut','overall-legend','team-answer-profile','priority-map','priority-key','priority-list','team-matrix','simulator-app'])assert.ok(nodes.get(id).innerHTML.length>100,id+' should render');
 assert.match(nodes.get('simulator-app').innerHTML,/Start practice round/);
 vm.runInContext("pickCategory('Internet use',true)",context);
 assert.match(nodes.get('topic-detail').innerHTML,/TOPIC DEEP DIVE/);
 assert.match(nodes.get('topic-detail').innerHTML,/Internet use/);
 nodes.get('team-filter').listeners.change({target:{value:'sales'}});
 assert.equal((nodes.get('team-answer-profile').innerHTML.match(/class="profile-row"/g)||[]).length,1);
 await vm.runInContext('generateReport()',context);
 assert.equal(nodes.get('report-result').hidden,false);
 assert.ok(nodes.get('report-preview').value.length>200,'report should contain evidence');
 assert.equal(nodes.get('generate-report').disabled,true);
 assert.doesNotMatch(fs.readFileSync(path.join(root,'app.js'),'utf8'),/\$\('chat-form'\)|const studyButton|const motion=/);
 // Exercise all dashboard filters, every topic and every deterministic report variant.
 for(const team of ['all','ml','sales'])for(const wording of ['tailored','generic']){
  vm.runInContext(`state.team=${JSON.stringify(team)};state.wording=${JSON.stringify(wording)};state.category='all';render()`,context);
  assert.equal((nodes.get('topic-grid').innerHTML.match(/class="topic-card"/g)||[]).length,9);
  assert.equal((nodes.get('question-list').innerHTML.match(/class="question-card"/g)||[]).length,30);
  for(const id of ['summary-stats','overall-donut','team-matrix','priority-map','team-answer-profile'])assert.doesNotMatch(nodes.get(id).innerHTML,/NaN|undefined|Infinity|chart-fallback/,id);
  for(const category of vm.runInContext('categories',context)){
   vm.runInContext(`pickCategory(${JSON.stringify(category)},true)`,context);
   assert.match(nodes.get('topic-detail').innerHTML,/TOPIC DEEP DIVE/);
  }
 }
 for(const intensity of ['cautious','balanced','ambitious'])for(const shape of ['few-large','many-small','pilot'])for(const scope of ['organisation','team','both'])for(const team of ['ml','sales']){
  for(const [id,value] of [['manager-intensity',intensity],['manager-shape',shape],['manager-scope',scope],['manager-team',team]]){
   const n=nodes.get(id);n.value=value;n.selectedIndex=n.options.findIndex(o=>o.value===value);
  }
  vm.runInContext('updateReportForSelection()',context);await vm.runInContext('generateReport()',context);
  assert.ok(nodes.get('report-preview').value.length>200);assert.doesNotMatch(nodes.get('report-preview').value,/NaN|undefined/);
 }
 vm.runInContext("state.search='phishing';state.category='all';renderQuestions()",context);
 assert.ok((nodes.get('question-list').innerHTML.match(/class="question-card"/g)||[]).length>0,'search finds phishing questions');
 for(const set of ['ml','sales','generic'])for(const length of ['5','all']){
  vm.runInContext('simStart()',context);nodes.get('sim-set').value=set;nodes.get('sim-length').value=length;
  nodes.get('simulator-app').listeners.click({target:{closest:()=>({dataset:{sim:'start'}})}});
  const total=vm.runInContext('quiz.items.length',context);assert.equal(total,length==='5'?5:31);
  vm.runInContext("quiz.items.forEach(q=>quiz.answers[q.id]=q.options[0]);quiz.stage='review';simRender()",context);
  assert.match(nodes.get('simulator-app').innerHTML,/REVIEW YOUR ROUND/);
  vm.runInContext("quiz.stage='done';simRender()",context);assert.match(nodes.get('simulator-app').innerHTML,/ROUND COMPLETE/);
 }
 console.log('PASS: startup, all team/wording filters, nine topic details, 30 questions, diagrams, search, 54 report variants, and all six quiz set/length combinations.');
})().catch(e=>{console.error(e);process.exitCode=1;});
