
'use strict';
const SCENARIOS=Object.freeze({
market:Object.freeze({name:'Mercado local',cash:1000,stock:10,cost:15,base:15,reference:35,min:15,max:80,fixed:60,ad:80,service:60,target:250,repGoal:70,demand:[0,1,-1,2,0,1,-2,3,0,2,-1,3]}),
cafe:Object.freeze({name:'Café de la costa',cash:1250,stock:12,cost:20,base:18,reference:45,min:20,max:100,fixed:90,ad:90,service:70,target:380,repGoal:75,demand:[0,3,5,1,-3,2,5,6,-2,4,2,7]}),
tech:Object.freeze({name:'Tienda tecnológica',cash:1600,stock:8,cost:45,base:12,reference:90,min:45,max:180,fixed:120,ad:115,service:80,target:500,repGoal:72,demand:[0,-2,1,3,-3,4,0,5,-1,3,-2,5]})
});
const EVENTS=['Apertura de temporada','Fin de semana largo','Mayor movimiento de visitantes','Evento barrial','Jornada tranquila','Turismo de cercanía','Cambio de temporada','Festival local','Demanda moderada','Feria de emprendimientos','Semana de competencia','Cierre de temporada'];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function createGame(key='market'){if(!Object.hasOwn(SCENARIOS,key))throw new RangeError('Escenario inválido');const c=SCENARIOS[key];return {key,week:1,cash:c.cash,stock:c.stock,rep:50,ad:false,service:false,outlay:0,sales:0,revenue:0,history:[],done:false,reason:null};}
function cfg(s){return SCENARIOS[s.key];}
function equity(s){return s.cash+s.stock*cfg(s).cost;}
function net(s){const c=cfg(s);return equity(s)-(c.cash+c.stock*c.cost);}
function validPrice(s,p){return Number.isInteger(p)&&p>=cfg(s).min&&p<=cfg(s).max;}
function demand(s,p){if(!validPrice(s,p)||s.done)return null;const c=cfg(s);const modifier=c.demand[s.week-1];return Math.max(0,Math.floor(c.base+modifier+(s.rep-50)/8-(p-c.reference)/(c.cost===45?11:4)+(s.ad?6:0)+(s.service?2:0)));}
function doAction(s,k){if(s.done)return false;const c=cfg(s);if(k==='buy'){if(s.cash<c.cost*10||s.stock>190)return false;s.cash-=c.cost*10;s.stock+=10;s.outlay+=c.cost*10;return true;}if(k==='ad'||k==='service'){if(s[k]||s.cash<c[k])return false;s.cash-=c[k];s.outlay+=c[k];s[k]=true;return true;}return false;}
function finishWeek(s,p){if(s.done||!validPrice(s,p))return null;const c=cfg(s);const want=demand(s,p),sold=Math.min(s.stock,want),income=sold*p,costs=s.outlay+c.fixed;const prior=net(s);
s.stock-=sold;s.cash+=income-c.fixed;s.sales+=sold;s.revenue+=income;s.rep=clamp(s.rep+(want>0&&sold===want?4:want===0?-3:-3)+(s.service?4:0)-(p>c.reference*1.5?2:0),0,100);
const row={week:s.week,sold,want,income,costs,cash:s.cash,stock:s.stock,rep:s.rep,equity:equity(s),net:net(s),change:net(s)-prior};s.history.push(row);
s.outlay=0;s.ad=false;s.service=false;s.week++;if(s.cash<0){s.done=true;s.reason='insolvencia';}else if(s.week>12){s.done=true;s.reason='temporada';}return row;}
function coach(s,p){const c=cfg(s),d=demand(s,p);if(s.done)return 'La partida terminó. Compará tus decisiones en el historial y probá otro escenario.';if(d===null)return 'Elegí un precio entero dentro del rango.';if(s.cash<c.fixed)return 'La caja no alcanza para mantenimiento si no vendés. Cuidá los próximos gastos.';if(s.stock<d)return 'Tu stock podría no cubrir la demanda prevista. Revisá los costos antes de comprar.';if(p>c.reference*1.5)return 'Un precio alto puede reducir demanda y reputación. Compará alternativas.';return 'El pronóstico es orientativo dentro de esta simulación. Equilibrá margen, inventario y reputación.';}
function goals(s){let c=cfg(s);return {net:net(s)>=c.target,rep:s.rep>=c.repGoal,week:s.history.length===12&&s.reason!=='insolvencia'};}
const AVATARS=Object.freeze({"a":"/avatars/a.webp","c":"/avatars/c.webp","d":"/avatars/d.webp","e":"/avatars/e.webp"});
const AVATAR_NAMES=Object.freeze({"a":"Ámbar","c":"Cian","d":"Violeta","e":"Aqua"});
function readPreset(hash){const q=new URLSearchParams(typeof hash==='string'&&hash.length<=512?hash.replace(/^#/,''):'');const model=q.get('negocio'),avatar=q.get('avatar');return {model:Object.hasOwn(SCENARIOS,model)?model:'market',avatar:Object.hasOwn(AVATARS,avatar)?avatar:'a'};}
// La partida educativa guarda solamente operaciones reconocidas, nunca saldos
// arbitrarios, datos de cuenta o texto libre. El replay reconstruye la economía.
const DEMO_SAVE_KEY='simworld.demo.simulator.v1';
const MAX_DEMO_ACTIONS=300;
function restoreDemo(raw){
 if(typeof raw!=='string'||raw.length>12000)return null;
 try{
  const x=JSON.parse(raw);
  if(!x||Object.keys(x).sort().join(',')!=='actions,key,price,v'||x.v!==1||!Object.hasOwn(SCENARIOS,x.key)||!Array.isArray(x.actions)||x.actions.length>MAX_DEMO_ACTIONS)return null;
  const g=createGame(x.key);
  if(!validPrice(g,x.price))return null;
  const actions=[];
  for(const a of x.actions){
   if(typeof a==='string'&&['buy','ad','service'].includes(a)){if(!doAction(g,a))return null;actions.push(a);}
   else if(Number.isInteger(a)){if(!finishWeek(g,a))return null;actions.push(a);}
   else return null;
  }
  return {g,actions,price:x.price};
 }catch{return null;}
}
function readDemo(storage){try{return restoreDemo(storage()?.getItem(DEMO_SAVE_KEY));}catch{return null;}}
function writeDemo(storage,key,actions,price){try{
 const raw=JSON.stringify({v:1,key,actions,price});
 if(!restoreDemo(raw))return false;
 const store=storage();store.setItem(DEMO_SAVE_KEY,raw);return store.getItem(DEMO_SAVE_KEY)===raw;
 }catch{return false;}}
function forgetDemo(storage){try{const store=storage();store.removeItem(DEMO_SAVE_KEY);return store.getItem(DEMO_SAVE_KEY)===null;}catch{return false;}}
// Informe educativo exclusivamente local. Las columnas se proyectan del historial
// determinista; nunca se serializan objetos de cuenta, el avatar ni texto libre.
const REPORT_COLUMNS=Object.freeze(['semana','demanda_unidades','ventas_unidades','sin_atender_unidades','ingresos_creditos','costos_de_caja_creditos','capital_creditos','stock_unidades','patrimonio_creditos','variacion_patrimonial_creditos','reputacion_100']);
function reportRow(r){
 return [r.week,r.want,r.sold,r.want-r.sold,r.income,r.costs,r.cash,r.stock,r.equity,r.net,r.rep];
}
function seasonReport(g){
 if(!g||!Object.hasOwn(SCENARIOS,g.key)||!Array.isArray(g.history)||g.history.length<1||g.history.length>12)return null;
 const rows=[];
 for(const [i,r] of g.history.entries()){
  if(!r||typeof r!=='object'||r.week!==i+1)return null;
  // Integer-only output: negative balances remain numeric, no formula or user text.
  const fields=reportRow(r);
  if(!fields.every(Number.isSafeInteger)||r.want<0||r.sold<0||r.sold>r.want||r.income<0||r.costs<0||r.stock<0||r.rep<0||r.rep>100)return null;
  rows.push([SCENARIOS[g.key].name,...fields].join(','));
 }
 return {filename:'simworld-'+g.key+'-semanas-'+rows.length+'.csv',csv:'\uFEFF'+['escenario_ficticio',...REPORT_COLUMNS].join(',')+'\r\n'+rows.join('\r\n')+'\r\n'};
}
function requestReportDownload(doc,report,urlApi=globalThis.URL,BlobType=globalThis.Blob,defer=globalThis.setTimeout){
 if(!report)return false;
 let url=null,anchor=null;
 try{
  // No requests, no storage writes, no access to account/session identity.
  url=urlApi.createObjectURL(new BlobType([report.csv],{type:'text/csv;charset=utf-8'}));
  anchor=doc.createElement('a');anchor.href=url;anchor.download=report.filename;
  anchor.hidden=true;doc.body.append(anchor);anchor.click();return true;
 }catch{return false;}
 finally{
  try{anchor?.remove();}catch{}
  if(url){const revoke=()=>{try{urlApi.revokeObjectURL(url);}catch{}};
   try{if(typeof defer==='function')defer(revoke,1000);else revoke();}catch{revoke();}
  }
 }
}
function boot(){const preset=readPreset(location.hash);let g=createGame(preset.model),actions=[],saving=false,lastValidPrice=cfg(g).reference;const storage=()=>globalThis.sessionStorage;const el=id=>document.getElementById(id), fmt=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.'), signed=n=>(n>0?'+':'')+fmt(n);
const txt=(id,value)=>{el(id).textContent=String(value);},node=(tag,t)=>{let n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n;};const scenarios=Array.from(document.querySelectorAll('[data-scenario]'));const character=SimAvatar.decode(location.hash);const look=SimAvatar.describe(character);el('game-avatar').src=look.image;el('game-avatar').alt='Retrato de '+look.name;el('game-avatar').style.borderColor=look.color;el('avatar-label').textContent=look.name+' · '+look.role;el('avatar-detail').textContent=look.style+' · demo local';el('game-studio').href=SimAvatar.route('studio',character);el('game-city').href=SimAvatar.route('city',character);
const district=globalThis.SimDistrict?.mount(document,{buy:el('buy'),ad:el('ad'),service:el('service'),next:el('next')});
function saveStatus(message){txt('save-status',message);el('save-game').setAttribute('aria-pressed',String(saving));el('save-game').textContent=saving?'Dejar de guardar':'Guardar en esta pestaña';}
function save(){if(!saving)return;const p=Number(el('price').value);if(validPrice(g,p))lastValidPrice=p;if(writeDemo(storage,g.key,actions,lastValidPrice)){saveStatus('Partida guardada en esta pestaña; podés volver o recargar.');}else{saving=false;const cleared=forgetDemo(storage);saveStatus(cleared?'No se pudo guardar. La partida sigue en memoria.':'No se pudo guardar ni verificar el borrado. Cerrá esta pestaña para descartar la sesión.');}}
function syncScenario(){character.negocio=g.key;el('game-studio').href=SimAvatar.route('studio',character);el('game-city').href=SimAvatar.route('city',character);try{globalThis.history?.replaceState(null,'',SimAvatar.encode(character));}catch{}}
function configurePrice(p){lastValidPrice=p;const c=cfg(g);el('price').min=c.min;el('price').max=c.max;el('price').value=p;}
function disarmReset(){el('new-game').dataset.confirm='no';el('new-game').textContent='Nueva partida';}
function reset(k){disarmReset();g=createGame(k);actions=[];txt('report-status','');syncScenario();configurePrice(cfg(g).reference);render('Negocio abierto. Elegí tus decisiones y cerrá la primera semana.');save();}
function render(msg){const c=cfg(g),p=Number(el('price').value),d=demand(g,p),locked=g.history.length>0||g.outlay>0;for(const b of scenarios){b.setAttribute('aria-pressed',String(b.dataset.scenario===g.key));b.disabled=locked;}
txt('scenario-info',c.name+' · costo unitario '+c.cost+' · mantenimiento semanal '+c.fixed+' · objetivo patrimonial +'+c.target+' créditos.');
txt('week-label','Semana '+Math.min(g.week,12)+' / 12');txt('cash',fmt(g.cash));txt('stock',fmt(g.stock));txt('rep',g.rep);txt('equity',fmt(equity(g)));txt('price-range',c.min+'–'+c.max+' créditos · costo '+c.cost);
txt('event-title',g.done?'Temporada finalizada':EVENTS[g.week-1]);txt('event-info',g.done?'Revisá el resultado final abajo.':'Impacto previsto en demanda: '+signed(c.demand[g.week-1])+' unidades. Costos fijos: '+c.fixed+' créditos.');
txt('forecast-demand',d===null?'Pronóstico no disponible.':'Demanda prevista: '+d+' unidades · ventas posibles '+Math.min(d,g.stock)+' · ingreso potencial '+fmt(Math.min(d,g.stock)*p)+' créditos.');
txt('buy','Comprar 10 · '+fmt(c.cost*10));txt('ad',g.ad?'Promoción activa':'Promoción · '+c.ad);txt('service',g.service?'Atención activa':'Mejorar atención · '+c.service);
el('buy').disabled=g.done||g.cash<c.cost*10||g.stock>190;el('ad').disabled=g.done||g.ad||g.cash<c.ad;el('service').disabled=g.done||g.service||g.cash<c.service;el('next').disabled=g.done||d===null;el('price').disabled=g.done;
txt('goal-equity-text','Variación patrimonial: '+signed(net(g))+' / +'+c.target+' créditos');el('goal-equity').max=c.target;el('goal-equity').value=clamp(net(g),0,c.target);
txt('goal-rep-text','Reputación: '+g.rep+' / '+c.repGoal);el('goal-rep').value=g.rep;
txt('goal-week-text','Semanas completadas: '+g.history.length+' / 12');el('goal-week').value=g.history.length;
txt('coach',coach(g,p));if(msg!==undefined)txt('log',msg);
txt('sales',fmt(g.sales));txt('revenue',fmt(g.revenue));txt('net',signed(net(g)));
const max=Math.max(1,...g.history.map(r=>Math.abs(r.net)));el('chart').replaceChildren(...Array.from({length:12},(_,i)=>{let r=g.history[i],b=node('div');b.className='bar'+(r&&r.net<0?' negative':'');let fill=node('div');fill.style.height=(r?Math.max(1,Math.abs(r.net)/max*115):1)+'px';fill.style.opacity=r?'1':'.2';b.setAttribute('title','Semana '+(i+1)+(r?': '+signed(r.net):': pendiente'));b.append(fill,node('span',String(i+1)));return b;}));
el('history').replaceChildren(...g.history.map(r=>{const tr=node('tr');const vals=reportRow(r);const heading=node('th',fmt(vals[0]));heading.setAttribute('scope','row');tr.append(heading);for(let i=1;i<vals.length;i++)tr.append(node('td',i===9?signed(vals[i]):fmt(vals[i])));return tr;}));
el('export-report').disabled=g.history.length===0;
district?.update(globalThis.SimDistrict.view(g,d));
el('finish').hidden=!g.done;if(g.done){const o=goals(g);txt('finish',(g.reason==='insolvencia'?'Partida finalizada por falta de capital. ':'Temporada completada. ')+Object.values(o).filter(Boolean).length+'/3 objetivos cumplidos. Variación patrimonial: '+signed(net(g))+' créditos.');}}
for(const b of scenarios)b.addEventListener('click',()=>{if(!b.disabled)reset(b.dataset.scenario);});
el('price').addEventListener('input',()=>{disarmReset();render();save();});
el('export-report').addEventListener('click',()=>{
 const report=seasonReport(g);
 if(!report){txt('report-status','Cerrá al menos una semana y volvé a intentar.');return;}
 const requested=requestReportDownload(document,report);
 txt('report-status',requested?'CSV preparado. Revisá las descargas de tu navegador.':'No se pudo iniciar la descarga. Tu partida sigue intacta.');
});
for(const k of ['buy','ad','service'])el(k).addEventListener('click',()=>{if(doAction(g,k)){actions.push(k);disarmReset();render(k==='buy'?'Recibiste 10 unidades.':k==='ad'?'Promoción activa esta semana.':'Atención reforzada esta semana.');save();}});
el('next').addEventListener('click',()=>{const r=finishWeek(g,Number(el('price').value));if(r){actions.push(Number(el('price').value));disarmReset();render('Semana '+r.week+': '+r.sold+' unidades vendidas, '+fmt(r.income)+' créditos de ingresos, '+fmt(r.costs)+' de costos de caja.');save();}});
el('new-game').addEventListener('click',()=>{if((g.history.length||g.outlay)&&!g.done){el('new-game').textContent='Confirmar nueva partida';if(el('new-game').dataset.confirm!=='yes'){el('new-game').dataset.confirm='yes';txt('log','Volvé a tocar «Confirmar nueva partida» para reiniciar este escenario.');return;}}el('new-game').dataset.confirm='no';el('new-game').textContent='Nueva partida';reset(g.key);});
el('save-game').addEventListener('click',()=>{if(saving){saving=false;const cleared=forgetDemo(storage);saveStatus(cleared?'Copia eliminada. La partida actual sigue en memoria.':'No se pudo verificar el borrado; cerrá esta pestaña para descartar la sesión.');}else{if(!validPrice(g,Number(el('price').value))){saveStatus('Elegí un precio válido antes de guardar.');return;}saving=true;save();}});
el('district-visit-city').addEventListener('click',()=>{
 const p=Number(el('price').value);
 if(!validPrice(g,p)){saveStatus('Elegí un precio válido antes de visitar la ciudad.');return;}
 saving=true;save();
 if(!saving){txt('log','No se pudo guardar; permanecés en la partida para no perderla.');return;}
 const route=SimAvatar.route('city',character);
 // Only the enumerated avatar/scenario fragment is transferred. The journal stays in this tab.
 if(typeof globalThis.location?.assign==='function')globalThis.location.assign(route);
 else globalThis.location.href=route;
});
const restored=readDemo(storage);
if(restored&&(!location.hash||restored.g.key===preset.model)){g=restored.g;actions=restored.actions;saving=true;syncScenario();configurePrice(restored.price);render('Retomaste la partida guardada de esta pestaña.');saveStatus('Partida recuperada. Se conserva en esta pestaña.');}
else{saveStatus(restored?'Hay otra partida guardada en esta pestaña. Guardar esta la reemplaza.':'Sin guardado: las decisiones quedan sólo en memoria.');reset(preset.model);}
}
// Read-only guest bridge: reconstruct the opt-in journal, never trust a balance.
globalThis.SimEconomy=Object.freeze({savedMarket(model,storage=()=>globalThis.sessionStorage){
 const x=readDemo(storage);if(!x||x.g.key!==model)return null;
 return globalThis.SimDistrict?.view(x.g,demand(x.g,x.price))??null;
}});
if(document.getElementById('dashboard-title'))boot();
