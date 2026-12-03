import Link from "next/link";
import {AppFrame} from "@/components/conectaserv-ui";
import {partnerPlans,money} from "@/lib/divulgacao";
export default function Advertise(){
  return <AppFrame active="inicio" title="Anuncie no Manda Fazer">
    <h1 className="cs-top-title">Anuncie sua empresa</h1>
    <p className="cs-hint">Publicidade discreta no rodapé da plataforma, identificada como anúncio. Sem interromper a busca de profissionais.</p>
    <div className="cs-info-list">{partnerPlans.map(p=><article className="cs-card cs-proposal-card" key={p.name}>
      <span className="cs-chip">{p.days} dias</span><h3>{p.name}</h3><strong style={{fontSize:26}}>{money(p.cents)}</strong>
      <p>Banner rotativo com nome, oferta e link para a empresa, sujeito a aprovação.</p>
      <Link className="cs-button cs-button-outline" href="/suporte">Solicitar pelo atendimento</Link>
    </article>)}</div>
    <p className="cs-hint">Preços de lançamento. Informe no atendimento o nome da empresa, região, anúncio e pacote desejado. A ativação depende da aprovação da equipe.</p>
  </AppFrame>;
}
