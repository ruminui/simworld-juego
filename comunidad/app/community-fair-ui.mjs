import {FAIRS,stands,fairDraft} from './community-fair.mjs';
export function initCommunityFair($){
 const el=(t,s)=>{const n=document.createElement(t);if(s!=null)n.textContent=s;return n};
 const select=$('fair-select'),filter=$('fair-search');for(const [id,f] of Object.entries(FAIRS)){const o=el('option',f.label);o.value=id;select.append(o)}select.value='local';
 function render(){
 const f=FAIRS[select.value];$('fair-region').textContent=f.region+' · stands ficticios de demostración';
 $('fair-stands').replaceChildren();
 for(const s of stands(select.value,filter.value)){const box=el('article');box.className='industry-actor';box.append(el('b',s.name),el('small',s.kind),el('p',s.offer));$('fair-stands').append(box)}
 if(!$('fair-stands').children.length)$('fair-stands').append(el('p','No hay stands de muestra con ese filtro.'));
 }
 select.onchange=()=>{filter.value='';render();$('fair-output').value='';$('fair-status').textContent=''};filter.oninput=render;
 $('fair-form').onsubmit=e=>{e.preventDefault();const r=fairDraft({fair:select.value,name:$('fair-name').value,kind:$('fair-kind').value,idea:$('fair-idea').value});$('fair-output').value=r.ok?JSON.stringify(r.draft,null,2):'';$('fair-status').textContent=r.ok?'Aporte preparado localmente, pendiente de revisión. No se envió ni creó ningún stand público.':r.reason};
 render();return {render};
}
