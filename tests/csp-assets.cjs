// Build regression: every executable HTML script must satisfy script-src 'self'.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const root=path.join(__dirname,'..');
for(const file of ['index.html','public/index.html']){
 const html=fs.readFileSync(path.join(root,file),'utf8');
 const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
 assert.ok(scripts.length>=3,`${file}: dashboard assets must be included`);
 for(const [,attrs,body] of scripts){
  const src=attrs.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1];
  assert.ok(src,`${file}: inline script blocked by production CSP`);
  assert.ok(!body.trim(),`${file}: script body must be external`);
  assert.match(src,/^\.\/[\w.-]+\.js$/,`${file}: expected same-origin asset`);
  // Root HTML is a preview mirror; production assets are in public/.
  const asset=path.join(root,'public',src);
  assert.ok(fs.existsSync(asset),`${file}: missing ${src}`);
  const syntax=spawnSync(process.execPath,['--check',asset],{encoding:'utf8'});
  assert.equal(syntax.status,0,syntax.stderr);
 }
 assert.doesNotMatch(html,/\son\w+\s*=\s*["']/i,`${file}: inline event handler`);
 assert.doesNotMatch(html,/(?:href|src)\s*=\s*["']\s*javascript:/i);
}
console.log('PASS: both HTML entry points use only existing, syntactically valid external scripts; no inline event handlers.');
