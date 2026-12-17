# Google Play — levantamento preliminar de dados
Não enviar automaticamente ao Play Console. Confirmar coleta, compartilhamento, finalidade, obrigatoriedade e retenção com o operador e infraestrutura reais.

| Categoria a verificar | Evidência no aplicativo |
|---|---|
| Nome, e-mail, telefone | Cadastro e perfil; telefone opcional conforme fluxo |
| Identificadores de conta | Supabase Auth, associação de perfis e métricas |
| Localização aproximada | Cidade e UF informadas; verificar permissões e eventual localização precisa |
| Mensagens | Chat entre cliente e profissional |
| Fotos e arquivos | Anexos opcionais nos pedidos |
| Conteúdo de usuário | Pedidos, propostas, avaliações, denúncias, suporte |
| Interações | Métricas de divulgação para contas autenticadas |
| Identificadores de dispositivo | Subscrições de Web Push; revisar dados do navegador |
| Diagnóstico e segurança | Logs de infraestrutura e autenticação, revisar retenção |
| Pagamento | Não ativado no candidato |

Fornecedores identificados: Supabase, Vercel, Pwned Passwords; navegador/provedor push conforme dispositivo. Verificar se cada transferência é compartilhamento conforme definição do Google, não presumir. A confirmação de transporte cifrado, exclusão efetiva e política publicada exige evidência. Informar URL definitiva da página de exclusão quando publicada.

## Publicação
Não criar conta, assinar AAB de produção ou enviar app antes da autorização final do proprietário. O APK debug é exclusivamente para testes; não confundir com versão de loja.
