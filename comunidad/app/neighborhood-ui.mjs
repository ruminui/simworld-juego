import {DISTRICTS} from './districts.mjs';
import {neighborhoodBoard,neighborhoodStatus,neighborhoodQuote,describeNeighborhoodEntry} from './neighborhood.mjs';
function el(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;}
const cash=v=>(v>=0?'+':'−')+'$'+Math.abs(v);
const units=v=>(v>=0?'+':'−')+Math.abs(v)+' u';
export function renderNeighborhood(root,state,dispatch,blocked=false){
 if(!root)return;
 root.replaceChildren();
 root.append(el('h3','Radar de necesidades','needs-heading'),
   el('p','Eventos imaginarios · una decisión por semana, con tu mismo capital e inventario.','fine'));
 const status=neighborhoodStatus(state);
 if(!status.valid){root.append(el('p','No se pueden atender eventos: historial guardado inválido.','needs-notice'));return;}
 if(state.week>8){root.append(el('p',status.entries.length+'/8 semanas con eventos atendidos. Temporada terminada.','needs-notice'));return;}
 if(status.used){
  const entry=status.entries.at(-1),d=describeNeighborhoodEntry(entry);
  root.append(el('p','Semana '+state.week+' atendida · '+d.district+' · '+d.choice+' · '+cash(entry.deltaCash)+' · '+units(entry.deltaStock)+' · reputación +'+entry.deltaRep+'. Avanzá para recibir otra necesidad.','needs-notice'));
  return;
 }
 root.append(el('p',blocked?'Terminá o cancelá el turno para decidir.':!state.owned?'Abrí tu comercio para participar.':'Vencen al cerrar la semana '+state.week+'. Elegí sólo una alternativa de las dos tarjetas.','needs-deadline'));
 const grid=el('div',null,'needs-grid');
 for(const event of neighborhoodBoard(state.week)){
  const card=el('article',null,'needs-card');card.dataset.event=event.id;
  const head=el('div',null,'needs-card-head');
  head.append(el('span',DISTRICTS[event.district].name,'needs-district'),el('span','SEM '+event.week,'needs-week'));
  card.append(head,el('h4',event.title),el('p',event.description,'fine'));
  for(const choice of event.choices){
   const quote=neighborhoodQuote(state,event.id,choice.id);
   const item=el('div',null,'needs-option');
   item.append(el('b',choice.label),el('small',choice.detail));
   const d=el('div',null,'needs-metrics');
   d.append(el('span','Costo $'+choice.cost),el('span','Ingreso $'+choice.income),el('span','Inventario '+units(choice.deltaStock)),el('span','Reputación +'+(quote.ok?quote.deltaRep:choice.rep)+(quote.ok?'':' máx.')));
   item.append(d);
   const b=el('button',quote.ok?'Atender necesidad':'No disponible','needs-button');
   b.type='button';b.disabled=blocked||!quote.ok;b.dataset.event=event.id;b.dataset.choice=choice.id;
   b.onclick=()=>{if(!b.disabled)dispatch(event.id,choice.id);};
   item.append(b);
   if(!quote.ok||blocked)item.append(el('small',blocked?'Turno en curso.':quote.reason,'needs-disabled'));
   card.append(item);
  }
  grid.append(card);
 }
 root.append(grid);
}
export function renderNeighborhoodProgress(container,state){
 if(!container)return;
 container.append(el('h3','Necesidades de los barrios'));
 const status=neighborhoodStatus(state);
 if(!status.valid){container.append(el('p','Historial de eventos inválido.','fine'));return;}
 container.append(el('p',status.entries.length+' eventos atendidos · decisiones de práctica en tu partida local.','fine'));
 container.append(el('p','El saldo incluye los eventos. El resultado semanal del negocio conserva el costo estándar de $12 por unidad; no es un balance contable ni desglosa las decisiones de barrio.','fine'));
 for(const x of status.entries){
  const d=describeNeighborhoodEntry(x);
  container.append(el('p','Semana '+x.week+' · '+d.district+' · '+d.title+' · '+d.choice+' · '+cash(x.deltaCash)+' · '+units(x.deltaStock)+' · reputación +'+x.deltaRep,'notice'));
 }
}
