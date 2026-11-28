import webpush from "npm:web-push@3.6.7";
import {createClient} from "npm:@supabase/supabase-js@2.57.4";
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
const reply=(status:number,value:unknown)=>Response.json(value,{status});
function equal(a:string,b:string){if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;}
const messages:Record<string,string>={new_message:"Você recebeu uma nova mensagem.",new_request:"Uma nova oportunidade de serviço está disponível.",new_proposal:"Você recebeu um orçamento.",proposal_accepted:"Sua proposta foi aceita.",proposal_rejected:"Sua proposta recebeu uma atualização.",service_completed:"Um serviço foi concluído.",new_review:"Você recebeu uma avaliação.",verification_update:"Sua verificação foi atualizada.",report_update:"Sua denúncia foi analisada."};
Deno.serve(async req=>{
 if(req.method!=="POST")return reply(405,{ok:false});
 try{
  const {data:config,error}=await db.rpc("mf_push_worker_config");
  if(error||!config?.token)return reply(503,{ok:false});
  if(!equal(req.headers.get("x-mf-worker")||"",config.token))return reply(401,{ok:false});
  let keys=config;
  if(!keys.publicKey||!keys.privateKey){
   const pair=webpush.generateVAPIDKeys();
   const {error:initError}=await db.rpc("mf_push_initialize",{p_public:pair.publicKey,p_private:pair.privateKey});
   if(initError)throw initError;
   const result=await db.rpc("mf_push_worker_config");if(result.error)throw result.error;keys=result.data;
  }
  const {data:jobs,error:claimError}=await db.rpc("mf_push_claim");
  if(claimError)throw claimError;
  let sent=0,failed=0;
  for(let i=0;i<(jobs||[]).length;i+=5){
   await Promise.all(jobs.slice(i,i+5).map(async(job:any)=>{
    try{
     const url=new URL(job.endpoint);
     if(url.protocol!=="https:"||url.username||url.password||url.port||!["fcm.googleapis.com","updates.push.services.mozilla.com","web.push.apple.com"].includes(url.hostname))throw {statusCode:410};
     const route=job.kind==="new_message"?"/conversas":"/notificacoes";
     await webpush.sendNotification({endpoint:job.endpoint,keys:{p256dh:job.p256dh,auth:job.auth_key}},JSON.stringify({title:"MandaFazer",body:messages[job.kind]||"Você tem uma nova atualização.",url:route,tag:job.job_id}),{TTL:3600,urgency:"normal",timeout:8000,vapidDetails:{subject:"https://mestre-rho.vercel.app/suporte",publicKey:keys.publicKey,privateKey:keys.privateKey}});
     const result=await db.from("mf_push_jobs").delete().eq("id",job.job_id);if(result.error)throw result.error;sent++;
    }catch(e:any){
     failed++;
     if(e?.statusCode===404||e?.statusCode===410)await db.from("mf_push_devices").delete().eq("id",job.device_id);
    }
   }));
  }
  await db.from("mf_push_jobs").delete().or("attempts.gte.4,created_at.lt."+new Date(Date.now()-86400000).toISOString());
  return reply(200,{ok:true,sent,failed,claimed:(jobs||[]).length});
 }catch{ return reply(500,{ok:false}); }
});