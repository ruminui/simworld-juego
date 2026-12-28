import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createRequire} from 'node:module';
import {buildRoadGraph,startCity,walkCity,initCity} from '../app/mdp.mjs';
import {defaultAvatar} from '../app/avatar.mjs';
import {neighborhoodBoard} from '../app/neighborhood.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const g=buildRoadGraph(JSON.parse(fs.readFileSync(new URL('../app/mdp-roads.json',import.meta.url),'utf8')));
function canvas(){const c=createCanvas(1440,810);c.style={};c.getBoundingClientRect=()=>({width:1440,height:810,left:0,top:0});return c;}
test('real graph integrates idle traffic on independent canvas without repainting background',()=>{
 const a=canvas(),b=canvas(),t=startCity(g,'Centro'),counts=[],v=initCity(a,g,defaultAvatar(),b,{onTraffic:n=>counts.push(n)});
 v.resize();v.render(t);const static1=a.toBuffer('image/png'),dynamic1=b.toBuffer('image/png'),initial=v.metrics().staticPaints;
 for(let n=0;n<20;n++){walkCity(g,t);v.render(t)}
 assert.deepEqual(a.toBuffer('image/png'),static1);assert.notDeepEqual(b.toBuffer('image/png'),dynamic1);
 assert.equal(v.metrics().staticPaints,initial);assert.ok(counts.some(n=>n>0));assert.ok(v.metrics().actorCount<=36);
 v.setTraffic(false);const off=b.toBuffer('image/png');for(let n=0;n<20;n++){walkCity(g,t);v.render(t)}
 assert.deepEqual(b.toBuffer('image/png'),off);assert.equal(v.metrics().actorCount,0);
 v.setTraffic(true);assert.ok(v.metrics().actorCount>0);
 v.overview();assert.equal(v.metrics().actorCount,0);
});
test('overview event badges change static pixels, not the graph or player',()=>{
 const a=canvas(),b=canvas(),t=startCity(g,'Centro'),v=initCity(a,g,defaultAvatar(),b);v.resize();v.render(t);v.overview();
 const before=a.toBuffer('image/png'),player=JSON.stringify(t);
 v.setEventDistricts(neighborhoodBoard(1).map(e=>e.district));
 assert.notDeepEqual(a.toBuffer('image/png'),before);assert.equal(JSON.stringify(t),player);
 v.setEventDistricts(['not-a-district']);assert.deepEqual(a.toBuffer('image/png'),before);
});
test('legacy canvas-only renderer does not redraw over idle player',()=>{
 const a=canvas(),t=startCity(g),v=initCity(a,g,defaultAvatar());v.resize();v.render(t);const first=a.toBuffer('image/png');
 for(let n=0;n<20;n++){walkCity(g,t);v.render(t)}
 assert.deepEqual(a.toBuffer('image/png'),first);
});
