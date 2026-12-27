const test=require('node:test'),assert=require('node:assert/strict'),C=require('./retro-core.js');
function route(s,to){
 const q=[[s.x,s.y,[]]],seen=new Set([s.x+','+s.y]);
 while(q.length){let [x,y,p]=q.shift();if(x===to.x&&y===to.y)return p;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let a=x+dx,b=y+dy,k=a+','+b;if(C.walkable(a,b)&&!seen.has(k)){seen.add(k);q.push([a,b,[...p,[dx,dy]]]);}}
 }throw Error('unreachable');
}
function act(s){const dest=s.carry?C.STALLS[s.order.stall]:C.DEPOT;const d=route(s,dest)[0]||[0,0];C.step(s,...d);assert(C.validateEconomy(s));}
test('all destinations reachable in authored map',()=>{for(const p of C.STALLS)assert(route(C.DEPOT,p).length>0);});
test('ready cannot move or buy',()=>{const s=C.create();let b=C.snapshot(s);assert.equal(C.step(s,1,0),false);assert.equal(C.buy(s,'boots'),false);assert.deepEqual(s,b);});
test('first collection pays only once per capacity',()=>{const s=C.create();C.start(s);C.step(s);C.step(s);assert.equal(s.carry,1);assert.equal(s.spent,4);assert.equal(s.credits,16);});
test('no diagonal or out of range movement',()=>{const s=C.create();C.start(s);let b=C.snapshot(s);assert.equal(C.step(s,1,1),false);assert.equal(C.step(s,2,0),false);assert.deepEqual(s,b);});
test('solid building not walkable',()=>{assert(!C.walkable(3,2));assert(!C.walkable(9,7));assert(!C.walkable(0,0));});
test('pause freezes entire simulation',()=>{const s=C.create();C.start(s);C.pause(s);let b=C.snapshot(s);for(let i=0;i<10;i++)C.step(s,1,0);assert.deepEqual(s,b);C.pause(s);C.step(s);assert.equal(s.remaining,499);});
test('timeout loss and no further balance changes',()=>{const s=C.create();C.start(s);for(let i=0;i<500;i++)C.step(s);assert.equal(s.phase,'lost');let b=C.snapshot(s);for(let i=0;i<20;i++)C.step(s);assert.deepEqual(s,b);});
test('expired order gives no income',()=>{const s=C.create();C.start(s);for(let i=0;i<230;i++)C.step(s);assert(s.missed>0);assert.equal(s.earned,0);});
test('no duplicate credit while staying at served stall',()=>{const s=C.create();C.start(s);while(!s.delivered&&s.phase==='playing')act(s);let e=s.earned;for(let i=0;i<8;i++)C.step(s);assert.equal(s.earned,e);});
test('same seed and inputs deterministic',()=>{const a=C.create(89),b=C.create(89);C.start(a);C.start(b);for(let i=0;i<90;i++){C.step(a,i%2,0);C.step(b,i%2,0);}assert.deepEqual(a,b);});
test('between-wave upgrade bounded and charged',()=>{const s=C.create();C.start(s);while(s.phase==='playing')act(s);assert.equal(s.phase,'between');let prior=s.credits;assert(C.buy(s,'boots'));assert.equal(s.credits,prior-30);assert.equal(C.buy(s,'boots'),false);assert(C.validateEconomy(s));C.start(s);assert.equal(s.wave,2);assert.equal(C.buy(s,'bag'),false);});
test('five rounds actually completable and economy balanced',()=>{for(let seed=0;seed<20;seed++){const s=C.create(seed);C.start(s);let guard=0;while(s.phase!=='won'&&s.phase!=='lost'&&guard++<4000){if(s.phase==='between'){C.buy(s,'boots');C.buy(s,'cart');C.buy(s,'bag');C.start(s);}else act(s);}assert.equal(s.phase,'won','seed '+seed);assert.equal(s.totalDelivered,30);assert(C.validateEconomy(s));}});
test('random inputs keep cash, inventory and totals bounded',()=>{for(let seed=0;seed<40;seed++){const s=C.create(seed);C.start(s);for(let i=0;i<700;i++){let d=[[0,0],[1,0],[0,1],[-1,0],[0,-1]][(i*73+seed*5)%5];C.step(s,...d);assert(C.validateEconomy(s));assert(C.walkable(s.x,s.y));}}});
test('render snapshot read does not mutate rules',()=>{const s=C.create();C.start(s);let a=C.snapshot(s);C.carts(s);const snap=C.snapshot(s);snap.credits=999;assert.deepEqual(s,a);});
