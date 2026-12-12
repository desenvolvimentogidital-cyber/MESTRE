import Link from "next/link";
import {AdminWorkspace} from "@/components/admin-workspace";
import {Icon} from "@/components/conectaserv-ui";
import {createClient} from "@/lib/supabase/server";
import {notFound} from "next/navigation";
import {PromotionDecision,PromotionFeedback} from "@/components/admin-promotion-decision";
import {AdminPromotionRefresh} from "@/components/admin-promotion-refresh";
import {plans,money,dateLabel} from "@/lib/divulgacao";

export const dynamic="force-dynamic";
export const revalidate=0;

/** Separate visual portal. Access controlled by admin_members in Supabase. */
export default async function PrivateAdminPage({searchParams}:{searchParams:Promise<{erro?:string;sucesso?:string}>}){
  const db=await createClient();
  const {data:{user},error:authError}=await db.auth.getUser();
  // A visitor or ordinary account must not even see the administrative login gate.
  if(!user||authError)notFound();
  const [{data:member,error:membershipError},{data:profile,error:profileError}]=await Promise.all([
    db.from("admin_members").select("user_id").eq("user_id",user.id).maybeSingle(),
    db.from("profiles").select("account_type").eq("id",user.id).maybeSingle(),
  ]);
  // Only the sole authorized owner has both the admin membership and role.
  // Never render administrative HTML to a guest, client or professional.
  if(!member||membershipError||profileError||profile?.account_type!=="admin")notFound();

  const {data:legal}=await db.from("site_legal_settings").select("operator_name,contact_email").eq("id",1).maybeSingle();
  const {data:pending,count,error:pendingError}=await db.from("promotion_campaigns").select("id,provider_id,tier,price_cents,created_at",{count:"exact"}).eq("status","pending").order("created_at",{ascending:true}).limit(20);
  const ids=[...new Set((pending||[]).map(c=>c.provider_id as string))];
  const {data:providers}=ids.length?await db.from("provider_profiles").select("user_id,display_name").in("user_id",ids):{data:[]};
  const names=new Map((providers||[]).map(p=>[p.user_id,p.display_name]));
  const {erro,sucesso}=await searchParams;
  const badgeStyle={background:"#c62828",color:"#fff",borderRadius:999,minWidth:27,height:27,display:"inline-flex",alignItems:"center",justifyContent:"center",padding:"0 8px",fontSize:14,fontWeight:700} as const;
  return <main className="mf-admin-console">
    <AdminPromotionRefresh/>
    <header className="mf-admin-topbar">
      <div className="mf-admin-ident">
        <span className="mf-admin-ident-symbol" aria-hidden="true"><Icon name="shield" size={24}/></span>
        <div><span className="mf-admin-wordmark">MandaFazer</span><small>ADMINISTRAÇÃO PRIVADA</small></div>
      </div>
      <div className="mf-admin-topbar-actions">
        <span className="mf-admin-restricted"><Icon name="lock" size={15}/> Acesso autorizado</span>
        <form action="/auth/signout" method="post">
          <button type="submit" className="mf-admin-signout"><Icon name="logout" size={16}/> Sair</button>
        </form>
      </div>
    </header>

    <div className="mf-admin-content">
      <div className="mf-admin-breadcrumb"><Icon name="shield" size={14}/> Central privada <span>/</span> Moderação</div>
      <section className="mf-admin-intro">
        <div>
          <span className="mf-admin-label"><Icon name="shield" size={15}/> Área exclusiva do responsável</span>
          <h1>Gestão e segurança</h1>
          <p>Analise solicitações de verificação de profissionais, denúncias e medidas de moderação sem acessar os painéis de clientes ou prestadores.</p>
        </div>
        <span className="mf-admin-intro-icon" aria-hidden="true"><Icon name="shield" size={43}/></span>
      </section>
      <section className="cs-card" style={{padding:16,margin:"16px 0"}}>
        <h2 className="cs-section-title">Preparação para lançamento</h2>
        {(!legal?.operator_name||!legal?.contact_email)&&<p className="cs-error" role="status">Identificação do responsável e contato oficial pendentes. Preencha a aba Configurações antes de divulgar ao público.</p>}
        <Link href="#configuracoes" className="cs-button cs-button-outline">Preencher dados oficiais</Link>
        <Link href="/admin/seguranca" className="cs-button cs-button-outline"><Icon name="lock" size={17}/> Alterar senha administrativa</Link>
      </section>
      <section className="cs-card" aria-labelledby="promotion-queue-title" style={{padding:18,margin:"16px 0"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10}}>
          <h2 id="promotion-queue-title" className="cs-section-title">Solicitações de divulgação</h2>
          {!pendingError&&<span style={badgeStyle} aria-label={String(count||0)+" solicitações pendentes"} aria-live="polite">{count||0}</span>}
        </div>
        <p className="cs-hint">Aguardando sua aprovação. Confirme o pagamento externo ou autorize uma cortesia antes de ativar.</p>
        <PromotionFeedback erro={erro} sucesso={sucesso}/>
        {pendingError&&<p className="cs-error" role="alert">Não foi possível carregar a fila de divulgação.</p>}
        {!pendingError&&!count&&<p>Nenhuma solicitação pendente.</p>}
        <div className="cs-info-list">{(pending||[]).map(c=>{
          const plan=plans.find(p=>p.tier===c.tier);
          return <article key={c.id} className="cs-card cs-proposal-card">
            <h3>{names.get(c.provider_id)||c.provider_id}</h3>
            <p>{plan?.name||"Divulgação"} · {money(c.price_cents)} · {plan?.days||0} dias</p>
            <p className="cs-hint">Solicitado em {dateLabel(c.created_at)}</p>
            <span className="cs-chip">Aguardando aprovação</span>
            <PromotionDecision id={c.id} origin="home" pending/>
          </article>;
        })}</div>
        {Boolean(count&&count>20)&&<p className="cs-hint">Mostrando os primeiros 20 pedidos. Consulte os demais na gestão comercial.</p>}
        <Link href="/admin/divulgacao" className="cs-button cs-button-orange" style={{marginTop:12}}>Gerenciar divulgação e publicidade {!pendingError&&Boolean(count)&&<span style={badgeStyle}>{count}</span>}</Link>
      </section>
      <div className="mf-admin-section-title">
        <span>Fila de análise</span>
        <small>Dados acessíveis somente a contas autorizadas</small>
      </div>
      <AdminWorkspace/>
    </div>
    <footer className="mf-admin-footer">MandaFazer · Central administrativa reservada</footer>
  </main>;
}
