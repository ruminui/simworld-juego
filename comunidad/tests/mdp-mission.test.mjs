import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {buildRoadGraph,startCity,walkCity,initCity} from '../app/mdp.mjs';
import {localPaths,startMission,planMission,missionDistance,actionMission,MISSION_LIMITS} from '../app/mdp-mission.mjs';
const d=JSON.parse(fs.readFileSync(new URL('../app/mdp-roads.json',import.meta.url),'utf8')),g=buildRoadGraph(d);
function arrive(t){const n=t.mission.target.node;Object.assign(t,{node:n,next:null,edge:null,offset:0,x:g.point(n)[0],y:g.point(n)[1]});}
test('route targets bounded and connected across all named spawns',()=>{
 let supported=0;for(const p of d.places){const t=startCity(g,p[0]);const target=planMission(g,t.node);if(!target)continue;supported++;assert.ok(target.meters>=160&&target.meters<=420);assert.equal(target.route[0],t.node);assert.equal(target.route.at(-1),target.node);
 for(let i=1;i<target.route.length;i++)assert.ok(g.adj[target.route[i-1]].some(e=>e.to===target.route[i]));}
 assert.ok(supported>=100);console.log('Supported districts:',supported,'/',d.places.length);
});
test('three distinct stops settle exactly 30 points with no repeat payout',()=>{ const t=startCity(g);assert.equal(startMission(g,t),true);assert.equal(startMission(g,t),false);
 const nodes=[];for(let i=1;i<=3;i++){assert.ok(t.mission.target);nodes.push(t.mission.target.node);arrive(t);assert.equal(actionMission(g,t),true);assert.equal(t.mission.served,i);assert.equal(t.mission.score,i*10);}
 assert.equal(new Set(nodes).size,3);assert.equal(t.mission.status,'complete');assert.equal(t.mission.target,null);assert.equal(actionMission(g,t),false);assert.equal(startMission(g,t),false);assert.equal(t.mission.score,30);});
test('distant A provides street info, never credits a stop',()=>{const t=startCity(g);startMission(g,t);assert.ok(missionDistance(g,t)>28);walkCity(g,t,0,0,true);assert.equal(t.mission.score,0);assert.match(t.log,/referencia cartográfica/);});
test('proximity alone on wrong edge cannot credit a stop',()=>{const t=startCity(g);startMission(g,t);const target=t.mission.target.node;const pos=g.point(target);t.x=pos[0];t.y=pos[1];assert.equal(actionMission(g,t),false);assert.equal(t.mission.score,0);});
test('pause blocks starts, progression and awards',()=>{const t=startCity(g);t.paused=true;assert.equal(startMission(g,t),false);t.paused=false;startMission(g,t);arrive(t);t.paused=true;assert.equal(actionMission(g,t),false);assert.equal(walkCity(g,t,0,0,true),false);assert.equal(t.mission.score,0);});
test('short disconnected road has no mission and remains explorable',()=>{const small={adj:[[{to:1,id:0}],[{to:0,id:0}]],segments:[{len:10}],point:i=>[i*10,0]};const t={phase:'playing',node:0,next:null};assert.equal(planMission(small,0),null);assert.equal(startMission(small,t),false);assert.match(t.log,/seguir explorando/);});
test('bounded Dijkstra rejects invalid inputs',()=>{assert.throws(()=>localPaths(g,-1));assert.throws(()=>localPaths(g,0,100000));assert.throws(()=>localPaths(g,0,NaN));});
test('distance and action use actual road movement, not teleport or real currency',()=>{const t=startCity(g,'Centro');startMission(g,t);const point=t.mission.target.route[1],p=g.point(point);const dx=p[0]-t.x,dy=p[1]-t.y;const before=missionDistance(g,t);const direction=Math.abs(dx)>Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)];assert.equal(walkCity(g,t,...direction,false),true);assert.ok(t.x!==g.point(t.mission.visited[0])[0]||t.y!==g.point(t.mission.visited[0])[1]);assert.equal(t.mission.score,0);assert.ok(before>=0);});
test('no repeated target even if a circuit ends before three',()=>{let t=startCity(g,'Los Acantilados');startMission(g,t);while(t.mission.status==='active'){arrive(t);actionMission(g,t)}assert.equal(new Set(t.mission.visited).size,t.mission.visited.length);assert.ok(t.mission.score<=30);});
test('all 109 circuits finish by using the directional hints and normal controls, no teleport', async()=>{
 const {missionHint}=await import('../app/mdp.mjs');const dir={'→ derecha':[1,0],'← izquierda':[-1,0],'↑ arriba':[0,-1],'↓ abajo':[0,1]};
 let count=0;for(const p of d.places){const t=startCity(g,p[0]);assert.ok(startMission(g,t));for(let i=0;i<240&&t.mission.status==='active';i++){const h=missionHint(g,t),v=dir[h];assert.ok(walkCity(g,t,...(v||[0,0]),!v));}
 assert.equal(t.mission.status,'complete',p[0]);assert.equal(t.mission.score,30);assert.equal(new Set(t.mission.visited).size,4);count++;}
 assert.equal(count,109);
});
