import './browser-ai.js';
// Run one local request at a time so model state and cache remain consistent.
let queue = Promise.resolve();
self.addEventListener('message', event => {
  const {id,prompt,maxTokens} = event.data;
  queue = queue.catch(()=>{}).then(async()=>{
    try {
      const text = await self.HCPSL_BROWSER_AI.runLocal(prompt, (progress,partial)=>self.postMessage({id,progress,partial}), undefined, maxTokens);
      self.postMessage({id,text});
    } catch (error) { self.postMessage({id,error:String(error.message||error)}); }
  });
});
