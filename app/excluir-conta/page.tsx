import Link from "next/link";
import {AppFrame} from "@/components/conectaserv-ui";
import {SupportForm} from "@/components/support-form";

export const metadata={title:"Excluir conta | MandaFazer",description:"Solicite a exclusão da sua conta MandaFazer e dos dados associados, mesmo sem estar conectado."};
export default function DeleteAccountPage(){
 return <AppFrame active="perfil" title="Excluir conta">
  <section className="mf-page-heading">
   <h1 className="cs-top-title">Solicitar exclusão da conta MandaFazer</h1>
   <p>Você pode iniciar a solicitação mesmo sem conseguir acessar sua conta. Use o e-mail do cadastro. A equipe verificará sua identidade antes de excluir dados para evitar solicitações indevidas.</p>
   <p>A exclusão é definitiva após a execução. Dados pessoais associados devem ser excluídos, exceto os que precisem ser conservados por obrigação legal ou outra justificativa legítima informada ao titular. Solicitar a exclusão não exclui a conta imediatamente.</p>
   <p>Não envie senhas nem documentos neste formulário. Guarde o protocolo para acompanhar a solicitação pelo suporte.</p>
  </section>
  <SupportForm deletion/>
  <p><Link href="/privacidade">Política de Privacidade</Link> · <Link href="/suporte">Suporte MandaFazer</Link></p>
 </AppFrame>;
}
