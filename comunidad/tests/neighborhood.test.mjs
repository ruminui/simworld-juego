import test from 'node:test';import assert from 'node:assert/strict';
import {fresh,change,cleanState,advance,forecast} from '../app/engine.mjs';
import {DISTRICTS} from '../app/districts.mjs';
import {EVENT_SEED,neighborhoodBoard,neighborhoodStatus,neighborhoodQuote,applyNeighborhood,cleanNeighborhoodLedger} from '../app/neighborhood.mjs';
const ready=()=>change(change(fresh(),'open'),'stock',20);
const first=(s)=>{const e=neighborhoodBoard(s.week)[0];return [e,e.choices[0]];};
const act=(s,e,c)=>change(s,'neighborhood',{eventId:e.id,choiceId:c.id});
test('seeded board is stable, diverse and spans all seven real district name references',()=>{
 const seen=new Set(),types=new Set();
 for(let w=1;w<=8;w++){const a=neighborhoodBoard(w),b=neighborhoodBoard(w,EVENT_SEED);assert.deepEqual(a,b);assert.equal(a.length,2);assert.notEqual(a[0].district,a[1].district);
  for(const e of a){assert(Object.hasOwn(DISTRICTS,e.district));seen.add(e.district);types.add(e.type);assert.equal(e.expiresWeek,w);assert.equal(e.choices.length,2);for(const c of e.choices)assert.equal(c.deltaCash,c.income-c.cost);}}
 assert.equal(seen.size,7);assert.deepEqual([...types].sort(),['exchange','fair','logistics','shortage']);
 assert.notDeepEqual(neighborhoodBoard(1,42),neighborhoodBoard(1,43));
 for(const w of [0,9,1.5,true])assert.deepEqual(neighborhoodBoard(w),[]);
});
test('existing wallet only, exact cash stock reputation and immutable original',()=>{
 const s=ready(),pin=JSON.stringify(s),[e,c]=first(s),q=neighborhoodQuote(s,e.id,c.id);
 assert(q.ok);const n=act(s,e,c);assert.equal(JSON.stringify(s),pin);
 assert.equal(n.cash,s.cash-c.cost+c.income);assert.equal(n.stock,s.stock+c.deltaStock);assert.equal(n.reputation,s.reputation+q.deltaRep);
 assert.equal(n.week,s.week);assert.equal(n.history.length,s.history.length);
 assert.equal(n.neighborhoodEvents.length,1);assert.deepEqual(cleanState(JSON.parse(JSON.stringify(n))),n);
 assert(!Object.hasOwn(n,'wallet'));assert(!Object.hasOwn(n,'eventCash'));
});
test('dupe click, alternate event, or stale event cannot create a second transfer',()=>{
 const s=ready(),[a,c]=first(s),n=act(s,a,c);
 assert.equal(act(n,a,c),n);assert.equal(act(n,a,a.choices[1]),n);
 const b=neighborhoodBoard(s.week)[1];assert.equal(act(n,b,b.choices[0]),n);
 const next=advance(n);assert.equal(act(next,a,c),next);
 const [e,x]=first(next);assert.notEqual(e.id,a.id);const q=neighborhoodQuote(next,e.id,x.id);if(q.ok)assert.equal(act(next,e,x).neighborhoodEvents.length,2);
});
test('no business and ended season deny all events',()=>{
 const s=fresh(),[e,c]=first(s);assert.equal(act(s,e,c),s);
 const n={...ready(),week:9};assert.equal(applyNeighborhood(n,e.id,c.id),n);
});
test('upfront fair fee mandatory even when net proceeds could pay it',()=>{
 let week;for(let w=1;w<=8;w++)if(neighborhoodBoard(w).some(e=>e.type==='fair')){week=w;break}
 const e=neighborhoodBoard(week).find(e=>e.type==='fair'),c=e.choices[0],s={...ready(),week,cash:c.cost-1};
 assert(c.deltaCash>0);assert.equal(neighborhoodQuote(s,e.id,c.id).reason,'No alcanzan los fondos para el costo inicial.');
 assert.equal(act(s,e,c),s);
});
test('insufficient inventory and acquisition capacity reject with no mutation',()=>{
 const s={...ready(),stock:0},[e,c]=first(s);assert(c.deltaStock<0);assert.equal(act(s,e,c),s);
 const x=neighborhoodBoard(1).find(e=>e.type==='exchange'),y=x.choices.find(c=>c.deltaStock>0),full={...ready(),stock:200};
 assert.equal(act(full,x,y),full);
});
test('capital ceiling and reputation cap respected',()=>{
 const s={...ready(),cash:100000},[e,c]=first(s);assert(c.deltaCash>0);assert.equal(act(s,e,c),s);
 const high={...ready(),reputation:99},n=act(high,e,c);
 assert.equal(n.reputation,100);assert.equal(n.neighborhoodEvents[0].deltaRep,1);
 assert.deepEqual(cleanState(JSON.parse(JSON.stringify(n))),n);
});
test('strict ids and forged choice payload cannot set amounts',()=>{
 const s=ready(),[e,c]=first(s);
 for(const invalid of [null,{},'load',{eventId:'bad',choiceId:c.id},{eventId:e.id,choiceId:'bad'}])assert.equal(change(s,'neighborhood',invalid),s);
 const n=change(s,'neighborhood',{eventId:e.id,choiceId:c.id,deltaCash:100000,deltaStock:200});
 assert.equal(n.cash,s.cash+c.deltaCash);assert.equal(n.stock,s.stock+c.deltaStock);
});
test('tampered ledger is retained invalid and cannot replay for free',()=>{
 const s=ready(),[e,c]=first(s),n=act(s,e,c);
 const corrupted=JSON.parse(JSON.stringify(n));corrupted.neighborhoodEvents[0].deltaCash++;
 const restored=cleanState(corrupted);assert.equal(restored.neighborhoodEvents,null);
 assert.equal(restored.cash,n.cash);assert.equal(restored.stock,n.stock);
 assert.equal(neighborhoodStatus(restored).valid,false);assert.equal(act(restored,e,c),restored);
 const duplicate=[...n.neighborhoodEvents,...n.neighborhoodEvents];assert.equal(cleanNeighborhoodLedger(duplicate,n.week),null);
 const invalid=[{...n.neighborhoodEvents[0],week:9}];assert.equal(cleanNeighborhoodLedger(invalid,n.week),null);
});
test('old saves unchanged when no event field exists',()=>{
 const s=ready();assert.deepEqual(cleanState(JSON.parse(JSON.stringify(s))),s);
 assert.equal(neighborhoodStatus(s).used,false);assert(!Object.hasOwn(s,'neighborhoodEvents'));
});
test('community social choices and neighborhood events use same state and bounded stock',()=>{
 let s=ready();s=change(s,'community',{id:'trade',district:'puerto'});const [e,c]=first(s),q=neighborhoodQuote(s,e.id,c.id);assert(q.ok);
 const n=act(s,e,c);assert.equal(n.cash,s.cash+c.deltaCash);assert.equal(n.stock,s.stock+c.deltaStock);
 assert.equal(n.cooperation.length,1);assert.equal(n.neighborhoodEvents.length,1);
});
test('weekly advancement sees event effects exactly once, including interactive forecast',()=>{
 let s=ready();const [e,c]=first(s);s=act(s,e,c);const f=forecast(s);
 const n=advance(s,Math.min(2,f.maxSales));const h=n.history.at(-1);
 assert.equal(n.stock,s.stock-h.sold);assert.equal(n.cash,s.cash+h.revenue-h.cost);
 assert.equal(n.neighborhoodEvents.length,1);assert.equal(n.week,2);
 assert.deepEqual(cleanState(JSON.parse(JSON.stringify(n))),n);
});
test('eight weeks seeded board and mixed decisions remain serializable with no excess funds',()=>{
 let s=change(fresh(),'open');
 for(let week=1;week<=8;week++){
  s=change(s,'stock',20);
  const e=neighborhoodBoard(week).find(x=>x.choices.some(c=>neighborhoodQuote(s,x.id,c.id).ok));
  if(e){const c=e.choices.find(x=>neighborhoodQuote(s,e.id,x.id).ok);s=act(s,e,c);}
  s=advance(s);assert.equal(s.week,week+1);assert(s.stock>=0&&s.stock<=200&&s.cash>=0&&s.cash<=100000&&s.reputation<=100);
  assert.deepEqual(cleanState(JSON.parse(JSON.stringify(s))),s);
 }
 assert.equal(s.week,9);assert(s.neighborhoodEvents.length<=8);
});
