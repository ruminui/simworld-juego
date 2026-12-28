import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
test('neighborhood engine and UI cached with existing app, optional soundtrack remains optional',async()=>{
 const sw=fs.readFileSync(new URL('../app/sw.js',import.meta.url),'utf8');let install,files,optional;
 vm.runInNewContext(sw,{caches:{open:async()=>({addAll:async xs=>{files=xs},add:async p=>{optional=p;throw Error('fixture absent')}})},self:{addEventListener:(k,f)=>{if(k==='install')install=f}}});
 let p;install({waitUntil:v=>p=v});await p;
 assert(files.includes('./neighborhood.mjs'));assert(files.includes('./neighborhood-ui.mjs'));assert(files.includes('./districts.mjs'));assert.equal(optional,'./costa-de-feria.mp3');
});
