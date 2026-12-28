import {ROLES,directory,sourcesFor,draftActor} from './industry-directory.mjs';
export function initIndustryDirectory($,sectorSelector){
 const e=(tag,t)=>{const x=document.createElement(tag);if(t!=null)x.textContent=t;return x};
 const mkLink=(text,url)=>{const a=e('a',text+' ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
 for(const [id,name] of [['all','Todos los roles'],...Object.entries(ROLES)]){const o=e('option',name);o.value=id;$('industry-role-filter').append(o)}
 $('industry-role-filter').value='all';
 for(const [id,name] of Object.entries(ROLES)){const o=e('option',name);o.value=id;$('industry-proposal-role').append(o)}
 $('industry-proposal-role').value='supplier';
 function render(){
  const sector=sectorSelector.value;
  const rows=directory(sector,$('industry-role-filter').value,$('industry-actor-search').value);
  $('industry-actor-count').textContent=rows.length+' actores de referencia · fuentes corporativas públicas';
  $('industry-actors').replaceChildren();
  for(const a of rows){const card=e('article');card.className='industry-actor';card.append(e('b',a.name),e('small',ROLES[a.role]+' · '+a.region),e('p',a.description),mkLink('Fuente empresarial · consultada '+a.observed,a.source),e('small','Disponibilidad y vínculos comerciales: no verificados'));$('industry-actors').append(card)}
  $('industry-registers').replaceChildren();
  for(const s of sourcesFor(sector)){const card=e('article');card.className='industry-actor';card.append(mkLink(s.name,s.url),e('small',s.note));$('industry-registers').append(card)}
 }
 $('industry-role-filter').onchange=render;$('industry-actor-search').oninput=render;
 $('industry-proposal').onsubmit=event=>{event.preventDefault();const r=draftActor({name:$('industry-proposal-name').value,sector:sectorSelector.value,role:$('industry-proposal-role').value,region:$('industry-proposal-region').value,source:$('industry-proposal-source').value});
  $('industry-proposal-json').value=r.ok?JSON.stringify(r.proposal,null,2):'';$('industry-proposal-status').textContent=r.ok?'Borrador local listo. Copialo a una contribución del repositorio si lo deseás; no se envió ningún dato.':r.reason;
 };
 return {render};
}
