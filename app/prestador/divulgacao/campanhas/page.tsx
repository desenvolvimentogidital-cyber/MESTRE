import Link from "next/link";
import {redirect} from "next/navigation";
import {AppFrame} from "@/components/conectaserv-ui";
import {createClient} from "@/lib/supabase/server";
import {plans,money,dateLabel,daysLeft} from "@/lib/divulgacao";
export const dynamic="force-dynamic";
export default async function Campaigns(){
  const db=await createClient();
  const {data:{user}}=await db.auth.getUser();
  if(!user)redirect("/acesso?redirectTo=/prestador/divulgacao/campanhas");
  const {data:provider}=await db.from("provider_profiles").select("user_id").eq("user_id",user.id).maybeSingle();
  if(!provider)redirect("/prestador");
  const {data,error}=await db.from("promotion_campaigns").select("id,tier,status,price_cents,starts_at,ends_at,created_at").eq("provider_id",user.id).order("created_at",{ascending:false});
  const {data:metrics,error:metricError}=await db.rpc("my_promotion_metrics");
  const counts=new Map((metrics||[]).map((m:{campaign_id:string;views:number;clicks:number})=>[m.campaign_id,m]));
  return <AppFrame active="perfil" title="Minhas divulgações">
    <Link href="/prestador/divulgacao" className="cs-small-link">← Ver pacotes</Link>
    <h1 className="cs-top-title" style={{marginTop:16}}>Minhas divulgações</h1>
    <p className="cs-hint">Acompanhe prazo, status e alcance de cada campanha.</p>
    {error&&<p className="cs-error">Não foi possível carregar as campanhas.</p>}
    {!error&&!data?.length&&<div className="cs-empty"><h2>Nenhuma campanha</h2><p>Escolha um pacote para divulgar seu perfil.</p></div>}
    {metricError&&<p className="cs-hint">Métricas temporariamente indisponíveis.</p>}
    <div className="cs-info-list">
      {(data||[]).map(c=>{
        const p=plans.find(p=>p.tier===c.tier);
        const active=c.status==="active"&&c.ends_at&&Date.parse(c.ends_at)>Date.now();
        const status=c.status==="pending"?"Aguardando ativação":active?"Ativa":c.status==="cancelled"?"Cancelada":"Encerrada";
        const m=counts.get(c.id) as {views:number;clicks:number}|undefined;
        return <article className="cs-card cs-proposal-card" key={c.id}>
          <span className="cs-chip">{status}</span><h3>{p?.name||"Divulgação"} · {money(c.price_cents)}</h3>
          {c.starts_at&&c.ends_at&&<p>{dateLabel(c.starts_at)} a {dateLabel(c.ends_at)}</p>}
          {active&&<><strong>{daysLeft(c.ends_at)} dia(s) restante(s)</strong><progress max={p?.days||30} value={Math.max(0,(p?.days||30)-daysLeft(c.ends_at))} style={{width:"100%"}}/></>}
          <div className="mf-workspace-stats">
            <div className="mf-stat"><small>Exibições de contas conectadas</small><strong>{metricError?"—":m?.views||0}</strong></div>
            <div className="mf-stat"><small>Cliques de contato</small><strong>{metricError?"—":m?.clicks||0}</strong></div>
          </div>
        </article>;
      })}
    </div>
    <p className="cs-hint">Contamos até uma exibição e um clique por conta autenticada, campanha e dia. Visitantes sem login e o próprio profissional não entram nas métricas. Cliques não representam contratações confirmadas; as métricas são estimativas, não garantia de alcance.</p>
    <Link href="/prestador/divulgacao" className="cs-button cs-button-orange">Escolher outro pacote</Link>
  </AppFrame>;
}
