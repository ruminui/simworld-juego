import test from 'node:test';
import assert from 'node:assert/strict';
import {FAIRS,stands,fairDraft} from '../app/community-fair.mjs';
const draft={fair:'local',name:'Prototipo de ejemplo',kind:'Tecnología',idea:'Un pequeño juego educativo'};
test('three thematic fairs, six fictional stands, unique IDs',()=>{assert.equal(Object.keys(FAIRS).length,3);let ids=Object.keys(FAIRS).flatMap(k=>stands(k).map(s=>s.id));assert.equal(ids.length,6);assert.equal(new Set(ids).size,6)});
test('search by local scenario and no cross-sector mixing',()=>{assert.equal(stands('local','diseño').length,1);assert.deepEqual(stands('industry','portuaria'),[]);assert.deepEqual(stands('__proto__'),[])});
test('new draft explicitly not commercial or publicly submitted',()=>{const r=fairDraft(draft);assert(r.ok);assert.equal(r.draft.status,'PENDING_REVIEW');assert.equal(r.draft.commercial,false);assert.equal(r.draft.fair,'local')});
test('invalid fields, private contact and long idea rejected',()=>{for(const bad of [{name:'a@b.com'},{idea:'tel 123456789'},{kind:'secret'},{fair:'__proto__'},{idea:'x'.repeat(241)}])assert.equal(fairDraft({...draft,...bad}).ok,false)});
