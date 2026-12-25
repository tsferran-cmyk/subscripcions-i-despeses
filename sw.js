const cacheName='compas-shell-v1'
const files=['./','index.html','app.js','calendar.js','drive.js','install.js','style.css','manifest.webmanifest','192.png','512.png']
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files))))
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('compas-shell-')&&k!==cacheName).map(k=>caches.delete(k))))))
const urls=files.map(path=>new URL(path,self.registration.scope).href)
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||!urls.includes(event.request.url))return
  event.respondWith(fetch(event.request).then(async response=>{
    if(response.ok)await (await caches.open(cacheName)).put(event.request,response.clone())
    return response
  }).catch(()=>caches.open(cacheName).then(cache=>cache.match(event.request))))
})