import * as THREE from './vendor/three.module.js';
export function createWorld(){
 const C=globalThis.RetroCore,scene=new THREE.Scene();scene.background=new THREE.Color(0x243c39);
 const camera=new THREE.OrthographicCamera(-10.6,10.6,7.8,-7.8,.1,100);camera.position.set(8,19,17);camera.lookAt(0,0,0);

 const ambient=new THREE.HemisphereLight(0xffe6bd,0x415d69,2.6);scene.add(ambient);let light=new THREE.DirectionalLight(0xffe1ba,2);light.position.set(-6,12,8);scene.add(light);
 const shared=new THREE.BoxGeometry(1,1,1),materials=new Map();
 const material=c=>{if(!materials.has(c))materials.set(c,new THREE.MeshLambertMaterial({color:c}));return materials.get(c);};
 const ox=(C.W-1)/2,oz=(C.H-1)/2;
 function box(parent,x,y,z,w,h,d,c){const m=new THREE.Mesh(shared,material(c));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;}
 function groupAt(x,z){const g=new THREE.Group();g.position.set(x-ox,0,z-oz);scene.add(g);return g;}
 for(let y=0;y<C.H;y++)for(let x=0;x<C.W;x++){let path=y===4||y===6||x===1||x===7||x===13;box(scene,x-ox,-.13,y-oz,.98,.25,.98,path?((x+y)%2?0xb6af86:0xd3caa0):((x+y)%2?0x7ca76f:0x8db67c));if(x===0||y===0||x===C.W-1||y===C.H-1){box(scene,x-ox,.32,y-oz,.56,.84,.56,0x426e51);box(scene,x-ox,.83,y-oz,.78,.6,.78,0x709762);}}
 for(const [x,y,w,h] of C.BUILDINGS){let xx=x+(w-1)/2-ox,zz=y+(h-1)/2-oz;box(scene,xx,.68,zz,w-.12,1.36,h-.1,0xdec29a);box(scene,xx,1.48,zz,w+.06,.28,h+.08,0xb7766d);box(scene,xx,.49,zz+h/2-.04,.45,.98,.08,0x3e5b56);for(let v=0;v<w;v++)box(scene,x+v-ox,.8,zz+h/2-.03,.38,.4,.08,0x6a9da3);}
 const depot=groupAt(C.DEPOT.x,C.DEPOT.y);box(depot,0,.08,0,.92,.16,.92,0x75bed1);box(depot,0,.34,0,.7,.5,.7,0xdcc088);box(depot,0,.62,0,.13,.08,.7,0x8d7756);
 const stands=C.STALLS.map(s=>{let g=groupAt(s.x,s.y),base=box(g,0,.08,0,.94,.16,.94,0x758f6d);box(g,0,.48,0,.72,.8,.65,0xb7805b);box(g,0,.98,0,.92,.18,.85,0xffd696);for(let i=-1;i<=1;i++)box(g,.26*i,1.09,0,.12,.07,.85,0xd38363);let marker=box(g,0,1.55,0,.25,.48,.25,0xffe47b);marker.visible=false;return{g,marker,base};});
 const player=new THREE.Group();scene.add(player);box(player,0,.45,0,.47,.65,.34,0x527f9c);box(player,0,.94,0,.44,.43,.4,0xeab683);box(player,0,1.17,0,.54,.12,.45,0x374b55);box(player,-.11,.11,0,.17,.24,.28,0x394952);box(player,.11,.11,0,.17,.24,.28,0x394952);let crate=box(player,.39,.56,.07,.31,.34,.38,0xe7c37c);
 const cartMeshes=Array.from({length:2},()=>{let g=new THREE.Group();scene.add(g);box(g,0,.3,0,.8,.42,.55,0xb86f5f);box(g,0,.56,0,.6,.12,.4,0xf2aa91);return g;});
 const pathHighlight=box(scene,0,.045,0,.90,.08,.90,0xffd96f);pathHighlight.visible=false;
 function update(s){
  player.position.set(s.x-ox,0,s.y-oz);crate.visible=s.carry>0;
  stands.forEach((v,i)=>{v.marker.visible=s.order?.stall===i;v.base.material=material(v.marker.visible?0xffd96f:0x758f6d);});
  const active=s.order&&C.STALLS[s.order.stall];pathHighlight.visible=!!active;if(active)pathHighlight.position.set(active.x-ox,.045,active.y-oz);
  const carts=s.phase==="playing"?C.carts(s):[];cartMeshes.forEach((g,i)=>{g.visible=!!carts[i];if(carts[i])g.position.set(carts[i].x-ox,0,carts[i].y-oz);});
 }
 function dispose(){shared.dispose();for(const m of materials.values())m.dispose();}
 return {scene,camera,player,stands,cartMeshes,update,dispose};
}
export function createView(canvas,onLost){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:"low-power"});
 renderer.setPixelRatio(Math.min(1.5,window.devicePixelRatio||1));renderer.outputColorSpace=THREE.SRGBColorSpace;
 const world=createWorld(),camera=world.camera;let disposed=false,lastWidth=0,lastHeight=0;
 function update(state){if(disposed)return;const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);if(w!==lastWidth||h!==lastHeight){lastWidth=w;lastHeight=h;renderer.setSize(w,h,false);const ratio=w/h;camera.left=-7.8*ratio;camera.right=7.8*ratio;camera.top=7.8;camera.bottom=-7.8;camera.updateProjectionMatrix();}
  world.update(state);renderer.render(world.scene,camera);
 }
 function lost(e){e.preventDefault();onLost();}
 canvas.addEventListener("webglcontextlost",lost);
 function dispose(){if(disposed)return;disposed=true;canvas.removeEventListener("webglcontextlost",lost);world.dispose();renderer.dispose();}
 return {update,dispose};
}

// Deterministic CPU projection of the same Three scene for devices without
// WebGL. No second game state, no remote rendering or network.
export function createSoftwareView(canvas){
 const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas 2D unavailable");
 const world=createWorld(),scene=world.scene,camera=world.camera;
 const verts=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]];
 const faces=[[4,5,6,7],[1,0,3,2],[3,7,6,2],[0,1,5,4],[0,4,7,3],[5,1,2,6]];
 const light=new THREE.Vector3(-.35,.85,.4).normalize();let disposed=false;
 function update(state){
  if(disposed)return;
  // A bounded surface keeps the fallback lightweight on phones.
  const w=Math.min(840,Math.max(240,canvas.clientWidth||420)),h=Math.round(w*11/15);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  camera.left=-7.8*w/h;camera.right=7.8*w/h;camera.top=7.8;camera.bottom=-7.8;camera.updateProjectionMatrix();
  world.update(state);scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  const polygons=[];
  scene.traverseVisible(m=>{
   if(!m.isMesh)return;
   const v=verts.map(a=>new THREE.Vector3(...a).applyMatrix4(m.matrixWorld)),color=m.material.color;
   for(const face of faces){
    const p=face.map(i=>v[i]),normal=new THREE.Vector3().subVectors(p[1],p[0]).cross(new THREE.Vector3().subVectors(p[2],p[0])).normalize();
    const center=p.reduce((a,b)=>a.add(b),new THREE.Vector3()).multiplyScalar(.25);
    if(normal.dot(camera.position.clone().sub(center))<0)continue;
    const shade=.66+.34*Math.max(0,normal.dot(light)),pp=p.map(q=>q.clone().project(camera));
    polygons.push({p:pp,z:pp.reduce((sum,q)=>sum+q.z,0)/4,c:color.clone().multiplyScalar(shade).getStyle()});
   }
  });
  polygons.sort((a,b)=>b.z-a.z);ctx.fillStyle="#243c39";ctx.fillRect(0,0,w,h);
  for(const f of polygons){ctx.beginPath();f.p.forEach((v,i)=>{const x=(v.x+1)*w/2,y=(1-v.y)*h/2;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.fillStyle=f.c;ctx.fill();ctx.strokeStyle="#253c3980";ctx.lineWidth=.5;ctx.stroke();}
 }
 return {update,dispose(){if(!disposed){disposed=true;world.dispose();}}};
}
