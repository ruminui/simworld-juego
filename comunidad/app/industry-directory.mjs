// Public-source directory seed. No commercial relationships or availability inferred.
export const ROLES=Object.freeze({operator:'Operador',supplier:'Proveedor de insumos',engineering:'Ingeniería y servicios',logistics:'Logística'});
const sectors=['mining','oil','gas'];
export const SOURCES=[
 {name:'Registro Federal de Proveedores Mineros',sectors:['mining'],url:'https://www.argentina.gob.ar/economia/mineria/registro-federal-de-proveedores-mineros',note:'Inscripción declarativa, no certificación de vigencia ni cumplimiento.'},
 {name:'SIACAM — cartera de proyectos',sectors:['mining'],url:'https://datos.gob.ar/ar/dataset/produccion-cartera-proyectos-mineros-argentina-siacam',note:'Información de proyectos; no acredita vínculos comerciales.'},
 {name:'Registro upstream',sectors:['oil','gas'],url:'https://datos.gob.ar/dataset/energia-registro-empresas-hidrocarburos-upstream',note:'Inscripciones y registros oficiales; verificar período y vigencia.'},
 {name:'Registro midstream',sectors:['oil','gas'],url:'https://datos.gob.ar/dataset/energia-registro-empresas-transporte-hidrocarburos-por-ductos',note:'Empresas de transporte; sin rutas, localización técnica ni contratos importados.'}
];
export const ACTORS=[
 {id:'exar',name:'EXAR',role:'operator',sectors:['mining'],region:'Jujuy',description:'Producción de carbonato de litio.',source:'https://www.exar.com.ar/quienes-somos/'},
 {id:'tecpetrol',name:'Tecpetrol',role:'operator',sectors:['oil','gas'],region:'Argentina · cuencas productivas',description:'Exploración y producción de petróleo y gas.',source:'https://ar.tecpetrol.com/es/que-hacemos'},
 {id:'ypf-industria',name:'YPF · Oil & Gas',role:'supplier',sectors:['oil','gas'],region:'Argentina',description:'Combustibles, lubricantes y soluciones para la actividad industrial.',source:'https://negocios.ypf.com/oil-gas.html'},
 {id:'tenaris',name:'Tenaris',role:'supplier',sectors:['oil','gas'],region:'Argentina',description:'Productos tubulares y servicios para petróleo y gas.',source:'https://www.tenaris.com/es/noticias/2026/el-tercer-set-de-fracturacion-hidraulica-fortalece-las-capacidades-de-tenaris-en-vaca-muerta-argentina'},
 {id:'techint-ec',name:'Techint Ingeniería y Construcción',role:'engineering',sectors:['mining','oil','gas'],region:'Argentina',description:'Ingeniería, suministros y servicios para proyectos industriales.',source:'https://www.techint.com/es/quienes-somos/'},
 {id:'cruz-del-sur',name:'Cruz del Sur',role:'logistics',sectors:['mining','oil','gas'],region:'Argentina',description:'Servicios logísticos para sectores minero y energético.',source:'https://www.cruzdelsur.com/unidades_mineria.php'}
].map(a=>Object.freeze({...a,observed:'2026-12-27',evidence:'PUBLIC_CORPORATE_SOURCE',availability:'UNKNOWN',relationship:'NOT_ESTABLISHED'}));
export function directory(sector,role='all',query=''){
 if(!sectors.includes(sector)||!(role==='all'||Object.hasOwn(ROLES,role)))return [];
 const q=String(query).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim().slice(0,80);
 return ACTORS.filter(a=>a.sectors.includes(sector)&&(role==='all'||a.role===role)&&[a.name,a.region,a.description].join(' ').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().includes(q));
}
export function sourcesFor(sector){return SOURCES.filter(s=>s.sectors.includes(sector))}
const validText=(v,min,max)=>typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max&&!/[\x00-\x1f\x7f<>@]/u.test(v)&&!/[0-9]{7,}/u.test(v);
// Only plain public corporate/reference URLs; no credentials, query strings, personal contacts or fetching.
function publicUrl(s){
 if(typeof s!=='string'||s.length>350)return null;
 try{const u=new URL(s);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||u.port||!u.hostname.includes('.')||!/[a-z]$/i.test(u.hostname)||/^(?:\d{1,3}\.){3}\d{1,3}$/.test(u.hostname)||/(?:^|\.)(?:localhost|local|internal|test|invalid|example)$/.test(u.hostname))return null;return u.href}catch{return null}
}
export function draftActor(input){
 if(!input||typeof input!=='object'||Array.isArray(input))return {ok:false,reason:'Datos inválidos'};
 const {name,sector,role,region,source}=input;
 const allowed=new Set(['name','sector','role','region','source']);
 if(Object.keys(input).some(k=>!allowed.has(k)))return {ok:false,reason:'No incluir datos personales, contactos ni campos adicionales'};
 const link=publicUrl(source);
 if(!validText(name,2,100)||!validText(region,2,80)||!sectors.includes(sector)||!Object.hasOwn(ROLES,role)||!link)return {ok:false,reason:'Completá empresa, región, rubro, rol y URL pública sin datos privados'};
 return {ok:true,proposal:{schema:'simworld.actor.proposal.v1',status:'PENDING_REVIEW',name:name.trim(),sector,role,region:region.trim(),source:link}};
}
