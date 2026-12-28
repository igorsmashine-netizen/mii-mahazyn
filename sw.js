const CACHE='mii-mahazyn-1';
const FILES=['./','index.html','more.js','save.js','manifest.webmanifest','icon-180.png','icon-512.png','lib/jszip.min.js','lib/xlsx.full.min.js','lib/pdfmake.min.js','lib/vfs_fonts.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('mii-mahazyn-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// Спочатку мережа (щоб оновлення доходили), без інтернету — збережена копія.
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
