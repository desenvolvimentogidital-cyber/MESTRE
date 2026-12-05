import {updatePromotionCampaign} from "@/app/admin/promotion-actions";
export function PromotionDecision({id,origin,pending}:{id:string;origin:"home"|"commercial";pending:boolean}){
  return <div style={{display:"flex",flexWrap:"wrap",gap:8,marginTop:12}}>
    {pending&&<form action={updatePromotionCampaign}>
      <input type="hidden" name="id" value={id}/>
      <input type="hidden" name="origin" value={origin}/>
      <input type="hidden" name="status" value="active"/>
      <button type="submit" className="cs-button cs-button-orange">Confirmar e ativar</button>
    </form>}
    <form action={updatePromotionCampaign}>
      <input type="hidden" name="id" value={id}/>
      <input type="hidden" name="origin" value={origin}/>
      <input type="hidden" name="status" value="cancelled"/>
      <button type="submit" className="cs-button cs-button-outline">{pending?"Recusar":"Encerrar agora"}</button>
    </form>
  </div>;
}
export function PromotionFeedback({erro,sucesso}:{erro?:string;sucesso?:string}){
  const errors:Record<string,string>={
    pedido:"Não foi possível identificar a solicitação. Atualize a página e tente novamente.",
    ativa:"Este profissional já possui uma campanha ativa. Aguarde o vencimento ou encerre a anterior.",
    perfil:"O perfil profissional está pausado ou suspenso.",
    alterado:"A solicitação já foi alterada. Confira seu status atualizado.",
    banco:"Não foi possível gravar a decisão no banco. Tente novamente.",
    "1":"Não foi possível concluir a operação. Confira os dados."
  };
  return <>{erro&&<p className="cs-error" role="alert">{errors[erro]||errors["1"]}</p>}
    {sucesso==="active"&&<p className="cs-success" role="status">Campanha ativada. O prazo de divulgação já começou.</p>}
    {sucesso==="cancelled"&&<p className="cs-success" role="status">Solicitação encerrada ou recusada com sucesso.</p>}</>;
}
