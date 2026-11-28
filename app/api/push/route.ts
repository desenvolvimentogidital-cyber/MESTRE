import {NextResponse,type NextRequest} from "next/server";
import {createClient} from "@/lib/supabase/server";
const cookie="mf_push_device";
function sameOrigin(req:NextRequest){return req.headers.get("origin")===req.nextUrl.origin;}
export async function POST(req:NextRequest){
 if(!sameOrigin(req))return NextResponse.json({error:"Origem inválida."},{status:403});
 try{
  const db=await createClient();const {data:{user}}=await db.auth.getUser();
  if(!user)return NextResponse.json({error:"Entre na sua conta."},{status:401});
  const sub=await req.json();const endpoint=sub?.endpoint, p256dh=sub?.keys?.p256dh,auth_key=sub?.keys?.auth;
  if(typeof endpoint!=="string"||endpoint.length>2048||typeof p256dh!=="string"||!/^[A-Za-z0-9_-]{80,100}$/.test(p256dh)||typeof auth_key!=="string"||!/^[A-Za-z0-9_-]{20,30}$/.test(auth_key))return NextResponse.json({error:"Inscrição inválida."},{status:400});
  const url=new URL(endpoint);
  if(url.protocol!=="https:"||url.username||url.password||url.port||!["fcm.googleapis.com","updates.push.services.mozilla.com","web.push.apple.com"].includes(url.hostname))return NextResponse.json({error:"Navegador incompatível."},{status:400});
  const existing=await db.from("mf_push_devices").select("id").eq("user_id",user.id).eq("endpoint",endpoint).maybeSingle();
  if(existing.error)throw existing.error;
  let id=existing.data?.id;
  if(!id){
   const result=await db.from("mf_push_devices").insert({user_id:user.id,endpoint,p256dh,auth_key}).select("id").single();
   if(result.error){if(result.error.code==="23505")return NextResponse.json({error:"Inscrição associada a outra sessão."},{status:409});throw result.error;}
   id=result.data.id;
  }
  const previous=req.cookies.get(cookie)?.value;
  if(previous&&previous!==id)await db.from("mf_push_devices").delete().eq("id",previous).eq("user_id",user.id);
  const res=NextResponse.json({ok:true});res.cookies.set(cookie,id,{httpOnly:true,secure:req.nextUrl.protocol==="https:",sameSite:"lax",path:"/",maxAge:34560000});return res;
 }catch{return NextResponse.json({error:"Não foi possível ativar os avisos."},{status:503});}
}
export async function DELETE(req:NextRequest){
 if(!sameOrigin(req))return NextResponse.json({error:"Origem inválida."},{status:403});
 try{
  const db=await createClient();const {data:{user}}=await db.auth.getUser();
  if(!user)return NextResponse.json({error:"Entre na sua conta."},{status:401});
  const id=req.cookies.get(cookie)?.value;const {endpoint}=await req.json().catch(()=>({}));
  if(typeof endpoint==="string"){
   const {error}=await db.from("mf_push_devices").delete().eq("user_id",user.id).eq("endpoint",endpoint);if(error)throw error;
  }
  if(id){const {error}=await db.from("mf_push_devices").delete().eq("user_id",user.id).eq("id",id);if(error)throw error;}
  const res=NextResponse.json({ok:true});res.cookies.delete(cookie);return res;
 }catch{return NextResponse.json({error:"Não foi possível desativar os avisos."},{status:503});}
}