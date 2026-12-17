# Procedimento de homologação — exclusão de conta
O formulário público /excluir-conta registra uma solicitação, não apaga dados automaticamente. O painel identifica o pedido e começa em análise. Não marcar como resolvido sem execução comprovada.

## Roteiro operacional a validar com conta descartável
1. Registrar o protocolo e conferir a identidade por um meio seguro; nunca presumir identidade apenas pelo e-mail digitado.
2. Inventariar vínculos e arquivos, inclusive buckets request-files e profile-media (prefixo de usuário) e registros em solicitações de suporte, notificações, denúncias, conversas, propostas, perfis e métricas.
3. Determinar retenção legal específica, separar o mínimo necessário, registrar motivo e prazo e informar o titular. Não remover dados de terceiros que devam ser preservados.
4. Revogar sessões, remover arquivos via Storage API e excluir a conta Auth pela operação administrativa suportada. Validar cascatas e verificar registros sem vínculo direto; não considerar só a exclusão do login como conclusão.
5. Confirmar ausência de acesso, arquivos remanescentes, inclusive mídia pública e versões anteriores quando existentes, e dados pessoais sem justificativa de conservação. Registrar a conclusão e comunicar ao titular pelo canal verificado.
6. Testar cliente e profissional descartáveis com pedidos e anexos, conta com solicitação de terceiro e conta com retenção aplicável. Nunca executar este roteiro em conta real sem solicitação comprovada.

## Status
Protocolo de solicitação e fila testados em transação revertida. Exclusão efetiva, políticas de retenção, resposta operacional e teste com anexos seguem pendentes. Esta documentação não é uma política jurídica definitiva.
