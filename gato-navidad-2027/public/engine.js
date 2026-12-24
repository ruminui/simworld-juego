"use strict";
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.GatoEngine=api;})(typeof globalThis==="object"?globalThis:this,function(){
 const GOAL=10,BONUS_SECONDS=15;
 function create(random=Math.random){
  let next=0,spawnAfter=.2,score=0,hits=0,misses=0,progress=0,bonus=0,targets=[];
  function spawn(){if(targets.length>=6)return;const lane=Math.floor(random()*5);let x=(lane+.5)/5;if(targets.some(t=>Math.abs(t.x-x)<.12&&t.age<1.1))x=(x+.4)%1;x=Math.max(.1,Math.min(.9,x));targets.push({id:++next,x,age:0,lifetime:5.6+random()*1.4});}
  function tick(dt){if(!Number.isFinite(dt)||dt<=0)return;if(bonus>0){bonus=Math.max(0,bonus-dt);if(bonus===0)spawnAfter=.2;return;}for(const t of targets)t.age+=dt;misses+=targets.filter(t=>t.age>=t.lifetime).length;targets=targets.filter(t=>t.age<t.lifetime);spawnAfter-=dt;if(spawnAfter<=0){spawn();spawnAfter=Math.max(.46,1.12-hits*.012);}}
  function hit(id){if(bonus>0)return false;const i=targets.findIndex(t=>t.id===id);if(i<0)return false;targets.splice(i,1);score++;hits++;progress++;if(progress===GOAL){bonus=BONUS_SECONDS;progress=0;targets=[];}return true;}
  function free(){if(bonus<=0)return false;score++;return true;}
  function reset(){next=0;spawnAfter=.2;score=hits=misses=progress=bonus=0;targets=[];}
  function state(){return{score,hits,misses,progress,bonus,targets:targets.map(t=>({...t}))};}
  return{tick,hit,free,reset,state};
 }
 return {create,GOAL,BONUS_SECONDS};
});
