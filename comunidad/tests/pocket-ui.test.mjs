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
test('actual main.mjs UI wiring: avatar save, free roam, A, short tap, view, pause, B, manual delivery and cancel',async()=>{const f=fixture(),{$,tabs,dirs,tick,click,key,storage}=f;await import('../app/main.mjs?mock-ui');
 assert.equal($('console').hidden,true);$('avatar-hair').value='rubio';$('avatar-hair').onchange();assert.equal(JSON.parse(storage.get('simworld-community-avatar-v1')).hair,'rubio');
 click($('free-roam'));assert.equal($('console').hidden,false);assert.equal($('turn-kind').textContent,'EXPLORACIÓN LIBRE');assert.equal($('turn-clock').textContent,'Sin reloj');assert.equal($('view').getAttribute('aria-pressed'),'true');assert.equal($('turn-deliveries').textContent,'Coordenadas 3, 4');
 click($('console-a'));tick();assert($('console-log').textContent.includes('Centro comunitario'));
 const right=dirs.find(e=>e.dataset.turnDir==='1,0');right.emit('pointerdown',{pointerId:1});right.emit('pointerup',{pointerId:1});tick();assert.equal($('turn-deliveries').textContent,'Coordenadas 4, 4');const pin=$('turn-deliveries').textContent;click($('view'));assert.equal($('turn-deliveries').textContent,pin);assert.equal($('view').getAttribute('aria-pressed'),'false');
 click($('console-pause'));key('ArrowRight');tick(5);assert.equal($('turn-deliveries').textContent,pin);key('x');assert.equal($('console').hidden,true);assert.equal(storage.has('simworld-community-v1'),false);
 click(tabs.find(b=>b.dataset.tab==='play'));const open=$('business-card').children[0].children[2];click(open);const buy=$('choices').children[0].children[2];click(buy);const before=storage.get('simworld-community-v1');assert.equal(JSON.parse(before).stock,20);
 click($('play-turn'));assert.equal($('turn-kind').textContent,'TURNO ACTIVO');tick();assert($('turn-order').textContent.includes('Lote 0'));click($('console-a'));tick();assert($('turn-order').textContent.includes('Lote 2'));click($('console-b'));assert.equal(storage.get('simworld-community-v1'),before);assert.equal($('console').hidden,true);
});
test('city mission uses actual app UI, touch, pause, all three stops, no money changes',async()=>{
 const f=fixture(),{$,dirs,tick,click,storage}=f;
 const original=global.fetch;global.fetch=async url=>{assert.ok(['./mdp-roads.json','./mdp-sites.json'].includes(url));return {ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL('../app/'+url.slice(2),import.meta.url)))}};
 try{await import('../app/main.mjs?mock-city-mission');$('mdp-district').value='Centro';await $('mdp-roam').onclick();assert.equal($('mdp-city').hidden,false);assert.match($('mdp-status').textContent,/193 áreas\/edificios/);assert.ok($('mdp-district').children.some(e=>e.tagName==='OPTGROUP'));assert.equal($('mdp-mission').hidden,false);click($('mdp-mission'));assert.equal($('turn-clock').textContent,'0/3 entregas');assert.equal($('mdp-mission').hidden,true);
 fs.mkdirSync('../evidence',{recursive:true});fs.writeFileSync('../evidence/V04_MISSION_MAP.png',$('mdp-city').cv.toBuffer('image/png'));
 click($('console-pause'));const before=$('turn-deliveries').textContent;tick(5);assert.equal($('turn-deliveries').textContent,before);click($('console-pause'));
 const map={'→ derecha':'1,0','← izquierda':'-1,0','↑ arriba':'0,-1','↓ abajo':'0,1'};
 for(let i=0;i<180&&$('turn-clock').textContent!=='3/3 entregas';i++){const hint=$('turn-target').textContent,k=Object.keys(map).find(k=>hint.includes(k));if(hint.includes('A · entregar'))click($('console-a'));else{assert.ok(k,hint);const b=dirs.find(d=>d.dataset.turnDir===map[k]);b.emit('pointerdown',{pointerId:1});b.emit('pointerup',{pointerId:1});}tick();}
 assert.equal($('turn-clock').textContent,'3/3 entregas');assert.equal($('turn-deliveries').textContent,'30 pts');assert.match($('console-log').textContent,/Circuito completo/);click($('console-a'));tick();assert.equal($('turn-deliveries').textContent,'30 pts');click($('home'));fs.writeFileSync('../evidence/V04_OVERVIEW_MAP.png',$('mdp-city').cv.toBuffer('image/png'));click($('console-b'));assert.equal($('console').hidden,true);assert.equal(storage.has('simworld-community-v1'),false);
 }finally{global.fetch=original}
});
test('unavailable optional site layer does not disable road map or deliveries',async()=>{const f=fixture(),{$,click}=f;const original=global.fetch;global.fetch=async url=>url==='./mdp-sites.json'?{ok:false}:{ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL('../app/mdp-roads.json',import.meta.url)))};
try{await import('../app/main.mjs?mock-city-fallback');$('mdp-district').value='Centro';await $('mdp-roam').onclick();assert.equal($('mdp-city').hidden,false);assert.match($('mdp-status').textContent,/no disponible/);click($('mdp-mission'));assert.equal($('turn-clock').textContent,'0/3 entregas');click($('console-b'))}finally{global.fetch=original}
});
test('industry tab runs separate simulation, compares routes and does not modify urban save',async()=>{
 const f=fixture(),{$,tabs,click,storage}=f;await import('../app/main.mjs?industry-ui');click(tabs.find(b=>b.dataset.tab==='industry'));
 assert.equal($('industry').hidden,false);assert.equal($('industry-atlas').hidden,false);assert.equal($('explore').hidden,true);assert.equal($('industry-network').children.length,4);assert.equal($('industry-sources').children.length,3);
 click($('industry-map-gas'));assert.equal($('industry-sector').value,'gas');assert.equal($('industry-map-gas').getAttribute('aria-pressed'),'true');assert.match($('industry-region').textContent,/Gas|Patagonia/);
 $('industry-quantity').value='100';$('industry-quantity').onchange();assert.equal($('industry-contract').disabled,true);
 $('industry-quantity').value='12';$('industry-quantity').onchange();click($('industry-best'));const before=$('industry-balance').textContent;click($('industry-contract'));assert.notEqual($('industry-balance').textContent,before);assert.equal($('industry-round').textContent,'1 / 12');assert.equal($('industry-history').children.length,1);assert.equal(storage.has('simworld-community-v1'),false);
 click($('industry-reset'));assert.equal($('industry-round').textContent,'0 / 12');click(tabs.find(b=>b.dataset.tab==='explore'));assert.equal($('industry').hidden,true);assert.equal($('industry-atlas').hidden,true);
});
test('public directory filters with selected industry and drafts an unsubmitted contribution',async()=>{
 const f=fixture(),{$,tabs,click,storage}=f;await import('../app/main.mjs?industry-directory-ui');click(tabs.find(b=>b.dataset.tab==='industry'));assert.match($('industry-actor-count').textContent,/3 actores/);assert.equal($('industry-registers').children.length,2);
 click($('industry-map-gas'));assert.match($('industry-actor-count').textContent,/5 actores/);$('industry-role-filter').value='logistics';$('industry-role-filter').onchange();assert.equal($('industry-actors').children.length,1);
 $('industry-proposal-name').value='Proveedor ejemplo';$('industry-proposal-region').value='Buenos Aires';$('industry-proposal-source').value='https://empresa.test.ar/publico';$('industry-proposal').onsubmit({preventDefault(){}});const p=JSON.parse($('industry-proposal-json').value);assert.equal(p.status,'PENDING_REVIEW');assert.equal(p.sector,'gas');assert.equal(storage.has('simworld-community-v1'),false);
 $('industry-proposal-source').value='https://localhost/a';$('industry-proposal').onsubmit({preventDefault(){}});assert.equal($('industry-proposal-json').value,'');
});
test('fair is a distinct local contribution pane and preserves industry and game',async()=>{
 const f=fixture(),{$,tabs,click,storage}=f;await import('../app/main.mjs?fair-ui');click(tabs.find(b=>b.dataset.tab==='fair'));assert.equal($('fair').hidden,false);assert.equal($('industry-atlas').hidden,true);assert.equal($('fair-stands').children.length,2);
 $('fair-select').value='maritime';$('fair-select').onchange();assert.match($('fair-region').textContent,/Costa atlántica/);$('fair-name').value='Maqueta';$('fair-kind').value='Diseño';$('fair-idea').value='Mostrar diseño de muestra';$('fair-form').onsubmit({preventDefault(){}});assert.match($('fair-output').value,/PENDING_REVIEW/);assert.equal(storage.has('simworld-community-v1'),false);
 click(tabs.find(b=>b.dataset.tab==='industry'));assert.equal($('fair').hidden,true);assert.equal($('industry-atlas').hidden,false);
});
