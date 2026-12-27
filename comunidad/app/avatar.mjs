// Original pixel art; no external assets or personal data.
import {PLACES} from './engine.mjs';
import {DEPOT,walkable} from './turn.mjs';
export const OPTIONS=Object.freeze({
 hair:Object.freeze(['castaño','negro','rubio','rojo']),
 skin:Object.freeze(['clara','miel','morena','oscura']),
 outfit:Object.freeze(['mar','menta','coral','violeta']),
 style:Object.freeze(['corto','largo','gorra'])
});
export const defaultAvatar=()=>({hair:'castaño',skin:'miel',outfit:'mar',style:'corto'});
export function cleanAvatar(raw){const a=defaultAvatar();for(const k of Object.keys(OPTIONS))if(OPTIONS[k].includes(raw?.[k]))a[k]=raw[k];return a;}
const palette={hair:['#75433a','#201d29','#dcb65a','#b84437'],skin:['#f5d3b5','#dfaa74','#a96c48','#704535'],outfit:['#367ba8','#429878','#ca5056','#8265a9']};
export function createExplorer(){return {mode:'explore',x:DEPOT.x,y:DEPOT.y,ticks:0,cooldown:0,paused:false,phase:'playing',direction:'down',walkFrame:0,log:'Movete con la cruceta. A para hablar o inspeccionar.'};}
export function stepExplorer(t,dx=0,dy=0){if(t.paused||!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)>1)return false;t.ticks++;if(t.cooldown)t.cooldown--;if(dx||dy)t.direction=dx<0?'left':dx>0?'right':dy<0?'up':'down';if(!t.cooldown&&(dx||dy)&&walkable(t.x+dx,t.y+dy)){t.x+=dx;t.y+=dy;t.cooldown=2;t.walkFrame=(t.walkFrame+1)%4;}return true;}
export const nearby=t=>PLACES.find(p=>p.x===t.x&&p.y===t.y)??null;
export function interactExplorer(t){if(!t||t.mode!=='explore'||t.paused)return false;const p=nearby(t);t.log=p?p.name+' · '+p.description:'Acercate a un lugar marcado y presioná A.';return true;}
// 12x17 sprite, four directions, independently colored clothing/hair/skin.
// Actual raster scaling is integer in CSS pixels; no 3D mesh is claimed.
export function paintAvatar(ctx,x,y,size,raw={},dir='down',frame=0,carrying=false){
 const a=cleanAvatar(raw),h=palette.hair[OPTIONS.hair.indexOf(a.hair)],s=palette.skin[OPTIONS.skin.indexOf(a.skin)],o=palette.outfit[OPTIONS.outfit.indexOf(a.outfit)],ink='#26313c',shoe='#253a4b';
 const left=Math.round(x-6*size),top=Math.round(y-16*size),r=(px,py,w,hh,c)=>{ctx.fillStyle=c;ctx.fillRect(left+px*size,top+py*size,w*size,hh*size);};
 r(2,15,8,2,'#26313c55');r(3,1,6,1,ink);r(2,2,8,6,ink);r(3,2,6,5,h);
 if(a.style==='largo'){r(2,5,2,6,h);r(8,5,2,6,h);}else if(a.style==='gorra'){r(2,1,8,3,o);r(dir==='left'?0:5,3,7,1,o);}
 if(dir!=='up'){r(3,4,6,4,s);if(dir==='left')r(3,5,1,1,ink);else if(dir==='right')r(8,5,1,1,ink);else{r(4,5,1,1,ink);r(7,5,1,1,ink);r(5,7,2,1,'#a75952');}}else r(3,4,6,4,h);if(a.style==='gorra'){r(3,4,1,2,h);r(8,4,1,2,h);}
 r(2,8,8,5,ink);r(3,8,6,5,o);r(1,9,2,4,s);r(9,9,2,4,s);r(3,13,6,2,'#455a71');const odd=frame%2===1;r(3,14,2,odd?1:2,shoe);r(7,14,2,odd?2:1,shoe);
 if(carrying){r(dir==='left'?0:8,9,4,4,'#af7a42');r(dir==='left'?0:8,9,4,1,'#edcf85');}
}
