// Only game points. Route checkpoints are generated on the existing ODbL road graph.
const STEPS=3,MIN=160,MAX=420,RADIUS=28;
export const MISSION_LIMITS=Object.freeze({steps:STEPS,minMeters:MIN,maxMeters:MAX,radiusMeters:RADIUS,pointsPerStop:10});
class Heap{
 constructor(){this.a=[]}
 push(item){const a=this.a;let i=a.length;a.push(item);while(i){const p=(i-1)>>1;if(a[p][0]<=item[0])break;a[i]=a[p];i=p}a[i]=item}
 pop(){const a=this.a;if(!a.length)return null;const first=a[0],v=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let k=i*2+1;if(k+1<a.length&&a[k+1][0]<a[k][0])k++;if(a[k][0]>=v[0])break;a[i]=a[k];i=k}a[i]=v}return first}
}
// Bounded Dijkstra; no crossing water, disconnected road segments or fictional streets.
export function localPaths(g,origin,limit=MAX){
 if(!Number.isInteger(origin)||origin<0||origin>=g.adj.length||!Number.isFinite(limit)||limit<0||limit>2000)throw Error('Ruta inválida');
 const dist=new Map([[origin,0]]),parent=new Map(),heap=new Heap();heap.push([0,origin]);
 for(let item; (item=heap.pop());){const [cost,node]=item;if(cost!==dist.get(node))continue;for(const e of g.adj[node]){const d=cost+g.segments[e.id].len;if(d>limit||d>=(dist.get(e.to)??Infinity))continue;dist.set(e.to,d);parent.set(e.to,{node,edge:e.id});heap.push([d,e.to]);}}
 return {dist,parent};
}
function routeTo(paths,origin,target){const route=[target];let n=target;while(n!==origin){const p=paths.parent.get(n);if(!p)throw Error('Ruta desconectada');n=p.node;route.push(n)}return route.reverse()}
export function planMission(g,origin,visited=[]){
 const paths=localPaths(g,origin),seen=new Set([origin,...visited]);
 const candidates=[...paths.dist].filter(([n,d])=>!seen.has(n)&&d>=MIN&&d<=MAX&&g.adj[n].length>=1).sort((a,b)=>Math.abs(a[1]-280)-Math.abs(b[1]-280)||a[0]-b[0]);
 // A small isolated component may lack a 160 m route; preserve free exploration.
 const pick=candidates[0];if(!pick)return null;
 const [node,meters]=pick,route=routeTo(paths,origin,node),last=paths.parent.get(node),street=g.data.names[g.segments[last.edge].name]||'calle sin nombre registrado';
 return {node,meters:Math.round(meters),street,route};
}
export function startMission(g,t){
 if(t.paused||t.phase!=='playing'||t.mission?.target||t.mission?.status==='complete')return false;
 const origin=t.next===null?t.node:(t.offset<g.segments[t.edge].len/2?t.node:t.next);
 const target=planMission(g,origin);if(!target){t.log='No encontramos un circuito corto desde este punto. Podés seguir explorando.';return false;}
 t.mission={status:'active',target,visited:[origin],served:0,score:0,meters:0};t.log='Reparto simulado: seguí la línea dorada y pulsá A al llegar al punto.';return true;
}
export function missionDistance(g,t){const target=t.mission?.target;if(!target)return null;const p=g.point(target.node);return Math.round(Math.hypot(t.x-p[0],t.y-p[1]));}
export function actionMission(g,t){
 const m=t.mission;if(t.paused||t.phase!=='playing'||m?.status!=='active'||!m.target)return false;
 // Euclidean proximity alone is insufficient (e.g. opposite side of a divided road).
 const atNode=t.next===null?t.node:null;
 const onTargetEdge=t.next!==null&&[t.node,t.next].includes(m.target.node)&&missionDistance(g,t)<=RADIUS;
 if(atNode!==m.target.node&&!onTargetEdge)return false;
 m.visited.push(m.target.node);m.served++;m.score=m.served*10;m.meters+=m.target.meters;const origin=m.target.node;
 if(m.served>=STEPS){m.status='complete';m.target=null;t.log='¡Circuito completo! '+m.score+' puntos ficticios · '+m.meters+' m de recorrido planificado.';return true;}
 m.target=planMission(g,origin,m.visited);if(!m.target){m.status='ended';t.log='Circuito terminado: '+m.score+' puntos ficticios. No hay otro tramo corto disponible.';}else t.log='¡Entrega '+m.served+'/'+STEPS+'! Seguí la ruta amarilla al próximo punto.';return true;
}

export function missionHint(g,t){
 const target=t.mission?.target;if(!target)return '';
 if((t.next===null&&t.node===target.node)||(t.next!==null&&[t.node,t.next].includes(target.node)&&missionDistance(g,t)<=RADIUS))return 'A · entregar';
 // When on the highlighted route, point toward the next waypoint; off-route point back toward the nearest route node.
 const r=target.route;let n;
 const ix=r.indexOf(t.node),jx=t.next===null?-1:r.indexOf(t.next);
 if(t.next!==null&&jx>=0&&(ix<0||jx>=ix))n=t.next;
 else if(t.next!==null&&ix>=0)n=t.node;
 else if(ix>=0&&ix<r.length-1)n=r[ix+1];
 else {n=r.reduce((best,v)=>{const a=g.point(best),b=g.point(v);return Math.hypot(t.x-b[0],t.y-b[1])<Math.hypot(t.x-a[0],t.y-a[1])?v:best},r[0]);}
 const p=g.point(n),dx=p[0]-t.x,dy=p[1]-t.y;
 return Math.abs(dx)>=Math.abs(dy)?(dx>=0?'→ derecha':'← izquierda'):(dy>=0?'↓ abajo':'↑ arriba');
}
