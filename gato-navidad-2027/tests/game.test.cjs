const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict'),{test}=require('node:test');
const code=fs.readFileSync(require('node:path').join(__dirname,'../public/game.js'),'utf8');
function setup(reduced=false){
 let calls=0,frames=new Map(),id=0;
 const context=new Proxy({arc(){calls++},clearRect(){},setTransform(){},stroke(){},beginPath(){},moveTo(){},lineTo(){}},{set(o,k,v){o[k]=v;return true;}});
 const make=(x=0,y=0,w=390,h=844)=>({handlers:{},classList:{add(){},remove(){}},textContent:"00",getBoundingClientRect(){return{left:x,top:y,width:w,height:h}},addEventListener(k,f){this.handlers[k]=f},getContext(){return context}});
 const el=Object.fromEntries(['sky','cat','score','prompt','toast','fire','reset','game'].map(n=>[n,make()]));
 el.cat=make(130,590,130,130);
 const doc=make();doc.getElementById=id=>el[id];doc.querySelector=()=>el.game;doc.hidden=false;
 const window=make();
 vm.runInNewContext(code,{document:doc,window,devicePixelRatio:1,matchMedia:()=>({matches:reduced}),requestAnimationFrame:f=>{frames.set(++id,f);return id},cancelAnimationFrame:i=>frames.delete(i),setTimeout:()=>1,clearTimeout(){},Math});
 const run=(n=120)=>{for(let i=0;i<n&&frames.size;i++){const f=[...frames.values()][0];frames.clear();f(i*16+1);}};
 return {el,doc,run,get arcs(){return calls},get pending(){return frames.size}};
}
test('cat click launches and actually draws burst',()=>{const a=setup();a.el.cat.handlers.click();assert.equal(a.el.score.textContent,'01');a.run();assert.ok(a.arcs>0);assert.equal(a.pending,0)});
test('large fire button increments',()=>{const a=setup();a.el.fire.handlers.click();a.el.fire.handlers.click();assert.equal(a.el.score.textContent,'02')});
test('sky touch launches exactly once',()=>{const a=setup();a.el.game.handlers.pointerdown({button:0,clientX:70,clientY:220,target:{closest:()=>null}});assert.equal(a.el.score.textContent,'01')});
test('button does not double fire',()=>{const a=setup();a.el.game.handlers.pointerdown({button:0,clientX:70,clientY:220,target:{closest:()=>true}});assert.equal(a.el.score.textContent,'00')});
test('reset clears particles and counter',()=>{const a=setup();a.el.cat.handlers.click();a.el.reset.handlers.click();assert.equal(a.el.score.textContent,'00');assert.equal(a.pending,0)});
test('reduced motion draws a static ring and stops',()=>{const a=setup(true);a.el.cat.handlers.click();a.run();assert.ok(a.arcs>0);assert.equal(a.pending,0)});
test('rapid taps stay functional and settle',()=>{const a=setup();for(let i=0;i<1000;i++)a.el.fire.handlers.click();assert.equal(a.el.score.textContent,'1000');a.run(150);assert.ok(a.arcs>0);assert.equal(a.pending,0)});
test('backgrounding stops animation',()=>{const a=setup();a.el.cat.handlers.click();a.doc.hidden=true;a.doc.handlers.visibilitychange();assert.equal(a.pending,0)});
