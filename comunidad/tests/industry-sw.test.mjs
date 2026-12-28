import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const sw=fs.readFileSync(new URL('../app/sw.js',import.meta.url),'utf8');
test('service worker caches both industry modules; missing optional media cannot abort',async()=>{
 let install,required,optional;const cache={addAll:async files=>{required=files},add:async p=>{optional=p;throw Error('optional absent')}};
 vm.runInNewContext(sw,{caches:{open:async()=>cache},self:{addEventListener:(k,fn)=>{if(k==='install')install=fn}}});
 let pending;install({waitUntil:p=>pending=p});await pending;assert(required.includes('./industry.mjs'));assert(required.includes('./industry-ui.mjs'));assert(required.includes('./industry-directory.mjs'));assert(required.includes('./industry-directory-ui.mjs'));assert.equal(optional,'./costa-de-feria.mp3');
});
test('mandatory cache failure is not concealed',async()=>{
 let install;vm.runInNewContext(sw,{caches:{open:async()=>({addAll:async()=>{throw Error('required missing')},add:async()=>{throw Error('should not run')}})},self:{addEventListener:(k,fn)=>{if(k==='install')install=fn}}});
 let pending;install({waitUntil:p=>pending=p});await assert.rejects(pending,/required missing/);
});
