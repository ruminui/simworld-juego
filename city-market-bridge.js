/* El mapa 2D refleja únicamente una partida educativa guardada voluntariamente. */
'use strict';
(function(root){
 function mount(doc,hash,read){
  const box=doc.getElementById('guest-market'),summary=doc.getElementById('guest-market-summary'),link=doc.getElementById('guest-market-link');
  if(!box||!summary||!link)return false;
  box.hidden=true;
  try{
   const character=root.SimAvatar.decode(hash),v=read(character.negocio);
   if(!v)return false;
   summary.textContent=v.name+' · Semana '+v.week+'/12 · Stock '+v.stock+' · Reputación '+v.reputation+'/100'+(v.finished?' · Temporada finalizada':'');
   link.href=root.SimAvatar.route('game',character);
   box.hidden=false;return true;
  }catch{return false}
 }
 root.SimCityMarket=Object.freeze({mount});
 if(root.document){const read=key=>root.SimEconomy?.savedMarket(key); const refresh=()=>mount(document,location.hash,read);refresh();root.addEventListener?.('pageshow',refresh);}
})(globalThis);
