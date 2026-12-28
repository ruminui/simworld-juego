import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,cleanState,change,advance,forecast,socialQuote,socialStatus,applySocial,SOCIAL_ACTIONS} from '../app/engine.mjs';
const start=()=>change(change(fresh(),'open'),'stock',20);
test('business ownership required, unknown inputs blocked',()=>{
 const s=fresh();assert.strictEqual(applySocial(s,'trade'),s);assert.strictEqual(applySocial(s,'__proto__'),s);assert.strictEqual(applySocial(s,{}),s);
});
test('legacy state serializes unchanged',()=>assert.deepEqual(cleanState(JSON.parse(JSON.stringify(start()))),start()));
test('trade consumes inventory and earns fixed fictional money; no double execution',()=>{
 const s=start(),q=socialQuote(s,'trade');assert.deepEqual(q,{ok:true,deltaCash:72,deltaStock:-4,deltaRep:2});
 const t=change(s,'community','trade');assert.equal(t.cash,s.cash+72);assert.equal(t.stock,s.stock-4);assert.equal(t.reputation,s.reputation+2);assert.equal(s.stock,20);
 assert.strictEqual(applySocial(t,'barter'),t);assert.equal(socialStatus(t).used,true);
});
test('barter gives services/reputation at cost of stock, no cash creation',()=>{
 const s=start(),t=applySocial(s,'barter');assert.equal(t.stock,s.stock-3);assert.equal(t.cash,s.cash);assert.equal(t.reputation,s.reputation+8);
});
test('cooperation spends capital and impacts existing demand',()=>{
 const s=start(),t=applySocial(s,'cooperate');assert.equal(t.cash,s.cash-40);assert.equal(t.stock,s.stock);assert.equal(t.reputation,s.reputation+12);assert(forecast(t).demand>forecast(s).demand);
});
test('three weeks objective with same wallet; saved roundtrip and repeat protection',()=>{
 let s=start();s=applySocial(s,'barter');s=advance(s,0);s=applySocial(s,'trade');s=advance(s,0);s=applySocial(s,'cooperate');
 assert.equal(socialStatus(s).done,3);assert.equal(socialStatus(s).complete,true);const saved=cleanState(JSON.parse(JSON.stringify(s)));assert.deepEqual(saved,s);assert.strictEqual(applySocial(saved,'trade'),saved);
 assert.equal(s.cash,1360-70+72-70-40);assert.equal(s.stock,13);assert.equal(s.reputation,22);
});
test('exact capital bounds and goods unavailable',()=>{
 const s={...start(),stock:2,cash:39};for(const id of Object.keys(SOCIAL_ACTIONS))assert.strictEqual(applySocial(s,id),s);
 const upper={...start(),cash:99999};assert.strictEqual(applySocial(upper,'trade'),upper);
});
test('actual reputation cap displayed and persisted',()=>{
 const s={...start(),reputation:98};const q=socialQuote(s,'cooperate');assert.equal(q.deltaRep,2);const t=applySocial(s,'cooperate');assert.equal(t.reputation,100);assert.equal(t.cooperation[0].rep,2);
});
test('malformed optional ledger fails closed without wiping unrelated economy',()=>{
 for(const cooperation of [null,{},[{week:99,action:'trade',rep:2}],[{week:1,action:'__proto__',rep:0}],[{week:1,action:'trade',rep:999}],[{week:1,action:'trade',rep:2},{week:1,action:'barter',rep:8}]]) {
  const s=start(),r=cleanState({...s,cooperation});assert.equal(r.cash,s.cash);assert.equal(r.stock,s.stock);assert.equal(socialStatus(r).valid,false);assert.strictEqual(applySocial(r,'trade'),r);
 }
});
test('season over and goal balance reserve',()=>{
 const s={...start(),week:9};assert.strictEqual(applySocial(s,'trade'),s);
 const complete={...start(),week:3,cash:499,cooperation:[{week:1,action:'trade',rep:2},{week:2,action:'cooperate',rep:12},{week:3,action:'barter',rep:8}]};assert.equal(socialStatus(complete).complete,false);
});
test('all actions and seasons cannot create negative resources or exceed action cap',()=>{
 for(let k=0;k<3;k++){let s=start();for(let i=0;i<8;i++){const id=Object.keys(SOCIAL_ACTIONS)[(i+k)%3];const old=s;s=applySocial(s,id);assert(s.stock>=0&&s.cash>=0&&s.reputation<=100);if(old!==s)assert.strictEqual(applySocial(s,id),s);s=advance(s,0);}assert(socialStatus(s).entries.length<=8);}
});
