// Original fictional weekly events over the ONE existing SIMWORLD wallet.
// A board is generated from season/week; no network, clock, account or new currency.
import {DISTRICTS} from './districts.mjs';
export const EVENT_SEED=2027;
const TYPES=Object.freeze(['logistics','exchange','fair','shortage']);
const DISTRICT_IDS=Object.freeze(Object.keys(DISTRICTS));
const integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const u32=x=>x>>>0;
function mix(seed,week,slot){let x=u32(seed^Math.imul(week,0x9e3779b1)^Math.imul(slot+1,0x85ebca77));x=u32(Math.imul(x^(x>>>16),0x7feb352d));return u32(x^(x>>>15));}
const option=(id,label,detail,cost,income,stock,rep)=>Object.freeze({id,label,detail,cost,income,deltaCash:income-cost,deltaStock:stock,rep});
export function neighborhoodBoard(week,seed=EVENT_SEED){
 if(!integer(week,1,8)||!integer(seed,0,0xffffffff))return [];
 const offset=seed%DISTRICT_IDS.length,pattern=seed%TYPES.length;
 return [0,1].map(slot=>{
  const rand=mix(seed,week,slot),district=DISTRICT_IDS[(offset+(week-1)*2+slot)%DISTRICT_IDS.length];
  const type=TYPES[(pattern+(week-1)+slot*2)%TYPES.length],q=4+rand%3,rate=18+(rand>>>7)%5;
  let title,description,choices;
  if(type==='logistics'){
   title='Pedido de reparto';description='Una red ficticia necesita provisiones esta semana. Elegí volumen y aporte.';
   choices=[option('complete','Abastecer pedido','Entregá el lote solicitado; cobrás al completar.',0,q*rate,-q,4),
            option('shared','Compartir carga','Entregá un lote menor para colaborar con otro puesto imaginario.',0,(q-2)*(rate-3),-(q-2),8)];
  }else if(type==='exchange'){
   title='Excedente de intercambio';description='Hay una oportunidad simulada para reponer o liberar inventario.';
   choices=[option('acquire','Comprar excedente','Incorporá unidades de práctica a precio reducido.',q*8,0,q,2),
            option('release','Intercambiar excedente','Compartí dos unidades a cambio de difusión comunitaria.',0,0,-2,7)];
  }else if(type==='fair'){
   title='Feria de cercanía';description='Una feria ficticia abre una ronda de puestos por esta semana.';
   choices=[option('stall','Reservar puesto','Pagá el puesto antes de vender las unidades.',18,(q-1)*24,-(q-1),5),
            option('shared-stall','Puesto compartido','Menor tasa y menos unidades; ganás experiencia.',8,2*18,-2,7)];
  }else{
   title='Faltante de insumos';description='Un taller ficticio necesita recursos; podés reponerlo o apoyar el acopio.';
   choices=[option('supply','Entregar insumos','Vendé un lote pequeño al costo acordado de práctica.',0,3*14,-3,6),
            option('support','Apoyar acopio','Aportá capital sin mover inventario, a cambio de reputación.',26+(rand>>>12)%5,0,0,10)];
  }
  return Object.freeze({id:'w'+week+'-'+slot+'-'+district+'-'+type,week,district,type,title,description,
   expiresWeek:week,choices:Object.freeze(choices)});
 });
}
function findChoice(week,eventId,choiceId){
 if(typeof eventId!=='string'||typeof choiceId!=='string')return null;
 const event=neighborhoodBoard(week).find(e=>e.id===eventId);
 const choice=event?.choices.find(c=>c.id===choiceId);
 return choice?{event,choice}:null;
}
export function cleanNeighborhoodLedger(raw,week){
 if(!Array.isArray(raw)||raw.length>8||!integer(week,1,9))return null;
 let prior=0;const out=[];
 for(const r of raw){
  if(!r||!integer(r.week,1,Math.min(week,8))||r.week<=prior)return null;
  const x=findChoice(r.week,r.eventId,r.choiceId);
  if(!x||r.deltaCash!==x.choice.deltaCash||r.deltaStock!==x.choice.deltaStock||
     !integer(r.deltaRep,0,x.choice.rep))return null;
  out.push({week:r.week,eventId:x.event.id,choiceId:x.choice.id,
            deltaCash:x.choice.deltaCash,deltaStock:x.choice.deltaStock,deltaRep:r.deltaRep});
  prior=r.week;
 }
 return out;
}
export function neighborhoodStatus(s){
 const entries=Object.hasOwn(s,'neighborhoodEvents')?cleanNeighborhoodLedger(s.neighborhoodEvents,s.week):[];
 return entries===null?{valid:false,entries:[],used:false}:
   {valid:true,entries,used:entries.at(-1)?.week===s.week};
}
export function neighborhoodQuote(s,eventId,choiceId){
 const deny=reason=>({ok:false,reason});
 if(!s||!integer(s.week,1,9)||!integer(s.cash,0,100000)||!integer(s.stock,0,200)||!integer(s.reputation,0,100))
  return deny('Partida inválida: no se aplican cambios.');
 if(s.week>8)return deny('Temporada terminada.');
 const status=neighborhoodStatus(s);
 if(!status.valid)return deny('Historial de eventos inválido: no se aplican cambios.');
 if(s.owned!==true)return deny('Abrí tu comercio para participar.');
 if(status.used)return deny('Ya atendiste un evento esta semana.');
 const x=findChoice(s.week,eventId,choiceId);
 if(!x)return deny('Evento vencido o alternativa desconocida.');
 const c=x.choice;
 if(s.cash<c.cost)return deny('No alcanzan los fondos para el costo inicial.');
 if(s.cash+c.deltaCash<0||s.cash+c.deltaCash>100000)return deny('El capital no permite esta operación.');
 if(s.stock+c.deltaStock<0)return deny('No alcanza el inventario.');
 if(s.stock+c.deltaStock>200)return deny('No hay capacidad de inventario.');
 return {ok:true,deltaCash:c.deltaCash,deltaStock:c.deltaStock,deltaRep:Math.min(100-s.reputation,c.rep),
         cost:c.cost,income:c.income,eventId:x.event.id,choiceId:c.id};
}
export function applyNeighborhood(s,eventId,choiceId){
 const q=neighborhoodQuote(s,eventId,choiceId);
 if(!q.ok)return s;
 return {...s,cash:s.cash+q.deltaCash,stock:s.stock+q.deltaStock,reputation:s.reputation+q.deltaRep,
  neighborhoodEvents:[...neighborhoodStatus(s).entries,{week:s.week,eventId:q.eventId,choiceId:q.choiceId,
    deltaCash:q.deltaCash,deltaStock:q.deltaStock,deltaRep:q.deltaRep}]};
}
export function describeNeighborhoodEntry(entry){
 const x=findChoice(entry.week,entry.eventId,entry.choiceId);
 return x?{district:DISTRICTS[x.event.district].name,title:x.event.title,choice:x.choice.label}:null;
}
