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
