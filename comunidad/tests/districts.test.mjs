import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DISTRICTS,districtAnchors,validDistrict} from '../app/districts.mjs';
import {buildRoadGraph,startCity,initCity} from '../app/mdp.mjs';
import {fresh,change,advance,cleanState,socialStatus,districtAction,districtProgress,socialQuote,applySocial} from '../app/engine.mjs';
const data=JSON.parse(fs.readFileSync(new URL('../app/mdp-roads.json',import.meta.url)));
const graph=buildRoadGraph(data);
const start=()=>change(change(fresh(),'open'),'stock',20);
test('seven real OSM named points reproduced exactly without fake boundaries',()=>{
 const anchors=districtAnchors(data);assert.equal(anchors.length,7);assert.equal(new Set(anchors.map(a=>a.id)).size,7);
 for(const a of anchors){const p=data.places.find(p=>p[0]===a.name);assert.deepEqual([a.x,a.y],p.slice(1,3));assert.equal(DISTRICTS[a.id].name,a.name);assert.equal(startCity(graph,a.name).node,graph.nearest(a.x,a.y));}
 assert.deepEqual(districtAnchors({places:[]}),[]);assert.equal(validDistrict('__proto__'),false);
});
test('all districts profiles distinct and preferred actions valid',()=>{
 assert.equal(new Set(Object.values(DISTRICTS).map(d=>d.need)).size,7);
 for(const [id,d] of Object.entries(DISTRICTS)){const a=districtAction(d.preferred,id);assert.notEqual(a,null);assert(socialQuote(start(),d.preferred,id).ok);}
 assert.equal(districtAction('trade','puerto').cash,100);assert.equal(districtAction('trade','centro').cash,72);
});
test('district transaction exact, saved and weekly limit across all barrios',()=>{
 const s=start(),t=applySocial(s,'trade','puerto');assert.equal(t.cash,s.cash+100);assert.equal(t.stock,s.stock-5);assert.equal(t.cooperation[0].district,'puerto');
 assert.strictEqual(applySocial(t,'cooperate','constitucion'),t);assert.deepEqual(cleanState(JSON.parse(JSON.stringify(t))),t);
 assert.deepEqual(districtProgress(t,'puerto'),{count:1,goal:true});assert.deepEqual(districtProgress(t,'centro'),{count:0,goal:false});
});
test('another neighborhood following week uses same wallet and correct record',()=>{
 let s=applySocial(start(),'trade','puerto');s=advance(s,0);const t=applySocial(s,'cooperate','constitucion');
 assert.equal(t.cash,s.cash-50);assert.equal(t.reputation,s.reputation+15);assert.equal(t.stock,s.stock);assert.equal(t.cooperation[1].district,'constitucion');assert.equal(socialStatus(t).done,2);
});
test('legacy cooperation entries not attributed to invented barrio',()=>{
 const s=start(),old={...s,cooperation:[{week:1,action:'trade',rep:2}]};assert.deepEqual(cleanState(old),old);assert.equal(districtProgress(old,'centro').count,0);assert.strictEqual(applySocial(old,'trade','centro'),old);
});
test('invalid district blocked without balance reset or repeat vulnerability',()=>{
 const s=start();for(const x of [null,'','constructor','offmap',{}]){assert.strictEqual(applySocial(s,'trade',x),s);assert.strictEqual(change(s,'community',{id:'trade',district:x}),s);}
 const corrupt=cleanState({...s,cooperation:[{week:1,action:'trade',rep:2,district:'unknown'}]});assert.equal(corrupt.cash,s.cash);assert.equal(socialStatus(corrupt).valid,false);
});
test('bounds across all 21 district action variants',()=>{
 for(const district of Object.keys(DISTRICTS))for(const id of ['trade','barter','cooperate']){
  const s={...start(),reputation:99},q=socialQuote(s,id,district),t=applySocial(s,id,district);assert(q.ok);assert.equal(t.cash,s.cash+q.deltaCash);assert.equal(t.stock,s.stock+q.deltaStock);assert.equal(t.reputation,100);
  assert(t.cash>=0&&t.stock>=0);assert.equal(t.cooperation.length,1);assert.equal(t.cooperation[0].district,district);assert.deepEqual(cleanState(t),t);
 }
});
