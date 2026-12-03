/* MandaFazer PWA: online-first, no caching of account data. Revision 2026-12-03-commercial-nav. */
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",event=>event.waitUntil(self.clients.claim()));
self.addEventListener("fetch",event=>{
  const request=event.request;
  if(request.method!=="GET"||request.mode!=="navigate"||new URL(request.url).origin!==self.location.origin)return;
  event.respondWith(fetch(request).catch(()=>new Response(
    '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MandaFazer</title><body style="font-family:system-ui;padding:32px"><h1>Sem conexão</h1><p>Conecte-se à internet para acessar o MandaFazer.</p><button onclick="location.reload()">Tentar novamente</button></body></html>',
    {status:503,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}}
  )));
});

self.addEventListener("push",event=>{
 let data={};try{data=event.data?.json()||{};}catch{}
 const path=["/conversas","/notificacoes"].includes(data.url)?data.url:"/notificacoes";
 event.waitUntil(self.registration.showNotification("MandaFazer",{
  body:typeof data.body==="string"?data.body:"Você tem uma nova atualização.",
  icon:"/icons/192?v=20261126-3",tag:typeof data.tag==="string"?data.tag:"mandafazer",data:{path}
 }));
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 const path=["/conversas","/notificacoes"].includes(event.notification.data?.path)?event.notification.data.path:"/notificacoes";
 event.waitUntil((async()=>{
  const url=new URL(path,self.location.origin).href;
  const clients=await self.clients.matchAll({type:"window",includeUncontrolled:true});
  for(const client of clients){if(new URL(client.url).origin===self.location.origin){await client.navigate(url);return client.focus();}}
  return self.clients.openWindow(url);
 })());
});
