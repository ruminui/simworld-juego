const CACHE='community-v1-3',FILES=['./','./index.html','./style.css','./main.mjs','./engine.mjs','./scene.mjs','./turn.mjs','./icon.svg','./icon-192.png','./icon-512.png','./manifest.webmanifest','./music.mjs','./costa-de-feria.mp3'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(x=>x.startsWith('community-v1')&&x!==CACHE).map(x=>caches.delete(x))))));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))});
