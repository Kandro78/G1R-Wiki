const prefix='g1r-wiki-read-',name=prefix+'v3'
self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const keys=await caches.keys()
 await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==name).map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
function isImmutable(u){
 const v=u.searchParams.get('v')
 return Boolean((v&&/^[0-9a-f]{8,16}$/.test(v)&&[...u.searchParams.keys()].length===1)||/\/fonts\/[\w.-]+\.woff2$/.test(u.pathname))
}
function cacheKey(rawUrl){
 const u=new URL(rawUrl),v=u.searchParams.get('v')
 if(v&&/^[0-9a-f]{8,16}$/.test(v)&&[...u.searchParams.keys()].length===1)return u.href
 u.search=''
 return u.href
}
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url)
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope)||url.searchParams.has('plan')||req.headers.has('range'))return
 const key=cacheKey(req.url),immutable=isImmutable(url)
 e.respondWith((async()=>{
  const cache=await caches.open(name)
  if(immutable){
   const hit=await cache.match(key)
   if(hit)return hit
  }
  try{
   const response=await fetch(req)
   if(response.ok&&(response.type==='basic'||response.type==='cors'))await cache.put(key,response.clone()).catch(()=>{})
   return response
  }catch{
   const cached=await cache.match(key)
   if(cached)return cached
   return new Response('Offline. Open this page while connected to save it for later.',{status:503})
  }
 })())
})
