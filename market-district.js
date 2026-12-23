/* SIMWORLD · distrito de negocios. Vista del motor existente, no economía paralela. */
'use strict';
(function(root){
 const THEMES=Object.freeze({market:'Mercado local',cafe:'Café',tech:'Tecnología'});
 const int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
 function view(state,forecast){
  if(!state||!Object.hasOwn(THEMES,state.key)||!int(state.week,1,13)||!int(state.stock,0,200)||!int(state.rep,0,100)||!Number.isSafeInteger(state.cash)||typeof state.done!=='boolean'||!Array.isArray(state.history)||state.history.length>12)return null;
  if(forecast!==null&&!int(forecast,0,1000))return null;
  const row=state.history.at(-1);
  if(row&&(!int(row.week,1,12)||!int(row.sold,0,200)||!int(row.want,0,1000)||row.sold>row.want))return null;
  return Object.freeze({key:state.key,name:THEMES[state.key],week:Math.min(state.week,12),cash:state.cash,stock:state.stock,reputation:state.rep,finished:state.done,promoted:state.ad===true,service:state.service===true,forecast,
    expected:forecast===null?null:Math.min(state.stock,forecast),unserved:forecast===null?null:Math.max(0,forecast-state.stock),
    lastWeek:row?.week??0,lastSold:row?.sold??0,lastUnserved:row?row.want-row.sold:0});
 }
 function customerMarks(v){if(!v||v.expected===null||v.forecast===0)return [];const n=Math.min(12,v.forecast);let served=Math.round(n*v.expected/v.forecast);if(v.expected>0&&v.unserved>0&&n>1)served=Math.max(1,Math.min(n-1,served));return Array.from({length:n},(_,i)=>i<served?'served':'waiting')}
 function mount(doc, actions){
  const container=doc.getElementById('district');if(!container)return null;
  const el=id=>doc.getElementById(id);
  let current=null,scene=null,loading=false,closed=false,epoch=0;
  const mode=el('district-mode'),canvas=el('district-webgl'),fallback=el('district-fallback');
  const showFallback=(msg)=>{epoch++;const old=scene;scene=null;old?.dispose();canvas.hidden=true;fallback.hidden=false;mode.textContent=msg;el('district-3d').disabled=false;loading=false};
  function update(v){if(!v||closed)return;current=v;
   el('district-venue').textContent=v.name;
   el('district-week').textContent=v.finished?'Temporada cerrada':'Semana '+v.week;
   el('district-stock').textContent=String(v.stock);
   el('district-demand').textContent=v.forecast===null?'—':String(v.forecast);
   el('district-served').textContent=v.expected===null?'—':String(v.expected);
   el('district-waiting').textContent=v.unserved===null?'—':String(v.unserved);
   el('district-outcome').textContent=v.lastWeek?'Semana '+v.lastWeek+': '+v.lastSold+' ventas · '+v.lastUnserved+' pedidos sin atender':'Todavía no cerraste una semana.';
   el('district-reputation').textContent=v.reputation+'/100';
   el('district-light').textContent=v.finished?'Cerrado':v.stock?'Abierto':'Sin stock';
   el('district-feedback').textContent=v.finished?'Fin de la temporada':v.promoted?'Promoción activa':v.service?'Atención reforzada':'Actividad comercial normal';
   container.dataset.shop=v.key;
   const marks=customerMarks(v);
   el('district-customers').replaceChildren(...marks.map(m=>{const n=doc.createElement('i');n.className=m;n.setAttribute('aria-hidden','true');return n;}));
   for(const k of ['buy','ad','service','next']){const b=el('district-'+k),a=actions[k];b.disabled=!a||a.disabled;}
   if(scene){try{scene.update(v,marks)}catch{showFallback('Vista 2D · error gráfico recuperado');}}
  }
  for(const k of ['buy','ad','service','next'])el('district-'+k).addEventListener('click',()=>{const a=actions[k];if(a&&!a.disabled)a.click();});
  el('district-3d').addEventListener('click',async()=>{if(closed||loading||scene)return;loading=true;const request=++epoch;el('district-3d').disabled=true;mode.textContent='Preparando vista 3D…';try{
    const mod=await import('./market-district3d.js');if(closed||request!==epoch)return;
    // La vista 3D nunca recibe el estado de una cuenta ni ejecuta acciones.
    const next=mod.createDistrictScene(canvas,()=>{if(!closed&&request===epoch)showFallback('Vista 2D · contexto gráfico perdido');});
    if(closed||request!==epoch){next.dispose();return;}
    scene=next;canvas.hidden=false;fallback.hidden=true;mode.textContent='Vista 3D · distrito ficticio';
    if(current)scene.update(current,customerMarks(current));
   }catch{if(!closed&&request===epoch)showFallback('Vista 2D · 3D no disponible');}finally{if(request===epoch)loading=false}});
  el('district-2d').addEventListener('click',()=>{if(!closed)showFallback('Vista 2D · distrito ficticio')});
  root.addEventListener?.('pagehide',event=>{if(event.persisted)showFallback('Vista 2D · distrito ficticio');else{closed=true;epoch++;scene?.dispose();scene=null;}});
  return {update};
 }
 root.SimDistrict=Object.freeze({view,customerMarks,mount});
})(globalThis);
