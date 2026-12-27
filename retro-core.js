/* SIMWORLD · Feria Relámpago. Independent fictional minigame; shared 2D/3D rules. */
(function(root){
"use strict";
const W=15,H=11,DEPOT=Object.freeze({x:1,y:5}),STALLS=Object.freeze([{x:13,y:2,name:"Puesto del puerto"},{x:13,y:8,name:"Café de la costa"},{x:7,y:1,name:"Feria de artesanos"},{x:7,y:9,name:"Mercado del barrio"}].map(Object.freeze));
const BUILDINGS=Object.freeze([[3,2,3,2],[9,2,3,2],[3,7,3,2],[9,7,3,2]].map(Object.freeze));
const UPGRADES=Object.freeze({boots:{cost:30,max:1,name:"Zapatillas rápidas"},bag:{cost:24,max:2,name:"Bolso térmico"},cart:{cost:36,max:1,name:"Carrito doble"}});
const MAX_WAVES=5,COST=4,MAX_CREDITS=1000;
const same=(a,b)=>a.x===b.x&&a.y===b.y;
function walkable(x,y){return Number.isInteger(x)&&Number.isInteger(y)&&x>=1&&y>=1&&x<W-1&&y<H-1&&!BUILDINGS.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h);}
function random(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng;}
function order(s){let i=random(s)%STALLS.length;if(i===s.lastStall)i=(i+1)%STALLS.length;s.lastStall=i;s.order={stall:i,ticks:Math.max(100,220-(s.wave-1)*20+s.upgrades.bag*35),reward:12+s.wave*2};}
function create(seed=2027){if(!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff)throw new RangeError("seed");return {seed,rng:seed,phase:"ready",paused:false,wave:1,x:DEPOT.x,y:DEPOT.y,carry:0,credits:20,earned:0,spent:0,delivered:0,totalDelivered:0,missed:0,bumps:0,ticks:0,remaining:0,quota:4,order:null,lastStall:-1,cooldown:0,upgrades:{boots:0,bag:0,cart:0},log:"Prepará tu primera ronda."};}
function start(s){
 if(!["ready","between"].includes(s.phase))return false;
 if(s.phase==="between")s.wave++;
 s.phase="playing";s.paused=false;s.x=DEPOT.x;s.y=DEPOT.y;s.carry=0;s.delivered=0;s.missed=0;s.bumps=0;s.ticks=0;s.remaining=500;s.quota=3+s.wave;s.cooldown=0;s.lastStall=-1;order(s);s.log="Recogé mercadería en el depósito.";return true;
}
function buy(s,k){
 if(s.phase!=="between"||!Object.hasOwn(UPGRADES,k))return false;
 const u=UPGRADES[k];if(s.upgrades[k]>=u.max||s.credits<u.cost)return false;
 s.credits-=u.cost;s.spent+=u.cost;s.upgrades[k]++;s.log=u.name+" equipada.";return true;
}
function carts(s){
 const a=(Math.floor(s.ticks/4)%(22));const b=(Math.floor(s.ticks/5)+4)%16;
 return [{x:a<12?a+1:23-a,y:4},{x:7,y:b<9?b+1:17-b}].slice(0,s.wave>1?2:1);
}
function pause(s){if(s.phase!=="playing")return false;s.paused=!s.paused;return true;}
function step(s,dx=0,dy=0){
 if(s.phase!=="playing"||s.paused)return false;
 if(!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)>1)return false;
 s.ticks++;s.remaining--;if(s.cooldown>0)s.cooldown--;
 if(s.remaining<=0){s.remaining=0;s.phase="lost";s.log="Terminó el turno. Probá otra ruta.";return true;}
 // Movement is discrete and frame-rate independent. View renderers never mutate state.
 if(!s.cooldown&&(dx||dy)&&walkable(s.x+dx,s.y+dy)){
  s.x+=dx;s.y+=dy;s.cooldown=s.upgrades.boots?1:2;
  if(carts(s).some(c=>same(c,s))){s.cooldown+=5;s.bumps++;s.log="¡Tráfico! Perdiste un momento.";}
 }
 const capacity=1+s.upgrades.cart;
 if(same(s,DEPOT)&&s.carry<capacity&&s.credits>=COST){
  s.carry++;s.credits-=COST;s.spent+=COST;s.log="Caja cargada · llevála al puesto marcado.";
 }
 if(s.order&&same(s,STALLS[s.order.stall])&&s.carry>0){
  s.carry--;const reward=Math.min(s.order.reward,MAX_CREDITS-s.credits);s.credits+=reward;s.earned+=reward;s.delivered++;s.totalDelivered++;
  s.log="Entrega +"+reward+" créditos.";
  if(s.delivered>=s.quota){s.phase=s.wave===MAX_WAVES?"won":"between";s.order=null;s.log=s.phase==="won"?"¡Temporada completada!":"Turno completo. Elegí una mejora.";return true;}
  order(s);return true;
 }
 s.order.ticks--;
 if(s.order.ticks<=0){s.missed++;s.log="Pedido vencido. Apareció otro.";order(s);}
 return true;
}
function snapshot(s){return JSON.parse(JSON.stringify(s));}
function validateEconomy(s){return Number.isSafeInteger(s.credits)&&s.credits>=0&&s.credits<=MAX_CREDITS&&s.credits===20+s.earned-s.spent&&s.carry>=0&&s.carry<=1+s.upgrades.cart&&s.totalDelivered<=30&&s.delivered<=s.quota;}
const api=Object.freeze({W,H,DEPOT,STALLS,BUILDINGS,UPGRADES,MAX_WAVES,COST,walkable,create,start,buy,pause,step,carts,snapshot,validateEconomy});
root.RetroCore=api;if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(globalThis);
