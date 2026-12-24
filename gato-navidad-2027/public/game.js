"use strict";
(function(){
 const canvas=document.getElementById("sky"), ctx=canvas.getContext("2d"), game=document.querySelector(".game"), cat=document.getElementById("cat"), scoreNode=document.getElementById("score"), prompt=document.getElementById("prompt"), toast=document.getElementById("toast");
 const reduce=matchMedia("(prefers-reduced-motion: reduce)");
 const colors=["#ff668d","#ffd078","#8af2d7","#b5a0ff","#fff2bd"];
 let W=1,H=1,score=0,rockets=[],sparks=[],rings=[],last=0,raf=0,toastTimer=0;
 const rand=(a,b)=>a+Math.random()*(b-a), clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 function resize(){const rect=game.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);W=rect.width;H=rect.height;canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);ctx.setTransform(d,0,0,d,0,0);}
 function origin(){const a=cat.getBoundingClientRect(),b=game.getBoundingClientRect();return {x:a.left-b.left+a.width*.5,y:a.top-b.top+a.height*.46};}
 function announce(){if(score%10!==0)return;toast.textContent=score+" fuegos · ¡Feliz Navidad!";toast.classList.remove("show");void toast.offsetWidth;toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),1100);}
 function launch(x,y){const o=origin(), target={x:clamp(x,12,W-12),y:clamp(y,Math.min(H*.19,90),Math.max(H*.24,o.y-26))};score++;scoreNode.textContent=String(score).padStart(2,"0");prompt.classList.add("hide");const c=colors[(score-1)%colors.length];
 if(reduce.matches){if(rings.length>=20)rings.shift();rings.push({x:target.x,y:target.y,c,t:0,d:.36});}else{if(rockets.length>=12)rockets.shift();rockets.push({sx:o.x,sy:o.y,x:target.x,y:target.y,t:0,d:rand(.25,.46),c});}
 cat.classList.add("pulse");setTimeout(()=>cat.classList.remove("pulse"),120);announce();wake();}
 function randomLaunch(){launch(rand(W*.12,W*.88),rand(H*.17,H*.49))}
 function burst(x,y,c){const count=32+Math.floor(rand(0,15));if(sparks.length+count>650)sparks.splice(0,sparks.length+count-650);for(let i=0;i<count;i++){const a=i/count*Math.PI*2+rand(-.1,.1),v=rand(46,145);sparks.push({x,y,px:x,py:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,d:rand(.6,1.3),c:i%5===0?"#fff5dc":c,s:rand(.9,2.1)});}rings.push({x,y,c,t:0,d:.65});if(rings.length>20)rings.shift();}
 function line(x,y,xx,yy,c,a,w){ctx.globalAlpha=a;ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();}
 function tick(now){const dt=last?Math.min((now-last)/1000,.035):.016;last=now;ctx.clearRect(0,0,W,H);ctx.lineCap="round";ctx.globalCompositeOperation="lighter";
 for(const r of rockets){r.t+=dt;const u=clamp(r.t/r.d,0,1),e=1-(1-u)*(1-u),p=Math.max(0,e-.15);const x=r.sx+(r.x-r.sx)*e,y=r.sy+(r.y-r.sy)*e;line(r.sx+(r.x-r.sx)*p,r.sy+(r.y-r.sy)*p,x,y,"#ff4168",.65,6);line(r.sx+(r.x-r.sx)*p,r.sy+(r.y-r.sy)*p,x,y,"#ffefdc",.95,2);if(u>=1)burst(r.x,r.y,r.c);}
 rockets=rockets.filter(r=>r.t<r.d);
 for(const s of sparks){s.t+=dt;s.px=s.x;s.py=s.y;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=110*dt;s.vx*=Math.pow(.60,dt);line(s.px,s.py,s.x,s.y,s.c,Math.max(0,1-s.t/s.d),s.s);}
 sparks=sparks.filter(s=>s.t<s.d);
 for(const r of rings){r.t+=dt;ctx.globalAlpha=Math.max(0,(1-r.t/r.d)*.8);ctx.strokeStyle=r.c;ctx.lineWidth=2;ctx.beginPath();ctx.arc(r.x,r.y,reduce.matches?24:8+r.t*95,0,Math.PI*2);ctx.stroke();}
 rings=rings.filter(r=>r.t<r.d);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";if(rockets.length||sparks.length||rings.length){raf=requestAnimationFrame(tick)}else{raf=0;last=0;ctx.clearRect(0,0,W,H);}}
 function wake(){if(!raf)raf=requestAnimationFrame(tick)}
 function reset(){score=0;rockets=[];sparks=[];rings=[];last=0;if(raf)cancelAnimationFrame(raf);raf=0;scoreNode.textContent="00";prompt.classList.remove("hide");ctx.clearRect(0,0,W,H);toast.classList.remove("show");}
 game.addEventListener("pointerdown",e=>{if(e.target.closest("button")||e.button!==0)return;const b=game.getBoundingClientRect();launch(e.clientX-b.left,e.clientY-b.top);});
 cat.addEventListener("click",randomLaunch);document.getElementById("fire").addEventListener("click",randomLaunch);document.getElementById("reset").addEventListener("click",reset);
 window.addEventListener("resize",resize);document.addEventListener("visibilitychange",()=>{if(document.hidden){rockets=[];sparks=[];rings=[];if(raf)cancelAnimationFrame(raf);raf=0;last=0;ctx.clearRect(0,0,W,H);}});resize();
})();
