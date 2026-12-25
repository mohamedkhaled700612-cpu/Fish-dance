/* Fish Dance offline shell: app files, Quran text, fonts and libraries are cached.
   Streaming audio and realtime room servers still require a connection. */
const CACHE='fish-dance-v134';
const QURAN_CACHE='fish-dance-quran-text-v2';
const LIB_CACHE='fish-dance-libs-v1';
const KEEP=[CACHE,QURAN_CACHE,LIB_CACHE];
const APP_FILES=['./','./index.html','./manifest.json','./icon.svg','./icon-192.png','./icon-512.png'];
const LIB_HOSTS=['fonts.googleapis.com','fonts.gstatic.com','cdnjs.cloudflare.com','cdn.jsdelivr.net','unpkg.com'];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(APP_FILES)).catch(()=>{}));
  self.skipWaiting();
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('fish-dance-')&&!KEEP.includes(key)).map(key=>caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  // Never cache streaming audio or range requests: partial MP3 responses are not resumable cache entries.
  if(request.headers.has('range')||/\.mp3($|\?)/i.test(url.href))return;
  const p=url.pathname;
  const isQuranText=url.hostname==='api.alquran.cloud'&&(p.includes('/surah/')||p==='/v1/surah'||p.includes('/page/')||p.includes('/ayah/'));
  const isLib=LIB_HOSTS.includes(url.hostname);
  const isApp=url.origin===self.location.origin;
  if(!isQuranText&&!isApp&&!isLib)return;
  event.respondWith((async()=>{
    const cache=await caches.open(isLib?LIB_CACHE:isQuranText?QURAN_CACHE:CACHE);
    const cached=await cache.match(request);
    // Fonts/libraries: cache first, refresh quietly in the background. Quran text: cache first.
    if(cached&&(!isApp||request.mode!=='navigate')){
      if(isLib)fetch(request).then(r=>{if(r&&(r.ok||r.type==='opaque'))cache.put(request,r.clone())}).catch(()=>{});
      return cached;
    }
    try{
      const response=await fetch(request);
      if(response&&(response.ok&&response.type!=='opaque'||(isLib&&response.type==='opaque')))cache.put(request,response.clone()).catch(()=>{});
      return response;
    }catch(error){
      if(cached)return cached;
      if(isApp&&request.mode==='navigate')return (await caches.match('./index.html'))||Response.error();
      return Response.error();
    }
  })());
});
