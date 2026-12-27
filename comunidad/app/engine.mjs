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
export const fresh=()=>({version:1,week:1,cash:2000,stock:0,price:30,marketing:0,owned:false,reputation:0,history:[],offers:[]});
export function cleanState(raw){
 if(!raw||raw.version!==1||typeof raw.owned!=='boolean'||!Number.isInteger(raw.week)||raw.week<1||raw.week>9||!Number.isInteger(raw.cash)||raw.cash<0||raw.cash>100000||!Number.isInteger(raw.stock)||raw.stock<0||raw.stock>200||![20,30,40].includes(raw.price)||![0,40,80].includes(raw.marketing)||!Number.isInteger(raw.reputation)||raw.reputation<0||raw.reputation>100||!Array.isArray(raw.history)||raw.history.length!==raw.week-1||!Array.isArray(raw.offers)||raw.offers.length>12)return fresh();
 if(!raw.history.every((x,i)=>x&&x.week===i+1&&['sold','revenue','cost','profit','cash'].every(k=>Number.isInteger(x[k])&&Math.abs(x[k])<=100000)))return fresh();
 if(!raw.offers.every(o=>o&&TYPES.includes(o.kind)&&TITLES.includes(o.title)&&PLACES.some(p=>p.id===o.place)))return fresh();
 return {version:1,week:raw.week,cash:raw.cash,stock:raw.stock,price:raw.price,marketing:raw.marketing,owned:raw.owned,reputation:raw.reputation,history:raw.history.map(({week,sold,revenue,cost,profit,cash})=>({week,sold,revenue,cost,profit,cash})),offers:raw.offers.map(({kind,title,place})=>({kind,title,place}))}
}
export function change(s,action,value){
 if(s.week>8)return s;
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
