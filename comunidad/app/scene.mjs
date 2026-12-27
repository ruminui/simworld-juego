import {PLACES} from './engine.mjs';
import {DEPOT,carts} from './turn.mjs';
import {paintAvatar,defaultAvatar} from './avatar.mjs';
function rand(i){const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)}
export function initScene(canvas,markers,onSelect,overlay=null){
 const c=canvas.getContext('2d'),oc=overlay?.getContext('2d');let turn=null,avatar=defaultAvatar(),polygons=0,triangleEquivalents=0,staticDraws=0,overlayDraws=0;let w,h,dpr,zoom=1,rot=0,flat=false,panX=0,panY=0,visible=new Set(PLACES.map(p=>p.id)),selected='';
 const props=Array.from({length:120},(_,i)=>({x:(i%10)+.25+rand(i+3)*.3,y:Math.floor(i/10)+.2+rand(i+8)*.3,seed:rand(i+44)}));
 const coast=y=>11.1+.48*Math.sin(y*.53)+.3*Math.cos(y*.81);
 let project;
 function polygon(ps,color,line){polygons++;triangleEquivalents+=Math.max(0,ps.length-2);c.beginPath();ps.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();if(line){c.strokeStyle=line;c.lineWidth=1;c.stroke()}}
 function line(ps,color,width=1){c.beginPath();ps.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 const shade=(s,f)=>'#'+s.slice(1).match(/../g).map(x=>Math.min(255,Math.round(parseInt(x,16)*f)).toString(16).padStart(2,'0')).join('');
 function draw(){
  if(!c||!w||!h)return; polygons=0;triangleEquivalents=0;staticDraws++;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);const desktop=w>760,left=desktop?345:0;
  const scale=Math.min((w-left)/13,h/12)*zoom,ox=left+(w-left)*.40+panX,oy=h*(flat?.54:.55)+panY;
  project=(x,y,z=0)=>{const a=x-5,b=y-6,cs=Math.cos(rot),sn=Math.sin(rot),u=a*cs-b*sn,v=a*sn+b*cs,f=flat?1:Math.max(.68,1+v*.027);return [ox+(u+(flat?0:v*.23))*scale*f,oy+v*scale*(flat?.92:.55)*f-z*scale*(flat?0:.88)*f]};
  const pt=project;
  const sky=c.createLinearGradient(0,0,0,h*.45);sky.addColorStop(0,'#2385c8');sky.addColorStop(1,'#c4effb');c.fillStyle=sky;c.fillRect(0,0,w,h);
  if(!flat){const sun=c.createRadialGradient(w*.82,h*.13,2,w*.82,h*.13,h*.15);sun.addColorStop(0,'#fffdf1');sun.addColorStop(.17,'#fffac4');sun.addColorStop(1,'#fff3bd00');c.fillStyle=sun;c.fillRect(0,0,w,h*.33);
   for(let i=0;i<9;i++){const x=(i*.137+.03)*w,y=(.07+rand(i+9)*.10)*h,r=14+rand(i+30)*26;c.fillStyle='rgba(255,255,255,.8)';for(let k=0;k<4;k++){c.beginPath();c.ellipse(x+k*r*.48,y-r*Math.sin(k)*.25,r*.85,r*.42,0,0,Math.PI*2);c.fill()}}
  }
  const water=c.createLinearGradient(0,h*.17,w,h);water.addColorStop(0,'#68c7df');water.addColorStop(.6,'#209ac6');water.addColorStop(1,'#0c73a9');c.fillStyle=water;c.fillRect(0,flat?0:h*.28,w,h);
  for(let i=0;i<155;i++){let x=rand(i+702)*w,y=(flat?0:h*.29)+rand(i+921)*h*.7;c.strokeStyle='rgba(213,250,255,.20)';c.lineWidth=.7;c.beginPath();c.moveTo(x,y);c.lineTo(x+8+rand(i)*40,y);c.stroke()}
  const border=Array.from({length:29},(_,i)=>pt(coast(-8+i*1.25)+.55,-8+i*1.25));
  const land=Array.from({length:29},(_,i)=>pt(coast(-8+i*1.25)-.1,-8+i*1.25));
  polygon([pt(-30,-8),...border,pt(-30,27)],'#efdca7');
  polygon([pt(-30,-8),...land,pt(-30,27)],'#88b974');
  line(border,'#e8fff3',3);line(land,'#bbd79a',2);
  // City plots and park strips. The coast and city are fictional procedural geometry.
  for(let y=-3;y<16;y++)for(let x=-5;x<11;x++){if(x+1>coast(y)-.2)continue;polygon([pt(x+.06,y+.06),pt(x+.94,y+.06),pt(x+.94,y+.94),pt(x+.06,y+.94)],(x+y)%4===0?'#a9cd8c':'#9cc783')}
  for(let x=-5;x<=10;x++)line([pt(x,-5),pt(x,17)],'#e6d8b1',Math.max(1,scale*.14));
  for(let y=-4;y<=17;y++)line([pt(-7,y),pt(coast(y)-.3,y)],'#ded8bf',Math.max(1,scale*.14));
  for(let y=-2;y<16;y+=4)line([pt(-7,y+.5),pt(coast(y)-.5,y+.5)],'#809491',scale*.19);
  line(Array.from({length:21},(_,i)=>pt(coast(i-5)-.45,i-5)),'#f6f0ce',scale*.11);
  const colors=['#f4e5c8','#d6e5df','#ded0bc','#e9bca6','#d2d9e0','#f2d49b'];
  function building(x,y,ww,hh,z,color,roof){
   const A=pt(x,y),B=pt(x+ww,y),C=pt(x+ww,y+hh),D=pt(x,y+hh),a=pt(x,y,z),b=pt(x+ww,y,z),cc=pt(x+ww,y+hh,z),d=pt(x,y+hh,z);
   polygon([A,B,C,D],shade(color,.74)); if(!flat){polygon([D,C,cc,d],shade(color,.87),'#76928b60');polygon([B,C,cc,b],shade(color,.70),'#78908a60');}
   polygon([a,b,cc,d],roof||shade(color,1.05),flat?'#5d6c55':'#728d8850');if(flat){const roofInk=roof?shade(roof,.75):'#8c9e8d';line([pt(x+.06,y+hh*.5),pt(x+ww-.06,y+hh*.5)],roofInk,Math.max(2,scale*.045));polygon([pt(x+ww*.36,y+hh*.71),pt(x+ww*.64,y+hh*.71),pt(x+ww*.64,y+hh),pt(x+ww*.36,y+hh)],'#52646b');return;}
   if(roof&&z<.75){const top=pt(x+ww/2,y+hh/2,z+.17);polygon([a,b,top],shade(roof,1.05));polygon([b,cc,top],shade(roof,.78));polygon([cc,d,top],shade(roof,.94));polygon([d,a,top],roof)}
   const rows=Math.min(10,Math.floor(z/.21));const cols=ww>.5?3:2;
   for(let k=0;k<rows;k++)for(let j=0;j<cols;j++){const vz=.07+k*.21;if(vz+.09>=z)continue;const ux=x+.07+j*(ww-.09)/cols,uy=y+.07+j*(hh-.09)/cols;polygon([pt(ux,y+hh,vz),pt(ux+.11,y+hh,vz),pt(ux+.11,y+hh,vz+.085),pt(ux,y+hh,vz+.085)],'#7094a3');polygon([pt(x+ww,uy,vz),pt(x+ww,uy+.10,vz),pt(x+ww,uy+.10,vz+.085),pt(x+ww,uy,vz+.085)],'#7193a0')}
  }
  function tree(x,y){const p=pt(x,y),head=pt(x,y,.27),r=Math.max(2,scale*.085*(flat?1:.9));if(flat){c.fillStyle='#614e42';c.fillRect(p[0]-r*.19,p[1],r*.38,r*.9);c.fillStyle='#315d46';c.fillRect(p[0]-r,p[1]-r*.5,r*2,r*1.2);c.fillRect(p[0]-r*.55,p[1]-r,r*1.1,r*2);c.fillStyle='#659a54';c.fillRect(p[0]-r*.55,p[1]-r*.7,r*1.1,r*.9);return;}line([p,head],'#726947',Math.max(1,r*.25));c.fillStyle='#386f50';c.beginPath();c.ellipse(head[0],head[1],r*1.08,r,0,0,Math.PI*2);c.fill();c.fillStyle='#67925a';c.beginPath();c.ellipse(head[0]-r*.21,head[1]-r*.22,r*.7,r*.62,0,0,Math.PI*2);c.fill()}
  const items=[];
  for(const p of props){if(p.x>coast(p.y)-.7)continue;const z=p.x>=7&&p.seed>.57?1.35+p.seed*.9:.25+p.seed*.45;
   if(p.seed>.28)items.push({x:p.x,y:p.y,fn:()=>building(p.x,p.y,.40+rand(p.x*79)*.18,.40+rand(p.y*39)*.18,z,colors[Math.floor(p.seed*colors.length)%colors.length],z<.75?['#bc775a','#688c9c','#a4b8a4'][Math.floor(p.seed*100)%3]:null)});
   items.push({x:p.x+.52,y:p.y+.53,fn:()=>tree(p.x+.52,p.y+.53)});
  }
  for(const place of PLACES)items.push({x:place.x,y:place.y,fn:()=>building(place.x-.27,place.y-.28,.7,.68,place.id==='office'?2.4:.9,'#e6ebdc',place.id==='office'?null:'#db976d')});
  items.sort((a,b)=>pt(a.x,a.y)[1]-pt(b.x,b.y)[1]).forEach(x=>x.fn());
  for(let k=0;k<5;k++){const [x,y]=pt(12.5+rand(k+5)*3,1+2.3*k);polygon([[x-12,y],[x+16,y],[x+9,y+5],[x-10,y+5]],'#fffdf1');line([[x-12,y+7],[x+19,y+7]],'#9ee7ef',1);if(k%2===0)polygon([[x,y-15],[x,y],[x+9,y]],'#fffff3')}
  for(const p of PLACES){const b=markers.querySelector('[data-place="'+p.id+'"]'),[x,y]=pt(p.x,p.y,flat?0:p.id==='office'?2.4:.9);b.style.left=x+'px';b.style.top=y+'px';b.hidden=!visible.has(p.id)||x<16||x>w-12||y<44||y>h;b.classList.toggle('selected',selected===p.id)}
  drawTurn();
 }
 function drawTurn(){
 if(!oc||!w||!h||!project)return;overlayDraws++;oc.setTransform(dpr,0,0,dpr,0,0);oc.clearRect(0,0,w,h);if(!turn)return;
 const t=turn,free=t.mode==='explore', point=(x,y,z=0)=>project(x,y,z);
 const marker=(p,color)=>{const a=point(p.x,p.y,flat?0:.2);oc.strokeStyle=color;oc.lineWidth=3;oc.beginPath();oc.ellipse(a[0],a[1],13,flat?13:7,0,0,Math.PI*2);oc.stroke();};
 if(free){for(const p of PLACES)marker(p,"#fff4a2");}else{marker(DEPOT,"#67d9ff");if(t.order)marker(t.order,"#ffe16c");}
 const target=t.carry&&t.order?t.order:DEPOT,p=point(t.x,t.y),end=point(target.x,target.y);
 if(!free){
 oc.save();oc.setLineDash([4,5]);oc.strokeStyle="#fff4a280";oc.lineWidth=2;oc.beginPath();oc.moveTo(...p);oc.lineTo(...point(target.x,t.y));oc.lineTo(...end);oc.stroke();oc.restore();
 for(const car of carts(t)){const [x,y]=point(car.x,car.y);oc.fillStyle="#af6454";oc.fillRect(x-5,y-5,10,7);oc.fillStyle="#f4c397";oc.fillRect(x-2,y-4,4,3);}
 }
 const size=flat?Math.max(2,Math.min(4,Math.floor(w/230))):Math.max(2,Math.min(3,Math.floor(w/300)));
 paintAvatar(oc,Math.round(p[0]),Math.round(p[1]),size,avatar,t.direction,t.walkFrame,!!t.carry);

}
function size(){const r=canvas.getBoundingClientRect();w=r.width;h=r.height;dpr=flat?Math.max(.25,Math.min(.65,320/w)):Math.min(1.5,window.devicePixelRatio||1);canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));canvas.style.imageRendering=flat?"pixelated":"auto";if(overlay){overlay.width=canvas.width;overlay.height=canvas.height;overlay.style.imageRendering=flat?"pixelated":"auto";}draw()}
 for(const p of PLACES){const b=document.createElement('button');b.type='button';b.className='marker';b.dataset.place=p.id;b.textContent=p.icon;b.title=p.name;b.setAttribute('aria-label',p.name);b.addEventListener('click',()=>onSelect(p.id));markers.append(b)}
 let pointer=null;canvas.addEventListener('pointerdown',e=>{pointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(pointer?.id!==e.pointerId)return;panX+=e.clientX-pointer.x;panY+=e.clientY-pointer.y;pointer.x=e.clientX;pointer.y=e.clientY;draw()});for(const t of ['pointerup','pointercancel'])canvas.addEventListener(t,()=>pointer=null);
 window.addEventListener('resize',size);size();return{setVisible(ids){visible=new Set(ids);draw()},select(id){selected=id;draw()},zoom(delta){zoom=Math.max(.65,Math.min(2.2,zoom+delta));draw()},rotate(){rot=rot>=.35?-.35:rot+.35;draw()},toggle(){flat=!flat;size();return flat},setFlat(value){flat=!!value;size();return flat},setAvatar(a){avatar=a;drawTurn()},resize:size,home(){panX=panY=rot=0;zoom=1;draw()},setTurn(t){turn=t;drawTurn()},metrics(){return {backend:"Canvas perspectiva/pixel",polygons,triangleEquivalents,staticDraws,overlayDraws,geometryMeshes:0};}}
}
