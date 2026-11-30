const assert = require('node:assert/strict');
const fs = require('node:fs');
const app = fs.readFileSync('public/app.js', 'utf8');
const html = fs.readFileSync('public/index.html', 'utf8');
const server = fs.readFileSync('server.mjs', 'utf8');
const css = fs.readFileSync('public/styles.css', 'utf8');

for (const id of ['manager-intensity','manager-shape','manager-scope','manager-team','manager-notes','generate-report','report-preview','manager-recipient','email-draft']) {
  assert.match(html, new RegExp(`id="${id}"`), `${id} remains available`);
}
assert.match(html, /id="report-preview"[^>]*readonly[^>]*aria-readonly="true"/i, 'the report is read-only');
for (const removed of ['manager-ai-mode','manager-refinement','refine-report','chat-use-report']) assert.doesNotMatch(html, new RegExp(`id="${removed}"`));
assert.doesNotMatch(html, /rewrite the full report|rewrite the current draft|Improve my report/i);
assert.match(html, /Recipient email/);
assert.match(html, /Open email to send/);

assert.ok(/buildPresets\(\{evidence\}\)/.test(app), 'the complete 54-text set is built from all 30 items');
assert.ok(/generatedReports\.has\(activeReportKey\)/.test(app), 'a prepared combination cannot generate a second report');
assert.ok(/sessionStorage\.setItem\(reportCacheStorageKey/.test(app),'generated variants persist for the browser tab session');
assert.ok(/if\(notes\)\{if\(!groqConfigured\(\)\)/.test(app), 'Groq is called only when additional notes exist');
assert.ok(/preparedReport:selection\.base,additionalNotes:notes/.test(app),'Groq receives only the predefined report and additional notes');
assert.ok(/formatNotesAdaptation\(selection\.base,adapted\)/.test(app),'Groq output is validated before it replaces the preset');
assert.ok(/streamGroq\(messages,\(\)=>\{\},reportController\.signal,900\)/.test(app),'note adaptation has a bounded output budget');
assert.ok(!/previousDraft|revisionRequest|isReportRewriteRequest|chat-use-report/.test(app), 'the app contains no previous-draft rewrite path');

assert.ok(/fetch\(apiUrl\('\/api\/chat'\)/.test(app), 'chatbot uses the protected server route');
assert.ok(/compactChatEvidence\(selection\.evidence\)/.test(app), 'chat sends compact summaries for all 30 items');
assert.ok(/function serverChatReady\(\).*aiConfigured/.test(app), 'chat requires a configured, signed-in server model');
assert.ok(app.includes('The protected OpenAI chat service is unreachable. Start the dashboard server and try again.'), 'unreachable service uses the requested status message');
const chatStart=app.indexOf("$('chat-form').addEventListener('submit'"),chatEnd=app.indexOf('\nfunction setChatOpen(open)',chatStart);
assert.ok(chatStart>=0&&chatEnd>chatStart&&!/streamGroq\(/.test(app.slice(chatStart,chatEnd)), 'the chatbot does not call Groq');
assert.ok(/AI_MODEL=process\.env\.AI_MODEL\|\|'gpt-5\.6-luna'/.test(server), 'server defaults to GPT-5.6 Luna');
assert.ok(/AI_REASONING_EFFORT=.*'medium'/.test(server), 'server defaults to medium reasoning');
assert.ok(/GROQ_API_KEY=process\.env\.GROQ_API_KEY\|\|''/.test(server), 'Groq credentials are read only from the server environment');
assert.doesNotMatch(app+server,/gsk_[A-Za-z0-9]+/,'deploy source contains no hard-coded API key');
assert.doesNotMatch(app,/https:\/\/api\.groq\.com/,'the browser never calls the Groq provider directly');
assert.ok(/aiModel:AI_MODEL/.test(server), 'status returns the configured model name');
assert.ok(!/handleReport|\/api\/generate-report/.test(server), 'server has no report rewrite endpoint');

assert.match(css, /\.manager-control-grid\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
assert.match(css, /@media\(max-width:760px\)\{\.manager-control-grid\{grid-template-columns:minmax\(0,1fr\)\}/);
assert.match(css, /\.manager-portal\{box-sizing:border-box;width:100%;max-width:100%;min-width:0;overflow:hidden\}/);
console.log('PASS: one-time 54-choice reports, notes-only Groq, protected GPT-5.6 Luna chatbot wiring, email controls and responsive portal.');
