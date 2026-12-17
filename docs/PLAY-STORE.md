# MandaFazer — preparação para Google Play
Status: candidato, não liberado. Não declarar conformidade antes dos testes.

## Bloqueios de lançamento
- SQL de bloqueio aplicado e teste transacional aprovado no Supabase; ainda falta homologar UI em dispositivo. Testar A bloqueia B, B bloqueia A, desbloqueio unilateral, tentativa de terceiro, acesso anônimo, inserção direta de mensagens e ausência de regressão. O histórico anterior permanece consultável para denúncia. O bloqueio impede novas mensagens em qualquer conversa entre o par; não equivale a impedir propostas ou visibilidade pública.
- Exclusão: /excluir-conta permite iniciar pedido com ou sem login e usa o canal privado existente. O administrador deve verificar titularidade de forma segura, inventariar dados e arquivos, definir retenção legal, revogar sessões, excluir conta Auth e dados associados e confirmar o resultado. Não fechar protocolo como resolvido antes da execução comprovada. Nunca aceitar apenas o endereço fornecido como prova de identidade. Testar em conta descartável antes de liberar.
- Preencher identidade legal e e-mail real em /admin#configuracoes.
- Revalidar RLS, privilégios de funções, senhas, recuperação de conta, fila de push e entrega em aparelho.
- Migrações presentes no histórico de produção reconciliadas nesta branch; ainda falta teste de reconstrução do banco vazio.
- Fixar lockfile e executar análise de dependências.
- Verificar condições de hospedagem para uso comercial.
- Para TWA: escolher applicationId definitivo, domínio HTTPS estável, target SDK conforme regra atual do Play Console, assinatura de upload sob controle do proprietário, Digital Asset Links com impressão digital da assinatura do Google Play; testar links, navegação, push, acessibilidade, modo offline, atualização e dispositivos.
- Gerar APK de teste e AAB de release assinado, conferir com bundletool. O workflow Android foi adicionado; aguardar resultado e assinatura de publicação.
- Preencher Data Safety conforme dados realmente coletados/compartilhados e retenção; classificação indicativa, publicidade, acesso de revisores e URL pública de exclusão.
- Se houver venda de destaque digital dentro do app, avaliar regras de faturamento Google Play antes de ativar pagamento. Não ativar cobranças neste candidato.
- Testes fechados conforme tipo e data da conta de desenvolvedor; só o titular pode validar identidade, aceitar contratos e enviar a versão à loja.

## Texto preliminar para a ficha
Nome: MandaFazer
Descrição curta: Encontre profissionais, solicite orçamentos e acompanhe seus serviços.
Descrição: O MandaFazer conecta clientes e profissionais. Pesquise serviços e especialidades, publique pedidos, receba propostas e converse diretamente com profissionais. Acompanhe contratações e avaliações em um só lugar. Profissionais podem divulgar seu perfil e encontrar oportunidades. A disponibilidade depende da sua região.

## Evidências
- Validar lint/build e rotas no CI.
- Capturar telas reais do app Android empacotado.
- Registrar resultado, versão/commit, aparelho e data de cada teste. Não marcar verde sem evidência.
