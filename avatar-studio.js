'use strict';
(()=>{
const A=globalThis.SimAvatar,$=id=>document.getElementById(id),KEY='simworld.demo.character.v1';
let character=A.decode(location.hash);
if(!location.hash){try{const raw=localStorage.getItem(KEY);if(raw&&raw.length<512)character=A.normalize(JSON.parse(raw));}catch{}}
function render(){
 const d=A.mount(document,character,'studio');
 $('studio-preview').style.setProperty('--ring',d.color);
 $('studio-business').textContent=d.business;
 for(const b of document.querySelectorAll('[data-avatar]'))b.setAttribute('aria-pressed',String(b.dataset.avatar===character.avatar));
 for(const b of document.querySelectorAll('[data-estilo]'))b.setAttribute('aria-pressed',String(b.dataset.estilo===character.estilo));
 for(const b of document.querySelectorAll('[data-rol]'))b.setAttribute('aria-pressed',String(b.dataset.rol===character.rol));
 $('business').value=character.negocio;
 $('play').href=A.route('game',character);$('city').href=A.route('city',character);
}
function update(values){character=A.normalize({...character,...values});$('save-status').textContent='Seleccionaste una apariencia. Podés llevarla a la ciudad o al juego.';render();}
for(const b of document.querySelectorAll('[data-avatar]'))b.addEventListener('click',()=>update({avatar:b.dataset.avatar}));
for(const b of document.querySelectorAll('[data-estilo]'))b.addEventListener('click',()=>update({estilo:b.dataset.estilo}));
for(const b of document.querySelectorAll('[data-rol]'))b.addEventListener('click',()=>update({rol:b.dataset.rol}));
$('business').addEventListener('change',e=>update({negocio:e.target.value}));
$('remember').addEventListener('click',()=>{try{localStorage.setItem(KEY,JSON.stringify(A.normalize(character)));$('save-status').textContent='Preferencia de demostración guardada en este navegador. No se vinculó a una cuenta.';}catch{$('save-status').textContent='El navegador no permitió recordar la elección. Podés seguir usando los enlaces.';}});
$('reset').addEventListener('click',()=>{let forgotten=true;try{localStorage.removeItem(KEY);}catch{forgotten=false;}character=A.normalize();$('save-status').textContent=forgotten?'Personaje restablecido. La preferencia de este navegador fue eliminada.':'Personaje restablecido; el navegador no confirmó que se eliminó la preferencia.';render();});
render();
})();
