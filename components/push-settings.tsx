"use client";
import {useEffect,useState} from "react";
import {usePathname} from "next/navigation";
import {createClient} from "@/lib/supabase/client";

function supported(){return typeof window!=="undefined"&&window.isSecureContext&&"Notification" in window&&"serviceWorker" in navigator&&"PushManager" in window;}
function keyBytes(key:string){const decoded=atob(key.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-key.length%4)%4));return Uint8Array.from(decoded,c=>c.charCodeAt(0));}
async function registration(){
 await navigator.serviceWorker.register("/sw.js",{scope:"/"});
 return Promise.race([navigator.serviceWorker.ready,new Promise<never>((_,reject)=>setTimeout(()=>reject(new Error("O navegador não iniciou as notificações. Tente novamente.")),10000))]);
}
export function PushSettings({automatic=false}:{automatic?:boolean}){
 const path=usePathname();
 const [ready,setReady]=useState(false),[active,setActive]=useState(false),[busy,setBusy]=useState(false),[hidden,setHidden]=useState(false),[message,setMessage]=useState("");
 useEffect(()=>{
  let live=true;setReady(false);
  async function check(){
   if(!supported()||path?.startsWith("/admin"))return;
   if(automatic&&(!window.matchMedia("(display-mode: standalone)").matches||path==="/perfil"||sessionStorage.getItem("mf-push-later")==="1"))return;
   try{
    const db=createClient();const {data:{user}}=await db.auth.getUser();if(!user||!live)return;
    const reg=await registration();const sub=await reg.pushManager.getSubscription();
    let registered=false;
    if(sub&&Notification.permission==="granted"){
     const {data}=await db.from("mf_push_devices").select("id").eq("user_id",user.id).eq("endpoint",sub.endpoint).maybeSingle();registered=!!data;
    }
    if(live){setActive(registered);setReady(true);}
   }catch{if(live&&!automatic)setMessage("Notificações indisponíveis neste momento.");}
  }
  void check();return()=>{live=false;};
 },[automatic,path]);
 async function enable(){
  if(busy)return;setBusy(true);setMessage("");
  try{
   const permission=await Notification.requestPermission();if(permission!=="granted")throw new Error("Autorize as notificações nas configurações do navegador ou do Android.");
   const db=createClient();const {data,error}=await db.from("mf_push_public_config").select("public_key").eq("id",true).single();
   if(error||!data?.public_key)throw new Error("O serviço de avisos está indisponível. Tente novamente.");
   const reg=await registration();
   let sub=await reg.pushManager.getSubscription();
   const subscribe=()=>reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(data.public_key)});
   if(!sub)sub=await subscribe();
   const save=(s:PushSubscription)=>fetch("/api/push",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(s.toJSON())});
   let res=await save(sub);
   if(res.status===409){await sub.unsubscribe();sub=await subscribe();res=await save(sub);}
   if(!res.ok)throw new Error("Não foi possível registrar este aparelho. Tente novamente.");
   setActive(true);setMessage("Notificações ativadas neste aparelho.");
  }catch(e){setMessage(e instanceof Error?e.message:"Não foi possível ativar as notificações.");}
  finally{setBusy(false);}
 }
 async function disable(){
  if(busy)return;setBusy(true);setMessage("");
  try{
   const reg=await registration();const sub=await reg.pushManager.getSubscription();
   const res=await fetch("/api/push",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({endpoint:sub?.endpoint})});
   if(!res.ok)throw new Error("Não foi possível desativar os avisos.");
   if(sub)await sub.unsubscribe();
   setActive(false);setMessage("Notificações desativadas neste aparelho.");
  }catch(e){setMessage(e instanceof Error?e.message:"Não foi possível desativar as notificações.");}finally{setBusy(false);}
 }
 async function testPush(){
  if(busy||!active)return;
  setBusy(true);setMessage("");
  try{
   const {data,error}=await createClient().rpc("request_my_push_test");
   if(error)throw error;
   setMessage(data==="queued"?"Teste enfileirado. Feche o aplicativo sem sair da conta e confira os avisos do Android.":data==="rate_limit"?"Já foi solicitado um teste. Aguarde cinco minutos antes de repetir.":"Ative as notificações neste aparelho antes de testar.");
  }catch{setMessage("Não foi possível enfileirar o teste. Tente novamente.");}finally{setBusy(false);}
 }
 if(!ready||automatic&&(active||hidden))return null;
 return <section className={automatic?"mf-install-popup":"cs-card cs-offer-form"} aria-label="Notificações do celular">
  <strong>Notificações no celular</strong>
  <p>Receba avisos de mensagens, orçamentos e serviços mesmo quando o MandaFazer estiver fechado.</p>
  <button type="button" className={automatic?"mf-install-now":"cs-button cs-button-primary"} disabled={busy} onClick={()=>void(active?disable():enable())}>{busy?"Aguarde…":active?"Desativar notificações":"Ativar notificações"}</button>
  {!automatic&&active&&<button type="button" className="cs-button cs-button-outline" disabled={busy} onClick={()=>void testPush()}>Enviar notificação de teste</button>}
  {message&&<p role="status">{message}</p>}
  {automatic&&<button type="button" className="mf-install-later" onClick={()=>{setHidden(true);try{sessionStorage.setItem("mf-push-later","1");}catch{}}}>Agora não</button>}
 </section>;
}