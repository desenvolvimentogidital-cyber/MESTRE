# Checklist operacional de lançamento — 12/12/2026

## Confirmado
- Publicação da revisão operacional 30772c49bb6432162bf309f89e199162ec7692ef aprovada pela Vercel e pelos dois workflows do GitHub.
- Migração launch_least_privilege aplicada no Supabase e verificada: visitantes sem login não têm privilégios diretos nas tabelas privadas, e a leitura pública de avaliações não inclui identificadores de cliente e pedido para anon. Campos de moderação e data de avaliação não são graváveis por clientes.
- Busca pública, publicidade ativa e criação de avaliação pelo cliente proprietário passaram em teste com rollback; pedido e campanha reais preservados.
- A proteção de métricas, a retenção e o diagnóstico push das revisões anteriores permanecem instalados.
- Não foram alteradas as credenciais, a identidade do responsável ou a configuração de cobrança.

## Bloqueios operacionais
1. Trocar a senha administrativa antiga pela tela /admin/seguranca; usar senha única e não compartilhar. O endereço administrativo deve ser controlado pelo proprietário.
2. Preencher e confirmar nome/razão social e e-mail oficial em /admin#configuracoes. Não publicar dados presumidos.
3. Configurar SMTP de produção e URLs autorizadas no Supabase. Testar envio, recuperação e confirmação antes de mudar a configuração global de confirmação de e-mail. A recuperação já tem interface no aplicativo, mas o envio padrão não é destinado à produção.
4. Homologar no aparelho: solicitar teste push em /perfil, fechar sem sair, conferir aviso; aprovar campanha pendente como administrador; concluir serviço de teste e avaliar como cliente.
5. Confirmar que o plano de hospedagem permite a finalidade comercial. Não contratar plano pago sem autorização.
6. Revisar avisos residuais do Supabase (funções públicas privilegiadas intencionais, pg_net, proteção nativa contra senhas vazadas). A proteção RLS não deve ser removida para silenciar avisos. A revisão não certifica segurança absoluta.

Enquanto esses pontos não forem validados, manter lançamento em homologação, sem cobrar planos ou anunciar abertura comercial ampla.
