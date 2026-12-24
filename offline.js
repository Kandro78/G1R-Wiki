const prefix='g1r-wiki-read-',name=prefix+'v2'
self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url)
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope)||url.searchParams.has('plan')||req.headers.has('range'))return
 e.respondWith((async()=>{
  const cache=await caches.open(name)
  try{
   const response=await fetch(req)
   if(response.ok&&response.type==='basic')await cache.put(req,response.clone()).catch(()=>{})
   return response
  }catch{
   const exact=await cache.match(req)
   if(exact)return exact
   if(req.mode==='navigate'&&url.search){
     url.search=''
     const article=await cache.match(url.href)
     if(article)return article
   }
   return new Response('Offline. Open this page while connected to save it for later.',{status:503})
  }
 })())
})
