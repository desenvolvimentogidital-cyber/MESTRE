import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {plans,money,dateLabel,partnerPlans} from "@/lib/divulgacao";
import {revalidatePath} from "next/cache";
export const dynamic="force-dynamic";

async function adminDb(){
  const db=await createClient();
  const {data:{user}}=await db.auth.getUser();
  if(!user)notFound();
  const [{data:member},{data:profile}]=await Promise.all([
    db.from("admin_members").select("user_id").eq("user_id",user.id).maybeSingle(),
    db.from("profiles").select("account_type").eq("id",user.id).maybeSingle(),
  ]);
  if(!member||profile?.account_type!=="admin")notFound();
  return db;
}
async function updateCampaign(form:FormData){
  "use server";
  const db=await adminDb();
  const id=String(form.get("id")||"");
  const status=String(form.get("status")||"");
  if(!["active","cancelled"].includes(status))redirect("/admin/divulgacao?erro=1");
  const {error}=await db.from("promotion_campaigns").update({status}).eq("id",id);
  if(error)redirect("/admin/divulgacao?erro=1");
  revalidatePath("/admin/divulgacao");
  redirect("/admin/divulgacao");
}
async function addBanner(form:FormData){
  "use server";
  const db=await adminDb();
  const company=String(form.get("company")||"").trim();
  const headline=String(form.get("headline")||"").trim();
  const days=Number(form.get("days"));
  const link=String(form.get("url")||"").trim();
  let url:URL;
  try{url=new URL(link);}catch{redirect("/admin/divulgacao?erro=1");}
  if(url.protocol!=="https:"||url.username||url.password||!company||company.length>80||!headline||headline.length>140||!partnerPlans.some(p=>p.days===days))redirect("/admin/divulgacao?erro=1");
  const starts=new Date();
  const {error}=await db.from("partner_banners").insert({company,headline,target_url:url.href,starts_at:starts.toISOString(),ends_at:new Date(starts.getTime()+days*86400000).toISOString()});
  if(error)redirect("/admin/divulgacao?erro=1");
  revalidatePath("/admin/divulgacao");
  redirect("/admin/divulgacao");
}
async function disableBanner(form:FormData){
  "use server";
  const db=await adminDb();
  const {error}=await db.from("partner_banners").update({enabled:false}).eq("id",String(form.get("id")||""));
  if(error)redirect("/admin/divulgacao?erro=1");
  revalidatePath("/admin/divulgacao");
  redirect("/admin/divulgacao");
}
export default async function AdminPromotion({searchParams}:{searchParams:Promise<{erro?:string}>}){
  const db=await adminDb();
  const [{data:campaigns,error:campaignError},{data:banners,error:bannerError}]=await Promise.all([
    db.from("promotion_campaigns").select("id,provider_id,tier,price_cents,status,starts_at,ends_at,created_at").order("created_at",{ascending:false}).limit(100),
    db.from("partner_banners").select("id,company,headline,enabled,starts_at,ends_at").order("starts_at",{ascending:false}).limit(100)
  ]);
  const ids=[...new Set((campaigns||[]).map(c=>c.provider_id as string))];
  const {data:providers}=ids.length?await db.from("provider_profiles").select("user_id,display_name").in("user_id",ids):{data:[]};
  const names=new Map((providers||[]).map(p=>[p.user_id,p.display_name]));
  const {erro}=await searchParams;
  return <main className="mf-admin-console">
    <div className="mf-admin-content">
      <Link href="/admin" className="cs-small-link">← Administração</Link>
      <h1 className="cs-top-title">Divulgação comercial</h1>
      <p>Ative pacotes somente após confirmar o pagamento ou autorizar uma cortesia. A plataforma não cobra automaticamente.</p>
      {erro&&<p className="cs-error" role="alert">Não foi possível concluir. Confira os dados e se já existe uma campanha ativa.</p>}
      <h2>Campanhas de profissionais</h2>
      {campaignError&&<p className="cs-error">Campanhas indisponíveis. Confira a instalação do módulo.</p>}
      {!campaignError&&!campaigns?.length&&<p>Nenhuma solicitação.</p>}
      <div className="cs-info-list">{(campaigns||[]).map(c=><article key={c.id} className="cs-card cs-proposal-card">
        <h3>{names.get(c.provider_id)||c.provider_id}</h3>
        <p>{plans.find(p=>p.tier===c.tier)?.name} · {money(c.price_cents)}</p>
        <span className="cs-chip">{c.status==="pending"?"Pendente":c.status==="cancelled"?"Cancelada":c.ends_at&&Date.parse(c.ends_at)>Date.now()?"Ativa":"Encerrada"}</span>
        {c.ends_at&&<p>Até {dateLabel(c.ends_at)}</p>}
        {c.status==="pending"&&<form action={updateCampaign}><input type="hidden" name="id" value={c.id}/><button className="cs-button cs-button-orange" name="status" value="active">Confirmar e ativar</button> <button className="cs-button cs-button-outline" name="status" value="cancelled">Cancelar</button></form>}
        {c.status==="active"&&c.ends_at&&Date.parse(c.ends_at)>Date.now()&&<form action={updateCampaign}><input type="hidden" name="id" value={c.id}/><button className="cs-button cs-button-outline" name="status" value="cancelled">Encerrar agora</button></form>}
      </article>)}</div>
      <h2 style={{marginTop:24}}>Publicidade de empresas</h2>
      {bannerError&&<p className="cs-error">Banners indisponíveis. Confira a instalação do módulo.</p>}
      <form action={addBanner} className="cs-card cs-proposal-card">
        <label className="cs-form-label">Empresa<input name="company" required maxLength={80}/></label>
        <label className="cs-form-label">Chamada do anúncio<input name="headline" required maxLength={140}/></label>
        <label className="cs-form-label">Link HTTPS<input name="url" type="url" required maxLength={500}/></label>
        <label className="cs-form-label">Pacote<select name="days">{partnerPlans.map(p=><option key={p.days} value={p.days}>{p.name} · {p.days} dias · {money(p.cents)}</option>)}</select></label>
        <button type="submit" className="cs-button cs-button-orange">Publicar banner aprovado</button>
      </form>
      <div className="cs-info-list" style={{marginTop:16}}>{(banners||[]).map(b=><article className="cs-card cs-proposal-card" key={b.id}><h3>{b.company}</h3><p>{b.headline}</p><p>Até {dateLabel(b.ends_at)} · {b.enabled&&Date.parse(b.ends_at)>Date.now()?"Ativo":"Inativo"}</p>
        {b.enabled&&<form action={disableBanner}><input type="hidden" name="id" value={b.id}/><button className="cs-button cs-button-outline">Desativar</button></form>}
      </article>)}</div>
    </div>
  </main>;
}
