# Central Financeira e Catraca Digital da Uti Like

## Estado da entrega

Implementação local parcial em 02/12/2026. A área administrativa e os caminhos de consulta e registro foram implementados. O banco de homologação ainda requer a migration 026 para persistir e consultar o novo módulo. Nenhuma movimentação demonstrativa foi inserida.

A auditoria no PostgreSQL `utilike_local` foi feita em modo somente leitura. Confirmou `checkout_uk.pedidos`, `pedido_itens`, as tabelas de Status da Compra, `contas`, `afiliados`, o ledger e os pagamentos Pix de afiliados. A tabela `public.uk_cupom_utilizacoes` e o schema novo estavam ausentes. O código do checkout ainda não oferece um caminho completo de confirmação e conciliação pelo Mercado Pago.

## Implementação e fontes

- A página Financeiro reutiliza a autenticação administrativa e os estilos da Uti Like. Tem 12 áreas, filtros com America/Recife, carregamento sob demanda e paginação nas listas. O acesso está na Administração. A interface e as APIs administrativas exigem autorização no servidor.
- O marco de início é configurável por ambiente. Uma vez vigente, fica bloqueado para preservar o histórico. O modo local registra homologação. A coleta e marcação oficial dependem de `UTI_LIKE_FINANCEIRO_OFICIAL=true` e do marco configurado.
- O faturamento considera a confirmação confiável do gateway, com referência externa e procedência oficial marcada pelo servidor. Pedidos pendentes, rascunhos de teste, pedidos da conta administrativa e registros sem procedência oficial ficam fora da apuração de vendas pagas. O valor contratado após descontos usa o total histórico, sem deduzir o cupom uma segunda vez. Reembolso parcial sem valor liquidado deixa a receita correspondente indisponível.
- O checkout conserva preço e quantidade da venda no snapshot já existente. Para novos pedidos marcados, a Central guarda fornecedor, categoria, custo previsto e reserva logística somente quando a fonte está presente e corresponde à variante. Os dados realizados não são preenchidos com estimativas ou com a precificação atual.
- Vendas de afiliados são agrupadas pelo afiliado diretamente atribuído ao pedido. O detalhe das comissões consulta o ledger por situação. O valor de comissões com baixa usa os vínculos entre ledger e Pix confirmado no período, separado da constituição.
- Cupons utilizados são consultados junto com pedidos confirmados. O relatório traz orçamento, desconto e utilização registrada. Reservas não entram como desconto realizado.
- Metas e despesas possuem edição versionada, trilha administrativa e bloqueio de históricos encerrados. Despesas têm competência, vencimento, valor original e conversão informada, quando necessária. A baixa registra pagamento já realizado. A geração do próximo lançamento mensal é manual e idempotente por ocorrência.
- A área de caixa distingue despesas pagas e obrigações pendentes. Recebimentos conciliados, saldo bancário, custos realizados e lucro apresentam dados indisponíveis quando a fonte não existe.
- O CSV usa período, ambiente, data de emissão e os mesmos dados da consulta paginada. Despesas exportam somente as colunas gerenciais. O relatório em PDF é obtido pela impressão do navegador. Excel nativo não foi incluído.

## Catraca Digital

A coleta usa páginas e eventos comerciais permitidos pelo servidor. Uma visita à vitrine pode gerar uma visualização agregada sem cadastro, sacola ou compra. O navegador agrupa até 20 eventos por envio. O servidor deduplica pelo identificador do evento e separa homologação e oficial. O relógio do servidor define a data do evento.

- Sem permissão de medição pseudonimizada, registra apenas evento, área, origem categórica, classe de largura de tela e indicador de autenticação. O IP é usado apenas em memória para limitar volume, sem persistência analítica.
- Com permissão explícita, a identificação aleatória por navegador vence no cliente em 90 dias. A sessão por aba tem encerramento lógico após 30 minutos de inatividade. O PostgreSQL recebe somente hashes HMAC separados por ambiente. A revogação remove os identificadores do navegador e dos eventos ainda na fila.
- A coleta exclui páginas administrativas, perfis administrativos autenticados, bots identificáveis, chamadas de outra origem e testes automatizados identificáveis. Nenhum texto pesquisado, formulário, URL completa, dado bancário ou token de login entra no registro.
- A coleta ocorre em lote, sem heartbeat, com descarte da fila em falhas de rede e sem bloquear a aplicação. O banco tem índices de período e consultas agregadas. A retenção e consolidação de registros persistidos precisam ser aprovadas antes da ativação oficial. O código ainda não executa expurgo.
- Compradores e pedidos pagos são apurados no backend. A sessão convertida e a taxa de conversão continuam indisponíveis até haver vínculo confiável entre sessão e pagamento confirmado.

## Rotas

Todas as rotas abaixo usam o prefixo `/api/financeiro`. A ingestão pública recebe somente eventos categóricos. As demais exigem administrador.

| Método | Rota | Uso |
|---|---|---|
| POST | `/catraca/eventos` | Eventos comerciais em lote |
| GET, PUT | `/operacao` | Consulta e configuração do marco |
| GET | `/consulta/:area` | Indicadores e tabelas filtradas |
| POST | `/metas`, `/despesas` | Registro auditado |
| PATCH | `/metas/:id`, `/despesas/:id` | Revisão, cancelamento e baixa de despesa |
| POST | `/despesas/:id/recorrer` | Próxima ocorrência mensal |
| GET | `/relatorios/:area.csv` | CSV protegido |

## Situação dos vinte pontos

| Ponto | Classificação | Evidência ou dependência |
|---|---|---|
| 01 Auditoria | Concluído e testado | Estruturas do PostgreSQL local confirmadas somente por leitura. |
| 02 Inicialização | Concluído, aguardando homologação | Sem seeds, marco configurável e bloqueio após início. Testado com banco simulado. |
| 03 Acesso | Concluído, aguardando homologação | Atalho Administração, portão da página e API com resposta 401/403 em teste HTTP. |
| 04 Layout | Concluído e testado | Chrome a 1366 e 390 px em localhost com API simulada. |
| 05 Áreas | Concluído, aguardando homologação | Doze áreas, consulta sob demanda e filtros preservados na navegação. |
| 06 Dashboard | Parcialmente concluído | Contagens e valores consultáveis. Liquidação, tributos e custos realizados pendentes. |
| 07 Metas | Parcialmente concluído | Cadastro, histórico e progresso dos indicadores com fonte. Lucro e conversão dependem de bases futuras. |
| 08 Histórico | Parcialmente concluído | Seis agrupamentos e intervalo anterior de mesma duração. Faltam comparações de exercícios e composição financeira completa. |
| 09 Gráficos | Parcialmente concluído | Faturamento, acesso diário e despesas por categoria. Faltam gráficos de lucro, composição e funil vinculado. |
| 10 Resultado financeiro | Parcialmente concluído | Receita contratada e despesas separadas. Resultado definitivo depende de custos realizados, reembolsos e liquidação. |
| 11 Preservação histórica | Parcialmente concluído | Preços e quantidades existentes, snapshot futuro de fornecedor e estimativas. Custos realizados, taxas e tributos históricos não foram retropreenchidos. |
| 12 Afiliados | Parcialmente concluído | Cadastro por situação, vendas diretamente atribuídas e comissão por estado. Homologação do ledger e filtros detalhados pendentes. |
| 13 Fretes e cupons | Bloqueado | Relatório preparado. Migration 024 ausente em `utilike_local` e consumo definitivo no pedido pendente. |
| 14 Produtos e fornecedores | Parcialmente concluído | Rankings de faturamento, unidades e custo previsto. Margens, devoluções e prazo real não apurados. |
| 15 Caixa | Parcialmente concluído | Baixas de despesas e vencimentos. Falta conciliação, contas a receber e saldo efetivo. |
| 16 Despesas | Concluído, aguardando homologação | Registro, revisão, cancelamento, baixa e próxima ocorrência mensal. Sem recorrência automática. |
| 17 Catraca Digital | Parcialmente concluído | Coleta categórica, consentimento, sessões e relatórios. Faltam persistência homologada, vínculo com pagamento e retenção operacional. |
| 18 Clientes | Parcialmente concluído | Total cadastral, novos registros marcados e compradores por frequência no período. Faltam coortes, inatividade e taxa de recompra histórica. |
| 19 Relatórios | Parcialmente concluído | CSV e impressão para PDF; exportação por página. Faltam Excel nativo e relatório consolidado completo. |
| 20 Banco, segurança e paridade | Parcialmente concluído | Migration preparada, acesso administrativo, consulta parametrizada, auditoria e índices. Paridade em PostgreSQL após migration e futuro Neon/Render pendentes. |

## Arquivos e verificação

Criados `financeiro-routes.js`, `financeiro-consultas.js`, `financeiro-origens.js`, `public/financeiro.html`, `public/financeiro.css`, `public/financeiro.js`, `database/026_central_financeira_catraca.sql`, `tests/financeiro.test.js`, este relatório e as evidências. Atualizados `server.js`, `uk-central-routes.js`, `checkout-uk-routes.js`, `public/admin.html`, `public/cupons.html`, `public/vitrine-uk.js`, `public/vitrine-visitas-uk.js` e arquivos de continuidade. As dependências de cadastro e checkout se limitam ao registro de procedência e snapshot.

Os seis testes focados passaram. Eles cobrem autorização, estado vazio, marco protegido, versões, auditoria, CSV, isolamento de tráfego, recusa de pagamento pelo navegador e preservação histórica. A suíte completa registrou 144 testes aprovados e as mesmas nove falhas legadas identificadas antes deste gatilho. `npm.cmd run check`, as verificações de sintaxe e `git diff --check` passaram. A validação de layout usou respostas simuladas, sem gravação no banco.

- [Desktop 1366 px](evidencias-financeiro/financeiro-1366.png)
- [Mobile 390 px](evidencias-financeiro/financeiro-390.png)

## Aplicação e futura publicação

A [migration 026](../database/026_central_financeira_catraca.sql) acrescenta o schema `uk_financeiro` sem reescrever os registros existentes. Depende das tabelas de pedidos e itens do Checkout UK, incluindo sua restrição de unicidade de pedido, produto e variante. As consultas de comissões e cupons também dependem da presença das migrations correspondentes. A 026 não depende da 023.

Com autorização específica, conferir dependências e backup, aplicar a 026 somente em `utilike_local` e homologar permissões, configuração de marco, metas, despesas, coleta e consultas. Em caso de reversão, desativar a coleta e desfazer a publicação do código primeiro. Preservar e exportar histórico e auditoria antes de qualquer alteração estrutural de reversão.

Antes de publicar, concluir a integração confiável de pagamento e liquidação, decidir retenção analítica, homologar com registros autorizados e revisar a pertinência da migration 024. Em produção, revisar e aplicar a migration no Neon e publicar código no Render como ações separadas. Manter a flag oficial desativada até validar as permissões, fontes e marco. Preservar os dados do Neon e excluir dados de homologação da transferência.

Nenhuma migration, cobrança, pedido real a fornecedor, commit, push ou deploy foi realizado. O gatilho segue em homologação.
