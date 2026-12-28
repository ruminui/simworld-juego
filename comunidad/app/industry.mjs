// SIMWORLD · industria. Synthetic scenarios, no live prices or real supplier claims.
export const SECTORS = Object.freeze({
 mining:{label:'Minería',region:'NOA / Cuyo',product:'Lote de repuestos',price:180,order:24,
  suppliers:[{id:'m-local',label:'Taller regional',cost:86,capacity:24,days:2},{id:'m-dist',label:'Distribuidor nacional',cost:70,capacity:42,days:5}],
  logistics:[{id:'m-fast',label:'Transporte directo',cost:32,capacity:24,days:2},{id:'m-hub',label:'Consolidación de carga',cost:18,capacity:40,days:5}],
  buyer:'Operador minero (simulado)'},
 oil:{label:'Petróleo',region:'Patagonia',product:'Lote de insumos industriales',price:210,order:30,
  suppliers:[{id:'p-local',label:'Proveedor de mantenimiento',cost:105,capacity:30,days:2},{id:'p-dist',label:'Distribuidor de insumos',cost:84,capacity:50,days:5}],
  logistics:[{id:'p-fast',label:'Logística directa',cost:39,capacity:30,days:2},{id:'p-hub',label:'Centro de distribución',cost:23,capacity:50,days:5}],
  buyer:'Operador petrolero (simulado)'},
 gas:{label:'Gas',region:'Patagonia / centro',product:'Lote de equipos de medición',price:240,order:20,
  suppliers:[{id:'g-local',label:'Proveedor técnico regional',cost:124,capacity:20,days:2},{id:'g-dist',label:'Mayorista técnico',cost:94,capacity:36,days:6}],
  logistics:[{id:'g-fast',label:'Envío técnico directo',cost:44,capacity:20,days:2},{id:'g-hub',label:'Consolidación logística',cost:25,capacity:40,days:5}],
  buyer:'Operador gasífero (simulado)'}
});
export const SOURCES=[
 {label:'SIACAM · datos y geología minera',url:'https://www.argentina.gob.ar/economia/mineria/siacam'},
 {label:'Energía · exploración y producción',url:'https://www.argentina.gob.ar/economia/energia/planeamiento-energetico/informacion-energetica/sistema-unificado-de-informacion-13'},
 {label:'Mapas oficiales de hidrocarburos',url:'https://www.argentina.gob.ar/economia/energia/hidrocarburos/mapas-del-sector-de-hidrocarburos'}
];
export const CONDITIONS=Object.freeze({normal:{label:'Normal',days:0,cost:0},delay:{label:'Demora logística',days:3,cost:8},shortage:{label:'Demanda de capacidad',days:1,cost:16}});
export function quote({sector,supplier,logistics,quantity,condition='normal'}){
 const s=Object.hasOwn(SECTORS,sector)?SECTORS[sector]:null,c=Object.hasOwn(CONDITIONS,condition)?CONDITIONS[condition]:null;
 if(!s||!c||!Number.isSafeInteger(quantity)||quantity<1||quantity>100)return {ok:false,reason:'Selección inválida'};
 const a=s.suppliers.find(x=>x.id===supplier),b=s.logistics.find(x=>x.id===logistics);
 if(!a||!b)return {ok:false,reason:'Actores ajenos al escenario'};
 const capacity=Math.min(a.capacity,b.capacity,s.order);
 if(quantity>capacity)return {ok:false,reason:'Capacidad / pedido insuficiente',capacity};
 const days=a.days+b.days+c.days+1; // simulated warehouse day
 const cost=quantity*(a.cost+b.cost+c.cost+9); // simulated handling
 const revenue=quantity*s.price,late=days>8;
 const penalty=late?quantity*15:0;
 return {ok:true,quantity,capacity,days,cost,revenue,penalty,profit:revenue-cost-penalty,late};
}
export function offers(sector,quantity,condition){
 if(!Object.hasOwn(SECTORS,sector))return [];
 const s=SECTORS[sector];
 return s.suppliers.flatMap(a=>s.logistics.map(b=>({supplier:a.id,logistics:b.id,...quote({sector,supplier:a.id,logistics:b.id,quantity,condition})}))).filter(x=>x.ok).sort((a,b)=>b.profit-a.profit||a.days-b.days||a.supplier.localeCompare(b.supplier));
}
export function freshIndustry(){return {round:0,balance:10000,history:[]};}
export function executeIndustry(state,selection){
 if(!state||!Number.isSafeInteger(state.round)||state.round<0||state.round>=12||!Number.isSafeInteger(state.balance)||state.balance<0||!Array.isArray(state.history)||state.history.length!==state.round)return {ok:false,reason:'Partida inválida o finalizada',state};
 const q=quote(selection);
 if(!q.ok)return {...q,state};
 if(q.cost>state.balance)return {ok:false,reason:'Capital de simulación insuficiente',state};
 return {ok:true,quote:q,state:{round:state.round+1,balance:state.balance+q.profit,history:[...state.history,{round:state.round+1,sector:selection.sector,...q}]}};
}
