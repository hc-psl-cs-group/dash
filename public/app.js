'use strict';
const topics=window.HCPSL_TOPICS;
const roles=[{id:'ml',label:'ML Engineering',people:24},{id:'sales',label:'Sales',people:24}];
const categories=[...new Set(topics.map(t=>t.category))];
const context={
 'Password management':['⌘','Unique passwords, account access and password constraints.','Review whether approved account and password tools fit everyday tasks.'],
 'Email use':['↗','Links and attachments from familiar and unknown senders.','Ask how people verify unexpected requests and use the reporting channel.'],
 'Internet use':['◎','Downloads, browser warnings and external online tools.','Review which tools are approved and how to check an unfamiliar service.'],
 'Social media use':['✳','Privacy settings, posting and workplace information.','Discuss examples of information that can and cannot be shared publicly.'],
 'Mobile devices':['▣','Unattended devices, public networks and screen privacy.','Check whether secure working arrangements are practical outside the office.'],
 'Information handling':['◇','Print-outs, removable media and confidential conversations.','Walk through how sensitive information is handled during an ordinary task.'],
 'Incident reporting':['⚑','Recognising problems and reporting incidents or mistakes.','Ask what makes reporting a problem straightforward or difficult.'],
 'Training and policy':['✦','Training under time pressure and finding updated rules.','Review whether people can find guidance and make time to use it.'],
 'Security culture':['◈','Perceptions of leadership, rules and workplace practices.','Discuss how leadership priorities and practical constraints shape security.']
};
const state={team:'all',wording:'tailored',sort:'alpha',category:'all',search:''};
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=(n,total)=>total?`${(100*n/total).toFixed(1)}%`:'—';
const mean=a=>a.answered?a.score.toFixed(2):'—';
const scoreNames=['Least aligned','Partly aligned','Mostly aligned','Most aligned','Prefer not to answer'];
const scoreColors=['var(--s0)','var(--s1)','var(--s2)','var(--s3)','var(--s4)'];
const normalise=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const searchAliases={'Password management':'passwords password passphrase credentials login account access reuse','Email use':'phishing scam suspicious mail sender links attachment inbox','Internet use':'browser website web download online form external tool','Social media use':'social media privacy post public publication','Mobile devices':'phone mobile laptop travel public wifi train screen unattended','Information handling':'documents paper usb stick printout desk confidential sensitive data','Incident reporting':'report reporting incident mistake error wrong person suspicious breach','Training and policy':'training course rules policy guidance updated compliance','Security culture':'leadership management culture priority monitoring organisation'};
function editDistance(a,b){if(Math.abs(a.length-b.length)>2)return 3;let prev=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const row=[i];for(let j=1;j<=b.length;j++)row[j]=Math.min(row[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=row;}return prev[b.length];}
function fuzzyQuestionMatch(item,query){const tokens=normalise(query).split(' ').filter(Boolean);if(!tokens.length)return true;const forms=Object.values(item.forms||{});const words=normalise([item.label,item.category,searchAliases[item.category]||'',...forms.flatMap(f=>[f.question,...f.options])].join(' ')).split(' ');const matched=tokens.filter(token=>words.some(word=>word===token||(token.length>2&&word.length>2&&(word.startsWith(token)||token.startsWith(word)))||(token.length>=5&&editDistance(token,word)<=(token.length>=8?2:1))));return matched.length/tokens.length>=(tokens.length===1?1:.6);}
function counts(role,wording,item){
 const r=item.number*7%4,i=1+(item.number+(role.id==='sales'?2:0))%3;
 const weak=role.id==='sales'&&item.category==='Incident reporting',own=weak&&item.number===23;
 const a=own?9:weak?6:1+r,b=own?8:weak?7:3+r,c=weak?4:6;
 const u=[a+Number(wording==='generic'),b,c,role.people-i-(a+Number(wording==='generic'))-b-c];
 if(role.id==='sales'&&[1,4,7,10,13].includes(item.number)){u[2]+=1;u[3]-=1;}
 return [...u,i];
}
function aggregate(rs,wording,items){const c=[0,0,0,0,0];for(const r of rs)for(const t of items)counts(r,wording,t).forEach((n,i)=>c[i]+=n);const answered=c.slice(0,4).reduce((a,b)=>a+b,0),sum=c.slice(0,4).reduce((a,n,i)=>a+n*i,0);return {counts:c,answered,skipped:c[4],total:answered+c[4],score:answered?sum/answered:null};}
const selectedRoles=()=>roles.filter(r=>state.team==='all'||r.id===state.team);
const itemsIn=c=>topics.filter(t=>t.category===c);
function announce(s){$('announcer').textContent=s;}
function topicStats(rs=selectedRoles()){return categories.map(c=>{const teams=roles.map(r=>aggregate([r],state.wording,itemsIn(c)));return {c,a:aggregate(rs,state.wording,itemsIn(c)),teams,gap:Math.abs(teams[0].score-teams[1].score)};});}
function stack(a,label){return `<div class="stack" role="img" aria-label="${esc(label)}: ${a.counts.map((n,i)=>`${scoreNames[i]} ${pct(n,a.total)}`).join(', ')}">${a.counts.map((n,i)=>`<i style="width:${100*n/a.total}%;background:${scoreColors[i]}" title="${scoreNames[i]}: ${n} (${pct(n,a.total)})"></i>`).join('')}</div>`;}
function renderMetrics(){
 const groups=[roles,[roles[0]],[roles[1]]],views=['tailored','generic'];
 const specs=[['Mean score','Scored responses only · scale 0–3',a=>mean(a)],['Scored answers','Opt-outs excluded',a=>a.answered.toLocaleString('en')],['Opt-out share','All answer opportunities',a=>pct(a.skipped,a.total)]];
 $('summary-stats').innerHTML=specs.map(([label,note,value])=>`<article class="metric-card"><h3>${label}</h3><table aria-label="${label} by group and wording"><thead><tr><th scope="col">Wording</th><th scope="col">All · 48</th><th scope="col">ML · 24</th><th scope="col">Sales · 24</th></tr></thead><tbody>${views.map(w=>`<tr><td>${w==='tailored'?'Role-specific':'Generic'}</td>${groups.map(rs=>`<td>${value(aggregate(rs,w,topics))}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="metric-note">${note}</p></article>`).join('');
}
function renderComparison(){
 $('team-comparison').innerHTML=[{label:'All respondents',rs:roles,people:48},{label:'ML Engineering',rs:[roles[0]],people:24},{label:'Sales',rs:[roles[1]],people:24}].map(({label,rs,people})=>{const a=aggregate(rs,state.wording,topics);return `<div class="comparison-row"><div class="comparison-label">${label}<small>${people} synthetic respondents</small></div><strong class="mean">${mean(a)}</strong>${stack(a,label)}<span class="comparison-total">${a.answered} / ${a.total}</span></div>`;}).join('');
 $('score-legend').innerHTML=scoreNames.map((n,i)=>`<span><i style="background:${scoreColors[i]}"></i>${i===4?n:`${i} · ${n}`}</span>`).join('');
}
function renderPriority(){
 const rows=topicStats(roles).sort((a,b)=>a.a.score-b.a.score||b.a.skipped/b.a.total-a.a.skipped/a.a.total);
 const x=v=>235+v/3*310;
 $('priority-map').innerHTML=`<svg class="priority-svg" viewBox="0 0 710 405" aria-labelledby="chart-title"><title id="chart-title">Topic mean scores by team and pooled opt-out shares. Select a topic to explore its questions.</title>${[0,1,2,3].map(v=>`<line x1="${x(v)}" y1="25" x2="${x(v)}" y2="356" stroke="#eae4f0"/><text x="${x(v)}" y="380" text-anchor="middle">${v}</text>`).join('')}<text x="390" y="402" text-anchor="middle">Mean score / 3</text><text x="630" y="18" text-anchor="middle">Opt-outs · pooled</text>${rows.map((row,i)=>{const cy=43+i*36;return `<a href="#questions-dialog" data-topic="${esc(row.c)}" aria-label="Open ${esc(row.c)} questions; pooled mean ${mean(row.a)}, opt-outs ${pct(row.a.skipped,row.a.total)}"><rect class="row-bg" x="0" y="${cy-17}" width="710" height="34" rx="6" fill="transparent"/><text x="9" y="${cy+4}" class="chart-label">${esc(row.c)}</text><line x1="${x(row.teams[0].score)}" x2="${x(row.teams[1].score)}" y1="${cy}" y2="${cy}" stroke="#c2afd6" stroke-width="4"/>${row.teams.map((a,j)=>`<circle cx="${x(a.score)}" cy="${cy}" r="${j===0?6:4}" fill="${j===0?'#7955a4':'#c8a9d8'}" stroke="#fff" stroke-width="1.5"/>`).join('')}<text x="630" y="${cy+4}" text-anchor="middle">${pct(row.a.skipped,row.a.total)}</text><title>${row.c}: ML Engineering ${mean(row.teams[0])}, Sales ${mean(row.teams[1])}; pooled mean ${mean(row.a)}</title></a>`;}).join('')}</svg>`;
 const gap=[...rows].sort((a,b)=>b.gap-a.gap)[0],skip=[...rows].sort((a,b)=>b.a.skipped/b.a.total-a.a.skipped/a.a.total)[0];
 const findings=[['Lowest pooled mean',rows[0].c,mean(rows[0].a)+' / 3'],['Largest team difference',gap.c,gap.gap.toFixed(2)+' pts'],['Highest opt-out share',skip.c,pct(skip.a.skipped,skip.a.total)]];
 $('initial-findings').innerHTML=findings.map(([label,c,value])=>`<button type="button" class="finding" data-topic="${esc(c)}"><span class="finding-label">${label}</span><strong>${esc(c)}</strong><b>${value}</b></button>`).join('');
}
function renderTopics(){let rows=topicStats(roles);rows.sort((a,b)=>state.sort==='low'?a.a.score-b.a.score:state.sort==='gap'?b.gap-a.gap:a.c.localeCompare(b.c));$('topic-grid').innerHTML=rows.map(({c,a})=>`<button type="button" class="topic-card" data-topic="${esc(c)}" aria-haspopup="dialog"><span class="topic-icon" aria-hidden="true">${context[c][0]}</span><span><strong class="topic-name">${esc(c)}</strong><small>${itemsIn(c).length} questions · ${a.skipped} opt-outs</small></span><strong class="topic-value" aria-label="Mean ${mean(a)} out of 3">${mean(a)}</strong></button>`).join('');}
function renderDashboard(){renderMetrics();renderComparison();renderPriority();renderTopics();}
let returnFocus=null,reportUrl=null;
function openDialog(id,trigger){document.querySelectorAll('dialog[open]').forEach(d=>d.close());returnFocus=trigger||document.activeElement;$(id).showModal();document.body.classList.add('modal-open');if(id==='questions-dialog')$('question-search').focus({preventScroll:true});if(id==='report-dialog')reportSelectionChanged();}
function openQuestions(category='all',trigger){state.category=category;state.search='';$('question-search').value='';renderExplorer();openDialog('questions-dialog',trigger);}
function renderChips(){$('topic-filter').innerHTML=['all',...categories].map(c=>`<button type="button" data-category="${esc(c)}" aria-pressed="${state.category===c}">${c==='all'?'All topics':esc(c)}</button>`).join('');}
function renderTopicSummary(){const c=state.category,items=c==='all'?topics:itemsIn(c);$('topic-detail').innerHTML=`<h3>${c==='all'?'All topics':esc(c)}</h3><p>${c==='all'?'Browse the scenarios behind the dashboard.':esc(context[c][1])}</p><div class="summary-teams">${selectedRoles().map(r=>{const a=aggregate([r],state.wording,items);return `<span><strong>${esc(r.label)} ${mean(a)} / 3</strong> · ${a.answered} scored · ${a.skipped} opt-outs</span>`;}).join('')}</div>`;}
function answerCard(t,r){const f=t.forms[state.wording==='generic'?'generic':r.id],c=counts(r,state.wording,t),a=aggregate([r],state.wording,[t]);return `<article class="answer-card"><h4>${esc(r.label)}</h4><p class="scenario">${esc(f.question)}</p><div class="answer-meta">Mean ${mean(a)} / 3 · ${a.answered} scored · ${a.skipped} opt-outs</div>${stack(a,r.label)}<ul class="answers">${c.map((n,i)=>`<li class="answer-row"><span class="scale-tag" aria-label="${i===4?'Opt-out':'Score '+i}">${i===4?'–':i}</span><span>${esc(i===4?'Prefer not to answer':f.options[i])}</span><strong>${n}<small>${pct(n,r.people)}</small></strong></li>`).join('')}</ul></article>`;}
function renderQuestions(){const visible=topics.filter(t=>(state.category==='all'||t.category===state.category)&&fuzzyQuestionMatch(t,state.search));$('question-count').textContent=`${visible.length} of 30 questions`;$('question-empty').hidden=visible.length>0;const rs=selectedRoles();$('question-list').innerHTML=visible.map(t=>`<details class="question-card" id="question-${t.number}"><summary><span><small>${esc(t.category)} · ${t.number.toString().padStart(2,'0')}</small><strong>${esc(t.label.charAt(0).toUpperCase()+t.label.slice(1))}</strong></span></summary><div class="question-content">${t.number>=26?'<p class="context-note">This question concerns perceptions of organisational practice, rather than individual technical behaviour.</p>':''}<div class="answer-grid ${rs.length===1?'single':''}">${rs.map(r=>answerCard(t,r)).join('')}</div></div></details>`).join('');}
function renderExplorer(){renderChips();renderTopicSummary();renderQuestions();$('question-wording').value=state.wording;}
function reportEvidence(){return topics.map(t=>({id:t.number,topic:t.category,title:t.label,teams:roles.map(r=>{const a=aggregate([r],state.wording,[t]);return {team:r.label,answersByScore:a.counts.slice(0,4),scored:a.answered,optOuts:a.skipped,mean:a.score};})}));}
function selectedPreferences(){return {intensity:$('manager-intensity').value,measureShape:$('manager-shape').value,scope:$('manager-scope').value,team:$('manager-team').value};}
function reportSelectionChanged(){$('report-context').textContent=`Wording: ${state.wording==='generic'?'Generic':'Role-specific'} · 30 synthetic items · both team summaries included.`;$('report-result').hidden=true;$('report-preview').value='';$('report-status').textContent='';if(reportUrl){URL.revokeObjectURL(reportUrl);reportUrl=null;}$('download-report').removeAttribute('href');}
function generateReport(){try{const report=window.HCPSL_LOCAL_REPORT.build({evidence:reportEvidence(),preferences:selectedPreferences()});$('report-preview').value=report;$('report-result').hidden=false;if(reportUrl)URL.revokeObjectURL(reportUrl);reportUrl=URL.createObjectURL(new Blob([report],{type:'text/plain;charset=utf-8'}));$('download-report').href=reportUrl;$('report-status').textContent='Report prepared locally. Nothing has been sent.';}catch(error){$('report-status').textContent=error.message||'The report could not be prepared.';}}
function changeWording(value){state.wording=value;$('wording-filter').value=value;$('question-wording').value=value;renderDashboard();if($('questions-dialog').open)renderExplorer();reportSelectionChanged();}
document.addEventListener('click',e=>{const topic=e.target.closest('[data-topic]');if(topic){e.preventDefault();openQuestions(topic.dataset.topic,topic);return;}const opener=e.target.closest('[data-open]');if(opener){openDialog(opener.dataset.open,opener);return;}const closer=e.target.closest('[data-close]');if(closer)closer.closest('dialog').close();});
document.querySelectorAll('dialog').forEach(dialog=>{dialog.addEventListener('close',()=>{if(!document.querySelector('dialog[open]'))document.body.classList.remove('modal-open');if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});});dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();});});
$('search-questions').addEventListener('click',e=>openQuestions('all',e.currentTarget));
$('topic-filter').addEventListener('click',e=>{const b=e.target.closest('[data-category]');if(!b)return;state.category=b.dataset.category;renderExplorer();[...$('topic-filter').querySelectorAll('button')].find(x=>x.dataset.category===state.category)?.focus({preventScroll:true});});
$('question-search').addEventListener('input',e=>{state.search=e.target.value;renderQuestions();});
$('clear-search').addEventListener('click',()=>{state.search='';$('question-search').value='';renderQuestions();$('question-search').focus({preventScroll:true});});
$('team-filter').addEventListener('change',e=>{state.team=e.target.value;renderExplorer();});
$('wording-filter').addEventListener('change',e=>changeWording(e.target.value));$('question-wording').addEventListener('change',e=>changeWording(e.target.value));
$('topic-sort').addEventListener('change',e=>{state.sort=e.target.value;renderTopics();});
['manager-intensity','manager-shape','manager-scope','manager-team'].forEach(id=>$(id).addEventListener('change',reportSelectionChanged));
$('generate-report').addEventListener('click',generateReport);
$('copy-report').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('report-preview').value);$('report-status').textContent='Report copied.';}catch{$('report-preview').focus();$('report-preview').select();$('report-status').textContent='Use your browser’s copy command to copy the selected report.';}});
renderDashboard();
// Support incoming links while keeping questions out of the main document flow.
if(['#questions','#detail'].includes(location.hash))openQuestions();
if(['#manager-portal','#explore'].includes(location.hash))openDialog('report-dialog');
if(location.hash==='#method')openDialog('method-dialog');
window.HCPSL_MODEL={counts,aggregate,topics,roles,fuzzyQuestionMatch,normalise};
