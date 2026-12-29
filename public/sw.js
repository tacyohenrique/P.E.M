const cacheName='pem-public-v2';
const files=['/offline','/offline.js','/offline.css','/offline/catalog','/pem-192.png','/pem-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files.map(url=>new Request(url,{credentials:'omit'}))))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('pem-public-')&&name!==cacheName)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=='GET'||url.origin!==self.location.origin)return;
 if(files.includes(url.pathname)&&!url.search){
  event.respondWith(caches.match(url.pathname).then(hit=>hit||fetch(event.request)));
 }else if(event.request.mode==='navigate'){
  event.respondWith(fetch(event.request).catch(()=>caches.match('/offline')));
 }
});
