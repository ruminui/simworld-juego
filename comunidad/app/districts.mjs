// Geographic name anchors come exclusively from the existing OSM extract.
// Economic scenario values are fictional gameplay, never local economic statistics.
export const DISTRICTS=Object.freeze({
 centro:Object.freeze({name:'Centro',resource:'Inventario general',activity:'Tienda y servicios de práctica',need:'Intercambio de bienes y herramientas',goal:'Completar una venta local',preferred:'trade',override:null}),
 perla:Object.freeze({name:'La Perla',resource:'Materiales reutilizables',activity:'Taller de reparación ficticio',need:'Difusión de un taller de reutilización',goal:'Concretar un trueque',preferred:'barter',override:Object.freeze({stock:-2,rep:7})}),
 puerto:Object.freeze({name:'Puerto',resource:'Insumos de trabajo',activity:'Ronda logística ficticia',need:'Reponer insumos de un equipo',goal:'Completar una venta local',preferred:'trade',override:Object.freeze({cash:100,stock:-5,rep:2})}),
 playa:Object.freeze({name:'Playa Grande',resource:'Productos de feria',activity:'Puesto estacional ficticio',need:'Abastecer una feria imaginaria',goal:'Completar una venta local',preferred:'trade',override:Object.freeze({cash:84,stock:-4,rep:1})}),
 constitucion:Object.freeze({name:'Constitución',resource:'Espacio de capacitación',activity:'Taller colaborativo ficticio',need:'Organizar una capacitación',goal:'Aportar a la cooperación',preferred:'cooperate',override:Object.freeze({cash:-50,rep:15})}),
 mogotes:Object.freeze({name:'Punta Mogotes',resource:'Equipamiento de temporada',activity:'Intercambio de suministros ficticio',need:'Compartir herramientas con otro puesto',goal:'Concretar un trueque',preferred:'barter',override:Object.freeze({stock:-4,rep:12})}),
 sanjose:Object.freeze({name:'San José',resource:'Herramientas y saberes de taller',activity:'Red de aprendizaje ficticia',need:'Sostener un taller formativo',goal:'Aportar a la cooperación',preferred:'cooperate',override:Object.freeze({cash:-30,rep:8})})
});
export const CITY_ID='ar-mdp';
export const DISTRICT_CITIES=Object.freeze({[CITY_ID]:DISTRICTS});
export const DEFAULT_DISTRICT='centro';
export const validDistrict=id=>typeof id==='string'&&Object.hasOwn(DISTRICTS,id);
export function districtAnchors(data){
 if(!Array.isArray(data?.places))return [];
 return Object.entries(DISTRICTS).flatMap(([id,d])=>{
  const p=data.places.find(p=>Array.isArray(p)&&p[0]===d.name&&Number.isFinite(p[1])&&Number.isFinite(p[2]));
  return p?[{id,name:d.name,x:p[1],y:p[2]}]:[];
 });
}
