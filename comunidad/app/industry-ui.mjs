import {initIndustryDirectory} from './industry-directory-ui.mjs';
import {SECTORS, SOURCES, CONDITIONS, quote, offers, freshIndustry, executeIndustry} from './industry.mjs';
export function initIndustry($){
 const make=(tag,t)=>{const e=document.createElement(tag);if(t!=null)e.textContent=t;return e};
 let run=freshIndustry(),lastMessage='';
 const populate=(el,items)=>{el.replaceChildren();for(const [v,n] of items){const o=make('option',n);o.value=v;el.append(o)}el.value=items[0][0]};
 const selector=$('industry-sector'),supply=$('industry-supplier'),transport=$('industry-logistics'),quantity=$('industry-quantity'),condition=$('industry-condition');
 populate(selector,Object.entries(SECTORS).map(([id,x])=>[id,x.label]));populate(condition,Object.entries(CONDITIONS).map(([id,x])=>[id,x.label]));
 const publicDirectory=initIndustryDirectory($,selector);
 function selectSector(){const s=SECTORS[selector.value];populate(supply,s.suppliers.map(x=>[x.id,x.label]));populate(transport,s.logistics.map(x=>[x.id,x.label]));quantity.value=String(Math.min(12,s.order));lastMessage='';render();publicDirectory.render()}
 function choice(){return {sector:selector.value,supplier:supply.value,logistics:transport.value,quantity:Number(quantity.value),condition:condition.value}}
 function render(){
  const pick=choice(),s=SECTORS[pick.sector],q=quote(pick),money=n=>n.toLocaleString('es-AR')+' u.m.';
  $('industry-map-status').textContent=s.label+' · '+s.region;
  for(const k of Object.keys(SECTORS))$('industry-map-'+k).setAttribute('aria-pressed',String(k===pick.sector));
  $('industry-region').textContent=s.region+' · escenario ficticio · '+s.product;
  $('industry-network').replaceChildren();
  for(const [label,value] of [['01 · Proveedor',s.suppliers.find(a=>a.id===pick.supplier)?.label],['02 · Consolidación','Centro logístico simulado'],['03 · Transporte',s.logistics.find(a=>a.id===pick.logistics)?.label],['04 · Demanda',s.buyer]]){const box=make('div');box.className='industry-node';box.append(make('small',label),make('b',value||'—'));$('industry-network').append(box)}
  $('industry-balance').textContent=money(run.balance);$('industry-round').textContent=run.round+' / 12';
  $('industry-quote').textContent=q.ok?'Costos '+money(q.cost)+' · Ingreso '+money(q.revenue)+' · Resultado '+money(q.profit)+' · '+q.days+' días'+(q.late?' · demora con penalidad '+money(q.penalty):' · plazo dentro del juego'):q.reason+(q.capacity?' (máx. '+q.capacity+')':'');
  $('industry-contract').disabled=!q.ok||run.round>=12||q.cost>run.balance;
  const best=offers(pick.sector,pick.quantity,pick.condition)[0];$('industry-best').disabled=!best;
  $('industry-status').textContent=lastMessage||'Cambiá proveedor, transporte y situación para comparar.';
  $('industry-history').replaceChildren();
  for(const h of run.history.slice().reverse()){const div=make('div','Ronda '+h.round+' · '+SECTORS[h.sector].label+' · '+money(h.profit)+' · '+h.days+' días');div.className='history-row';$('industry-history').append(div)}
 }
 selector.onchange=selectSector;
 for(const k of Object.keys(SECTORS))$('industry-map-'+k).onclick=()=>{selector.value=k;selectSector()};
 for(const el of [supply,transport,quantity,condition])el.onchange=()=>{lastMessage='';render()};
 $('industry-best').onclick=()=>{const p=choice(),best=offers(p.sector,p.quantity,p.condition)[0];if(best){supply.value=best.supplier;transport.value=best.logistics;lastMessage='Alternativa con mayor margen simulado.';render()}};
 $('industry-contract').onclick=()=>{const receipt=executeIndustry(run,choice());if(receipt.ok){run=receipt.state;lastMessage='Pedido simulado completado. No hay pago ni pedido real.'}else lastMessage=receipt.reason;render()};
 $('industry-reset').onclick=()=>{run=freshIndustry();lastMessage='Ronda reiniciada; la partida urbana queda intacta.';render()};
 // Source links are static references, never fetched by the simulator.
 for(const src of SOURCES){const a=make('a',src.label+' ↗');a.href=src.url;a.target='_blank';a.rel='noopener noreferrer';$('industry-sources').append(a)}
 selectSector();
 return {render};
}
