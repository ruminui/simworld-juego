import {PLACES,fresh,cleanState,change,advance,forecast,addOffer,filterPlaces} from './engine.mjs';
import {initScene} from './scene.mjs';
import {createTurn,stepTurn,pauseTurn,result} from './turn.mjs';
const $=id=>document.getElementById(id), key='simworld-community-v1';
let state=fresh(),kind='Todo',selected='',active='explore',turn=null,turnBase=null,frame=0,prev=0,acc=0,held=[0,0],pointer=null,keys=new Map();
try{state=cleanState(JSON.parse(localStorage.getItem(key)||'null'))}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{}}
function elem(tag,text,cls){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e}
const scene=initScene($('world'),$('markers'),id=>{if(turn)return;switchTab('explore');select(id)},$('turn-overlay'));
const categories=['Todo','Lugar','Organización','Venta','Trueque','Donación','Servicio'];
const titles={explore:['Encontrá oportunidades.','Recorré la costa, descubrí comercios y construí tu propia experiencia.'],play:['Tu negocio, tu decisión.','Administrá capital, inventario y precios durante ocho semanas.'],create:['Compartí una idea.','Sólo ejemplos ficticios, guardados en tu partida.'],progress:['Tu recorrido.','Revisá los resultados de cada semana.']};
function switchTab(tab){if(turn&&tab!=='play')return;active=tab;for(const id of Object.keys(titles))$(id).hidden=id!==tab;document.querySelectorAll('.tab').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-pressed',String(b.dataset.tab===tab))});$('panel-title').textContent=titles[tab][0];$('panel-desc').textContent=titles[tab][1];refresh()}
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
for(const k of categories){const b=elem('button',k);b.type='button';b.dataset.kind=k;b.onclick=()=>{kind=k;renderPlaces()};$('filters').append(b)}
$('search').oninput=renderPlaces;
function select(id){selected=id;kind='Todo';$('search').value='';renderPlaces();scene.select(id);$('cards').querySelector('[data-card="'+id+'"]')?.scrollIntoView({block:'nearest',behavior:'auto'})}
function renderPlaces(){const found=filterPlaces(kind,$('search').value);$('filters').querySelectorAll('button').forEach(b=>{b.classList.toggle('active',b.dataset.kind===kind);b.setAttribute('aria-pressed',String(b.dataset.kind===kind))});$('cards').replaceChildren();scene.setVisible(found.map(p=>p.id));
 for(const p of found){const b=elem('button',null,'card'+(selected===p.id?' selected':''));b.type='button';b.dataset.card=p.id;b.onclick=()=>{selected=p.id;scene.select(p.id);renderPlaces()};const t=elem('div');t.append(elem('b',p.name),elem('small',p.description),elem('span',p.kind.toUpperCase(),'tag'));const offers=state.offers.filter(o=>o.place===p.id);if(offers.length){t.append(elem('span',offers.length+' oferta(s) de práctica','local-offer'));if(selected===p.id)for(const o of offers)t.append(elem('small',o.title+' · '+o.kind))}b.append(t,elem('span',p.icon,'icon'));$('cards').append(b)}
 if(!found.length)$('cards').append(elem('p','No encontramos lugares con esa búsqueda.','fine'));
 if(selected){const p=PLACES.find(x=>x.id===selected);if(p&&found.includes(p)){const a=elem('button','Abrir mi negocio','primary wide');a.onclick=()=>switchTab('play');$('cards').append(a)}}}
function btn(text,fn,cls='secondary',disabled=false){const b=elem('button',text,cls);b.type='button';b.onclick=fn;b.disabled=disabled;return b}
function act(action,v){if(turn)return;const old=state;state=change(state,action,v);if(old!==state){save();refresh()}}
function renderPlay(){const end=state.week>8;$('cash').textContent='$ '+state.cash.toLocaleString('es-AR');$('week').textContent=Math.min(state.week,8)+' / 8';$('business-card').replaceChildren();$('choices').replaceChildren();
 const card=elem('div',null,'business');card.append(elem('b',state.owned?'🏪 Tu tienda costera':'Tu primera tienda'),elem('p',state.owned?'Inventario: '+state.stock+' unidades · Reputación: '+state.reputation:'Invertí $400 ficticios para abrir tu primer negocio.'));
 if(!state.owned)card.append(btn('Abrir comercio · $400',()=>act('open'), 'primary wide',state.cash<400||end||!!turn));$('business-card').append(card);
 if(state.owned&&!end){for(const [label,detail,choices,action] of [['Comprar inventario','$12 por unidad',[[10,'10u'],[20,'20u']],'stock'],['Precio de venta','Por unidad · actual $'+state.price,[[20,'$20'],[30,'$30'],[40,'$40']],'price'],['Promoción','Inversión semanal · $'+state.marketing,[[0,'$0'],[40,'$40'],[80,'$80']],'marketing']]){const row=elem('div',null,'choice'),caption=elem('div');caption.append(elem('b',label),elem('small',detail));row.append(caption);for(const [v,n] of choices)row.append(btn(n,()=>act(action,v),'',!!turn||(action==='stock'&&(state.cash<v*12||state.stock+v>200))));$('choices').append(row)}}
 $('next').disabled=!!turn||!state.owned||end;$('play-turn').disabled=!!turn||!forecast(state)?.maxSales;$('turn-panel').hidden=!turn;$('next').textContent=end?'Partida completa':'Avanzar semana →';const last=state.history.at(-1);$('report').textContent=end?'¡Completaste las ocho semanas! Revisá tu resultado en Progreso.':last?'Semana '+last.week+': '+last.sold+' ventas · ingresos $'+last.revenue+' · resultado $'+last.profit+'.':'Abrí tu tienda, comprá inventario y elegí cómo competir.'}
$('next').onclick=()=>{if(turn)return;state=advance(state);save();refresh()};for(const p of PLACES){const o=elem('option',p.name);o.value=p.id;$('district').append(o)}
$('offer').onsubmit=e=>{e.preventDefault();if(turn)return;state=addOffer(state,{kind:$('offer-kind').value,title:$('offer-title').value,place:$('district').value});save();refresh()};
function renderOffers(){const box=$('offer-list');box.replaceChildren(elem('h3','Mis ofertas ('+state.offers.length+'/12)'));for(const o of state.offers){const div=elem('div',null,'notice');div.append(elem('b',o.title),elem('small',' · '+o.kind+' · '+PLACES.find(p=>p.id===o.place).name));box.append(div)}}
function renderProgress(){const b=$('progress-summary');b.replaceChildren();b.append(elem('div','Capital: $'+state.cash+' · reputación: '+state.reputation,'notice'));const h=$('history');h.replaceChildren();for(const r of state.history){const d=elem('div',null,'history-row');d.append(elem('b','Semana '+r.week),elem('span',r.sold+' ventas'),elem('span',(r.profit>=0?'+':'')+'$'+r.profit));h.append(d)}if(!state.history.length)h.append(elem('p','Todavía no jugaste ninguna semana.','fine'))}
$('reset').onclick=()=>{if(turn)return;if(confirm('¿Reiniciar sólo tu partida de este navegador?')){state=fresh();kind='Todo';selected='';$('search').value='';scene.select('');save();refresh()}}
function refresh(){for(const p of PLACES){const marker=$('markers').querySelector('[data-place="'+p.id+'"]'),count=state.offers.filter(o=>o.place===p.id).length;if(count)marker.dataset.offers=String(count);else delete marker.dataset.offers}if(active==='explore')renderPlaces();if(active==='play')renderPlay();if(active==='create')renderOffers();if(active==='progress')renderProgress()}
$('home').onclick=scene.home;$('plus').onclick=()=>scene.zoom(.15);$('minus').onclick=()=>scene.zoom(-.15);$('rotate').onclick=scene.rotate;$('view').onclick=()=>{const flat=scene.toggle();$('view').textContent=flat?'Perspectiva 3D':'2D Pixel';$('view').setAttribute('aria-pressed',String(flat));if(turn)renderTurn()};switchTab('explore');

function clearTurnInput(){held=[0,0];pointer=null;keys.clear();document.querySelectorAll('.turn-pad .held').forEach(b=>b.classList.remove('held'));}
function renderTurn(){if(!turn)return;const t=turn;$('turn-clock').textContent=Math.ceil(t.remaining/10)+' s';$('turn-deliveries').textContent=t.served+'/'+t.max+' ventas';$('turn-target').textContent=t.carry&&t.order?'Entrega: '+t.order.name:'Recogé en Centro comunitario';$('turn-order').textContent=t.order?('Lote '+t.carry+' · pedido '+t.order.name+' · '+Math.ceil(t.order.ticks/10)+' s'):'Resultado: '+t.served+' unidades, $'+t.served*t.price+' de ingresos antes de costos.';if($('turn-status').textContent!==t.log)$('turn-status').textContent=t.log;$('turn-pause').disabled=t.phase!=='playing';$('turn-pause').textContent=t.paused?'Continuar':'Pausar';$('turn-apply').hidden=t.phase!=='finished';$('turn-apply').disabled=t.phase!=='finished';scene.setTurn(t);const m=scene.metrics();$('turn-measure').textContent=m.polygons+' polígonos Canvas (no mallas) · '+m.triangleEquivalents+' triángulos equivalentes.';}
function tick(now){if(!turn)return;const dt=Math.min(300,now-prev);prev=now;if(turn.phase==='playing'&&!turn.paused){acc+=dt;let changed=false;while(acc>=100){acc-=100;let d=held;if(pointer===null){d=[0,0];for(const v of keys.values())d=v;}stepTurn(turn,...d);changed=true;}if(changed)renderTurn();}else acc=0;frame=requestAnimationFrame(tick);}
$('play-turn').onclick=()=>{
 if(turn)return;const t=createTurn(state,2027+state.week);if(!t)return;
 turn=t;turnBase=state;clearTurnInput();$('turn-hud').hidden=false;$('turn-pad').hidden=false;document.querySelectorAll('.tab').forEach(b=>b.disabled=b.dataset.tab!=='play');
 scene.setVisible(PLACES.map(p=>p.id));scene.home();renderPlay();renderTurn();prev=performance.now();acc=0;frame=requestAnimationFrame(tick);
 if(innerWidth<=760)$('map').scrollIntoView({block:'start',behavior:'auto'});
};
function endTurn(apply){
 if(!turn)return;
 const sold=apply&&state===turnBase?result(turn,state):null;
 if(apply&&sold===null){$('turn-status').textContent='No se puede aplicar aún o la semana cambió.';return;}
 cancelAnimationFrame(frame);turn=null;turnBase=null;clearTurnInput();scene.setTurn(null);$('turn-hud').hidden=true;$('turn-pad').hidden=true;document.querySelectorAll('.tab').forEach(b=>b.disabled=false);
 if(apply){state=advance(state,sold);save();}refresh();if(!apply)$('report').textContent='Turno cancelado. Tu capital e inventario siguen intactos.';
}
$('turn-apply').onclick=()=>endTurn(true);$('turn-cancel').onclick=()=>endTurn(false);
$('turn-pause').onclick=()=>{if(turn){pauseTurn(turn);clearTurnInput();renderTurn();}};
const dirs={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};
window.addEventListener('keydown',e=>{if(!turn||turn.paused||turn.phase!=='playing')return;let k=e.key.length===1?e.key.toLowerCase():e.key;if(Object.hasOwn(dirs,k)){e.preventDefault();if(!e.repeat)keys.set(k,dirs[k]);}});
window.addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));
for(const b of document.querySelectorAll('[data-turn-dir]')){b.addEventListener('pointerdown',e=>{if(!turn||turn.paused||turn.phase!=='playing'||pointer!==null)return;e.preventDefault();pointer=e.pointerId;b.setPointerCapture(e.pointerId);held=b.dataset.turnDir.split(',').map(Number);b.classList.add('held');});const stop=e=>{if(e.pointerId===pointer){pointer=null;held=[0,0];b.classList.remove('held');}};for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,stop);}
window.addEventListener('blur',clearTurnInput);document.addEventListener('visibilitychange',()=>{if(document.hidden&&turn&&turn.phase==='playing'&&!turn.paused){pauseTurn(turn);clearTurnInput();renderTurn();}});
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
