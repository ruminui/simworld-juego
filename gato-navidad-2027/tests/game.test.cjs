const {test}=require("node:test"),assert=require("node:assert/strict"),{create,GOAL,BONUS_SECONDS}=require("../public/engine.js");
function spawn(e){e.tick(1.2);return e.state().targets[0]}
function unlock(e){for(let i=0;i<GOAL;i++){const t=spawn(e);assert.ok(t);assert.ok(e.hit(t.id));}}
test("rocket autonomously appears and rises",()=>{const e=create(()=>.5);const t=spawn(e);assert.ok(t);e.tick(1);assert.ok(e.state().targets.find(x=>x.id===t.id).age>t.age)});
test("touching a valid rocket increments score and removes it",()=>{const e=create();const t=spawn(e);assert.ok(e.hit(t.id));assert.equal(e.state().score,1);assert.ok(!e.state().targets.some(x=>x.id===t.id))});
test("same rocket cannot score twice",()=>{const e=create();const t=spawn(e);e.hit(t.id);assert.equal(e.hit(t.id),false);assert.equal(e.state().score,1)});
test("missing target and free fire do not count normally",()=>{const e=create();assert.equal(e.hit(99),false);assert.equal(e.free(),false);assert.equal(e.state().score,0)});
test("escaped rocket counts as missed",()=>{const e=create();const t=spawn(e);e.tick(t.lifetime+1);assert.equal(e.state().misses,1);assert.equal(e.hit(t.id),false)});
test("ten hits unlock 15s bonus",()=>{const e=create();unlock(e);assert.equal(e.state().bonus,15);assert.equal(e.state().targets.length,0)});
test("in bonus free fire grants points and countdown falls",()=>{const e=create();unlock(e);assert.equal(e.free(),true);e.tick(5);assert.equal(e.state().bonus,10);assert.equal(e.state().score,11)});
test("bonus expires and ordinary targets return",()=>{const e=create();unlock(e);e.tick(BONUS_SECONDS);assert.equal(e.free(),false);assert.ok(spawn(e))});
test("reset resets score and clears rockets and bonus",()=>{const e=create();unlock(e);e.free();e.reset();assert.deepEqual(e.state(),{score:0,hits:0,misses:0,progress:0,bonus:0,targets:[]})});
test("maximum active targets bounded",()=>{const e=create(()=>.8);for(let i=0;i<200;i++){e.tick(.1);assert.ok(e.state().targets.length<=6)}});
test("invalid clock inputs ignored",()=>{const e=create();e.tick(NaN);e.tick(-10);e.tick(Infinity);assert.equal(e.state().targets.length,0)});
test("bonus points do not unlock another bonus",()=>{const e=create();unlock(e);for(let i=0;i<20;i++)e.free();assert.equal(e.state().progress,0);e.tick(15);assert.equal(e.state().bonus,0)});
