/* Vista espacial procedural; utiliza Three.js local ya presente en SIMWORLD. */
import * as THREE from './vendor/three.module.js';
export function createDistrictScene(canvas,onLoss){
 let renderer=null,disposed=false,scene=null,observer=null;
 const geometries=new Set(),materials=new Set();
 const onContextLost=e=>{e.preventDefault();onLoss?.();};
 const dispose=()=>{if(disposed)return;disposed=true;observer?.disconnect();canvas.removeEventListener('webglcontextlost',onContextLost);for(const x of geometries)x.dispose();for(const x of materials)x.dispose();renderer?.dispose();};
 try{
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(1.75,globalThis.devicePixelRatio||1));scene=new THREE.Scene();scene.background=new THREE.Color(0x0d2124);
  const camera=new THREE.PerspectiveCamera(42,1,.1,100);camera.position.set(16,14,19);camera.lookAt(0,1,0);
  scene.add(new THREE.HemisphereLight(0xe6f7f4,0x18221d,2.5));const sun=new THREE.DirectionalLight(0xffe1af,2.4);sun.position.set(-10,18,9);scene.add(sun);
  const material=(color)=>{const m=new THREE.MeshStandardMaterial({color,roughness:.85});materials.add(m);return m;};
  const M={ground:material(0x244240),road:material(0x182e30),walk:material(0x5d6a58),glass:material(0x8bc6bb),shop:material(0xe8c687),roof:material(0x327b71),dark:material(0x172f30),crate:material(0xbd9364),served:material(0x90dec9),waiting:material(0xf0ba83),tree:material(0x3a7862),white:material(0xdcd7bf)};
  function box(x,y,z,w,h,d,m){const geo=new THREE.BoxGeometry(w,h,d);geometries.add(geo);const item=new THREE.Mesh(geo,m);item.position.set(x,y,z);scene.add(item);return item;}
  box(0,-.2,0,24,.4,18,M.ground);box(0,.03,3,24,.06,4,M.road);box(0,.09,.2,24,.12,1.4,M.walk);
  for(let i=-10;i<=10;i+=2)box(i,.07,3,.8,.03,.08,M.white);
  function building(x,z,w,h,d,col){box(x,h/2,z,w,h,d,col);box(x,h+.12,z,w+.25,.24,d+.25,M.dark);for(let i=0;i<Math.floor(w);i++)box(x-w/2+.5+i,Math.min(1.7,h*.72),z+d/2+.025,.58,.8,.05,M.glass); }
  building(-6,-3,4,3.4,3,M.walk);building(6,-3,4,4.3,3,M.walk);
  building(-1,-3,4.8,2.6,4,M.shop);box(-1,2.18,-.88,5.25,.2,.72,M.roof);box(-1,.9,-.94,.8,1.6,.1,M.dark);
  for(let z of [-6,6])for(let x of [-11,10]){box(x,.5,z,.2,1,.2,M.crate);box(x,1.32,z,.95,1.05,.95,M.tree)}
  const crates=Array.from({length:10},(_,i)=>box(-3.3+(i%5)*.58,.34+Math.floor(i/5)*.52,-.45,.49,.48,.49,M.crate));
  const agents=Array.from({length:12},(_,i)=>{let x=-4+(i%6)*1.2,z=1.45+Math.floor(i/6)*1.25;const body=box(x,.42,z,.32,.75,.32,M.served);const head=box(x,.94,z,.27,.27,.27,M.white);return {body,head};});
  function draw(){if(disposed)return;const w=Math.max(1,canvas.clientWidth||640),h=Math.max(1,canvas.clientHeight||360);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera);}
  if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(()=>{try{draw()}catch{onLoss?.()}});observer.observe(canvas);}
  canvas.addEventListener('webglcontextlost',onContextLost);
  return {update(v,marks){if(disposed)return;const count=Math.ceil(v.stock/20);crates.forEach((x,i)=>x.visible=i<count);M.shop.color.setHex(v.finished?0x697674:v.key==='tech'?0x8ad8cb:v.key==='cafe'?0xe1a677:0xe8c687);M.roof.color.setHex(v.promoted?0xe7b563:0x327b71);agents.forEach((p,i)=>{p.body.visible=p.head.visible=!v.finished&&i<marks.length;p.body.material=marks[i]==='waiting'?M.waiting:M.served;});draw();},dispose};
 }catch(error){dispose();throw error;}
}
