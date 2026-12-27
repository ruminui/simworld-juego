(function(){
"use strict";
const C=RetroCore,$=id=>document.getElementById(id),pixel=$("pixel"),ctx=pixel.getContext("2d");
let state=C.create(),mode="2d",renderer=null,request=0,held=[0,0],activePointer=null,keys=new Map(),lastLog="",lastPhase="",restartArmed=false;
const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
function tile(x,y,c){rect(x*16,y*16,16,16,c);}
function draw2d(){
 rect(0,0,240,176,"#273f36");
 for(let y=0;y<C.H;y++)for(let x=0;x<C.W;x++){
  if(C.walkable(x,y)){tile(x,y,(x+y)%2?"#8aac73":"#91b47a");if(y===4||x===7||y===6||x===1||x===13){tile(x,y,(x+y)%2?"#c4bd8e":"#cfc89a");rect(x*16+7,y*16+7,2,2,"#a6a77c");}}
  else if(x===0||y===0||x===C.W-1||y===C.H-1){tile(x,y,"#436b52");rect(x*16+3,y*16+2,10,10,"#71975e");rect(x*16+6,y*16+7,5,6,"#315145");}
 }
 for(const [x,y,w,h] of C.BUILDINGS){const X=x*16,Y=y*16;rect(X+1,Y+5,w*16-2,h*16-3,"#4d5b4c");rect(X,Y+1,w*16,h*16-9,"#a86b69");rect(X+2,Y+3,w*16-4,4,"#d79b83");for(let i=0;i<w;i++)rect(X+4+i*16,Y+h*16-9,8,5,"#547f7a");rect(X+w*8-3,Y+h*16-9,6,9,"#34453e");}
 const d=C.DEPOT;tile(d.x,d.y,"#4e94a3");rect(d.x*16+3,d.y*16+4,10,9,"#e6ce9a");rect(d.x*16+7,d.y*16+4,2,9,"#8a7762");
 C.STALLS.forEach((s,i)=>{let x=s.x*16,y=s.y*16,on=state.order?.stall===i;tile(s.x,s.y,on?"#f9d66f":"#788d71");rect(x+2,y+4,12,10,on?"#b87845":"#5e6352");rect(x+1,y+1,14,4,on?"#fff1ac":"#a5bd89");for(let v=0;v<3;v++)rect(x+2+4*v,y+1,2,4,on?"#be7244":"#759875");if(on){rect(x+5,y-5,6,3,"#fff1ab");rect(x+7,y-2,2,3,"#fff1ab");}});
 if(state.phase==="playing")for(const car of C.carts(state)){let x=car.x*16,y=car.y*16;rect(x+2,y+4,12,8,"#b86f5f");rect(x+4,y+6,8,3,"#ffb398");rect(x+3,y+12,3,2,"#36453d");rect(x+10,y+12,3,2,"#36453d");}
 let X=state.x*16,Y=state.y*16;rect(X+3,Y+13,10,2,"#4d664a");rect(X+5,Y+2,6,5,"#edb780");rect(X+4,Y+1,8,3,"#343c42");rect(X+4,Y+7,8,6,"#557f9d");rect(X+4,Y+13,3,2,"#34454e");rect(X+9,Y+13,3,2,"#34454e");if(state.carry){rect(X+10,Y+6,6,7,"#e9c57f");rect(X+12,Y+6,1,7,"#b18450");}
}
function draw(){if(mode==="3d"&&renderer){try{renderer.update(state);}catch{show2d("Vista pixel · error gráfico recuperado");}}else draw2d();}
function setText(id,v){$(id).textContent=v;}
function refresh(){
 setText("wave",String(state.wave).padStart(2,"0")+"/05");setText("time",Math.ceil((state.phase==="ready"?500:state.remaining)/10)+"s");setText("credits",String(state.credits).padStart(3,"0"));setText("deliveries",state.delivered+"/"+state.quota);
 setText("carry",state.carry+"/"+(1+state.upgrades.cart));setText("earned",state.earned);setText("spent",state.spent);setText("missed",state.missed);
 if(lastLog!==state.log){lastLog=state.log;setText("status",state.log);}
 const order=state.order;setText("destination",order?C.STALLS[order.stall].name:"En espera");setText("order-time",order?"Vence en "+Math.ceil(order.ticks/10)+" segundos.":"Sin pedido activo.");setText("reward",order?"+"+order.reward:"—");
 $("order-bar").style.width=order?Math.min(100,100*order.ticks/Math.max(100,220-(state.wave-1)*20+state.upgrades.bag*35))+"%":"0%";
 $("pause").disabled=state.phase!=="playing";$("pause").textContent=state.paused?"▶":"Ⅱ";$("pause").setAttribute("aria-label",state.paused?"Continuar":"Pausar");
 const phase=state.paused?"paused":state.phase;$("overlay").hidden=phase==="playing";
 if(phase!==lastPhase){lastPhase=phase;clearInput();$("upgrade-list").hidden=phase!=="between";$("start").hidden=false;
  let a={ready:["NUEVA PARTIDA","¿Listo para repartir?","El depósito está a la izquierda. Llevá la caja al puesto que brilla.","INICIAR TURNO"],between:["TURNO COMPLETO","¡Bien jugado!","Comprá una mejora con los créditos de tus entregas.","SIGUIENTE TURNO"],paused:["PAUSA","Tomate un respiro.","El reloj está detenido.","CONTINUAR"],lost:["FIN DEL TURNO","Se acabó el tiempo.","Hiciste "+state.totalDelivered+" entregas. Probá otra ruta.","VOLVER A INTENTAR"],won:["TEMPORADA COMPLETA","¡La feria es tuya!","Completaste cinco turnos y "+state.totalDelivered+" entregas.","NUEVA PARTIDA"]}[phase];
  if(a){setText("overlay-kicker",a[0]);setText("overlay-title",a[1]);setText("overlay-text",a[2]);setText("start",a[3]);}
  if(phase==="between")makeUpgrades();
 }
 draw();
}
function makeUpgrades(){
 const box=$("upgrade-list");box.replaceChildren();
 for(const [key,u] of Object.entries(C.UPGRADES)){const b=document.createElement("button");b.type="button";const count=state.upgrades[key];b.disabled=count>=u.max||state.credits<u.cost;
  const name=document.createElement("span"),price=document.createElement("b");name.textContent=u.name;price.textContent=count>=u.max?"EQUIPADO":u.cost+" CR";b.append(name,price);b.addEventListener("click",()=>{if(C.buy(state,key)){makeUpgrades();refresh();}});box.append(b);}
}
function show2d(message="VISTA PIXEL"){request++;renderer?.dispose();renderer=null;mode="2d";$("gl").hidden=true;$("soft3d").hidden=true;pixel.hidden=false;$("mode2d").setAttribute("aria-pressed","true");$("mode3d").setAttribute("aria-pressed","false");$("mode3d").disabled=false;setText("render-state",message);draw2d();}
$("mode2d").addEventListener("click",()=>show2d());
$("mode3d").addEventListener("click",async()=>{
 if(mode==="3d"||$("mode3d").disabled)return;
 let serial=++request;$("mode3d").disabled=true;setText("render-state","CARGANDO 3D…");
 try{
  const mod=await import("./retro-3d.js");if(serial!==request)return;
  function activate(next,canvas,label){if(serial!==request){next.dispose();return;}renderer?.dispose();renderer=next;mode="3d";pixel.hidden=true;$("gl").hidden=canvas!==$("gl");$("soft3d").hidden=canvas!==$("soft3d");$("mode2d").setAttribute("aria-pressed","false");$("mode3d").setAttribute("aria-pressed","true");setText("render-state",label);renderer.update(state);}
  function cpu(){if(serial!==request)return;try{activate(mod.createSoftwareView($("soft3d")),$("soft3d"),"VISTA 3D · RENDER CPU");}catch{show2d("VISTA PIXEL · 3D NO DISPONIBLE");}}
  try{activate(mod.createView($("gl"),cpu),$("gl"),"VISTA 3D REAL");}catch{cpu();}
 }catch{if(serial===request)show2d("VISTA PIXEL · 3D NO DISPONIBLE");}finally{if(serial===request)$("mode3d").disabled=false;}
});
$("start").addEventListener("click",()=>{if(state.paused)C.pause(state);else{if(["lost","won"].includes(state.phase))state=C.create();C.start(state);}restartArmed=false;refresh();});
$("pause").addEventListener("click",()=>{C.pause(state);refresh();});
$("restart").addEventListener("click",()=>{if(state.phase==="playing"&&!restartArmed){restartArmed=true;state.log="Volvé a tocar reiniciar para confirmar.";refresh();return;}state=C.create();restartArmed=false;lastPhase="";refresh();});
const map={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};
function keydir(){let d=[0,0];for(const v of keys.values())d=v;return d;}
window.addEventListener("keydown",e=>{let k=e.key.length===1?e.key.toLowerCase():e.key;if(Object.hasOwn(map,k)&&state.phase==="playing"){e.preventDefault();if(!e.repeat)keys.set(k,map[k]);}if(k==="Escape"&&state.phase==="playing"&&!e.repeat){C.pause(state);refresh();}});
window.addEventListener("keyup",e=>{keys.delete(e.key.length===1?e.key.toLowerCase():e.key);});
for(const b of document.querySelectorAll("[data-dir]")){
 b.addEventListener("pointerdown",e=>{if(activePointer!==null||state.phase!=="playing"||state.paused)return;e.preventDefault();activePointer=e.pointerId;b.setPointerCapture(e.pointerId);held=b.dataset.dir.split(",").map(Number);b.classList.add("active");});
 const stop=e=>{if(e.pointerId===activePointer){activePointer=null;held=[0,0];b.classList.remove("active");}};
 for(const k of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(k,stop);
}
function clearInput(){activePointer=null;held=[0,0];keys.clear();document.querySelectorAll(".active").forEach(b=>b.classList.remove("active"));}
document.addEventListener("visibilitychange",()=>{if(document.hidden&&state.phase==="playing"&&!state.paused){clearInput();C.pause(state);refresh();}});
window.addEventListener("blur",clearInput);
window.addEventListener("pagehide",()=>{clearInput();renderer?.dispose();renderer=null;});
let previous=performance.now(),acc=0;
function tick(now){let elapsed=Math.min(300,now-previous);previous=now;if(state.phase==="playing"&&!state.paused){acc+=elapsed;let stepped=false;while(acc>=100){acc-=100;const d=activePointer===null?keydir():held;C.step(state,...d);stepped=true;}if(stepped)refresh();}else acc=0;requestAnimationFrame(tick);}
refresh();requestAnimationFrame(tick);
})();
