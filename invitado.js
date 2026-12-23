
'use strict';
const categories={all:'Todo',sale:'Venta',trade:'Trueque',donation:'Donación',service:'Servicio',favorites:'Favoritos'};
const icons={sale:'◇',trade:'⇄',donation:'♡',service:'✦'};
const seed=[
{id:1,type:'sale',title:'Bicicleta de ejemplo',zone:'Barrio A',detail:'Artículo simulado disponible para explorar la interfaz.',price:'150 créditos',x:22,y:23},
{id:2,type:'trade',title:'Intercambio de libros',zone:'Barrio B',detail:'Intercambio ficticio; no se contacta a ninguna persona.',price:'Trueque',x:52,y:24},
{id:3,type:'donation',title:'Material escolar',zone:'Barrio C',detail:'Ejemplo ilustrativo de donación.',price:'Gratis',x:22,y:70},
{id:4,type:'service',title:'Reparación de bicicletas',zone:'Barrio D',detail:'Servicio ficticio para probar la categoría.',price:'Consultar',x:57,y:65}];
const templates=[
{type:'sale',title:'Mesa de ejemplo',zone:'Barrio E',detail:'Publicación ficticia creada en esta sesión.',price:'40 créditos',x:38,y:41},
{type:'trade',title:'Planta de ejemplo',zone:'Barrio E',detail:'Trueque ficticio creado en esta sesión.',price:'Trueque',x:42,y:76},
{type:'donation',title:'Cuadernos de ejemplo',zone:'Barrio E',detail:'Donación ficticia creada en esta sesión.',price:'Gratis',x:33,y:54},
{type:'service',title:'Taller de ejemplo',zone:'Barrio E',detail:'Servicio ficticio creado en esta sesión.',price:'Consultar',x:65,y:45}];
function initial(){return {items:seed.map(i=>({...i})),filter:'all',selected:1,stars:new Set(),requests:new Set(),events:[],next:5,explored:false};}
function visible(s){return s.items.filter(i=>s.filter==='all'||(s.filter==='favorites'?s.stars.has(i.id):i.type===s.filter));}
function changeFilter(s,type){if(!Object.hasOwn(categories,type))return; s.filter=type;if(type!=='all')s.explored=true;let xs=visible(s);if(!xs.some(i=>i.id===s.selected))s.selected=xs[0]?.id??null;}
function selected(s){return visible(s).find(i=>i.id===s.selected)??null;}
function select(s,id){if(visible(s).some(i=>i.id===id)){s.selected=id;s.explored=true;}}
function mark(s,id){let i=s.items.find(x=>x.id===id);if(!i)return;const index=visible(s).findIndex(x=>x.id===id);if(s.stars.has(id)){s.stars.delete(id);s.events.unshift('Favorito quitado: '+i.title);}else{s.stars.add(id);s.events.unshift('Favorito guardado: '+i.title);}if(s.filter==='favorites'&&!visible(s).some(x=>x.id===s.selected)){const remaining=visible(s);s.selected=remaining[Math.max(0,Math.min(index,remaining.length-1))]?.id??null;}}
function requestDemo(s,id){let i=s.items.find(x=>x.id===id);if(!i||s.requests.has(id))return false;s.requests.add(id);s.events.unshift('Solicitud simulada: '+i.title);return true;}
function createDemo(s,idx){if(!Number.isInteger(idx)||idx<0||idx>=templates.length||s.items.length>=12)return null;const slots=[[38,41],[42,76],[33,54],[65,45],[13,45],[64,84],[35,12],[67,12]];const [x,y]=slots[s.next-5];let item={...templates[idx],x,y,id:s.next++};s.items.push(item);s.filter='all';s.selected=item.id;s.events.unshift('Publicación ficticia creada: '+item.title);return item;}
function tourStatus(s){return [s.explored,s.requests.size>0,s.items.length>seed.length];}
function boot(){
 let state=initial(); const el=id=>document.getElementById(id);
 const character=SimAvatar.decode(location.hash);SimAvatar.mount(document,character,'city-character');el('city-studio').href=SimAvatar.route('studio',character);el('city-game').href=SimAvatar.route('game',character);
 const node=(tag,cls,text)=>{let n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const button=(cls,label,cb)=>{let b=node('button',cls,label);b.type='button';b.addEventListener('click',cb);return b;};
 templates.forEach((t,i)=>{const o=node('option','',categories[t.type]+' · '+t.title);o.value=String(i);el('template').append(o);});
 function draw(focusOverride=null){const key=focusOverride??document.activeElement?.dataset?.focusKey;let xs=visible(state),item=selected(state);el('filters').replaceChildren(); el('pins').replaceChildren();el('list').replaceChildren();el('detail').replaceChildren();el('activity').replaceChildren();
 Object.entries(categories).forEach(([k,label])=>{let b=button('chip'+(state.filter===k?' active':''),label,()=>{changeFilter(state,k);draw();});b.setAttribute('aria-pressed',String(state.filter===k));b.dataset.focusKey='filter-'+k;el('filters').append(b);});
 xs.forEach(i=>{let p=button('pin'+(state.selected===i.id?' active':''),icons[i.type],()=>{select(state,i.id);draw();});p.style.left=i.x+'%';p.style.top=i.y+'%';p.setAttribute('aria-label',i.title);p.setAttribute('aria-pressed',String(state.selected===i.id));p.dataset.focusKey='pin-'+i.id;el('pins').append(p);
 let b=button('listing'+(i.id===state.selected?' active':''),'',()=>{select(state,i.id);draw();});let text=node('div');text.append(node('strong','',i.title),node('small','',categories[i.type]+' · '+i.zone));const art=node('span','icon icon-'+i.type,icons[i.type]);art.setAttribute('aria-hidden','true');b.append(art,text,node('span','',i.price));b.setAttribute('aria-pressed',String(i.id===state.selected));b.dataset.focusKey='listing-'+i.id;el('list').append(b);});
 el('count').textContent=xs.length+(xs.length===1?' resultado ficticio':' resultados ficticios');
 if(item){let d=el('detail');d.append(node('div','eyebrow',categories[item.type]+' · Ficticio'),node('h3','',item.title),node('p','',item.detail));let row=node('div','row');let fav=button('btn',state.stars.has(item.id)?'♥ Favorito':'♡ Favorito',()=>{const before=state.selected;mark(state,item.id);draw(state.selected!==before?(state.selected===null?'restore':'listing-'+state.selected):null);});fav.setAttribute('aria-label','Favorito: '+item.title);fav.setAttribute('aria-pressed',String(state.stars.has(item.id)));let req=button('btn primary',state.requests.has(item.id)?'Solicitud simulada':'Simular solicitud',()=>{if(requestDemo(state,item.id))draw();});req.setAttribute('aria-disabled',String(state.requests.has(item.id)));fav.dataset.focusKey='favorite';req.dataset.focusKey='request';row.append(fav,req);d.append(row);}
 else {let d=el('detail');d.append(node('h3','',state.filter==='favorites'?'Todavía no hay favoritos':'Sin publicaciones'),node('p','',state.filter==='favorites'?'Marcá los que te interesan desde el mapa o la lista de oportunidades.':'Probá elegir otra categoría.'));let restore=button('btn','Ver todas las oportunidades',()=>{changeFilter(state,'all');draw();el('filters').querySelector('[data-focus-key="filter-all"]')?.focus({preventScroll:true});});restore.dataset.focusKey='restore';d.append(restore);}
 if(state.events.length){let ul=node('ul');state.events.slice(0,5).forEach(e=>ul.append(node('li','',e)));el('activity').append(ul);}else el('activity').textContent='Todavía no hay acciones de ejemplo.';
 el('create').disabled=state.items.length>=12;
 const done=tourStatus(state), labels=['Explorar el mapa','Simular una solicitud','Crear una publicación'];
 el('tour-steps').replaceChildren(...labels.map((label,i)=>{let n=node('div','tour-step'+(done[i]?' done':''));n.setAttribute('role','listitem');n.append(node('strong','',done[i]?'✓ Completado':'0'+(i+1)),node('span','',label));return n;}));
 el('tour-progress').textContent=done.every(Boolean)?'Recorrido completo. ¡Ya conocés las funciones básicas!':done.filter(Boolean).length+' de 3 pasos completados.';
 el('metrics').replaceChildren(...[[state.items.length-seed.length,'Creadas'],[state.stars.size,'Favoritos'],[state.requests.size,'Solicitudes']].map(([v,label])=>{let n=node('div','metric');n.append(node('strong','',String(v)),node('span','tiny',label));return n;}));
 if(key){let target=Array.from(document.querySelectorAll('[data-focus-key]')).find(n=>n.dataset.focusKey===key&&!n.disabled);if(!target&&key==='request')target=Array.from(document.querySelectorAll('[data-focus-key]')).find(n=>n.dataset.focusKey==='listing-'+state.selected);if(!target&&key==='favorite')target=Array.from(document.querySelectorAll('[data-focus-key]')).find(n=>n.dataset.focusKey==='restore');target?.focus(focusOverride?undefined:{preventScroll:true});}
 }
 el('create').addEventListener('click',()=>{createDemo(state,Number(el('template').value));draw();if(el('create').disabled)el('reset').focus({preventScroll:true});});el('reset').addEventListener('click',()=>{state=initial();draw();});draw();
}
boot();
