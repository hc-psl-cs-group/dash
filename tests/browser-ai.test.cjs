const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('public/browser-ai.js', 'utf8');
function load(api, extras = {}) {
  const context = { window: { ...extras, LanguageModel: api }, DOMException, URL };
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(source, context);
  return context.window.HCPSL_BROWSER_AI;
}

async function main() {
  const prompts = [];
  let destroyed = 0;
  let createOptions;
  const api = load({
    async availability(options) {
      assert.equal(JSON.stringify(options.expectedInputs), JSON.stringify([{ type: 'text', languages: ['en'] }]));
      return 'available';
    },
    async create(options) {
      createOptions = options;
      return {
        async prompt(text) { prompts.push(text); return 'Result: {"ids":[1,4,4,999]}'; },
        destroy() { destroyed++; }
      };
    }
  });
  assert.equal(await api.availability(), 'available');
  assert.equal(api.generateReport, undefined, 'local models no longer provide a report rewrite path');
  assert.equal(api.chat, undefined, 'the floating chatbot is reserved for the configured OpenAI model');
  const questions = Array.from({ length: 30 }, (_, i) => ({ id: i + 1, category: 'Email use', title: 'Question ' + (i + 1), forms: [{ question: 'Question wording ' + i, answers: ['a','b','c','d'] }] }));
  const progress = [];
  const ids = await api.searchQuestions('phising from an unknown sender', questions, message => progress.push(message));
  assert.deepEqual(Array.from(ids), [1, 4]);
  assert.match(prompts[0], /phising from an unknown sender/);
  assert.match(prompts[0], /Question index/);
  assert.equal(createOptions.expectedOutputs[0].languages[0], 'en');
  assert(progress.some(message => /Generating with Chrome’s built-in model/.test(message)));
  assert.equal(destroyed, 1, 'the native search session is released');

  const unsupported = load({ async availability() { return 'unavailable'; }, async create() { throw new Error('should not create'); } });
  assert.equal(await unsupported.availability(), 'unsupported');
  const safariFallback = load(null, { fetch() {}, WebAssembly: {}, isSecureContext: true, navigator: {} });
  assert.equal(await safariFallback.availability(), 'downloadable');
  assert.equal(safariFallback.backend(), 'transformers');
  console.log('PASS: local AI remains available for semantic search only; invalid IDs are filtered and model sessions are released.');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
