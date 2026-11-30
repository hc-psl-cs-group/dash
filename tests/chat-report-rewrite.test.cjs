const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const app = fs.readFileSync('public/app.js', 'utf8');
const server = fs.readFileSync('server.mjs', 'utf8');
const html = fs.readFileSync('public/index.html', 'utf8');

const chatStart = app.indexOf("$('chat-form').addEventListener('submit'");
const chatEnd = app.indexOf('\nfunction setChatOpen(open)', chatStart);
assert(chatStart >= 0 && chatEnd > chatStart, 'OpenAI chatbot submit flow is present');
const chatFlow = app.slice(chatStart, chatEnd);
assert.match(chatFlow, /runOpenAiChat\(chatHistory\.slice\(-8\)/);
assert.doesNotMatch(chatFlow, /Groq|streamGroq|report-preview|previousDraft|rewrite/i, 'chat cannot rewrite or replace reports');
assert.ok(/async function runOpenAiChat\(history,signal,onToken\).*\/api\/chat/.test(app), 'chat calls the protected OpenAI route');
assert.ok(/This assistant does not create, edit or rewrite manager reports/.test(server), 'assistant prompt prohibits report editing');
assert.doesNotMatch(html, /data-chat-prompt="[^"]*(?:rewrite|report|improve)/i);
assert.doesNotMatch(html, /id="chat-use-report"/);
assert.match(html, /id="chat-status"[^>]*aria-live="polite"/);
assert.match(html, /id="chat-clear"/);
assert.match(html, /id="chat-stop"/);
console.log('PASS: the chatbot stays conversational and cannot rewrite, replace or manually edit a manager report.');

const runStart=app.indexOf('async function runOpenAiChat(');
const runEnd=app.indexOf("$('chat-form').addEventListener('submit'",runStart);
assert.ok(runStart>=0&&runEnd>runStart,'the streaming OpenAI client helper is present');
const parts=[
  'data: {"event":"delta","text":"Hello"}\n\n',
  'data: {"event":"delta","text":" there"}\n\n',
  'data: {"event":"done","model":"gpt-5.6-luna"}\n\n'
].map(value=>Buffer.from(value));
const bytes=Buffer.concat(parts),captured={request:null,tokens:[]};
const context={
  managerService:{aiModel:'gpt-5.6-luna'},serverChatReady:()=>true,apiUrl:path=>path,
  currentReportSelection:()=>({evidence:Array.from({length:30},(_,index)=>({id:index+1,topic:'Topic',teams:[{team:'ML Engineering',mean:2,scored:10,optOuts:1},{team:'Sales',mean:1.8,scored:9,optOuts:2}]})),preferences:{intensity:'balanced'}}),
  compactChatEvidence:items=>items.map(item=>[item.id,item.topic,...item.teams.map(team=>[team.team,team.mean,team.scored,team.optOuts])]),
  fetch:async(url,options)=>{captured.request={url,options,body:JSON.parse(options.body)};return {ok:true,body:new ReadableStream({start(controller){controller.enqueue(bytes.subarray(0,23));controller.enqueue(bytes.subarray(23,71));controller.enqueue(bytes.subarray(71));controller.close();}})};},
  TextDecoder
};
vm.createContext(context);
vm.runInContext(app.slice(runStart,runEnd)+'\nthis.runChat=runOpenAiChat;',context);
(async()=>{
  const result=await context.runChat([{role:'user',content:'hello'}],new AbortController().signal,(piece)=>captured.tokens.push(piece));
  assert.equal(result.reply,'Hello there');
  assert.equal(result.model,'gpt-5.6-luna');
  assert.deepEqual(captured.tokens,['Hello',' there'],'chat text is surfaced as stream deltas');
  assert.equal(captured.request.url,'/api/chat');
  assert.equal(captured.request.options.credentials,'same-origin');
  assert.equal(captured.request.body.evidence.length,30);
  assert.equal(captured.request.body.history.at(-1).content,'hello');
  console.log('PASS: OpenAI stream chunks render incrementally through the protected same-origin chatbot route.');
  const serverSource=fs.readFileSync('server.mjs','utf8');
  const serverStart=serverSource.indexOf('async function streamModel(messages,res)');
  const serverEnd=serverSource.indexOf('\nfunction actionOptions(p)',serverStart);
  assert.ok(serverStart>=0&&serverEnd>serverStart,'the protected server stream helper is present');
  const upstream=Buffer.from('event: response.output_text.delta\ndata: {"type":"response.output_text.delta","delta":"Hello"}\n\nevent: response.output_text.delta\ndata: {"type":"response.output_text.delta","delta":" there"}\n\nevent: response.completed\ndata: {"type":"response.completed"}\n\n');
  const serverContext={AI_API_KEY:'test-key',AI_MODEL:'gpt-5.6-luna',AI_REASONING_EFFORT:'medium',AI_API_URL:'https://api.openai.com/v1/responses',USE_CHAT_COMPLETIONS:false,AbortController,TextDecoder,setTimeout,clearTimeout,fetch:async(url,options)=>{captured.serverRequest={url,body:JSON.parse(options.body)};return {ok:true,body:new ReadableStream({start(controller){controller.enqueue(upstream.subarray(0,45));controller.enqueue(upstream.subarray(45));controller.close();}})};}};
  vm.createContext(serverContext);
  vm.runInContext(serverSource.slice(serverStart,serverEnd)+'\nthis.testStreamModel=streamModel;',serverContext);
  const downstream={headersSent:false,destroyed:false,output:'',once(){},off(){},writeHead(status,headers){this.status=status;this.headers=headers;this.headersSent=true;},write(text){this.output+=text;},end(){this.ended=true;}};
  await serverContext.testStreamModel([{role:'developer',content:'instructions'},{role:'user',content:'hello'}],downstream);
  assert.equal(captured.serverRequest.body.model,'gpt-5.6-luna');
  assert.equal(captured.serverRequest.body.reasoning.effort,'medium');
  assert.equal(captured.serverRequest.body.stream,true);
  assert.equal(captured.serverRequest.body.max_output_tokens,1200);
  assert.equal(downstream.status,200);
  assert.equal(downstream.headers['Content-Type'],'text/event-stream; charset=utf-8');
  assert.ok(/\"text\":\"Hello\"/.test(downstream.output)&&/\"text\":\" there\"/.test(downstream.output),'server forwards both streamed text chunks');
  assert.match(downstream.output,/"event":"done"/);
  assert.equal(downstream.ended,true);
  console.log('PASS: the protected server streams GPT-5.6 Luna Responses API deltas to the browser.');
})().catch(error=>{console.error(error);process.exitCode=1;});
