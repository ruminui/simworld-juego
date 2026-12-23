'use strict';
(function(root){
 const PORTRAITS=Object.freeze({a:'Ámbar',c:'Cian',d:'Violeta',e:'Aqua'});
 const STYLES=Object.freeze({gold:{name:'Dorado claro',color:'#e7bc79'},tide:{name:'Turquesa',color:'#80d9be'},violet:{name:'Violeta',color:'#c5a3ed'},silver:{name:'Plata',color:'#d4e0e0'}});
 const ROLES=Object.freeze({explore:'Explorador',trade:'Comerciante',create:'Creativo',community:'Comunidad'});
 const BUSINESSES=Object.freeze({market:'Mercado local',cafe:'Café de la costa',tech:'Tienda tecnológica'});
 const choose=(o,k,d)=>typeof k==='string'&&Object.hasOwn(o,k)?k:d;
 const normalize=(x={})=>({avatar:choose(PORTRAITS,x?.avatar,'a'),estilo:choose(STYLES,x?.estilo,'gold'),rol:choose(ROLES,x?.rol,'explore'),negocio:choose(BUSINESSES,x?.negocio,'market')});
 function decode(hash){if(typeof hash!=='string'||hash.length>512)return normalize();const q=new URLSearchParams(hash.replace(/^#/,''));return normalize({avatar:q.get('avatar'),estilo:q.get('estilo'),rol:q.get('rol'),negocio:q.get('negocio')});}
 function encode(x){const p=normalize(x);return '#'+new URLSearchParams(p).toString();}
 function route(view,choice){const targets={studio:'/avatar.html',city:'/invitado.html',game:'/simulador.html'};if(!Object.hasOwn(targets,view))throw new Error('invalid-route');return targets[view]+encode(choice);}
 function describe(choice){const p=normalize(choice);return {name:PORTRAITS[p.avatar],role:ROLES[p.rol],style:STYLES[p.estilo].name,color:STYLES[p.estilo].color,image:'/avatars/'+p.avatar+'.webp',business:BUSINESSES[p.negocio]};}
 function mount(doc,choice,prefix){const d=describe(choice);const img=doc.getElementById(prefix+'-image'),name=doc.getElementById(prefix+'-name'),detail=doc.getElementById(prefix+'-detail');if(img){img.src=d.image;img.alt='Retrato de '+d.name;img.style.borderColor=d.color;}if(name)name.textContent=d.name+' · '+d.role;if(detail)detail.textContent=d.style+' · personaje de demostración';return d;}
 const api=Object.freeze({PORTRAITS,STYLES,ROLES,BUSINESSES,normalize,decode,encode,route,describe,mount});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.SimAvatar=api;
})(globalThis);
