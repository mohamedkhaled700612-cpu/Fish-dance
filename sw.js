const C='fish-quran-spiritual-v20',F=['./','index.html','manifest.json','icon.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&!x.startsWith('quran-')).map(x=>caches.delete(x))))));
self.addEventListener('fetch',e=>{const u=e.request.url;if(e.request.method!=='GET'||/\.mp3($|\?)/.test(u))return;const q=u.includes('api.alquran.cloud');
 e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{if(res.status===200){const cl=res.clone();caches.open(q?'quran-text':C).then(c=>c.put(e.request,cl)).catch(()=>{})}return res})))});
// ===== آية اليوم في الخلفية =====
function dk(){return new Date().toLocaleDateString('en-CA')}
function dn(k,s=0){const d=Math.floor(Date.parse(k)/864e5);return((d*7919+s*131)%6236+6236)%6236+1}
async function dailyAyah(){
 const k=dk(),h=new Date().getHours();if(h<6||h>=12)return; // الإشعار الصبح بس
 const m=await caches.open('quran-meta');if(await m.match('daily-'+k))return;
 for(let t=0;t<5;t++){const j=await (await fetch(`https://api.alquran.cloud/v1/ayah/${dn(k,t)}/quran-uthmani`)).json();if(j.code!==200)return;
  let tx=j.data.text;if(j.data.numberInSurah===1&&j.data.surah.number!==1&&/^\ufeff?بِسْمِ/.test(tx))tx=tx.replace(/^\ufeff?/,'').split(' ').slice(4).join(' ');
  if(tx.length<40&&t<4)continue;
  await self.registration.showNotification('🌅 آية اليوم — '+j.data.surah.name,{body:tx,tag:'daily-ayah',icon:'icon.svg',dir:'rtl',lang:'ar',data:{url:'./?ayah=today'}});
  await m.put('daily-'+k,new Response('1'));return}
}
self.addEventListener('periodicsync',e=>{if(e.tag==='daily-ayah')e.waitUntil(dailyAyah().catch(()=>{}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(cs=>{const c=cs[0];if(c)return c.navigate(e.notification.data.url).then(w=>(w||c).focus());return clients.openWindow(e.notification.data.url)}))});
