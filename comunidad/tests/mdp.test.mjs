import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import {buildRoadGraph,startCity,walkCity} from '../app/mdp.mjs';
const d=JSON.parse(fs.readFileSync(new URL('../app/mdp-roads.json',import.meta.url),'utf8'));const g=buildRoadGraph(d);
test('OSM data covers full city rectangle; roads, named areas and projection valid',()=>{
 assert.equal(d.license,'ODbL-1.0');assert.deepEqual(d.bbox,[-38.14,-57.7,-37.88,-57.49]);assert.equal(d.roads.length,6018);assert.equal(d.places.length,109);assert.equal(d.nodes.length/2,28419);assert.ok(g.segments.length>39000);
 for(let i=0;i<d.nodes.length;i+=2){assert.ok(d.nodes[i]>=0&&d.nodes[i]<=d.extent[0]);assert.ok(d.nodes[i+1]>=0&&d.nodes[i+1]<=d.extent[1]);}
 for(const name of ['Centro','La Perla','Playa Grande','Faro Norte','Alfar','Los Acantilados','Parque Luro'])assert.ok(d.places.some(p=>p[0]===name));
});
test('every listed district is a playable spawn on road data',()=>{for(const p of d.places){const t=startCity(g,p[0]);assert.equal(t.mode,'mdp');assert.ok(g.adj[t.node].length);assert.deepEqual([t.x,t.y],g.point(t.node));}});
test('actual avatar motion stays on the connected road segment',()=>{const t=startCity(g);const a=[t.x,t.y];for(let i=0;i<150;i++){const dirs=[[1,0],[0,1],[-1,0],[0,-1]];walkCity(g,t,...dirs[Math.floor(i/20)%4],i%10===0);if(t.next!==null){const s=g.segments[t.edge];assert.ok([s.a,s.b].includes(t.node));assert.ok(t.offset>=0&&t.offset<=s.len);const p=g.point(t.node),q=g.point(t.next);assert.ok(Math.abs(t.x-(p[0]+(q[0]-p[0])*t.offset/s.len))<1e-6);assert.ok(Math.abs(t.y-(p[1]+(q[1]-p[1])*t.offset/s.len))<1e-6);}else assert.deepEqual([t.x,t.y],g.point(t.node));}assert.notDeepEqual([t.x,t.y],a);});
test('A reveals named street and district, pause and malformed controls nonmutating',()=>{const t=startCity(g);walkCity(g,t,0,0,true);assert.match(t.log,/referencia cartográfica/);assert.match(t.log,/Centro/);t.paused=true;const before=JSON.stringify(t);assert.equal(walkCity(g,t,1,0,true),false);assert.equal(JSON.stringify(t),before);t.paused=false;assert.equal(walkCity(g,t,1,1),false);});
test('spatial index returns full graph at overview and fewer roads at close zoom',()=>{assert.equal(g.visible(0,0,...d.extent).length,g.segments.length);const t=startCity(g);let roads=g.visible(t.x-500,t.y-500,t.x+500,t.y+500);assert.ok(roads.length>0&&roads.length<g.segments.length/10);});
test('invalid road indices rejected',()=>{assert.throws(()=>buildRoadGraph({...d,roads:[[0,0,0,d.nodes.length]]}),/Tramo/);});
