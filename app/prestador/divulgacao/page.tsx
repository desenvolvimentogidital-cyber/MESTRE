import Link from "next/link";
import {redirect} from "next/navigation";
import {AppFrame,Icon} from "@/components/conectaserv-ui";
import {createClient} from "@/lib/supabase/server";
import {plans,money} from "@/lib/divulgacao";
import {revalidatePath} from "next/cache";

async function requestPlan(form:FormData){
  "use server";
  const db=await createClient();
  const {data:{user}}=await db.auth.getUser();
  if(!user)redirect("/acesso?redirectTo=/prestador/divulgacao");
  const tier=Number(form.get("tier"));
  if(!plans.some(p=>p.tier===tier))redirect("/prestador/divulgacao?erro=1");
  const {error}=await db.from("promotion_campaigns").insert({provider_id:user.id,tier});
  if(error)redirect("/prestador/divulgacao?erro=1");
  revalidatePath("/prestador/divulgacao/campanhas");
  redirect("/prestador/divulgacao/campanhas");
}
export default async function PromotionPlans({searchParams}:{searchParams:Promise<{erro?:string}>}){
  const db=await createClient();
  const {data:{user}}=await db.auth.getUser();
  if(!user)redirect("/acesso?redirectTo=/prestador/divulgacao");
  const {data:provider}=await db.from("provider_profiles").select("is_active,is_suspended").eq("user_id",user.id).maybeSingle();
  if(!provider)redirect("/prestador");
  const {erro}=await searchParams;
  return <AppFrame active="perfil" title="Divulgar meu perfil">
    <Link href="/prestador" className="cs-small-link">← Área profissional</Link>
    <h1 className="cs-top-title" style={{marginTop:16}}>Divulgue seu trabalho</h1>
    <p className="cs-hint">Seu perfil gratuito continua nas buscas. Escolha um período de divulgação sem renovação automática.</p>
    <Link className="cs-button cs-button-outline" href="/prestador/divulgacao/campanhas">Acompanhar minhas campanhas <Icon name="arrow" size={17}/></Link>
    {erro&&<p className="cs-error" role="alert">Não foi possível solicitar o pacote. Confira se já existe uma solicitação pendente e se seu perfil está ativo.</p>}
    <div className="cs-info-list" style={{marginTop:16}}>
      {plans.map(p=><article key={p.tier} className="cs-card cs-proposal-card">
        <span className="cs-chip">Nível {p.tier} · {p.days} dias</span><h3>{p.name}</h3>
        <strong style={{fontSize:28}}>{money(p.cents)}</strong><p>{p.description}</p>
        <form action={requestPlan}><input type="hidden" name="tier" value={p.tier}/>
          <button type="submit" className="cs-button cs-button-orange" disabled={!provider.is_active||provider.is_suspended}>Solicitar pacote</button>
        </form>
      </article>)}
    </div>
    <p className="cs-hint" style={{marginTop:16}}>Solicitação sem cobrança automática. A equipe confirma o pagamento e ativa a divulgação. Destaque não garante contratação nem altera avaliações ou verificação.</p>
  </AppFrame>;
}
