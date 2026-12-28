import {DISTRICTS,DEFAULT_DISTRICT} from './districts.mjs';
import {initCommunityFair} from './community-fair-ui.mjs';
import {initIndustry} from './industry-ui.mjs';
import {renderNeighborhood,renderNeighborhoodProgress} from './neighborhood-ui.mjs';
import {neighborhoodBoard,neighborhoodStatus} from './neighborhood.mjs';
import {PLACES,fresh,cleanState,change,advance,forecast,addOffer,filterPlaces,socialStatus,districtAction} from './engine.mjs';
import {initScene} from './scene.mjs';
import {createTurn,stepTurn,pauseTurn,result,DEPOT} from './turn.mjs';
import {OPTIONS,defaultAvatar,cleanAvatar,paintAvatar,createExplorer,stepExplorer,interactExplorer,nearby} from './avatar.mjs';
const $=id=>document.getElementById(id), key='simworld-community-v1';
let state=fresh(),kind='Todo',selected='',active='explore',turn=null,turnBase=null,frame=0,prev=0,acc=0,held=[0,0],pointer=null,keys=new Map(),pendingDir=null,pendingAction=false,avatar=defaultAvatar();
try{state=cleanState(JSON.parse(localStorage.getItem(key)||'null'))}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{}}
function elem(tag,text,cls){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e}
const scene=initScene($('world'),$('markers'),id=>{if(turn)return;switchTab('explore');select(id)},$('turn-overlay'));
let mdpGraph=null,mdpModule=null,mdpView=null,mdpLoading=false,selectedMdpDistrict=null,mdpPreview=false,mapPromise=null;
let trafficEnabled=!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
$('traffic-toggle').setAttribute('aria-pressed',String(trafficEnabled));$('traffic-toggle').onclick=()=>{trafficEnabled=!trafficEnabled;$('traffic-toggle').setAttribute('aria-pressed',String(trafficEnabled));mdpView?.setTraffic(trafficEnabled);};
const avatarKey='simworld-community-avatar-v1';
try{avatar=cleanAvatar(JSON.parse(localStorage.getItem(avatarKey)||'null'));}catch{}
function renderAvatar(){const c=$('avatar-preview').getContext('2d');c.clearRect(0,0,96,96);paintAvatar(c,48,84,4,avatar);scene.setAvatar(avatar);}
for(const k of Object.keys(OPTIONS)){const el=$('avatar-'+k);for(const v of OPTIONS[k]){const o=elem('option',v);o.value=v;el.append(o)}el.value=avatar[k];el.onchange=()=>{if(turn)return;avatar=cleanAvatar({...avatar,[k]:el.value});try{localStorage.setItem(avatarKey,JSON.stringify(avatar))}catch{}renderAvatar()};}
renderAvatar();
const categories=['Todo','Lugar','Organización','Venta','Trueque','Donación','Servicio'];
const industryUI=initIndustry($);
const fairUI=initCommunityFair($,{getState:()=>state,apply:(id,district)=>act('community',{id,district}),openBusiness:()=>switchTab('play'),openCity:name=>{switchTab('explore');const sel=$('mdp-district');if(!Array.from(sel.children).some(o=>o.value===name)){const o=elem('option',name);o.value=name;sel.append(o)}sel.value=name;return $('mdp-roam').onclick()}});
const titles={fair:['Feria de ideas.','Propuestas abiertas para construir y aprender en comunidad.'],industry:['Conectá industrias.','Simulá oportunidades en minería, petróleo y gas.'],explore:['Encontrá oportunidades.','Recorré la costa, descubrí comercios y construí tu propia experiencia.'],play:['Tu negocio, tu decisión.','Administrá capital, inventario y precios durante ocho semanas.'],create:['Compartí una idea.','Sólo ejemplos ficticios, guardados en tu partida.'],progress:['Tu recorrido.','Revisá los resultados de cada semana.']};
function switchTab(tab){if(turn&&tab!==active)return;active=tab;$('industry-atlas').hidden=tab!=='industry';$('map').classList.toggle('industry-mode',tab==='industry');for(const id of Object.keys(titles))$(id).hidden=id!==tab;document.querySelectorAll('.tab').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-pressed',String(b.dataset.tab===tab))});$('panel-title').textContent=titles[tab][0];$('panel-desc').textContent=titles[tab][1];refresh();if(!turn&&active!=='explore'&&mdpPreview)hideOverview();else if(!turn&&active==='explore'&&mdpGraph&&!mdpPreview)showOverview();}
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
for(const k of categories){const b=elem('button',k);b.type='button';b.dataset.kind=k;b.onclick=()=>{kind=k;renderPlaces()};$('filters').append(b)}
$('search').oninput=renderPlaces;
function select(id){selected=id;kind='Todo';$('search').value='';renderPlaces();scene.select(id);$('cards').querySelector('[data-card="'+id+'"]')?.scrollIntoView({block:'nearest',behavior:'auto'})}
function renderPlaces(){const found=filterPlaces(kind,$('search').value);$('filters').querySelectorAll('button').forEach(b=>{b.classList.toggle('active',b.dataset.kind===kind);b.setAttribute('aria-pressed',String(b.dataset.kind===kind))});$('cards').replaceChildren();scene.setVisible(found.map(p=>p.id));
 for(const p of found){const b=elem('button',null,'card'+(selected===p.id?' selected':''));b.type='button';b.dataset.card=p.id;b.onclick=()=>{selected=p.id;scene.select(p.id);renderPlaces()};const t=elem('div');t.append(elem('b',p.name),elem('small',p.description),elem('span',p.kind.toUpperCase(),'tag'));const offers=state.offers.filter(o=>o.place===p.id);if(offers.length){t.append(elem('span',offers.length+' oferta(s) de práctica','local-offer'));if(selected===p.id)for(const o of offers)t.append(elem('small',o.title+' · '+o.kind))}b.append(t,elem('span',p.icon,'icon'));$('cards').append(b)}
 if(!found.length)$('cards').append(elem('p','No encontramos lugares con esa búsqueda.','fine'));
 if(selected){const p=PLACES.find(x=>x.id===selected);if(p&&found.includes(p)){const a=elem('button','Abrir mi negocio','primary wide');a.onclick=()=>switchTab('play');$('cards').append(a)}}}
function btn(text,fn,cls='secondary',disabled=false){const b=elem('button',text,cls);b.type='button';b.onclick=fn;b.disabled=disabled;return b}
function act(action,v){if(turn)return false;const old=state;state=change(state,action,v);if(old!==state){save();refresh();return true}return false}
function renderPlay(){const end=state.week>8;$('cash').textContent='$ '+state.cash.toLocaleString('es-AR');$('week').textContent=Math.min(state.week,8)+' / 8';$('business-card').replaceChildren();$('choices').replaceChildren();
 const card=elem('div',null,'business');card.append(elem('b',state.owned?'🏪 Tu tienda costera':'Tu primera tienda'),elem('p',state.owned?'Inventario: '+state.stock+' unidades · Reputación: '+state.reputation:'Invertí $400 ficticios para abrir tu primer negocio.'));
 if(!state.owned)card.append(btn('Abrir comercio · $400',()=>act('open'), 'primary wide',state.cash<400||end||!!turn));$('business-card').append(card);$('business-card').append(btn('Economía de comunidad →',()=>switchTab('fair'),'secondary wide',!!turn));
 if(state.owned&&!end){for(const [label,detail,choices,action] of [['Comprar inventario','$12 por unidad',[[10,'10u'],[20,'20u']],'stock'],['Precio de venta','Por unidad · actual $'+state.price,[[20,'$20'],[30,'$30'],[40,'$40']],'price'],['Promoción','Inversión semanal · $'+state.marketing,[[0,'$0'],[40,'$40'],[80,'$80']],'marketing']]){const row=elem('div',null,'choice'),caption=elem('div');caption.append(elem('b',label),elem('small',detail));row.append(caption);for(const [v,n] of choices)row.append(btn(n,()=>act(action,v),'',!!turn||(action==='stock'&&(state.cash<v*12||state.stock+v>200))));$('choices').append(row)}}
 $('next').disabled=!!turn||!state.owned||end;$('play-turn').disabled=!!turn||!forecast(state)?.maxSales;$('turn-panel').hidden=!turn;$('next').textContent=end?'Partida completa':'Avanzar semana →';const last=state.history.at(-1);$('report').textContent=end?'¡Completaste las ocho semanas! Revisá tu resultado en Progreso.':last?'Semana '+last.week+': '+last.sold+' ventas · ingresos $'+last.revenue+' · resultado $'+last.profit+'.':'Abrí tu tienda, comprá inventario y elegí cómo competir.';renderNeighborhood($('neighborhood-board'),state,(eventId,choiceId)=>act('neighborhood',{eventId,choiceId}),!!turn)}
$('next').onclick=()=>{if(turn)return;state=advance(state);save();refresh()};for(const p of PLACES){const o=elem('option',p.name);o.value=p.id;$('district').append(o)}
$('offer').onsubmit=e=>{e.preventDefault();if(turn)return;state=addOffer(state,{kind:$('offer-kind').value,title:$('offer-title').value,place:$('district').value});save();refresh()};
function renderOffers(){const box=$('offer-list');box.replaceChildren(elem('h3','Mis ofertas ('+state.offers.length+'/12)'));for(const o of state.offers){const div=elem('div',null,'notice');div.append(elem('b',o.title),elem('small',' · '+o.kind+' · '+PLACES.find(p=>p.id===o.place).name));box.append(div)}}
function renderProgress(){const b=$('progress-summary');b.replaceChildren();b.append(elem('div','Capital: $'+state.cash+' · reputación: '+state.reputation,'notice'));const h=$('history');h.replaceChildren();for(const r of state.history){const d=elem('div',null,'history-row');d.append(elem('b','Semana '+r.week),elem('span',r.sold+' ventas'),elem('span',(r.profit>=0?'+':'')+'$'+r.profit));h.append(d)}if(!state.history.length)h.append(elem('p','Todavía no jugaste ninguna semana.','fine'));const social=socialStatus(state);h.append(elem('h3','Intercambios de comunidad'));if(!social.valid)h.append(elem('p','Historial inválido: colaboración bloqueada.','fine'));else{h.append(elem('p',social.done+'/3 acciones distintas · '+(social.complete?'Objetivo alcanzado':'Objetivo pendiente'),'fine'));for(const e of social.entries){const a=districtAction(e.action,e.district??DEFAULT_DISTRICT);h.append(elem('p','Semana '+e.week+' · '+(e.district?DISTRICTS[e.district].name:'Sin barrio (historial anterior)')+' · '+a.label+' · caja '+(a.cash>=0?'+':'')+a.cash+' · inventario '+a.stock+' · reputación +'+e.rep,'notice'));}}renderNeighborhoodProgress(h,state)}
$('reset').onclick=()=>{if(turn)return;if(confirm('¿Reiniciar sólo tu partida de este navegador?')){state=fresh();kind='Todo';selected='';$('search').value='';scene.select('');save();refresh()}}
function refresh(){for(const p of PLACES){const marker=$('markers').querySelector('[data-place="'+p.id+'"]'),count=state.offers.filter(o=>o.place===p.id).length;if(count)marker.dataset.offers=String(count);else delete marker.dataset.offers}if(active==='explore')renderPlaces();if(active==='play')renderPlay();if(active==='create')renderOffers();if(active==='progress')renderProgress();if(active==='industry')industryUI.render();if(active==='fair')fairUI.render()}
const mapMode=()=>turn?.mode==='mdp'||mdpPreview;
$('home').onclick=()=>mdpPreview?mdpView.fullOverview():turn?.mode==='mdp'?mdpView.overview():scene.home();$('plus').onclick=()=>mapMode()?mdpView.zoom(1):scene.zoom(.15);$('minus').onclick=()=>mapMode()?mdpView.zoom(-1):scene.zoom(-.15);$('rotate').onclick=()=>mapMode()?mdpView.rotate():scene.rotate();function showView(flat){if(mapMode())mdpView.setFlat(flat);else scene.setFlat(flat);$('view').textContent=flat?(mapMode()?'Perspectiva 2.5D':'Perspectiva 3D'):'2D Pixel';$('view').setAttribute('aria-pressed',String(flat));$('map').classList.toggle('pixel-mode',flat);if(turn)renderTurn();}
$('view').onclick=()=>showView($('view').getAttribute('aria-pressed')!=='true');switchTab('explore');

function clearTurnInput(){held=[0,0];pointer=null;keys.clear();pendingDir=null;pendingAction=false;document.querySelectorAll('.turn-pad .held').forEach(b=>b.classList.remove('held'));}
function radarDistricts(){const status=neighborhoodStatus(state);return status.valid&&!status.used&&state.week<=8?neighborhoodBoard(state.week).map(e=>e.district):[];}
function renderTurn(){if(!turn)return;const t=turn,city=t.mode==='mdp',free=city||t.mode==='explore';$('turn-kind').textContent=city?'MAR DEL PLATA':free?'EXPLORACIÓN LIBRE':'TURNO ACTIVO';$('turn-clock').textContent=free?'Sin reloj':Math.ceil(t.remaining/10)+' s';$('turn-deliveries').textContent=free?'Coordenadas '+Math.round(t.x)+', '+Math.round(t.y):t.served+'/'+t.max+' ventas';$('turn-target').textContent=free?(city?'A muestra la calle · ⌂ mapa completo · puntos dorados: barrios':(nearby(t)?.name||'Buscá un lugar marcado')):(t.carry&&t.order?'Entrega: '+t.order.name:'Recogé en Centro comunitario')+' · A para interactuar';if($('console-log').textContent!==t.log)$('console-log').textContent=t.log;$('console-pause').textContent=t.paused?'Seguir':'Pausa';$('console-pause').disabled=t.phase!=='playing';$('console-a').disabled=t.paused||t.phase!=='playing';
 if(free){if($('free-note').textContent!==t.log)$('free-note').textContent=t.log;}else{$('turn-order').textContent=t.order?('Lote '+t.carry+' · pedido '+t.order.name+' · '+Math.ceil(t.order.ticks/10)+' s'):'Resultado: '+t.served+' unidades, $'+t.served*t.price+' de ingresos antes de costos.';if($('turn-status').textContent!==t.log)$('turn-status').textContent=t.log;$('turn-pause').disabled=t.phase!=='playing';$('turn-pause').textContent=t.paused?'Continuar':'Pausar';$('turn-apply').hidden=t.phase!=='finished';$('turn-apply').disabled=t.phase!=='finished';}
 if(city){const m=t.mission,activeMission=m?.status==='active';const b=$('mdp-mission');b.hidden=!!m;b.disabled=t.paused;$('mdp-neighborhood-review').hidden=!selectedMdpDistrict||activeMission;$('mdp-radar-open').hidden=activeMission||!radarDistricts().includes(selectedMdpDistrict);
 if(activeMission){$('turn-clock').textContent=m.served+'/3 entregas';$('turn-deliveries').textContent=m.score+' pts · '+mdpModule.missionDistance(mdpGraph,t)+' m';$('turn-target').textContent='Destino: '+m.target.street+' · '+mdpModule.missionHint(mdpGraph,t);}
 else if(m){$('turn-clock').textContent=m.served+'/3 entregas';$('turn-deliveries').textContent=m.score+' pts';$('turn-target').textContent='Circuito finalizado · B para volver';}
 mdpView.render(t);return;}scene.setTurn(t);const m=scene.metrics();$('turn-measure').textContent=m.polygons+' polígonos Canvas (no mallas) · '+m.triangleEquivalents+' triángulos equivalentes.';}
function tick(now){if(!turn)return;const dt=Math.min(300,now-prev);prev=now;if(turn.phase==='playing'&&!turn.paused){acc+=dt;let changed=false;while(acc>=100){acc-=100;let d=held;if(pointer===null){d=[0,0];for(const v of keys.values())d=v;}if(pendingDir){d=pendingDir;pendingDir=null;}const a=pendingAction;pendingAction=false;if(turn.mode==='mdp'){mdpModule.walkCity(mdpGraph,turn,...d,a);}else if(turn.mode==='explore'){stepExplorer(turn,...d);if(a)interactExplorer(turn);}else stepTurn(turn,...d,a);changed=true;}if(changed)renderTurn();}else acc=0;frame=requestAnimationFrame(tick);}
$('mdp-city').addEventListener('click',e=>{
 if(!mapMode()||turn?.mission?.status==='active')return;
 const id=mdpView.pickDistrict(e.clientX,e.clientY);if(!id)return;
 if(mdpPreview){const name=DISTRICTS[id].name;$('mdp-district').value=name;$('mdp-status').textContent='Barrio seleccionado: '+name+'. Entrá para jugar con tu avatar.';$('overview-radar').hidden=!radarDistricts().includes(id);return;}
 selectedMdpDistrict=id;const b=$('mdp-neighborhood-review');b.textContent='Economía: '+DISTRICTS[id].name+' →';b.hidden=false;const radar=$('mdp-radar-open');radar.hidden=!radarDistricts().includes(id);radar.textContent='Necesidad: '+DISTRICTS[id].name+' →';
});
$('mdp-radar-open').onclick=()=>{if(turn?.mode!=='mdp'||turn.mission?.status==='active'||!radarDistricts().includes(selectedMdpDistrict))return;const id=selectedMdpDistrict;endTurn(false);switchTab('play');$('neighborhood-board').scrollIntoView({block:'nearest',behavior:'auto'});};
$('mdp-neighborhood-review').onclick=()=>{
 if(turn?.mode!=='mdp'||turn.mission?.status==='active'||!selectedMdpDistrict)return;
 const id=selectedMdpDistrict;endTurn(false);switchTab('fair');$('social-district').value=id;$('social-district').onchange();
};
$('mdp-mission').onclick=()=>{if(turn?.mode==='mdp'&&mdpModule.startMission(mdpGraph,turn))renderTurn();else if(turn?.mode==='mdp')renderTurn();};
function beginTurn(t){
 if(mdpPreview)hideOverview();
 turn=t;turnBase=state;selectedMdpDistrict=null;$('mdp-neighborhood-review').hidden=true;$('mdp-radar-open').hidden=true;clearTurnInput();$('mdp-mission').hidden=t.mode!=='mdp';if(t.mode==='mdp'){$('map').classList.add('mdp-active');$('mdp-city').hidden=false;$('mdp-actors').hidden=false;$('mdp-credit').hidden=false;document.querySelector('.watermark').textContent='MAR DEL PLATA · MAPA REAL';$('home').title='Alternar mapa completo y posición del avatar';}$('turn-hud').hidden=false;$('console').hidden=false;$('map').classList.add('playing');$('free-roam').disabled=true;$('mdp-roam').disabled=true;$('mdp-district').disabled=true;for(const k of Object.keys(OPTIONS))$('avatar-'+k).disabled=true;document.querySelectorAll('.tab').forEach(b=>b.disabled=b.dataset.tab!==active);
 if(t.mode==='mdp'){mdpView.setEventDistricts(radarDistricts());mdpView.resize();}else{scene.setVisible(PLACES.map(p=>p.id));scene.home();}showView(true);if(t.mode==='delivery')renderPlay();renderTurn();prev=performance.now();acc=0;frame=requestAnimationFrame(tick);
 if(innerWidth<=760)$('map').scrollIntoView({block:'start',behavior:'auto'});
}
function mapStatus(){return 'Mapa real · '+mdpGraph.data.roads.length.toLocaleString('es-AR')+' tramos · '+mdpGraph.data.places.length+' lugares. Datos OSM '+mdpGraph.data.timestamp.slice(0,10)+'.'+(mdpGraph.sites?' '+mdpGraph.sites.items.length+' áreas/edificios cartografiados (capa parcial).':' Capa de edificios y espacios verdes no disponible.');}
async function loadMap(){
 if(mdpGraph)return mdpGraph;if(mapPromise)return mapPromise;
 mapPromise=(async()=>{
  const mod=await import('./mdp.mjs'),r=await fetch('./mdp-roads.json');if(!r.ok)throw Error('Mapa no disponible');
  const graph=mod.buildRoadGraph(await r.json());
  try{const sites=await fetch('./mdp-sites.json');if(sites.ok)graph.sites=mod.buildSiteLayer(await sites.json(),graph.data);}catch{/* optional layer */}
  const district=$('mdp-district'),selection=district.value||'Centro';district.replaceChildren();
  for(const p of [...graph.data.places].sort((a,b)=>a[0].localeCompare(b[0],'es'))){const o=elem('option',p[0]);o.value=p[0];district.append(o);}
  if(graph.sites){const group=elem('optgroup');group.label='Parques y sitios cartografiados';for(const f of graph.sites.items.filter(f=>f.name).sort((a,b)=>a.name.localeCompare(b.name,'es'))){const o=elem('option',f.name);o.value='site:'+f.id;group.append(o)}district.append(group);}
  district.value=selection;mdpModule=mod;mdpGraph=graph;return graph;
 })();try{return await mapPromise;}finally{mapPromise=null;}
}
function makeMapView(){return mdpModule.initCity($('mdp-city'),mdpGraph,avatar,$('mdp-actors'),{trafficEnabled,onTraffic:(n,on)=>{const msg=on?n+' actores simulados · no es tráfico real':'Simulación pausada u oculta · no es tráfico real';if($('traffic-count').textContent!==msg)$('traffic-count').textContent=msg;}});}
function hideOverview(){mdpPreview=false;$('overview-radar').hidden=true;$('map').classList.remove('mdp-active');$('mdp-city').hidden=true;$('mdp-actors').hidden=true;$('mdp-credit').hidden=true;document.querySelector('.watermark').textContent='COSTA DEL SOL · DISTRITO 01';$('home').title='Centrar mapa';scene.resize();}
function showOverview(){
 if(turn||active!=='explore'||!mdpGraph)return;mdpPreview=true;$('map').classList.add('mdp-active');$('mdp-city').hidden=false;$('mdp-actors').hidden=false;$('mdp-credit').hidden=false;document.querySelector('.watermark').textContent='MAR DEL PLATA · MAPA COMPLETO';$('home').title='Ver mapa completo';$('overview-radar').hidden=true;
 mdpView=makeMapView();mdpView.setEventDistricts(radarDistricts());mdpView.resize();const t=mdpModule.startCity(mdpGraph,$('mdp-district').value||'Centro');mdpView.render(t);mdpView.fullOverview();showView(true);$('mdp-status').textContent=mapStatus();$('map-loading').hidden=true;
}
async function startOverview(){
 $('map-loading').hidden=false;$('mdp-status').textContent='Cargando mapa completo de Mar del Plata…';
 try{await loadMap();if(!turn&&active==='explore'&&!mdpPreview)showOverview();}catch(e){$('mdp-status').textContent='No se pudo cargar el mapa real. Volvé a intentar con Jugar Mar del Plata.';}finally{$('map-loading').hidden=true;}
}
$('overview-radar').onclick=()=>{if(!turn&&mdpPreview){switchTab('play');$('neighborhood-board').scrollIntoView({block:'nearest',behavior:'auto'});}};
$('mdp-roam').onclick=async()=>{
 if(turn||mdpLoading)return;mdpLoading=true;$('mdp-roam').disabled=true;$('free-roam').disabled=true;$('mdp-status').textContent='Cargando red vial real…';
 try{
  await loadMap();if(turn||active!=='explore')return;
  if(mdpPreview)hideOverview();
  mdpView=makeMapView();beginTurn(mdpModule.startCity(mdpGraph,$('mdp-district').value||'Centro'));$('mdp-status').textContent=mapStatus();
 }catch(e){$('mdp-status').textContent='No se pudo cargar el mapa de Mar del Plata. Volvé a intentar; el entrenamiento sigue disponible.';}
 finally{mdpLoading=false;if(!turn){$('mdp-roam').disabled=false;$('free-roam').disabled=false;}}
};
$('free-roam').onclick=()=>{if(!turn)beginTurn(createExplorer());};
$('play-turn').onclick=()=>{if(turn)return;const t=createTurn(state,2027+state.week,true);if(t)beginTurn(t);};
function endTurn(apply){
 if(!turn)return;
 const isCity=turn.mode==='mdp',free=isCity||turn.mode==='explore';const sold=apply&&!free&&state===turnBase?result(turn,state):null;
 if(apply&&sold===null){$('turn-status').textContent='No se puede aplicar aún o la semana cambió.';return;}
 cancelAnimationFrame(frame);turn=null;turnBase=null;clearTurnInput();selectedMdpDistrict=null;$('mdp-neighborhood-review').hidden=true;$('mdp-radar-open').hidden=true;$('mdp-mission').hidden=true;scene.setTurn(null);$('turn-hud').hidden=true;$('console').hidden=true;$('map').classList.remove('playing');if(isCity){$('map').classList.remove('mdp-active');$('mdp-city').hidden=true;$('mdp-actors').hidden=true;$('mdp-credit').hidden=true;document.querySelector('.watermark').textContent='COSTA DEL SOL · DISTRITO 01';$('home').title='Centrar mapa';}scene.resize();$('free-roam').disabled=false;$('mdp-roam').disabled=false;$('mdp-district').disabled=false;for(const k of Object.keys(OPTIONS))$('avatar-'+k).disabled=false;document.querySelectorAll('.tab').forEach(b=>b.disabled=false);
 if(apply){state=advance(state,sold);save();}refresh();if(active==='explore'&&mdpGraph)showOverview();if(!apply){if(free)$('free-note').textContent='Exploración terminada. Tu personaje se conserva.';else $('report').textContent='Turno cancelado. Tu capital e inventario siguen intactos.';}
}
$('turn-apply').onclick=()=>endTurn(true);$('turn-cancel').onclick=()=>endTurn(false);
function togglePause(){if(turn){pauseTurn(turn);clearTurnInput();renderTurn();}}
$('turn-pause').onclick=togglePause;$('console-pause').onclick=togglePause;$('console-b').onclick=()=>endTurn(false);$('console-a').onclick=()=>{if(turn&&!turn.paused&&turn.phase==='playing')pendingAction=true;};
const dirs={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};
window.addEventListener('keydown',e=>{if(!turn)return;let k=e.key.length===1?e.key.toLowerCase():e.key;if(['SELECT','INPUT','TEXTAREA'].includes(e.target?.tagName)||e.target?.tagName==='BUTTON'&&k===' ')return;if(k==='Escape'||k==='x'){e.preventDefault();if(!e.repeat)endTurn(false);return;}if(turn.paused||turn.phase!=='playing')return;if(Object.hasOwn(dirs,k)){e.preventDefault();if(!e.repeat){keys.set(k,dirs[k]);pendingDir=dirs[k];}}else if(k===' '||k==='z'){e.preventDefault();if(!e.repeat)pendingAction=true;}});
window.addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));
for(const b of document.querySelectorAll('[data-turn-dir]')){b.addEventListener('pointerdown',e=>{if(!turn||turn.paused||turn.phase!=='playing'||pointer!==null)return;e.preventDefault();pointer=e.pointerId;b.setPointerCapture(e.pointerId);held=b.dataset.turnDir.split(',').map(Number);pendingDir=held;b.classList.add('held');});const stop=e=>{if(e.pointerId===pointer){pointer=null;held=[0,0];b.classList.remove('held');}};for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,stop);}
window.addEventListener('resize',()=>{if(mapMode())mdpView?.resize();});window.addEventListener('blur',clearTurnInput);document.addEventListener('visibilitychange',()=>{if(document.hidden&&turn&&turn.phase==='playing'&&!turn.paused){pauseTurn(turn);clearTurnInput();renderTurn();}});
if(typeof window.fetch==='function')startOverview();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
