/* Permite abrir la app sin internet. Usa la red primero para recibir cambios. */
const C='panaderia-v1',F=['./','index.html','almacen.js','manifest.webmanifest','icono-192.png','icono-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('panaderia-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!(u.origin===location.origin||/^fonts\./.test(u.hostname)))return;
  e.respondWith((async()=>{const c=await caches.open(C);try{const r=await fetch(e.request);if(r.ok||r.type==='opaque')e.waitUntil(c.put(e.request,r.clone()));return r}catch(x){const r=await c.match(e.request,{ignoreSearch:u.origin===location.origin});if(r)return r;throw x}})())});
