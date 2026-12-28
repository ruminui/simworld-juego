import {DISTRICTS,DEFAULT_DISTRICT,validDistrict} from './districts.mjs';
import {cleanNeighborhoodLedger,applyNeighborhood} from './neighborhood.mjs';
export const PLACES=Object.freeze([
 {id:'hub',name:'Centro comunitario',kind:'Lugar',icon:'🏛️',description:'Un espacio ficticio para talleres e intercambios.',x:3,y:4},
 {id:'cafe',name:'Café del Puerto',kind:'Venta',icon:'☕',description:'Una esquina para montar un negocio de práctica.',x:6,y:5},
 {id:'repair',name:'Taller de bicicletas',kind:'Servicio',icon:'🚲',description:'Reparaciones de ejemplo en el distrito costero.',x:4,y:8},
 {id:'market',name:'Mercado de artesanos',kind:'Trueque',icon:'🏺',description:'Objetos artesanales y pequeños intercambios.',x:8,y:7},
 {id:'garden',name:'Vivero comunitario',kind:'Donación',icon:'🌱',description:'Plantines y recursos para compartir.',x:2,y:2},
 {id:'office',name:'Cooperativa del Mar',kind:'Organización',icon:'🏢',description:'Organización ficticia para aprender a colaborar.',x:6,y:10},
 {id:'shop',name:'Tienda del paseo',kind:'Venta',icon:'🛒',description:'Comercio de prueba cerca de la playa.',x:9,y:3}
]);
const TYPES=['Venta','Trueque','Donación','Servicio'];
const TITLES=['Plantas de vivero','Artesanía costera','Reparación de bicicletas','Taller de dibujo','Libros para compartir'];
// One social choice per existing business week; not a second wallet or marketplace.
export const SOCIAL_ACTIONS=Object.freeze({
 barter:Object.freeze({label:'Trueque',detail:'Ofrecé 3 unidades al taller a cambio de difusión y reputación.',cash:0,stock:-3,rep:8}),
 trade:Object.freeze({label:'Venta local',detail:'Vendé 4 unidades a una ronda ficticia de vecinos, a $18 por unidad.',cash:72,stock:-4,rep:2}),
 cooperate:Object.freeze({label:'Cooperación',detail:'Aportá $40 a un taller compartido para ganar confianza.',cash:-40,stock:0,rep:12})
});
export function districtAction(id,district=DEFAULT_DISTRICT){
 if(typeof id!=='string'||!Object.hasOwn(SOCIAL_ACTIONS,id)||!validDistrict(district))return null;
 const base=SOCIAL_ACTIONS[id],d=DISTRICTS[district],effect=d.preferred===id&&d.override?{...base,...d.override}:base;
 return {...effect,detail:id==='trade'?'Entregá '+(-effect.stock)+' unidades a un puesto ficticio a cambio de $'+effect.cash+'.':id==='barter'?'Intercambiá '+(-effect.stock)+' unidades por difusión y confianza.':'Aportá $'+(-effect.cash)+' a un taller compartido.'};
}
function cleanSocial(raw,week){
 if(!Array.isArray(raw)||raw.length>8)return null;
 let prior=0;const out=[];
 for(const r of raw){
  if(!r||!Number.isInteger(r.week)||r.week<=prior||r.week>Math.min(week,8)||(typeof r.action!=='string'||!Object.hasOwn(SOCIAL_ACTIONS,r.action))||!Number.isInteger(r.rep)||r.rep<0||(Object.hasOwn(r,'district')&&!validDistrict(r.district))||r.rep>districtAction(r.action,r.district??DEFAULT_DISTRICT).rep)return null;
  out.push({week:r.week,action:r.action,rep:r.rep,...(Object.hasOwn(r,'district')?{district:r.district}:{})});prior=r.week;
 }
 return out;
}
export function socialStatus(s){
 const ledger=Object.hasOwn(s,'cooperation')?cleanSocial(s.cooperation,s.week):[];
 if(ledger===null)return {valid:false,entries:[],done:0,complete:false,used:false};
 const done=new Set(ledger.map(r=>r.action)).size;
 return {valid:true,entries:ledger,done,complete:done===3&&s.cash>=500,used:ledger.at(-1)?.week===s.week};
}
export function districtProgress(s,district){
 const status=socialStatus(s),d=DISTRICTS[district];
 if(!status.valid||!validDistrict(district))return {count:0,goal:false};
 const entries=status.entries.filter(e=>e.district===district);
 return {count:entries.length,goal:entries.some(e=>e.action===d.preferred)};
}
export function socialQuote(s,id,district=DEFAULT_DISTRICT){
 const a=districtAction(id,district);
 if(!a)return {ok:false,reason:'Acción o barrio desconocido.'};
 const status=socialStatus(s);
 const deny=reason=>({ok:false,reason});
 if(!status.valid)return deny('Historial de colaboración inválido: no se aplican cambios.');
 if(s.week>8)return deny('Temporada terminada.');
 if(!s.owned)return deny('Primero abrí tu negocio.');
 if(status.used)return deny('Ya elegiste una acción esta semana. Avanzá la semana para volver a participar.');
 if(s.stock+a.stock<0)return deny('Necesitás más inventario.');
 if(s.cash+a.cash<0||s.cash+a.cash>100000)return deny('El capital no permite esta operación.');
 return {ok:true,deltaCash:a.cash,deltaStock:a.stock,deltaRep:Math.min(100-s.reputation,a.rep)};
}
export function applySocial(s,id,district=DEFAULT_DISTRICT){
 const q=socialQuote(s,id,district);if(!q.ok)return s;
 return {...s,cash:s.cash+q.deltaCash,stock:s.stock+q.deltaStock,reputation:s.reputation+q.deltaRep,
   cooperation:[...socialStatus(s).entries,{week:s.week,action:id,rep:q.deltaRep,district}]};
}
export const fresh=()=>({version:1,week:1,cash:2000,stock:0,price:30,marketing:0,owned:false,reputation:0,history:[],offers:[]});
export function cleanState(raw){
 if(!raw||raw.version!==1||typeof raw.owned!=='boolean'||!Number.isInteger(raw.week)||raw.week<1||raw.week>9||!Number.isInteger(raw.cash)||raw.cash<0||raw.cash>100000||!Number.isInteger(raw.stock)||raw.stock<0||raw.stock>200||![20,30,40].includes(raw.price)||![0,40,80].includes(raw.marketing)||!Number.isInteger(raw.reputation)||raw.reputation<0||raw.reputation>100||!Array.isArray(raw.history)||raw.history.length!==raw.week-1||!Array.isArray(raw.offers)||raw.offers.length>12)return fresh();
 if(!raw.history.every((x,i)=>x&&x.week===i+1&&['sold','revenue','cost','profit','cash'].every(k=>Number.isInteger(x[k])&&Math.abs(x[k])<=100000)))return fresh();
 if(!raw.offers.every(o=>o&&TYPES.includes(o.kind)&&TITLES.includes(o.title)&&PLACES.some(p=>p.id===o.place)))return fresh();
 const restored={version:1,week:raw.week,cash:raw.cash,stock:raw.stock,price:raw.price,marketing:raw.marketing,owned:raw.owned,reputation:raw.reputation,history:raw.history.map(({week,sold,revenue,cost,profit,cash})=>({week,sold,revenue,cost,profit,cash})),offers:raw.offers.map(({kind,title,place})=>({kind,title,place}))};
 if(Object.hasOwn(raw,'cooperation'))restored.cooperation=cleanSocial(raw.cooperation,raw.week);
 if(Object.hasOwn(raw,'neighborhoodEvents'))restored.neighborhoodEvents=cleanNeighborhoodLedger(raw.neighborhoodEvents,raw.week);
 return restored;
}
export function change(s,action,value){
 if(s.week>8)return s;
 if(action==='neighborhood')return value&&typeof value==='object'?applyNeighborhood(s,value.eventId,value.choiceId):s;
 if(action==='community')return typeof value==='string'?applySocial(s,value):value&&typeof value==='object'&&validDistrict(value.district)?applySocial(s,value.id,value.district):s;
 if(action==='open'&&!s.owned&&s.cash>=400)return {...s,cash:s.cash-400,owned:true};
 if(action==='stock'&&s.owned&&[10,20].includes(value)&&s.cash>=value*12&&s.stock+value<=200)return {...s,cash:s.cash-value*12,stock:s.stock+value};
 if(action==='price'&&[20,30,40].includes(value))return {...s,price:value};
 if(action==='marketing'&&[0,40,80].includes(value))return {...s,marketing:value};
 return s;
}
export function forecast(s){
 if(!s.owned||s.week>8)return null;
 const rent=70,campaign=Math.min(s.marketing,Math.max(0,s.cash-rent)),demand=Math.max(4,16+(s.week%3)*3+Math.floor(campaign/10)+Math.floor(s.reputation/5)-(s.price-20));
 return Object.freeze({rent,campaign,demand,maxSales:Math.min(s.stock,demand),price:s.price});
}
export function advance(s,served=undefined){
 const f=forecast(s);if(!f)return s;
 if(served!==undefined&&(!Number.isSafeInteger(served)||served<0||served>f.maxSales))return s;
 const sold=served===undefined?f.maxSales:served,revenue=sold*s.price,cost=Math.min(s.cash+revenue,f.rent+f.campaign),cash=s.cash+revenue-cost;
 const entry={week:s.week,sold,revenue,cost,profit:revenue-cost-sold*12,cash};
 return {...s,week:s.week+1,cash,stock:s.stock-sold,reputation:Math.min(100,s.reputation+(sold>=10?5:sold>0?2:0)),history:[...s.history,entry]};
}
export function addOffer(s,o){if(s.offers.length>=12||!TYPES.includes(o.kind)||!TITLES.includes(o.title)||!PLACES.some(p=>p.id===o.place))return s;return {...s,offers:[...s.offers,{kind:o.kind,title:o.title,place:o.place}]}}
export function filterPlaces(kind,q){const norm=x=>x.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();return PLACES.filter(p=>(kind==='Todo'||p.kind===kind)&&norm(p.name+' '+p.description+' '+p.kind).includes(norm(q||'')))}
