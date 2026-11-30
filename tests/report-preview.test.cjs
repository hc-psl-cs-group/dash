const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const sandbox = { module: { exports: {} } };
vm.runInNewContext(fs.readFileSync('public/report-preview.js', 'utf8'), sandbox);
const { buildLocalReport, buildReportPresets, formatPredefinedReport, formatNotesAdaptation, preferenceKey, sentenceCount } = sandbox.module.exports;

const categories = ['Password management','Email use','Internet use','Social media use','Mobile devices','Information handling','Incident reporting','Training and policy','Security culture'];
const evidence = Array.from({ length: 30 }, (_, index) => ({
  id: index + 1,
  topic: categories[index % categories.length],
  title: `Question ${index + 1}`,
  teams: [
    { team: 'ML Engineering', answersByScore: [0,0,0,24], scored: 24, optOuts: 0 },
    { team: 'Sales', answersByScore: [24,0,0,0], scored: 24, optOuts: 0 }
  ]
}));
const payload = { evidence, preferences: { intensity: 'cautious', measureShape: 'pilot', scope: 'team', team: 'sales' } };
const one = buildLocalReport(payload);
const two = buildLocalReport(payload);
assert.equal(one, two, 'a preference combination always returns its same predefined text');
assert.equal(sentenceCount(one), 10);
assert.equal(one.split(/\n\s*\n/).length, 3, 'the report is formatted in three paragraphs');
assert.match(one, /all 30 questionnaire items/);
assert.match(one, /1,440 answer opportunities/);
assert.match(one, /Sales averages 0\.00 \/ 3/);
assert.match(one, /one limited, reversible pilot/);
assert.match(one, /discussion focused on Sales/);
assert.match(one, /do not establish causes or statistical significance/);

const presets = buildReportPresets({ evidence });
assert.equal(Object.keys(presets).length, 54, 'all 3×3×3×2 preference combinations have a prepared text');
const expected = new Set();
for (const intensity of ['cautious','balanced','ambitious']) for (const shape of ['few-large','many-small','pilot']) for (const scope of ['organisation','team','both']) for (const team of ['ml','sales']) {
  expected.add(preferenceKey({ intensity, measureShape: shape, scope, team }));
}
assert.deepEqual(new Set(Object.keys(presets)), expected);
for (const report of Object.values(presets)) {
  assert.equal(sentenceCount(report), 10);
  assert.equal(report.split(/\n\s*\n/).length, 3);
}
assert.notEqual(presets[preferenceKey({ intensity:'cautious', measureShape:'pilot', scope:'team', team:'sales' })], presets[preferenceKey({ intensity:'ambitious', measureShape:'pilot', scope:'team', team:'sales' })], 'intensity changes the prepared approach');
assert.notEqual(presets[preferenceKey({ intensity:'cautious', measureShape:'pilot', scope:'team', team:'sales' })], presets[preferenceKey({ intensity:'cautious', measureShape:'pilot', scope:'team', team:'ml' })], 'team selection changes the selected context');

assert.equal(formatNotesAdaptation(one, one), one, 'a note adaptation may preserve the approved report exactly');
assert.throws(() => formatNotesAdaptation(one, one.replaceAll('1,440', '1,400')), /changed or omitted/);
assert.throws(() => formatPredefinedReport(one.replace(/\n\n/g, ' ')), /three-paragraph/);
assert.throws(() => buildReportPresets({ evidence: evidence.slice(0, 29) }), /all 30 survey items/);
const topicContext = {};
vm.runInNewContext(fs.readFileSync('public/data.js','utf8').replace('window.HCPSL_TOPICS','topics'), topicContext);
const appSource = fs.readFileSync('public/app.js','utf8');
const aggregateContext = { roles: [{id:'ml',label:'ML Engineering',people:24},{id:'sales',label:'Sales',people:24}] };
vm.createContext(aggregateContext);
vm.runInContext(appSource.slice(appSource.indexOf('function counts('),appSource.indexOf('const selectedRoles=')),aggregateContext);
const realEvidence = topicContext.topics.map(topic => ({
  id: topic.number,
  topic: topic.category,
  title: topic.label,
  teams: aggregateContext.roles.map(role => {
    const result = aggregateContext.aggregate([role],'tailored',[topic]);
    return { team: role.label, answersByScore: result.counts.slice(0,4), scored: result.answered, optOuts: result.skipped };
  })
}));
const currentStudyView = buildLocalReport({ evidence: realEvidence, preferences: { intensity:'balanced', measureShape:'many-small', scope:'organisation', team:'ml' } });
assert.match(currentStudyView,/Across 1,440 answer opportunities, 1,320 responses were scored and 120 were opt-outs/);
assert.match(currentStudyView,/overall mean is 1\.91 \/ 3/);
assert.equal(Object.keys(buildReportPresets({evidence:realEvidence})).length,54,'the live synthetic source values generate the complete 54-report set');
console.log('PASS: 54 deterministic report presets, three paragraphs, 10 base sentences, and numeric-preservation checks.');
