import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import {createRequire} from 'node:module';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
function fixture(saved={}){
 const elements=new Map(),storage=new Map(Object.entries(saved)),events=new Map();let time=0,frames=new Map(),id=1;
 class E{
 constructor(tag='div',cls=''){this.tagName=tag.toUpperCase();this.className=cls;this.dataset={};this.style={};this.attrs={};this.children=[];this.events=new Map();this.hidden=false;this.disabled=false;this.value='';this.textContent='';this.classList={toggle:(c,on)=>{let s=new Set(this.className.split(' '));if(on===undefined)on=!s.has(c);if(on)s.add(c);else s.delete(c);this.className=[...s].join(' ')},add:c=>this.classList.toggle(c,true),remove:c=>this.classList.toggle(c,false)};if(tag==='canvas')this.cv=createCanvas(500,340);}
 append(...e){this.children.push(...e)}replaceChildren(...e){this.children=e}setAttribute(k,v){this.attrs[k]=v}getAttribute(k){return this.attrs[k]??null}addEventListener(k,fn){this.events.set(k,fn)}emit(k,args={}){this.events.get(k)?.({preventDefault(){},target:this,...args})}getContext(...a){return this.cv.getContext(...a)}set width(x){this.cv.width=x;}set height(x){this.cv.height=x;}get width(){return this.cv.width;}get height(){return this.cv.height;}getBoundingClientRect(){return {width:500,height:340}}setPointerCapture(){}scrollIntoView(){}querySelectorAll(q){return this.children.filter(e=>q==='button'?e.tagName==='BUTTON':false)}querySelector(q){return this.children.find(e=>q.includes('"'+(e.dataset.place??e.dataset.card)+'"'));}
 }
 for(const m of html.matchAll(/<([a-z]+)[^>]*\bid="([^"]+)"[^>]*>/g)){let e=new E(m[1]);e.hidden=/\bhidden\b/.test(m[0]);elements.set(m[2],e)}
 const tabs=[...html.matchAll(/data-tab="([^"]+)"/g)].map(m=>{const e=new E('button','tab');e.dataset.tab=m[1];return e});
 const dirs=[...html.matchAll(/data-turn-dir="([^"]+)"/g)].map(m=>{const e=new E('button');e.dataset.turnDir=m[1];return e});
 const $=x=>elements.get(x);global.window={devicePixelRatio:1,addEventListener:(k,f)=>events.set(k,f)};const watermark=new E();global.document={hidden:false,querySelector:s=>s==='.watermark'?watermark:null,createElement:t=>new E(t),getElementById:$,querySelectorAll:s=>s==='.tab'?tabs:s==='[data-turn-dir]'?dirs:s==='.turn-pad .held'?dirs.filter(e=>e.className.includes('held')):[],addEventListener:(k,f)=>events.set(k,f)};
 Object.defineProperty(global,'navigator',{value:{},configurable:true});global.innerWidth=400;
 global.localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
 Object.defineProperty(global,'performance',{value:{now:()=>time},configurable:true});
 global.requestAnimationFrame=f=>{frames.set(++id,f);return id};global.cancelAnimationFrame=k=>frames.delete(k);
 function tick(n=1){for(let i=0;i<n;i++){time+=100;const todo=[...frames.values()];frames.clear();todo.forEach(f=>f(time));}}
 const click=e=>{if(e.disabled)throw Error('disabled');e.onclick?.()};
 function key(k){events.get('keydown')?.({key:k,target:{tagName:'BODY'},repeat:false,preventDefault(){}});events.get('keyup')?.({key:k})}
 return {$,tabs,dirs,tick,click,key,storage};
}

const buttons=n=>n.tagName==='BUTTON'?[n]:n.children.flatMap(buttons);
test('actual main board opens event then one shared wallet choice saves and reloads',async()=>{
 const f=fixture(),{$,tabs,click,storage}=f;
 await import('../app/main.mjs?needs-live');
 click(tabs.find(b=>b.dataset.tab==='play'));
 let board=$('neighborhood-board');assert(board);
 assert(buttons(board).length===4&&buttons(board).every(b=>b.disabled));
 click($('business-card').children[0].children[2]);click($('choices').children[0].children[2]);
 const before=JSON.parse(storage.get('simworld-community-v1')),enabled=buttons(board).find(b=>!b.disabled);
 assert(enabled);const {neighborhoodQuote}=await import('../app/neighborhood.mjs');
 const q=neighborhoodQuote(before,enabled.dataset.event,enabled.dataset.choice);assert(q.ok);
 click(enabled);let after=JSON.parse(storage.get('simworld-community-v1'));
 assert.equal(after.cash,before.cash+q.deltaCash);assert.equal(after.stock,before.stock+q.deltaStock);
 assert.equal(after.neighborhoodEvents.length,1);assert.equal(buttons(board).length,0);
 enabled.onclick();assert.equal(storage.get('simworld-community-v1'),JSON.stringify(after));
 click(tabs.find(b=>b.dataset.tab==='progress'));
 const progress=$('history').children.map(e=>e.textContent).join(' ');assert.match(progress,/Necesidades de los barrios/);assert.match(progress,/costo estándar de \$12/);
 const second=fixture(Object.fromEntries(storage));await import('../app/main.mjs?needs-reload');
 second.click(second.tabs.find(b=>b.dataset.tab==='play'));
 assert.equal(buttons(second.$('neighborhood-board')).length,0);
 second.click(second.$('next'));const next=JSON.parse(second.storage.get('simworld-community-v1'));
 assert.equal(next.week,2);assert.equal(next.neighborhoodEvents.length,1);assert.equal(buttons(second.$('neighborhood-board')).length,4);
});
test('actual main board blocks every button during delivery turn and cancel changes nothing',async()=>{
 const f=fixture(),{$,tabs,click,storage}=f;
 await import('../app/main.mjs?needs-turn');click(tabs.find(b=>b.dataset.tab==='play'));
 click($('business-card').children[0].children[2]);click($('choices').children[0].children[2]);
 const before=storage.get('simworld-community-v1'),root=$('neighborhood-board');
 const enabled=buttons(root).find(b=>!b.disabled);assert(enabled);
 click($('play-turn'));assert(buttons(root).every(b=>b.disabled));enabled.onclick();
 assert.equal(storage.get('simworld-community-v1'),before);
 click($('turn-cancel'));assert.equal(storage.get('simworld-community-v1'),before);
 assert(buttons(root).some(b=>!b.disabled));
});
test('initial real map overview starts without locking navigation; play and exit preserve economy',async()=>{
 const f=fixture(),{$,tabs,storage,click}=f,old=global.fetch;
 const files={};
 for(const name of ['mdp-roads.json','mdp-sites.json'])files['./'+name]=JSON.parse(fs.readFileSync(new URL('../app/'+name,import.meta.url),'utf8'));
 global.fetch=async path=>({ok:Object.hasOwn(files,path),json:async()=>files[path]});window.fetch=global.fetch;
 try{
  await import('../app/main.mjs?overview-start');
  for(let n=0;n<30&&$('mdp-city').hidden;n++)await new Promise(r=>setTimeout(r,10));
  assert.equal($('mdp-city').hidden,false);assert.equal($('console').hidden,true);assert(tabs.every(t=>!t.disabled));assert.equal($('home').title,'Ver mapa completo');assert.equal($('map-loading').hidden,true);assert.equal(storage.size,0);
  click($('plus'));click($('home'));assert.equal($('home').title,'Ver mapa completo');
  await $('mdp-roam').onclick();assert.equal($('console').hidden,false);assert(tabs.some(t=>t.disabled));assert.equal($('home').title,'Alternar mapa completo y posición del avatar');
  click($('console-b'));assert.equal($('console').hidden,true);assert.equal($('mdp-city').hidden,false);assert(tabs.every(t=>!t.disabled));assert.equal(storage.size,0);
  click(tabs.find(t=>t.dataset.tab==='play'));assert.equal($('mdp-city').hidden,true);
  click(tabs.find(t=>t.dataset.tab==='explore'));assert.equal($('mdp-city').hidden,false);assert.equal($('console').hidden,true);
 }finally{global.fetch=old;delete window.fetch;}
});
test('real map startup fails visibly and keeps navigation unlocked',async()=>{
 const f=fixture(),{$,tabs}=f,old=global.fetch;global.fetch=async()=>({ok:false});window.fetch=global.fetch;
 try{
  await import('../app/main.mjs?overview-failure');
  for(let n=0;n<30&&!$('map-loading').hidden;n++)await new Promise(r=>setTimeout(r,10));
  assert.equal($('map-loading').hidden,true);assert.match($('mdp-status').textContent,/No se pudo cargar el mapa real/);assert.equal($('mdp-city').hidden,true);assert(tabs.every(t=>!t.disabled));assert.equal($('mdp-roam').disabled,false);
 }finally{global.fetch=old;delete window.fetch;}
});
