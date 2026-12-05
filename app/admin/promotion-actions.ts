"use server";
import {notFound,redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "@/lib/supabase/server";

export async function updatePromotionCampaign(form:FormData){
  const db=await createClient();
  const {data:{user},error:authError}=await db.auth.getUser();
  if(!user||authError)notFound();
  const [{data:member,error:memberError},{data:profile,error:profileError}]=await Promise.all([
    db.from("admin_members").select("user_id").eq("user_id",user.id).maybeSingle(),
    db.from("profiles").select("account_type").eq("id",user.id).maybeSingle()
  ]);
  if(memberError||profileError||!member||profile?.account_type!=="admin")notFound();
  const id=String(form.get("id")||"");
  const status=String(form.get("status")||"");
  const destination=form.get("origin")==="home"?"/admin":"/admin/divulgacao";
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||!["active","cancelled"].includes(status))
    redirect(destination+"?erro=pedido");
  let query=db.from("promotion_campaigns").update({status}).eq("id",id);
  query=status==="active"?query.eq("status","pending"):query.in("status",["pending","active"]);
  const {data,error}=await query.select("id,status").maybeSingle();
  if(error){
    console.error("Promotion decision failed",{code:error.code,message:error.message});
    const reason=error.message.includes("Já existe uma campanha ativa")?"ativa":error.message.includes("Perfil indisponível")?"perfil":"banco";
    redirect(destination+"?erro="+reason);
  }
  if(!data||data.status!==status)redirect(destination+"?erro=alterado");
  revalidatePath("/admin");
  revalidatePath("/admin/divulgacao");
  revalidatePath("/prestador/divulgacao/campanhas");
  revalidatePath("/inicio");
  redirect(destination+"?sucesso="+status);
}
