"use strict";
(function(){
 const canvas=document.getElementById("sky"),ctx=canvas.getContext("2d"),game=document.querySelector(".game"),cat=document.getElementById("cat"),scoreNode=document.getElementById("score"),prompt=document.getElementById("prompt"),toast=document.getElementById("toast"),layer=document.getElementById("targets"),fire=document.getElementById("fire"),status=document.getElementById("status"),meter=document.getElementById("meter"),misses=document.getElementById("misses");
 const reduce=matchMedia("(prefers-reduced-motion: reduce)"),engine=GatoEngine.create(),nodes=new Map(),colors=["#ff668d","#ffd078","#8af2d7","#b5a0ff","#fff2bd"];
 let W=1,H=1,beams=[],sparks=[],rings=[],last=0,raf=0,toastTimer=0,previousBonus=false;const rand=(a,b)=>a+Math.random()*(b-a),clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 function resize(){const b=game.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);W=b.width;H=b.height;canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);ctx.setTransform(d,0,0,d,0,0);}
 function origin(){const a=cat.getBoundingClientRect(),b=game.getBoundingClientRect();return [{x:a.left-b.left+a.width*.36,y:a.top-b.top+a.height*.63},{x:a.left-b.left+a.width*.63,y:a.top-b.top+a.height*.63}];}
 function targetPoint(t){const a=cat.getBoundingClientRect(),b=game.getBoundingClientRect();const lower=a.top-b.top-30,upper=Math.min(lower-25,Math.max(88,H*.18)),f=reduce.matches?.44:clamp(t.age/t.lifetime,0,1);return{x:clamp(t.x*W,34,W-34),y:lower+(upper-lower)*f};}
 function announce(message){toast.textContent=message;toast.classList.remove("show");void toast.offsetWidth;toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),1100);}
 function burst(x,y,c){if(reduce.matches){if(rings.length>=20)rings.shift();rings.push({x,y,c,t:0,d:.4});return;}const count=48;if(sparks.length+count>650)sparks.splice(0,sparks.length+count-650);for(let i=0;i<count;i++){const a=i/count*Math.PI*2+rand(-.09,.09),v=rand(65,175);sparks.push({x,y,px:x,py:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,d:rand(.7,1.4),c:i%5===0?"#fff5dc":c,s:rand(1.3,2.6)});}rings.push({x,y,c,t:0,d:.65});if(rings.length>20)rings.shift();}
 function shoot(x,y){const c=colors[(engine.state().score-1)%colors.length];if(beams.length>=10)beams.shift();beams.push({x,y,eyes:origin(),t:0,d:.16,c});burst(x,y,c);cat.classList.add("pulse");setTimeout(()=>cat.classList.remove("pulse"),120);prompt.classList.add("hide");}
 function hit(id){const t=engine.state().targets.find(t=>t.id===id);if(!t)return;const p=targetPoint(t);if(!engine.hit(id))return;shoot(p.x,p.y);update();}
 function free(x,y){if(!engine.free())return;const [o]=origin();shoot(clamp(x,12,W-12),clamp(y,64,Math.max(65,o.y-26)));update();}
 function randomFree(){free(rand(W*.12,W*.88),rand(H*.17,H*.49))}
 function update(){const s=engine.state(),active=s.bonus>0;scoreNode.textContent=String(s.score).padStart(2,"0");misses.textContent="Escaparon: "+s.misses;
 if(active&&!previousBonus){announce("¡BONUS! 15 segundos de fuegos libres");game.classList.add("bonus");}else if(!active&&previousBonus){announce("¡Volvé a tocar los cohetes!");game.classList.remove("bonus");}previousBonus=active;
 status.textContent=active?"BONUS · "+Math.ceil(s.bonus)+"s":"BONUS: "+s.progress+" / 10";meter.style.width=(active?s.bonus/GatoEngine.BONUS_SECONDS:s.progress/GatoEngine.GOAL)*100+"%";fire.disabled=!active;fire.textContent=active?"✦ ¡DISPARAR LIBRE!":"✦ TOCÁ LOS COHETES";
 const live=new Set(s.targets.map(t=>t.id));for(const [id,n] of nodes)if(!live.has(id)){n.remove();nodes.delete(id);}
 for(const t of s.targets){let n=nodes.get(t.id);if(!n){n=document.createElement("button");n.className="rocket";n.type="button";n.setAttribute("aria-label","Explotar cohete "+t.id);n.textContent="🚀";n.addEventListener("click",e=>{e.stopPropagation();hit(t.id);});layer.append(n);nodes.set(t.id,n);}const p=targetPoint(t);n.style.left=p.x+"px";n.style.top=p.y+"px";}
 }
 function line(x,y,xx,yy,c,a,w){ctx.globalAlpha=a;ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();}
 function tick(now){const dt=last?Math.min((now-last)/1000,.25):.016;last=now;engine.tick(dt);update();ctx.clearRect(0,0,W,H);ctx.lineCap="round";ctx.globalCompositeOperation="lighter";
 for(const b of beams){b.t+=dt;const a=Math.max(0,1-b.t/b.d);for(const o of b.eyes){line(o.x,o.y,b.x,b.y,"#ff335b",a*.55,7);line(o.x,o.y,b.x,b.y,"#fff5ec",a,2);}}beams=beams.filter(b=>b.t<b.d);
 for(const s of sparks){s.t+=dt;s.px=s.x;s.py=s.y;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=100*dt;s.vx*=Math.pow(.55,dt);line(s.px,s.py,s.x,s.y,s.c,Math.max(0,1-s.t/s.d),s.s);}sparks=sparks.filter(s=>s.t<s.d);
 for(const r of rings){r.t+=dt;ctx.globalAlpha=Math.max(0,(1-r.t/r.d)*.9);ctx.strokeStyle=r.c;ctx.lineWidth=2;ctx.beginPath();ctx.arc(r.x,r.y,reduce.matches?24:10+r.t*120,0,Math.PI*2);ctx.stroke();}rings=rings.filter(r=>r.t<r.d);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";raf=requestAnimationFrame(tick);}
 function start(){if(!raf)raf=requestAnimationFrame(tick)}
 function reset(){engine.reset();beams=[];sparks=[];rings=[];previousBonus=false;game.classList.remove("bonus");prompt.classList.remove("hide");toast.classList.remove("show");ctx.clearRect(0,0,W,H);update();}
 game.addEventListener("pointerdown",e=>{if(e.target.closest("button")||e.button!==0)return;const b=game.getBoundingClientRect();free(e.clientX-b.left,e.clientY-b.top);});
 cat.addEventListener("click",()=>{if(engine.state().bonus>0)randomFree();else announce("¡Tocá los cohetes del cielo!");});fire.addEventListener("click",randomFree);document.getElementById("reset").addEventListener("click",reset);
 window.addEventListener("resize",resize);document.addEventListener("visibilitychange",()=>{if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;last=0;beams=[];sparks=[];rings=[];ctx.clearRect(0,0,W,H);}else start();});resize();update();start();
})();
