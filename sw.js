/* Planner のサービスワーカー：アプリの画面をこの端末に保存して、オフラインでも開けるようにする。
   画面のファイルは「ネット優先」（更新はすぐ反映）、つながらないときだけ保存したものを使う。 */
const VER='planner-v1';
const SHELL=['./','index.html','pc.html','manifest.webmanifest','css/mobile.css','css/pc.css',
  'js/config.js','js/storage.js','js/core.js','js/series.js','js/claude.js','js/ui.js','js/account.js','js/calendar.js','js/events.js','js/lists.js','js/home.js','js/main.js','js/pc.js','js/pwa.js',
  'img/logo.png','img/icon-192.png','img/icon-512.png','img/apple-touch-icon.png'];
const EXT=/^(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net)$/;

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(VER).then(c=>Promise.all(SHELL.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VER&&k!=='ext-'+VER).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin){
    e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(VER).then(c=>c.put(r,cp));}return res;})
      .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match(u.pathname.endsWith('pc.html')?'pc.html':'index.html'):Response.error()))));
  }else if(EXT.test(u.hostname)){
    e.respondWith(caches.open('ext-'+VER).then(c=>c.match(r).then(m=>{const f=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res;}).catch(()=>m);return m||f;})));
  }
});
