/* Interactive turn over the existing public city's coordinates. No new balance. */
import {PLACES,forecast} from './engine.mjs';
export const DEPOT=PLACES.find(p=>p.id==='hub');
export const DESTINATIONS=Object.freeze(PLACES.filter(p=>p.id!=='hub'));
const integer=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
const same=(a,b)=>a.x===b.x&&a.y===b.y;
export const walkable=(x,y)=>integer(x,1,10)&&integer(y,1,11);
function order(t){t.rng=(Math.imul(t.rng,1664525)+1013904223)>>>0;let i=(t.rng>>>16)%DESTINATIONS.length;if(i===t.last)i=(i+1)%DESTINATIONS.length;t.last=i;const p=DESTINATIONS[i];t.order={id:p.id,name:p.name,x:p.x,y:p.y,qty:Math.min(t.batch,t.max-t.served),ticks:Math.max(130,240-(t.week-1)*12)};}
export function createTurn(s,seed=2027,manual=false){
 const f=forecast(s);if(!f||f.maxSales<1||!integer(seed,0,0xffffffff))return null;
 const batch=Math.ceil(f.maxSales/Math.min(6,f.maxSales));
 const t={mode:'delivery',manual:manual===true,direction:'down',walkFrame:0,week:s.week,max:f.maxSales,price:f.price,stock:s.stock,demand:f.demand,batch,x:DEPOT.x,y:DEPOT.y,carry:0,served:0,remaining:550,ticks:0,cooldown:0,phase:'playing',paused:false,order:null,last:-1,rng:seed,missed:0,bumps:0,log:'Recogé un lote de tu inventario en Centro comunitario.'};order(t);return t;
}
export function carts(t){const i=Math.floor(t.ticks/5)%20;return [{x:5,y:i<11?i+1:21-i}];}
export function pauseTurn(t){if(t.phase!=='playing')return false;t.paused=!t.paused;return true;}
export function stepTurn(t,dx=0,dy=0,interact=false){
 if(t.phase!=='playing'||t.paused||!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)>1)return false;
 t.ticks++;t.remaining--;if(t.cooldown)t.cooldown--;
 if(t.remaining<=0){t.remaining=0;t.phase='finished';t.order=null;t.log='Turno terminado. Aplicá las ventas entregadas o cancelá.';return true;}
 if(dx||dy)t.direction=dx<0?'left':dx>0?'right':dy<0?'up':'down';
 if(!t.cooldown&&(dx||dy)&&walkable(t.x+dx,t.y+dy)){t.x+=dx;t.y+=dy;t.walkFrame=(t.walkFrame+1)%4;t.cooldown=2;if(carts(t).some(p=>same(p,t))){t.cooldown+=4;t.bumps++;t.log='Bicicleta en el camino: esperá un momento.';}}
 if(!t.carry&&same(t,DEPOT)&&(!t.manual||interact)){t.carry=t.order.qty;t.log='Lote cargado: '+t.carry+' unidades de tu inventario.';}
 if(t.carry&&same(t,t.order)&&(!t.manual||interact)){const n=Math.min(t.carry,t.order.qty,t.max-t.served);t.served+=n;t.carry-=n;t.log='Entregaste '+n+' unidades.';if(t.served===t.max){t.phase='finished';t.order=null;t.carry=0;t.log='¡Demanda cubierta! Aplicá tus ventas en la semana.';return true;}order(t);return true;}
 if(--t.order.ticks<=0){t.missed++;t.log='Pedido vencido: nueva entrega disponible. Conservás el lote.';order(t);}
 return true;
}
export function result(t,s){const f=forecast(s);if(!t||t.phase!=='finished'||!f||t.week!==s.week||t.stock!==s.stock||t.price!==s.price||t.demand!==f.demand||t.max!==f.maxSales||!integer(t.served,0,t.max))return null;return t.served;}
