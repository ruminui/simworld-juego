import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrafficSampler,drawTraffic,TRAFFIC_LIMITS} from '../app/traffic.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {buildRoadGraph} from '../app/mdp.mjs';
import {performance} from 'node:perf_hooks';

const graphData=JSON.parse(readFileSync(new URL('../app/mdp-roads.json',import.meta.url),'utf8'));
const buf=readFileSync(new URL('../app/mdp-roads.json',import.meta.url));
assert.equal(createHash('sha1').update('blob '+buf.length+'\0').update(buf).digest('hex'),'b36dafe977a4b09f0f16c0b61e815ca942ce7573');
const g=buildRoadGraph(graphData);
const [name,cx,cy]=graphData.places.find(p=>p[0]==='Mar del Plata')||graphData.places[0];
const base={centerX:cx,centerY:cy,span:900,scale:.6,viewport:{left:0,top:0,right:800,bottom:700},project:(x,y)=>[400+(x-cx)*.6,350+(y-cy)*.6]};
const s=createTrafficSampler(g,{seed:1029}),sample=(opts={})=>s.sample({...base,...opts});
test('real base has exact OSM blob and populated graph',()=>{assert.ok(g.segments.length>10000);assert.ok(g.adj.length>10000);console.log({nodeCount:g.adj.length,segments:g.segments.length,anchor:name});});
test('returns fictional visual actors all inside viewport',()=>{let a=sample();assert.ok(a.length>0);assert.ok(a.length<=36);assert.ok(a.every(v=>v.sx>=5&&v.sx<=795&&v.sy>=5&&v.sy<=695));});
test('stable same seed/tick and independent instance',()=>{assert.deepEqual(sample({tick:30}),sample({tick:30}));assert.deepEqual(sample({tick:30}),createTrafficSampler(g,{seed:1029}).sample({...base,tick:30}));});
test('different time and seed alter output',()=>{assert.notDeepEqual(sample({tick:0}),sample({tick:40}));assert.notDeepEqual(sample({tick:0}),createTrafficSampler(g,{seed:1234}).sample(base));});
test('every actor stays on its graph edge; walkers/bikes restricted',()=>{for(let i=0;i<100;i++){for(const a of sample({tick:i*20})){const e=g.adj[a.a].map(v=>g.segments[v.id]).find(r=>[r.a,r.b].includes(a.b));assert.ok(e);const [p,q]=[g.point(a.a),g.point(a.b)];assert.ok(Math.abs((a.x-p[0])*(q[1]-p[1])-(a.y-p[1])*(q[0]-p[0]))<1e-5);assert.ok(a.x>=Math.min(p[0],q[0])-1e-6&&a.x<=Math.max(p[0],q[0])+1e-6);assert.ok(a.y>=Math.min(p[1],q[1])-1e-6&&a.y<=Math.max(p[1],q[1])+1e-6);if(a.kind==='walker')assert.ok(e.type>=4);if(a.kind==='bike')assert.ok(e.type>=3);}}});
test('overview, hidden, invalid span, low scale and invalid tick disable',()=>{for(const opts of [{overview:true},{enabled:false},{span:1e12},{scale:.1},{tick:Infinity},{tick:-1},{viewport:null}])assert.deepEqual(sample(opts),[]);});
test('LOD and cached repeated samples',()=>{let old=s.metrics().rebuilds;for(let tick=0;tick<100;tick++)assert.ok(sample({tick,scale:.25}).length<=12);assert.equal(s.metrics().rebuilds,old);assert.ok(s.metrics().cachedPaths<=36);});
test('delivery route only follows connected graph, invalid route rejected',()=>{const n=g.nearest(cx,cy),adj=g.adj[n][0],route=[n,adj.to],a=sample({deliveryRoute:route});assert.ok(a.some(v=>v.kind==='delivery'));assert.ok(!sample({deliveryRoute:[n,-1]}).some(v=>v.kind==='delivery'));assert.ok(!sample({deliveryRoute:Array(200).fill(n)}).some(v=>v.kind==='delivery'));});
test('simulated draw does not leak canvas transform stack',()=>{let depth=0,ops=0;const ctx={save(){depth++},restore(){depth--},translate(){},rotate(){},fillRect(){ops++}};drawTraffic(ctx,sample());assert.equal(depth,0);assert.ok(ops>0);});
test('graph untouched after sampling',()=>{const before=JSON.stringify(g.data);for(let i=0;i<10;i++)sample({tick:i});assert.equal(JSON.stringify(g.data),before);});
test('bounded work replay benchmark (informative, not device acceptance)',()=>{const a=createTrafficSampler(g);let total=0;const t=performance.now();for(let tick=0;tick<1000;tick++)total+=a.sample({...base,tick}).length;console.log({samples:1000,actors:total,elapsedMs:Math.round((performance.now()-t)*100)/100,stats:a.metrics()});assert.ok(total>0);assert.equal(a.metrics().rebuilds,1);});

test('dead-end reflection stays connected and direction reverses',()=>{
 const p=[[0,0],[50,0]],edge={a:0,b:1,p:p[0],q:p[1],len:50,type:4};
 const tiny={adj:[[{to:1,id:0}],[{to:0,id:0}]],segments:[edge],point:n=>p[n],visible:()=>[edge]};
 const sampler=createTrafficSampler(tiny),opts={centerX:25,centerY:0,span:200,scale:1,viewport:{left:-100,top:-100,right:100,bottom:100},project:(x,y)=>[x,y],deliveryRoute:[0,1]};
 const dirs=new Set();
 for(let tick=0;tick<=200;tick++){const d=sampler.sample({...opts,tick}).find(o=>o.kind==='delivery');assert.ok(d);assert.ok(d.x>=0&&d.x<=50);assert.equal(d.y,0);dirs.add(d.dx);}
 assert.deepEqual(dirs,new Set([1,-1]));
});
test('cache refresh returns same result after revisiting same geographic bucket',()=>{
 const first=sample({tick:700});sample({centerX:cx+1500,tick:700});assert.deepEqual(sample({tick:700}),first);
});
