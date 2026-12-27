// Лише локальні ресурси. Приватні дані й API не кешуємо.
const storage='peliustka-public-v4';
const assets=[
  "./",
  "./index.html",
  "./css/studio.css",
  "./css/style.css",
  "./data/catalog.js",
  "./data/contacts.js",
  "./images/icons/mark.svg",
  "./js/3d/bouquet.js",
  "./js/3d/flower3d.js",
  "./js/receipt.js",
  "./js/app.js",
  "./js/delivery.js",
  "./js/studio.js",
  "./js/theme.js",
  "./js/tracking.js",
  "./vendor/leaflet/dist/leaflet.css",
  "./vendor/leaflet/dist/leaflet.js",
  "./vendor/three/build/three.module.min.js"
];
self.addEventListener('install',event=>event.waitUntil(caches.open(storage).then(cache=>cache.addAll(assets))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(
  keys.filter(k=>k.startsWith('peliustka-shell-')&&k!==storage).map(k=>caches.delete(k))
))));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(url.origin!==location.origin||event.request.method!=='GET'||url.pathname.includes('/api/'))return;
  if(url.pathname.endsWith('/mode.js')){
    event.respondWith(fetch(event.request).catch(()=>new Response('const server = false;', {headers:{'Content-Type':'text/javascript'}})));
    return;
  }
  event.respondWith(fetch(event.request).then(response=>{
    if(response.ok&&response.type==='basic'&&!url.pathname.endsWith('/mode.js')){
      const copy=response.clone();
      event.waitUntil(caches.open(storage).then(cache=>cache.put(event.request,copy)).catch(()=>{}));
    }
    return response;
  }).catch(()=>caches.match(event.request,{ignoreSearch:true}).then(r=>r||Response.error())));
});
