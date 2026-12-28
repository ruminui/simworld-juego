import {FAIRS,stands,fairDraft} from './community-fair.mjs';
import {SOCIAL_ACTIONS,socialStatus,socialQuote,districtAction,districtProgress} from './engine.mjs';
import {DISTRICTS,DEFAULT_DISTRICT,validDistrict} from './districts.mjs';
export function initCommunityFair($,{getState,apply,openBusiness,openCity}){
 const el=(t,s)=>{const n=document.createElement(t);if(s!=null)n.textContent=s;return n};
 const districtSelect=$('social-district');for(const [id,d] of Object.entries(DISTRICTS)){const o=el('option',d.name);o.value=id;districtSelect.append(o);}districtSelect.value=DEFAULT_DISTRICT;
 districtSelect.onchange=()=>{$('social-feedback').textContent='';renderSocial();};
 $('social-map').onclick=()=>{if(validDistrict(districtSelect.value))return openCity(DISTRICTS[districtSelect.value].name);};
 const signed=n=>(n>0?'+':'')+n;
 const impact=a=>'Capital '+signed(a.cash)+' · inventario '+signed(a.stock)+' · reputación hasta '+signed(a.rep);
 function renderSocial(){
  const s=getState(),status=socialStatus(s),container=$('social-actions');container.replaceChildren();
  const district=validDistrict(districtSelect.value)?districtSelect.value:DEFAULT_DISTRICT,d=DISTRICTS[district],progress=districtProgress(s,district);
  $('social-local-profile').textContent=d.resource+' · '+d.activity+' · Necesidad simulada: '+d.need;
  $('social-local-goal').textContent='Objetivo de barrio: '+d.goal+' · '+(progress.goal?'logrado':'pendiente')+' · '+progress.count+' decisiones.';

  $('social-score').textContent=status.done+'/3 acciones distintas · Capital $'+s.cash+' · Inventario '+s.stock+' · Reputación '+s.reputation;
  $('social-goal').textContent=!status.valid?'Historial inválido: módulo bloqueado.':status.complete?'¡Objetivo alcanzado! Tres acciones y capital ≥ $500.':s.week>8?'Fin de temporada: objetivo pendiente.':status.used?'Elegiste esta semana. Avanzá en Mi negocio.':'Meta: realizá las tres acciones en semanas distintas y conservá $500.';
  for(const id of Object.keys(SOCIAL_ACTIONS)){const a=districtAction(id,district);
   const card=el('article');card.className='social-card';const q=socialQuote(s,id,district);
   const result=q.ok?'Consecuencia: capital '+signed(q.deltaCash)+' · inventario '+signed(q.deltaStock)+' · reputación '+signed(q.deltaRep):q.reason;
   const b=el('button','Elegir '+a.label);b.type='button';b.className='primary wide';b.dataset.social=id;b.disabled=!q.ok;
   b.onclick=()=>{const current=getState(),fresh=socialQuote(current,id,district);if(!fresh.ok){$('social-feedback').textContent=fresh.reason;renderSocial();return;}
      const changed=apply(id,district);$('social-feedback').textContent=changed?'Aplicado: capital '+signed(fresh.deltaCash)+' · inventario '+signed(fresh.deltaStock)+' · reputación '+signed(fresh.deltaRep):'No se aplicó ningún cambio.';renderSocial();};
   card.append(el('b',a.label),el('p',a.detail),el('small',impact(a)),el('p',result),b);container.append(card);
  }
  const log=$('social-history');log.replaceChildren();
  for(const entry of status.entries){const a=districtAction(entry.action,entry.district??DEFAULT_DISTRICT);log.append(el('li','Semana '+entry.week+' · '+(entry.district?DISTRICTS[entry.district].name:'Sin barrio (historial anterior)')+' · '+a.label+' · capital '+signed(a.cash)+' · inventario '+signed(a.stock)+' · reputación '+signed(entry.rep)));}
 }
 $('social-business').onclick=openBusiness;
 const select=$('fair-select'),filter=$('fair-search');for(const [id,f] of Object.entries(FAIRS)){const o=el('option',f.label);o.value=id;select.append(o)}select.value='local';
 function render(){
 const f=FAIRS[select.value];$('fair-region').textContent=f.region+' · stands ficticios de demostración';
 $('fair-stands').replaceChildren();
 for(const s of stands(select.value,filter.value)){const box=el('article');box.className='industry-actor';box.append(el('b',s.name),el('small',s.kind),el('p',s.offer));$('fair-stands').append(box)}
 if(!$('fair-stands').children.length)$('fair-stands').append(el('p','No hay stands de muestra con ese filtro.'));
 }
 select.onchange=()=>{filter.value='';render();$('fair-output').value='';$('fair-status').textContent=''};filter.oninput=render;
 $('fair-form').onsubmit=e=>{e.preventDefault();const r=fairDraft({fair:select.value,name:$('fair-name').value,kind:$('fair-kind').value,idea:$('fair-idea').value});$('fair-output').value=r.ok?JSON.stringify(r.draft,null,2):'';$('fair-status').textContent=r.ok?'Aporte preparado localmente, pendiente de revisión. No se envió ni creó ningún stand público.':r.reason};
 render();renderSocial();return {render(){render();renderSocial();}};
}
