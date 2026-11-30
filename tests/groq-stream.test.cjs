const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync('public/app.js', 'utf8');
const start = source.indexOf('async function streamGroq(');
const end = source.indexOf('async function runOpenAiChat', start);
assert(start >= 0 && end > start, 'Groq stream helper is present');
assert.doesNotMatch(source, /gsk_[A-Za-z0-9]+/, 'browser source contains no API key');
assert.doesNotMatch(source, /https:\/\/api\.groq\.com/, 'browser never calls Groq directly');
const payload = [
  'data: {"choices":[{"delta":{"content":"Hello"}}]}\r\n\r\n',
  'data: {"choices":[{"delta":{"content":" there"}}]}\r\n\r\n',
  'data: [DONE]\r\n\r\n'
].join('');
const bytes = Buffer.from(payload);
const requestLog = [];
const context = {
  GROQ_MODEL: 'openai/gpt-oss-20b',
  apiUrl: path => path,
  managerService: { groqProxyConfigured: true },
  TextDecoder,
  setTimeout, clearTimeout,
  fetch: async (url, options) => {
    requestLog.push({url, options, body: JSON.parse(options.body)});
    const cuts = [bytes.subarray(0, 19), bytes.subarray(19, 57), bytes.subarray(57)];
    return {ok: true, body: new ReadableStream({start(controller) { cuts.forEach(chunk => controller.enqueue(chunk)); controller.close(); }})};
  }
};
vm.createContext(context);
vm.runInContext(source.slice(start, end) + '\nthis.testStream = streamGroq;', context);
(async () => {
  const tokens = [];
  const reply = await context.testStream([{role:'system',content:'assistant'}, {role:'user',content:'hi'}], piece => tokens.push(piece), new AbortController().signal);
  assert.equal(reply, 'Hello there');
  assert.deepEqual(tokens, ['Hello', ' there']);
  const reportReply = await context.testStream([{role:'system',content:'notes'}, {role:'user',content:'adapt the prepared text'}], () => {}, new AbortController().signal, 900);
  assert.equal(reportReply, 'Hello there');
  assert.equal(requestLog[0].url, '/api/groq');
  assert.equal(requestLog[0].options.credentials, 'same-origin');
  assert.equal(requestLog[0].options.headers.Authorization, undefined, 'the browser never receives an API key');
  assert.equal(requestLog[0].body.model, 'openai/gpt-oss-20b');
  assert.equal(requestLog[0].body.max_completion_tokens, 350, 'chat budget remains concise');
  assert.equal(requestLog[0].body.temperature, 0.75);
  assert.equal(requestLog[1].body.max_completion_tokens, 900, 'note adaptation keeps its bounded response budget');
  context.managerService.groqProxyConfigured = false;
  await assert.rejects(context.testStream([{role:'user',content:'hello'}], () => {}, new AbortController().signal), /not configured on the protected server/);
  assert.equal(requestLog.length, 2, 'the browser does not fall back to a direct provider call');
  context.managerService.groqProxyConfigured = true;
  let rateAttempts = 0;
  const retryWaits = [];
  context.fetch = async (url, options) => {
    rateAttempts++;
    if (rateAttempts === 1) return {ok:false,status:429,headers:{get:()=>null},json:async()=>({error:'Rate limit reached. Try again in 0.001s.'})};
    requestLog.push({url,options,body:JSON.parse(options.body)});
    return {ok:true,body:new ReadableStream({start(controller){controller.enqueue(bytes);controller.close();}})};
  };
  const afterWait = await context.testStream([{role:'user',content:'adapt notes'}],()=>{},new AbortController().signal,900,wait=>retryWaits.push(wait));
  assert.equal(afterWait,'Hello there');
  assert.equal(rateAttempts,2,'a timed 429 response is retried once');
  assert.deepEqual(retryWaits,[1]);
  assert.equal(requestLog.at(-1).url,'/api/groq');
  assert.equal(requestLog.at(-1).body.max_completion_tokens,900);
  const truncated=Buffer.from('data: {"choices":[{"delta":{"content":"partial report"},"finish_reason":null}]}\n\ndata: {"choices":[{"delta":{},"finish_reason":"length"}]}\n\ndata: [DONE]\n\n');
  context.fetch=async()=>({ok:true,body:new ReadableStream({start(controller){controller.enqueue(truncated);controller.close();}})});
  await assert.rejects(context.testStream([{role:'system',content:'notes'},{role:'user',content:'adapt'}],()=>{},new AbortController().signal,900),/Groq stopped at the output-token limit/);
  console.log('PASS: Groq note adaptation streams only through the protected same-origin route; browser source contains no API key.');
})().catch(error => { console.error(error); process.exitCode = 1; });
