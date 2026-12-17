# Evidências 17/12/2026
- CI do primeiro candidato: sucesso nos workflows 50041018662 e 50041018666.
- Supabase: migration 20261217112400 mandafazer_user_contact_blocking aplicada. Teste transacional passou: bloqueio por ambas as partes, mensagem negada pelo trigger, desbloqueio unilateral, terceiro negado e nenhum bloqueio persistido pelo teste. RPC indisponível a anon e leitura direta da tabela negada ao papel authenticated.
- Solicitação de exclusão: teste do RPC submit_support_ticket criou protocolo de privacidade e fila aberta; teste revertido sem registro residual. Isso NÃO equivale à exclusão efetiva da conta.
- Android: projeto TWA com API 36 e pipeline de APK debug + bundle release não assinado. Aguardam resultado de compilação, vínculo Digital Asset Links e teste físico.
- Identificação legal, política de retenção/exclusão efetiva, verificação de titular, assinatura final e Play Console permanecem bloqueios. Não usar dados fictícios ou remover contas reais em testes.

- Android: builds 50086787881 e 50086797644 concluídos com sucesso; APK debug assinado e verificado pelo apksigner, target API 36. AAB release sem assinatura. minSdk 24. Testes em dispositivo e Digital Asset Links pendentes.
- Validação web do mesmo commit fa02c2e aprovada (50086798113), diagnóstico de URLs aprovado (50086797807).
- Adicionados controles administrativos de exclusão, roteiro operacional, levantamento preliminar Data Safety e workflow Chromium mobile/desktop. Aguardar evidências da execução.
- Por decisão do proprietário, assinatura definitiva e registro Play Store só após homologação final.

## Homologação aprovada — 17/12/2026
- Chromium mobile (390 × 844) e desktop (1440 × 900): navegação pública, confirmação de exclusão, controles de cadastro, persistência de tema e proteção de visitante aprovados. Execução 50100913267; evidências visuais artefato 17138966231.
- Validação web 50100913322 e diagnóstico 50100913311 aprovados. PR #24 integrado à branch de preparação em 9e7b53a. Não integrado à main.
- Teste SQL com três identidades sintéticas não persistidas: gatilhos de perfil, criação de pedido como cliente, duas propostas como profissionais, decisão de terceiro negada, aceite único e rejeição da outra proposta, criação de conversa, mensagem e leitura, conclusão e recusa de mensagem após conclusão, cancelamento de pedido novo, remoção em cascata de perfil/pedidos/propostas/conversa/mensagem de conta sintética e preservação dos dois outros perfis. Resultado marketplace_flow_and_synthetic_cascade_passed. Transação revertida, nenhuma conta real excluída.
- Teste de cascata não valida revogação de tokens, arquivo físico nos buckets profile-media/request-files, retenção legal ou processo de atendimento da solicitação. Esses itens continuam pendentes.
- Não confundir testes de autorização no banco com teste de autenticação real, entrega de push ou homologação de APK em aparelho.

## Bloco ampliado de homologação
- Builds web, Android, navegador e diagnóstico do commit 5b5fe6f aprovados: 50103700865, 50103700846, 50103700948 e 50103700864.
- Migrações 20261217164411 e 20261217164452 aplicadas e verificadas no Supabase. Testes transacionais: prefixo de terceiro negado, prefixo de pedido diferente negado, rascunho invisível para profissional, arquivo inexistente impede publicação, publicação por terceiro negada, publicação idempotente, profissional contratado acessa anexo e cliente terceiro não acessa. Nenhum arquivo físico foi criado no teste; metadados sintéticos revertidos. Teste de upload/download real segue pendente.
- UI de pedido alterada para criar rascunho, anexar e publicar via RPC; arquivos preservados quando a publicação tem resposta incerta. Limites 5 arquivos/15 MB individual/40 MB total. Aguardam novo CI e teste físico.
- Recuperadas do histórico do Supabase quatro migrações ausentes, além das duas novas. Não reaplicar migrações já registradas no banco.
- Storage: request-files privado, profile-media público para divulgação de imagens; nenhuma referência órfã detectada antes das alterações. Exclusão física via Storage API e retenção seguem pendentes.

- Commit b97afb2: quatro pipelines aprovados (50105236855, 50105237123, 50105236927, 50105236867). 12 índices adicionados (11 chaves estrangeiras e busca por caminho de anexo), alerta de FK sem índice eliminado. Permanecem alertas de políticas permissivas e índices ainda não usados; não remover índices apenas por baixa atividade.
- Proteção de encerramento de exclusão aplicada no RPC administrativo e validada: sem nota, fechamento recusado; análise permitida e encerramento sintético com nota auditada. Teste revertido; não prova execução da exclusão.
- Adicionado teste de envio do formulário de exclusão com resposta simulada, medições locais de navegação e auditoria de dependências/lockfile como artefatos. Resultados ainda precisam ser conferidos; nenhum teste simulado usa dados reais.

- Execução 50105993768: navegador mobile e desktop, protocolo de privacidade simulado e medições passaram; npm audit encontrou 1 dependência alta e 1 moderada (Next.js 15.5.28/PostCSS). Atualização para Next.js e eslint-config-next 15.5.31 recomendada pelo audit; nova execução deve confirmar correção. 18 medições sem overflow horizontal, DOMContentLoaded 47–159 ms em localhost, não representa rede real.

- Reforço de autenticação: destinos locais normalizados com rejeição de redirecionamento externo, proteção de origem de mutações de cadastro/senha/logout, cabeçalhos anti-iframe/nosniff/referrer e no-store em páginas privadas. Testes unitários e HTTP adicionados; aguardar CI.
