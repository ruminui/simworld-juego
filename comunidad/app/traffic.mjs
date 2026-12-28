// SIMWORLD Comunidad: fictional decorative traffic, never live traffic or navigation.
// Existing OSM graph is supplied by caller; no data/network/storage access.
export const TRAFFIC_LIMITS=Object.freeze({agents:36,samples:384,steps:8,degree:48,routeNodes:128,tile:384,maxSpan:10000,minScale:.16});
const L=TRAFFIC_LIMITS;
const KIND=['car','bike','walker'];
const SPEED={car:8,bike:4,walker:1.35,delivery:6};
const eligible=(e,k)=>e&&Number.isFinite(e.len)&&e.len>0&&e.len<=2000&&Number.isInteger(e.type)&&e.type>= (k==='walker'?4:k==='bike'?3:0)&&e.type<=6;
const hash=(a)=>{a=(a^61)^(a>>>16);a=Math.imul(a,9);a^=a>>>4;a=Math.imul(a,0x27d4eb2d);return(a^(a>>>15))>>>0;};
function routePath(g,nodes,k,limit=L.routeNodes){
 if(!Array.isArray(nodes)||nodes.length<2||nodes.length>limit)return null;
 const legs=[];let total=0;
 for(let i=1;i<nodes.length;i++){
  const a=nodes[i-1],b=nodes[i];if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=g.adj.length||b>=g.adj.length)return null;
  const list=g.adj[a],ref=list.slice(0,L.degree).find(x=>x.to===b&&eligible(g.segments[x.id],k));
  if(!ref)return null;
  const p=g.point(a),q=g.point(b),len=Math.hypot(q[0]-p[0],q[1]-p[1]);if(!(len>0&&Number.isFinite(len)))return null;
  legs.push({a,b,p,q,len,start:total});total+=len;
 }
 return total>0?{legs,total}:null;
}
function makePath(g,edge,k,seed){
 const nodes=[edge.a,edge.b];let prev=edge.a,node=edge.b;
 for(let i=0;i<L.steps-1;i++){const opts=g.adj[node].slice(0,L.degree).filter(r=>r.to!==prev&&eligible(g.segments[r.id],k));
  if(!opts.length)break;const pick=opts[hash(seed+i)%opts.length];nodes.push(pick.to);prev=node;node=pick.to;}
 return routePath(g,nodes,k,L.steps+1);
}
function pose(path,travel){
 // Reflect at dead end: never teleport through geometry or water at loop boundary.
 const loop=2*path.total,phase=((travel%loop)+loop)%loop,reverse=phase>=path.total,d=reverse?loop-phase:phase;
 const leg=path.legs.find(o=>d<o.start+o.len)||path.legs.at(-1);
 const f=Math.max(0,Math.min(1,(d-leg.start)/leg.len)),x=leg.p[0]+(leg.q[0]-leg.p[0])*f,y=leg.p[1]+(leg.q[1]-leg.p[1])*f;
 const sign=reverse?-1:1,dx=(leg.q[0]-leg.p[0])*sign/leg.len,dy=(leg.q[1]-leg.p[1])*sign/leg.len;
 return {x,y,dx,dy,a:leg.a,b:leg.b};
}
export function createTrafficSampler(g,{seed=1029}={}){
 if(!g||!Array.isArray(g.adj)||!Array.isArray(g.segments)||typeof g.visible!=='function'||typeof g.point!=='function'||!Number.isSafeInteger(seed))throw Error('Grafo/semilla inválidos');
 let key='',paths=[],routeKey='',delivery=null,rebuilds=0;
 function prepare(x,y,span){
  const tx=Math.floor(x/L.tile),ty=Math.floor(y/L.tile),radius=Math.ceil(span/L.tile)+1,k=[tx,ty,radius].join(':');
  if(k===key)return;key=k;rebuilds++;
  const cx=(tx+.5)*L.tile,cy=(ty+.5)*L.tile,r=radius*L.tile;
  const roads=g.visible(cx-r,cy-r,cx+r,cy+r),seen=new Set(),newPaths=[];
  const n=Math.min(L.samples,roads.length),tileSeed=hash(seed^Math.imul(tx,73856093)^Math.imul(ty,19349663));
  for(let i=0;i<n&&newPaths.length<L.agents;i++){
   // Bounded equidistant candidate access, circular offset varies per anchor.
   const ix=(Math.floor(i*roads.length/n)+tileSeed)%roads.length,e=roads[ix];
   const s=hash(tileSeed^ix),kind=KIND[s%KIND.length],id=[e?.a,e?.b,kind].join(':');
   if(seen.has(id)||!eligible(e,kind)||Math.abs((e.p[0]+e.q[0])/2-cx)>r*.48||Math.abs((e.p[1]+e.q[1])/2-cy)>r*.48)continue;seen.add(id);const path=makePath(g,e,kind,s);
   if(path)newPaths.push({id,kind,path,phase:((s>>>8)%997)/997*e.len});
  }
  paths=newPaths;
 }
 function sample({tick=0,centerX,centerY,span,scale,viewport,project,overview=false,enabled=true,deliveryRoute=null}){
  if(!enabled||overview||!Number.isFinite(scale)||scale<L.minScale||!Number.isFinite(span)||span<=0||span>L.maxSpan||!Number.isFinite(centerX)||!Number.isFinite(centerY)||!Number.isSafeInteger(tick)||tick<0||tick>1e9||typeof project!=='function')return [];
  if(!viewport||![viewport.left,viewport.top,viewport.right,viewport.bottom].every(Number.isFinite)||viewport.right<=viewport.left||viewport.bottom<=viewport.top)return [];
  prepare(centerX,centerY,span);
  const max=scale<.30?12:scale<.60?24:L.agents;
  const result=[];
  const add=(p)=>{const b=pose(p.path,p.phase+tick*.1*SPEED[p.kind]),xy=project(b.x,b.y),ahead=project(b.x+b.dx,b.y+b.dy);
   if(!xy?.every(Number.isFinite)||!ahead?.every(Number.isFinite)||xy[0]<viewport.left+5||xy[0]>viewport.right-5||xy[1]<viewport.top+5||xy[1]>viewport.bottom-5)return;
   result.push({...b,id:p.id,kind:p.kind,sx:xy[0],sy:xy[1],angle:Math.atan2(ahead[1]-xy[1],ahead[0]-xy[0])});};
  const rkey=Array.isArray(deliveryRoute)&&deliveryRoute.length<=L.routeNodes?deliveryRoute.join(','):'';
  if(rkey!==routeKey){routeKey=rkey;delivery=rkey?routePath(g,deliveryRoute,'delivery'):null;}
  // One decorative courier on the currently planned path, no economic outcome and not the player.
  if(delivery)add({id:'decorative-courier',kind:'delivery',path:delivery,phase:0});
  for(const p of paths){if(result.length>=max)break;add(p);}
  return result;
 }
 return {sample,metrics:()=>({cachedPaths:paths.length,rebuilds,label:'SIMULACIÓN · NO TRÁFICO REAL'})};
}
export function drawTraffic(ctx,actors){
 if(!Array.isArray(actors))return;for(const a of actors.slice(0,L.agents)){
  if(!a||!['car','bike','walker','delivery'].includes(a.kind)||![a.sx,a.sy,a.angle].every(Number.isFinite))continue;
  ctx.save();ctx.translate(a.sx,a.sy);ctx.rotate(a.angle);
  if(a.kind==='car'||a.kind==='delivery'){ctx.fillStyle='#243a3e';ctx.fillRect(-4,-2.5,8,5);ctx.fillStyle=a.kind==='delivery'?'#aa6929':'#477b9c';ctx.fillRect(-3,-1.5,6,3);ctx.fillStyle='#e7e8c8';ctx.fillRect(1,-1.5,1.5,3);}
  else if(a.kind==='bike'){ctx.fillStyle='#294448';ctx.fillRect(-3,-1,6,2);ctx.fillStyle='#c87845';ctx.fillRect(-1,-1.5,2,3);}
  else {ctx.fillStyle='#523e5d';ctx.fillRect(-1.5,-1.5,3,3);ctx.fillStyle='#e7c29f';ctx.fillRect(0,-1,1.5,2);}
  ctx.restore();
 }
}

