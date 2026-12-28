// A separate public cartographic layer. No estimated height is presented as real.
export function buildSiteLayer(d,road){
 if(d?.version!==1||d.license!=='ODbL-1.0'||JSON.stringify(d.bbox)!==JSON.stringify(road.bbox)||JSON.stringify(d.extent)!==JSON.stringify(road.extent)||!Array.isArray(d.features)||d.features.length>1000||!/^\d{4}-\d{2}-\d{2}T/.test(d.timestamp))throw Error('Capa urbana incompatible');
 const cell=400,cells=new Map(),[w,h]=d.extent;
 const items=d.features.map((r,id)=>{
  if(!Array.isArray(r)||r.length!==4)throw Error('Elemento urbano inválido');
  const [type,name,category,coords]=r;
  if(!['green','building'].includes(type)||typeof name!=='string'||name.length>100||typeof category!=='string'||category.length>50||!Array.isArray(coords)||coords.length<8||coords.length>4096||coords.length%2)throw Error('Geometría inválida');
  const points=[];let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(let i=0;i<coords.length;i+=2){const x=coords[i],y=coords[i+1];if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>w||y<0||y>h)throw Error('Coordenada inválida');points.push([x,y]);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
  if(coords[0]!==coords.at(-2)||coords[1]!==coords.at(-1))throw Error('Polígono abierto');
  let cross=0,cx=0,cy=0;for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],v=a[0]*b[1]-b[0]*a[1];cross+=v;cx+=(a[0]+b[0])*v;cy+=(a[1]+b[1])*v;}
  const area=Math.abs(cross)/2;if(area<4)throw Error('Polígono degenerado');
  const center=[cx/(3*cross),cy/(3*cross)];
  const item={id,type,name,category,points,area,center,bounds:[minX,minY,maxX,maxY]};
  for(let x=Math.floor(minX/cell);x<=Math.floor(maxX/cell);x++)for(let y=Math.floor(minY/cell);y<=Math.floor(maxY/cell);y++){const k=x+','+y;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(id);}
  return item;
 });
 function visible(l,t,r,b){const ids=new Set();for(let x=Math.max(0,Math.floor(l/cell));x<=Math.min(Math.ceil(w/cell),Math.floor(r/cell));x++)for(let y=Math.max(0,Math.floor(t/cell));y<=Math.min(Math.ceil(h/cell),Math.floor(b/cell));y++)for(const id of cells.get(x+','+y)||[])ids.add(id);
 return [...ids].map(id=>items[id]).filter(s=>s.bounds[2]>=l&&s.bounds[0]<=r&&s.bounds[3]>=t&&s.bounds[1]<=b);}
 function near(x,y,max=48){let best=null,dist=max;
  for(const item of visible(x-max,y-max,x+max,y+max)){if(!item.name)continue;let inside=false,nearest=Infinity;
   for(let i=1;i<item.points.length;i++){const a=item.points[i-1],b=item.points[i],dx=b[0]-a[0],dy=b[1]-a[1],len=dx*dx+dy*dy;if(len>0){const k=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/len));nearest=Math.min(nearest,Math.hypot(x-a[0]-k*dx,y-a[1]-k*dy));}if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;}
   const value=inside?0:nearest;if(value<dist){best=item;dist=value;}
  }return best;
 }
 return {data:d,items,visible,near};
}
