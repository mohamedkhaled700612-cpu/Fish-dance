/* Fish Dance offline shell: local app + previously fetched Quran text.
   Streaming audio and realtime room servers still require a connection. */
const CACHE='fish-dance-v55';
const QURAN_CACHE='fish-dance-quran-text-v2';
const APP_FILES=['./','./index.html','./manifest.json','./icon.svg','./icon-192.png','./icon-512.png'];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(APP_FILES)).catch(()=>{}));
  self.skipWaiting();
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('fish-dance-')&&key!==CACHE&&key!==QURAN_CACHE).map(key=>caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  // Never cache streaming audio or range requests: partial MP3 responses are not resumable cache entries.
  if(request.headers.has('range')||/\.mp3($|\?)/i.test(url.href))return;
  const isQuranText=url.hostname==='api.alquran.cloud'&&url.pathname.includes('/surah/');
  const isApp=url.origin===self.location.origin;
  if(!isQuranText&&!isApp)return;
  event.respondWith((async()=>{
    const cache=await caches.open(isQuranText?QURAN_CACHE:CACHE);
    const cached=await cache.match(request);
    if(cached&&(!isApp||request.mode!=='navigate'))return cached;
    try{
      const response=await fetch(request);
      if(response&&response.ok&&response.type!=='opaque')cache.put(request,response.clone()).catch(()=>{});
      return response;
    }catch(error){
      if(cached)return cached;
      if(isApp&&request.mode==='navigate')return (await caches.match('./index.html'))||Response.error();
      return Response.error();
    }
  })());
});
