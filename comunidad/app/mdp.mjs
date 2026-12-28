import {districtAnchors} from './districts.mjs';
import {createTrafficSampler,drawTraffic} from './traffic.mjs';
// Real city data is separate and licensed ODbL. Artwork/game controls are original.
import {paintAvatar} from './avatar.mjs';
export {buildSiteLayer} from './mdp-sites.mjs';
import {actionMission} from './mdp-mission.mjs';
export {startMission,missionDistance,missionHint} from './mdp-mission.mjs';
export function buildRoadGraph(d){
 if(d?.version!==1||!Array.isArray(d.nodes)||d.nodes.length%2||d.nodes.length>100000||!Array.isArray(d.roads)||!Array.isArray(d.places)||!Array.isArray(d.coast)||!Array.isArray(d.extent))throw Error('Mapa no válido');
 const n=d.nodes.length/2,adj=Array.from({length:n},()=>[]),segments=[],cells=new Map(),cell=600,point=i=>[d.nodes[2*i],d.nodes[2*i+1]];
 const put=(x,y,id)=>{const k=x+','+y;let a=cells.get(k);if(!a)cells.set(k,a=[]);a.push(id);};
 for(const r of d.roads){
  const [type,name,...ids]=r;
  if(!Number.isInteger(type)||type<0||type>6||!Number.isInteger(name)||name<0||name>=d.names.length||ids.length<2||ids.some(i=>!Number.isInteger(i)||i<0||i>=n))throw Error('Tramo no válido');
  for(let j=1;j<ids.length;j++){
   const a=ids[j-1],b=ids[j],p=point(a),q=point(b),len=Math.hypot(q[0]-p[0],q[1]-p[1]);
   if(!Number.isFinite(len)||len===0)continue;
   const edge={a,b,p,q,len,name,type};const id=segments.length;segments.push(edge);adj[a].push({to:b,id});adj[b].push({to:a,id});
   for(let x=Math.floor(Math.min(p[0],q[0])/cell);x<=Math.floor(Math.max(p[0],q[0])/cell);x++)for(let y=Math.floor(Math.min(p[1],q[1])/cell);y<=Math.floor(Math.max(p[1],q[1])/cell);y++)put(x,y,id);
  }
 }
 function nearest(x,y){let best=-1,dist=Infinity;for(let i=0;i<n;i++){if(!adj[i].length)continue;const q=point(i),k=(q[0]-x)**2+(q[1]-y)**2;if(k<dist){best=i;dist=k}}if(best<0)throw Error('Red vial vacía');return best;}
 function visible(l,t,r,b){const set=new Set();for(let x=Math.max(0,Math.floor(l/cell));x<=Math.min(Math.ceil(d.extent[0]/cell),Math.floor(r/cell));x++)for(let y=Math.max(0,Math.floor(t/cell));y<=Math.min(Math.ceil(d.extent[1]/cell),Math.floor(b/cell));y++)for(const i of cells.get(x+','+y)||[])set.add(i);return [...set].map(i=>segments[i]);}
 return {data:d,adj,segments,point,nearest,visible};
}
const DIR={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
export function startCity(g,name='Centro'){
 const match=/^site:(0|[1-9]\d*)$/.exec(name), site=match?g.sites?.items[Number(match[1])]:null;
 const p=(site?.name?[site.name,...site.center,site.type]:null)||g.data.places.find(a=>a[0]===name)||g.data.places.find(a=>a[0]==='Mar del Plata')||g.data.places[0];const node=g.nearest(p[1],p[2]),[x,y]=g.point(node);
 return {mode:'mdp',node,next:null,edge:null,offset:0,x,y,paused:false,phase:'playing',direction:'down',walkFrame:0,ticks:0,log:'Mar del Plata · '+p[0]+' · Recorré sus calles con la cruceta.'};
}
export function walkCity(g,t,dx=0,dy=0,action=false){
 if(t.paused||t.phase!=='playing'||!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)>1)return false;
 t.ticks++;
 if(dx||dy){
  t.direction=dx<0?'left':dx>0?'right':dy<0?'up':'down';
  let remain=16,guard=0,moved=false;
  while(remain>0&&guard++<20){
   if(t.next!==null){const p=g.point(t.node),q=g.point(t.next),dist=Math.hypot(q[0]-p[0],q[1]-p[1]);
    if((q[0]-p[0])*dx+(q[1]-p[1])*dy<-.35*dist){[t.node,t.next]=[t.next,t.node];t.offset=dist-t.offset;}
   }
   if(t.next===null){
    const p=g.point(t.node);let best=null,score=.13;
    for(const a of g.adj[t.node]){const q=g.point(a.to),len=g.segments[a.id].len,v=((q[0]-p[0])*dx+(q[1]-p[1])*dy)/len;if(v>score){score=v;best=a;}}
    // Favor a planned route edge only when the player's input points toward it.
    const route=t.mission?.target?.route,ix=route?.indexOf(t.node)??-1;
    if(ix>=0&&ix<route.length-1){const preferred=g.adj[t.node].find(e=>e.to===route[ix+1]);if(preferred){const q=g.point(preferred.to),len=g.segments[preferred.id].len;if(((q[0]-p[0])*dx+(q[1]-p[1])*dy)/len>.35)best=preferred;}}
    if(!best)break;t.next=best.to;t.edge=best.id;t.offset=0;
   }
   const p=g.point(t.node),q=g.point(t.next),len=g.segments[t.edge].len,step=Math.min(remain,len-t.offset);
   t.offset+=step;remain-=step;moved ||= step>0;t.x=p[0]+(q[0]-p[0])*t.offset/len;t.y=p[1]+(q[1]-p[1])*t.offset/len;
   if(t.offset>=len-1e-7){t.node=t.next;t.next=null;t.offset=0;t.x=q[0];t.y=q[1];const r=t.mission?.target?.route,j=r?.indexOf(t.node)??-1;
    // At a planned junction, wait for the appropriate direction on the next tick.
    if(j>=0){if(j===r.length-1)break;const v=g.point(r[j+1]),dist=Math.hypot(v[0]-t.x,v[1]-t.y);if(((v[0]-t.x)*dx+(v[1]-t.y)*dy)/dist<=.35)break;}}
  }
  if(moved)t.walkFrame=(t.walkFrame+1)%4;
 }
 if(action&&actionMission(g,t))return true;
 if(action){const e=t.edge===null?g.adj[t.node][0]?.id:t.edge;const street=g.data.names[g.segments[e]?.name]||'Calle sin nombre registrado';let p=null,d=Infinity;for(const a of g.data.places){const v=Math.hypot(a[1]-t.x,a[2]-t.y);if(v<d){d=v;p=a}}const site=g.sites?.near(t.x,t.y);t.log=street+' · '+(p?.[0]||'Mar del Plata')+(site?' · '+site.name:'')+' · referencia cartográfica, no navegación real.';}
 return true;
}
export function initCity(canvas,g,avatar,actorsCanvas=null,{trafficEnabled=true,onTraffic=()=>{}}={}){
 const c=canvas.getContext('2d');let w=0,h=0,ratio=1,scale=.6,flat=true,overview=false,last=null,a=avatar,rotation=0,frameKey='',hits=[],selectedDistrict=null;
 const d=g.data,ext=d.extent,anchors=districtAnchors(d),traffic=createTrafficSampler(g),actorContext=actorsCanvas?.getContext('2d');
 let projection=null,dynamicKey='',staticPaints=0,lastActorCount=0,showTraffic=!!trafficEnabled,eventDistricts=new Set();
 function resize(){const r=canvas.getBoundingClientRect();w=r.width;h=r.height;ratio=Math.min(flat?1:1.5,globalThis.devicePixelRatio||1);canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));canvas.style.imageRendering=flat?'pixelated':'auto';if(actorsCanvas){actorsCanvas.width=canvas.width;actorsCanvas.height=canvas.height;actorsCanvas.style.imageRendering=canvas.style.imageRendering;}frameKey='';dynamicKey='';render(last);}
 function render(t){if(!t||!w||!h)return;last=t;const key=[t.x,t.y,t.direction,t.walkFrame,scale,flat,overview,rotation,w,h,t.mission?.status,t.mission?.target?.node,selectedDistrict,a.hair,a.skin,a.outfit,a.style].join('|');if(key===frameKey){renderActors(t);return;}
  const desktop=w>760,left=desktop?345:0,ww=w-left,cx=left+ww/2,cy=h*.47;
  const s=overview?Math.min(ww/ext[0],h/ext[1])*.90:scale,px=overview?ext[0]/2:t.x,py=overview?ext[1]/2:t.y,cs=Math.cos(rotation),sn=Math.sin(rotation),factor=flat?1:.70;
  const point=(x,y)=>{const dx=x-px,dy=y-py;return [cx+(dx*cs-dy*sn)*s,cy+(dx*sn+dy*cs)*s*factor]};
  projection={point,px,py,s,span:Math.hypot(ww,h)/s/factor,left,ww};staticPaints++;
  c.setTransform(ratio,0,0,ratio,0,0);c.fillStyle='#8eb8a2';c.fillRect(0,0,w,h);
  const path=(pts,close=false)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));if(close)c.closePath();};
  // Coastline from OSM is south-to-north; seaward east side is filled.
  const coast=d.coast.map(p=>point(...p));path([...coast,point(ext[0]+16000,-20000),point(ext[0]+16000,ext[1]+18000)],true);c.fillStyle='#4f99bd';c.fill();
  path(coast);c.strokeStyle='#ebd4a3';c.lineWidth=Math.max(1,s*6);c.stroke();
  const span=Math.hypot(ww,h)/s/factor;const roads=g.visible(px-span,py-span,px+span,py+span);
  const sites=g.sites?.visible(px-span,py-span,px+span,py+span)||[];
  for(const item of sites){if(item.type!=='green')continue;const pts=item.points.map(p=>point(...p));path(pts,true);c.fillStyle='#699967';c.fill();c.strokeStyle='#406f4d';c.lineWidth=Math.max(.65,s);c.stroke();
   // Decorative vegetation is clipped to the real park footprint, not individual mapped trees.
   if(!overview&&s>=.4&&item.area*s*s>180){const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);const l=Math.max(0,Math.min(...xs)),r=Math.min(w,Math.max(...xs)),t0=Math.max(0,Math.min(...ys)),b0=Math.min(h,Math.max(...ys));
    c.save();c.clip();let n=0;for(let y=Math.ceil(t0/15)*15;y<b0&&n<400;y+=15)for(let x=Math.ceil(l/15)*15;x<r&&n<400;x+=15){c.fillStyle='#395d45';c.fillRect(x,y+2,4,4);c.fillStyle='#82b36e';c.fillRect(x-2,y-2,7,6);c.fillStyle='#a8cd81';c.fillRect(x-1,y-2,3,2);n++;}c.restore();}
  }
  const styles=['#e1ad65','#e9bc73','#eada96','#f3e9bf','#edeee0','#dbe5d5','#e6e4cf'];
  for(let type=6;type>=0;type--){c.beginPath();let count=0;for(const r of roads){if(r.type!==type)continue;const u=point(...r.p),v=point(...r.q);c.moveTo(...u);c.lineTo(...v);count++;}if(count){c.strokeStyle=styles[type];c.lineWidth=Math.max(type<=3?1.2:.65,s*(type<=3?9:4.5));c.lineCap='round';c.stroke();}}
  if(!overview&&s>=.12){for(const item of sites){if(item.type!=='building')continue;const pts=item.points.map(p=>point(...p));if(!flat){const height=Math.min(9,Math.max(2,s*5));path(pts,true);c.fillStyle='#686e75';c.fill();path(pts.map(([x,y])=>[x,y-height]),true);}else path(pts,true);c.fillStyle='#d8b899';c.fill();c.strokeStyle='#64564b';c.lineWidth=Math.max(1,s*1.2);c.stroke();}}
  const target=t.mission?.target;
  if(target){const route=target.route.map(n=>point(...g.point(n)));path(route);c.strokeStyle='#554016';c.lineWidth=overview?3:7;c.lineJoin='round';c.stroke();path(route);c.strokeStyle='#ffcd51';c.lineWidth=overview?1.5:4;c.stroke();const [tx,ty]=point(...g.point(target.node));c.beginPath();c.arc(tx,ty,overview?5:9,0,2*Math.PI);c.fillStyle='#ffce44';c.fill();c.strokeStyle='#523c2a';c.lineWidth=2;c.stroke();}
  c.font=overview?'10px system-ui':'12px system-ui';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#e8f2d8';c.fillStyle='#23483f';const used=[];
  for(const p of d.places){const [x,y]=point(p[1],p[2]);if(x<left+30||x>w-30||y<15||y>h-18||used.some(q=>Math.hypot(x-q[0],y-q[1])<(overview?57:58)))continue;used.push([x,y]);c.strokeText(p[0],x,y);c.fillText(p[0],x,y);}
  if(!overview&&s>=.42){c.font='10px system-ui';c.fillStyle='#203d2e';for(const site of sites){if(!site.name)continue;const [x,y]=point(...site.center);if(x<left+40||x>w-40||y<25||y>h-25||used.some(q=>Math.hypot(x-q[0],y-q[1])<73))continue;used.push([x,y]);c.strokeText(site.name,x,y-6);c.fillText(site.name,x,y-6);}}
  if(!overview&&s>=.35){c.font='10px system-ui';c.strokeStyle='#e9f1d9';c.fillStyle='#3b554a';const names=new Set();
  for(const r of roads){if(!r.name||names.has(r.name)||r.len*s<42)continue;const [x,y]=point((r.p[0]+r.q[0])/2,(r.p[1]+r.q[1])/2);if(x<left+55||x>w-55||y<60||y>h-50||used.some(q=>Math.hypot(x-q[0],y-q[1])<82))continue;used.push([x,y]);names.add(r.name);c.strokeText(d.names[r.name],x,y-4);c.fillText(d.names[r.name],x,y-4);if(names.size>=12)break;}}
  // Symbolic center markers only; no invented neighborhood polygons or boundaries.
  hits=[];if(overview){for(const anchor of anchors){const [ax,ay]=point(anchor.x,anchor.y);if(ax<left+8||ax>w-8||ay<8||ay>h-8)continue;hits.push({id:anchor.id,x:ax,y:ay});c.beginPath();c.arc(ax,ay,selectedDistrict===anchor.id?7:4,0,Math.PI*2);c.fillStyle=selectedDistrict===anchor.id?'#fff0a8':'#f3c35b';c.fill();c.lineWidth=1.5;c.strokeStyle='#3d493f';c.stroke();if(eventDistricts.has(anchor.id)){c.beginPath();c.arc(ax+9,ay-9,6,0,Math.PI*2);c.fillStyle='#b64d24';c.fill();c.strokeStyle='#fff4dc';c.lineWidth=1;c.stroke();c.font='bold 9px system-ui';c.fillStyle='#fff';c.fillText('!',ax+9,ay-6);}}}
  frameKey=key;dynamicKey='';renderActors(t);
 }
 // Redraw only the lightweight transparent layer while the player is idle.
 function renderActors(t){
  if(!projection)return;const {point,px,py,s,span,left,ww}=projection;
  const k=[frameKey,actorContext?t.ticks:0,actorContext?showTraffic:false,t.paused].join('|');if(k===dynamicKey)return;dynamicKey=k;
  const ctx=actorContext||c;
  if(actorContext){ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);}
  const actors=actorContext&&showTraffic?traffic.sample({tick:t.ticks,centerX:px,centerY:py,span,scale:s,viewport:{left,top:0,right:w,bottom:h},project:point,overview,enabled:showTraffic,deliveryRoute:t.mission?.target?.route}):[];
  drawTraffic(ctx,actors);
  const [x,y]=point(t.x,t.y);if(overview){ctx.beginPath();ctx.arc(x,y,5,0,2*Math.PI);ctx.fillStyle='#ac3150';ctx.fill();}else paintAvatar(ctx,x,y,Math.max(2,Math.min(3,Math.floor(ww/200))),a,t.direction,t.walkFrame);
  lastActorCount=actors.length;onTraffic(actors.length,showTraffic&&!overview);

 }
 return {resize,render,setEventDistricts(ids){eventDistricts=new Set(Array.isArray(ids)?ids.filter(id=>anchors.some(a=>a.id===id)):[]);frameKey='';render(last);},setTraffic(v){showTraffic=!!v;dynamicKey='';render(last);},metrics(){return {staticPaints,actorCount:lastActorCount,...traffic.metrics()}},pickDistrict(clientX,clientY){
  if(!overview||!Number.isFinite(clientX)||!Number.isFinite(clientY))return null;
  const bounds=canvas.getBoundingClientRect(),x=clientX-(bounds.left??0),y=clientY-(bounds.top??0);
  const nearest=hits.map(p=>({...p,d:Math.hypot(x-p.x,y-p.y)})).sort((a,b)=>a.d-b.d)[0];
  if(!nearest||nearest.d>22)return null;
  selectedDistrict=nearest.id;render(last);return nearest.id;
 },zoom(delta){overview=false;scale=Math.max(.08,Math.min(2.4,scale*(delta>0?1.45:.69)));render(last)},fullOverview(){overview=true;rotation=0;render(last);return overview},overview(){overview=!overview;rotation=0;render(last);return overview},setFlat(v){flat=v;resize()},rotate(){rotation=(rotation+.35)%(Math.PI*2);render(last)},setAvatar(v){a=v;render(last)}};
}
