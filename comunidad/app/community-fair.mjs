// A self-contained community prototype, not real commerce, live company twins or backend.
export const FAIRS=Object.freeze({
 local:{label:'Feria de innovación local',region:'Mar del Plata',stands:[{id:'local-dev',name:'Laboratorio de juegos',kind:'Tecnología',offer:'Exhibición de prototipos jugables'},{id:'local-design',name:'Taller de diseño',kind:'Diseño',offer:'Muestra de interfaces y arte'}]},
 maritime:{label:'Encuentro de economía del mar',region:'Costa atlántica',stands:[{id:'mar-tech',name:'Tecnología portuaria',kind:'Tecnología',offer:'Maqueta de procesos y sostenibilidad'},{id:'mar-food',name:'Productos del mar',kind:'Producción',offer:'Catálogo ficticio de muestra'}]},
 industry:{label:'Ronda de cadenas productivas',region:'Argentina',stands:[{id:'ind-provision',name:'Proveedores de práctica',kind:'Industria',offer:'Catálogo ficticio de insumos'},{id:'ind-logistics',name:'Servicios de logística',kind:'Servicios',offer:'Simulación de servicios y capacidad'}]}
});
export function stands(fair,search=''){
 if(!Object.hasOwn(FAIRS,fair))return [];
 const q=String(search).trim().slice(0,80).toLocaleLowerCase('es');
 return FAIRS[fair].stands.filter(s=>[s.name,s.kind,s.offer].join(' ').toLocaleLowerCase('es').includes(q));
}
export function fairDraft({fair,name,kind,idea}={}){
 const text=(s,min,max)=>typeof s==='string'&&s.trim().length>=min&&s.trim().length<=max&&!/[\x00-\x1f\x7f<>@]/u.test(s)&&!/[0-9]{7,}/u.test(s);
 if(!Object.hasOwn(FAIRS,fair)||!['Tecnología','Diseño','Producción','Industria','Servicios','Otro'].includes(kind)||!text(name,2,80)||!text(idea,5,240))return {ok:false,reason:'Completá una propuesta de muestra sin datos personales ni enlaces privados.'};
 return {ok:true,draft:{schema:'simworld.community.stand.v1',status:'PENDING_REVIEW',fair,name:name.trim(),kind,idea:idea.trim(),commercial:false}};
}
