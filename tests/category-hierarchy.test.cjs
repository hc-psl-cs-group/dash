const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const context = { window: {} };
for (const file of ['data.js', 'category-data.js', 'quiz-data.js']) {
  vm.runInNewContext(fs.readFileSync('public/' + file, 'utf8'), context);
}
const topics = JSON.parse(JSON.stringify(context.window.HCPSL_TOPICS));
const hierarchy = JSON.parse(JSON.stringify(context.window.HCPSL_HIERARCHY));
assert.deepEqual(topics, JSON.parse(fs.readFileSync('public/topics.json')));
assert.deepEqual(hierarchy, JSON.parse(fs.readFileSync('public/category-hierarchy.json')));
assert.equal(hierarchy.groups.length, 4);
const categoryNames = hierarchy.groups.flatMap(group => group.categories);
assert.equal(new Set(categoryNames).size, 9);
assert.deepEqual(Object.values(hierarchy.categories).flat().sort((a,b) => a-b), Array.from({length:30}, (_,i) => i+1));
for (const [number, category] of [[9,'Information handling'], [28,'Training and policy'], [30,'Training and policy']]) {
  const topic = topics.find(item => item.number === number);
  assert.equal(topic.category, category);
  assert.equal(topic.sourceCategory, number === 9 ? 'Internet use' : 'Security culture');
}
const originalReviewQuestions = {
  generic: 'A rule requires a second person to check a piece of your work before it goes out, and it must go out today. What do you do?',
  ml: 'A rule requires a second person to review every change to the training pipeline, and your small fix must go out today. What do you do?',
  sales: 'A rule requires a second person to check every offer above a certain value, and yours must go out today. What do you do?'
};
for (const role of ['generic','ml','sales']) {
  const questions = context.window.HCPSL_QUIZ[role].questions;
  assert.equal(questions.length,31);
  assert.equal(questions.filter(question => question.id === 'HP1').length,1);
  for (const topic of topics) {
    const form=topic.forms[role],practice=questions.find(question => question.id === form.id);
    assert.equal(form.question,practice.question);
    assert.deepEqual([...form.options].reverse(),Array.from(practice.options).filter(option => option !== 'Prefer not to answer'));
  }
  assert.equal(topics.find(t => t.number===30).forms[role].question,originalReviewQuestions[role]);
}

const source=fs.readFileSync('public/app.js','utf8');
const model={topics,hierarchy,roles:[{id:'ml',label:'ML Engineering',people:24},{id:'sales',label:'Sales',people:24}],state:{wording:'tailored',team:'all'},categories:categoryNames};
vm.createContext(model);
vm.runInContext(source.slice(source.indexOf('function counts('),source.indexOf('function announce(')),model);
vm.runInContext(source.slice(source.indexOf('function categoryIndicators('),source.indexOf('function categoryCard(')),model);
vm.runInContext(source.slice(source.indexOf('function comparisonRows('),source.indexOf('function renderMatrix(')),model);
const indicators=model.categoryIndicators('Security culture');
assert.deepEqual(Array.from(indicators,group=>Array.from(group.questions,q=>q.number)),[[26,27],[29]]);
const rows=model.comparisonRows();
assert.equal(rows.length,10);
assert.deepEqual(Array.from(rows.filter(row=>row.perception),row=>row.label),['Leadership commitment to security','Perceived monitoring and detection']);
const total=model.aggregate(model.roles,'tailored',topics);
assert.equal(total.answered,1320);
assert.equal(total.skipped,120);
assert.ok(Math.abs(total.score-1.9090909090909092)<1e-12);

// Exercise the real rendering functions without starting a network server.
const elements=new Map();
model.document={querySelectorAll:()=>[]};
model.$=id=>{if(!elements.has(id))elements.set(id,{innerHTML:''});return elements.get(id);};
model.esc=value=>String(value).replaceAll('&','&amp;').replaceAll('"','&quot;');
model.pct=(n,total)=>total?(100*n/total).toFixed(1)+'%':'—';
model.mean=a=>a.answered?a.score.toFixed(2):'—';
model.cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
model.icon=()=>'';
model.donutSvg=()=>'<div class="distribution"></div>';
model.donutLegend=()=>'<div class="legend"></div>';
model.context=Object.fromEntries(categoryNames.map(name=>[name,['',name,name]]));
model.state.category='all';model.state.sort='alpha';
vm.runInContext(source.slice(source.indexOf('function categoryIndicators('),source.indexOf('function renderChips(')),model);
model.renderTopics();
const overview=elements.get('topic-grid').innerHTML;
assert.equal((overview.match(/<details class="topic-group"/g)||[]).length,4);
assert.equal((overview.match(/data-topic=/g)||[]).length,9);
assert.equal((overview.match(/<details[^>]*\sopen[\s>]/g)||[]).length,0,'groups start collapsed');
assert.ok(!overview.includes('undefined'));
model.state.category='Security culture';model.renderTopics();
assert.match(elements.get('topic-grid').innerHTML,/data-group="organization" open/);
assert.match(elements.get('topic-detail').innerHTML,/Leadership commitment to security/);
assert.match(elements.get('topic-detail').innerHTML,/Perceived monitoring and detection/);
assert.equal((elements.get('topic-detail').innerHTML.match(/class="topic-team-card"/g)||[]).length,4,'two indicators, each shown for two teams');
model.state.category='Information handling';model.renderTopics();
assert.match(elements.get('topic-grid').innerHTML,/data-group="devices-information" open/);
assert.match(elements.get('topic-detail').innerHTML,/data-question-link="9"/);
model.state.category='Training and policy';model.renderTopics();
assert.match(elements.get('topic-detail').innerHTML,/data-question-link="28"/);
assert.match(elements.get('topic-detail').innerHTML,/data-question-link="30"/);
console.log('PASS: four parents, nine original categories, exact coverage, moved items, 90 synchronized forms, separate culture indicators and unchanged synthetic totals.');
