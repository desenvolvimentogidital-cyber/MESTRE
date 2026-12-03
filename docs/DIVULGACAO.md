# Divulgação comercial — versão de homologação

Esta branch não cobra dinheiro nem altera a produção. A instalação de SQL é manual e deve ser feita em ambiente de teste antes do merge. Não executar em produção sem revisão e backup. O script está em docs/divulgacao-schema.sql.

## Fluxos
- Profissional ativo solicita um pacote em /prestador/divulgacao. O banco fixa o preço em centavos e limita solicitações pendentes.
- /prestador/divulgacao/campanhas: histórico, dias restantes, exibições estimadas e cliques de contato.
- /admin/divulgacao: somente administrador; confirmar pagamento externo ou cortesia antes de ativar. Períodos iniciam na ativação. Apenas uma campanha ativa por profissional.
- Busca patrocinada conserva filtros e fallback para a busca original; nível 1 prioriza busca, 2/3 também priorizam início. Os resultados são identificados como patrocinados, sem alterar reputação. A ordem dos patrocinados do mesmo nível muda diariamente.
- /anunciar: propostas de pacotes empresariais e contato pelo suporte. Banner textual, rotativo, em fluxo normal de página; sem pop-up. O administrador publica após aprovação, com link HTTPS e prazo. Sem portal empresarial autônomo, imagem de banner ou relatório empresarial nesta primeira versão.
- Métricas estimadas de exibição (interseção de 50%) e clique de contato, deduplicadas por campanha, sessão, dia e tipo. Não representam clientes únicos, conversas ou contratações. Anônimos podem gerar eventos; antes de monetizar, implementar limites antiabuso e retenção de dados, revisar política de privacidade. Não coletar dados de cartão ou Pix nesta versão.

## Testes obrigatórios antes de produção
1. Rodar npm ci, npm run lint, npm run build.
2. Aplicar schema em ambiente separado, verificar advisors do Supabase; testar RPC com anon, cliente, profissional e administrador, inclusive tentativas de acesso cruzado e ativação indevida.
3. Testar pacote pendente, ativação, vencimento, cancelamento, renovação, perfil suspenso, concorrência e retorno à posição orgânica.
4. Testar resultados por cidade/categoria, prioridade dos três níveis e paginação; verificar que não aparece profissional fora do filtro e que selo de verificação permanece independente.
5. Testar contagem de exibição e clique, deduplicação, ausência de autoexposição autenticada e ausência de acesso a sessões. Revisar resistência a eventos fabricados antes de usar as métricas comercialmente.
6. Testar banners ativos, vencidos, desativados, links e rotação, telas pequenas, claro/escuro, navegação e acessibilidade.
7. Validar políticas legais, pagamento, atendimento, reembolso, regras de publicidade, preços e eventual integração Pix/cartão antes de abrir comercialmente.
