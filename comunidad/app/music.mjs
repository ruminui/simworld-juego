const music=document.getElementById('soundtrack'),toggle=document.getElementById('music-toggle'),volume=document.getElementById('music-volume'),status=document.getElementById('music-status');
music.volume=Number(volume.value)/100;
function display(){const enabled=!music.paused;toggle.setAttribute('aria-pressed',String(enabled));toggle.textContent=enabled?'♫ Música':'♪ Música';toggle.title=enabled?'Silenciar música':'Activar música original';status.textContent=enabled?'Música original Costa de feria activada.':'Música pausada.'}
let pending=false;
toggle.addEventListener('click',async()=>{if(pending)return;if(!music.paused){music.pause();display();return}pending=true;try{await music.play();display()}catch{status.textContent='No se pudo iniciar la música. Probá de nuevo.'}finally{pending=false}});
volume.addEventListener('input',()=>music.volume=Math.max(0,Math.min(1,Number(volume.value)/100)));
music.addEventListener('play',display);music.addEventListener('pause',display);music.addEventListener('error',()=>{display();status.textContent='El audio no está disponible.'});
