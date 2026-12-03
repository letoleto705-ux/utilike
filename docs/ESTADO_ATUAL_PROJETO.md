# Estado atual do projeto

## Entrega integrada de 2026-11-26

- Carrinho UK persistente e neutro quanto à indicação antiga; a referência ativa é aplicada ao checkout.
- `uk_indicacao` é fallback assinado de 15 dias; `uk_sessao` permanece exclusivo para autenticação.
- Produto Teste (`produto-teste`) fica no `localStorage` a R$ 100,00 e não entra em APIs, Neon, fornecedor ou gateway.
- A autorização simulada pelo administrador grava somente resultado local com até três níveis.
- Sintaxe, check do projeto, diff e quatro testes focados passaram; não houve homologação autenticada nem SQL.

## Visão geral

O projeto usa Node.js, Express, PostgreSQL/Neon e frontend HTML/CSS/JavaScript. O ponto de entrada é `server.js`, que serve `public/` e registra APIs de autenticação, vitrine, administração, fornecedores, automação e checkout UK.

## Módulos preservados

- Vitrine e carrinho UK.
- Minha Conta e autenticação.
- Checkout UK em homologação.
- CJ Dropshipping, curadoria, publicação e reprecificação.
- Importação, Cronjob e Precificação Central.
- Robô Copy e Robô Tradutor.
- APIs e dados de afiliados.
- `admin_operacoes.html`, classificado como ativo para operações administrativas.

## Checkout

`public/checkout.html`, `public/checkout-uk.js` e `checkout-uk-routes.js` formam o fluxo oficial atual. O fluxo ainda é de homologação: calcula o subtotal, valida cliente/produtos e pode gravar pedido de teste quando `CHECKOUT_UK_TEST_MODE=true`; não realiza cobrança real.

## Banco e migrações

As migrações 001–008 estão no diretório `database/`. A migração 008 cria o schema `checkout_uk` e foi preservada, mas não foi executada nesta fase. O estado real do Neon não foi consultado.

## Implementado, testado e homologado

- **Implementado:** código dos módulos descritos e rotas registradas.
- **Testado:** sintaxe JavaScript e teste local do publicador do Robô Copy.
- **Homologado:** nenhum fluxo de produção foi homologado nesta limpeza.
- **Pendente:** frete, cupons, pagamento, webhook e validação do checkout UK no Neon de teste.

## Entrega de correção integrada — 2026-11-26

- URL de convite/indicação canonicalizada para remover duplicatas e combinações redundantes; a URL mantém prioridade sobre o fallback `uk_indicacao` de 15 dias e `uk_sessao` continua exclusivo para autenticação.
- Carrinho e Sacola percorrem todas as páginas do catálogo para completar a vitrine espelhada, sem limite artificial de exibição.
- Checkout passou a receber descrição e a enquadrar o conteúdo de produto com quebra segura; Produto Teste é local, ID `produto-teste`, SKU `UTI-TESTE-100`, valor fixo de R$ 100,00.
- Chaves locais do Produto Teste: `uk_produto_teste_v1`, `uk_produto_teste_id_v1`, `uk_produto_teste_sku_v1` e `uk_produto_teste_resultado_v1`. A autorização dos três níveis é somente local do navegador e foi protegida contra envio ao Neon.
- Testes: `node --check` nos arquivos alterados, `npm.cmd run check`, `node --test tests/entrega-integrada.test.js` e `git diff --check` passaram. `npm test` não existe no `package.json`.
- Nenhum SQL, pagamento, commit, push ou deploy foi executado; não houve homologação autenticada contra Neon/Render.

## Próximo gatilho

CHECKOUT: validar o schema 008 em branch de teste e completar o fluxo sem cobrança real antes de qualquer integração de pagamento.

## Investigação de estabilidade após c31d5eb

O commit c31d5eb apresenta localmente `ReferenceError` na inicialização por remoção da função compartilhada `lerCatalogoPublico`. A correção local restaura as duas funções de catálogo e o filtro compartilhado; a inicialização e rotas selecionadas foram verificadas com banco simulado, sem SQL real. Os logs completos do Render ainda são necessários para confirmar a exceção observada no deploy; os fluxos autenticados e o ambiente de produção não foram homologados.

## Homologação incremental do PostgreSQL local — 2026-11-29

- O iniciador oficial [INICIAR_UTI_LIKE_LOCAL.bat](../INICIAR_UTI_LIKE_LOCAL.bat) iniciou o servidor em `localhost:3000` exclusivamente contra `127.0.0.1:5432/utilike_local`, sem alterar o arquivo do iniciador.
- O [server.js](../server.js) passou a recusar conexão remota em modo local, validar o schema necessário sem DDL no startup e preservar o catálogo JSON local quando `importacao_urls` está vazio.
- As migrations 014, 015, 016, 017 e 018 foram executadas somente no PostgreSQL local após backup verificado. A 017 permanece como rascunho não publicado.
- Foram homologados localmente saúde do banco, catálogo público, login, cadeia de três níveis, comunicados com leitura individual, política financeira, ciclo fechado, pagamento simulado idempotente e persistência após reinício.
- O banco local contém somente dados fictícios de homologação criados nesta etapa: três afiliados, um comunicado, uma política, um ciclo fechado e um pagamento simulado confirmado.
- O catálogo contém 75 itens na fotografia local; três itens não-CJ foram retornados publicamente. Os 72 itens CJ permanecem bloqueados pelo portão seguro por dependências de schema/curadoria/tradução, sem importação ou publicação automática.
- Esta etapa não acessou Neon/Render, não alterou produção, não executou pagamentos reais, checkout/gateway, Cronjob ou robôs.
- Testes automatizados: check do projeto, sintaxe e diff passaram; o conjunto focado teve 20 aprovados e 8 falhas legadas em `tests/checkout-sacola.test.js`, fora do núcleo da integração local.
- Situação: implementação local parcial e preparada para avaliação; não considerar produção homologada.
## Central de Pagamentos — estado em 2026-11-30

O núcleo de afiliados possui uma Central de Pagamentos integrada ao ledger financeiro 015. A migration incremental 019 foi aplicada somente em `utilike_local` após backup em `../.backups/central-pagamentos-20261130/utilike_local.dump`. A fila usa ciclos fechados, Meta A/B, paginação, busca e situação; a confirmação manual baixa somente os lançamentos vinculados, em transação, sem transferência Pix por API.

O fluxo foi testado com dados fictícios e os dados temporários foram removidos. O pagamento histórico de homologação sem lançamentos foi preservado para auditoria; novas rotas não permitem reproduzir essa inconsistência. A rede do afiliado apresenta Filhos e Netos separadamente, com paginação e sem dados sensíveis.

Implementado e testado localmente; ainda depende de homologação visual final em `localhost:3000` com o iniciador oficial. Neon, Render e produção não foram acessados.

## Entrada de afiliados, regulamento e gestão local — 2026-11-30

Implementado localmente o fluxo separado de cliente/afiliado, a página pública de termos versionados, validação server-side por versão/hash/token, notificações idempotentes na Central do cliente, aba administrativa independente com paginação 25, raiz CENTRAL e correção transacional de vigência de políticas. A migration 020 foi aplicada somente em 'utilike_local'.

Após backup verificável em '.backups/afiliados-correcao-20261130/utilike_local.dump', foram removidos somente 'homolog-a', 'homolog-b', 'homolog-c', dependentes e pagamento isolado; Ricardo Santos e auditorias legítimas foram preservados. A única minuta local continua 'rascunho'; não foi publicada automaticamente. Sintaxe, check, diff e 16 testes focados passaram. A homologação visual/autenticada e a validação runtime/browser permanecem pendentes; Neon, Render e produção não foram acessados.

## Correção da rede relativa — 2026-11-30

A Minha Rede agora usa somente a consulta financeira paginada para o afiliado autenticado, com Filhos e Netos separados, patrocinador direto e proteção contra respostas fora de ordem. A rota administrativa não é usada como rede pessoal. A aba administrativa foi renomeada para Central de Pagamentos e a gestão cadastral permanece no resumo administrativo.

A auditoria somente leitura confirmou `homolog-a → homolog-b → homolog-c` e preservou o pagamento histórico confirmado de `homolog-c`, sem vínculos de ledger. Nesta correção não houve escrita no banco nem criação de dados fictícios. A validação visual autenticada continua pendente.

## Ponto 01 — Meu Desempenho e detalhes das comissões — 2026-12-01

Implementado exclusivamente na área individual do afiliado. A aba Meu Desempenho identifica o ciclo 22–21, consulta vendas diretas e distingue comissões apuradas, pendentes, canceladas, acumuladas, liberadas e total a receber. Comissões apuradas e da rede são links que abrem `detalhes-comissao.html`; o total não é link.

A página de detalhes reutiliza o ledger financeiro, políticas e ciclos existentes. Exibe comissões diretas em pendentes/concluídas/canceladas e rede em Filhos/Netos, com pesquisa, paginação PostgreSQL de 25 registros e interface responsiva. Nenhuma migration foi criada e nenhum dado financeiro foi alterado.

Nenhuma funcionalidade da Gerência de Afiliados foi modificada. Neon, Render, checkout, pagamentos reais e deploy não foram acessados. A nova instância foi iniciada localmente em `http://localhost:3001/utilike_local`; `localhost:3000` continua com uma instância anterior e não foi encerrada.
## Auditoria incremental do Ponto 01 - 2026-11-30

O detalhamento direto foi corrigido para normalizar o ciclo efetivo, associar snapshots ao item correspondente e informar o total de produtos do pedido. O detalhamento da rede prioriza os valores do ledger por origem, mantendo a separacao entre apto, acumulado e pago. Check, sintaxe, diff e 7 testes focados passaram; o servidor local respondeu 200 em `/api/saude`, e as APIs financeiras sem sessao recusaram acesso. A homologacao visual autenticada ainda nao foi realizada. A Gerencia de Afiliados permaneceu intacta.

## Pontos 02 a 05 - estado em 2026-11-30

O servidor local foi confirmado em 127.0.0.1:5432/utilike_local e http://localhost:3000. A implementacao parcial inclui cadastro com endereco, identificadores multiplos no login, consulta de estado de afiliacao, preservacao de atribuicao persistida, recuperacao publica generica e gestao paginada. Nao houve migration nem escrita estrutural. Ponto 01 e interface financeira permanecem preservados. A homologacao autenticada e a centralizacao completa do contador de notificacoes ainda estao pendentes.


## GATILHO LAYOUT PONTO 01 - 2026-12-01

O padrão visual compartilhado foi iniciado em `public/layout.css`. A Central da Administração agora separa a identidade institucional da faixa com seis atalhos administrativos, preservando as abas e o conteúdo funcional. Campanhas, notificações e produto reutilizam o logo UK e o padrão azul/escuro aprovado. A vitrine principal, checkout, autenticação, afiliados, Cronjob, integrações e banco permanecem fora da alteração.

Estado: implementação visual parcial, pendente de homologação em localhost e atualização deste documento com os resultados efetivamente verificados.


### Atualizacao de validacao - GATILHO LAYOUT - 2026-12-01

A versao atual foi iniciada em `http://localhost:3001` porque `localhost:3000` ja estava ocupado por uma instancia anterior, preservada sem encerramento. `npm.cmd run check` e `git diff --check` passaram. A checagem de links locais das cinco paginas prioritarias nao encontrou destinos ausentes. O navegador confirmou azul institucional, navegacao preta/branca e ausencia de overflow horizontal na pagina de produto em 320, 360, 390, 430, 768, 1024 e 1366 px. As paginas administrativas redirecionaram para login sem sessao; homologacao autenticada permanece pendente.
## Status da Compra - Ponto 01 - 2026-12-02

Implementação local preparada e não publicada. Criados `status-compra.js`, `status-compra-routes.js`, `public/status_compra.html`, `public/status-compra-uk.js`, `public/gerencia-status-compra.html`, `public/gerencia-status-compra-uk.js`, `database/021_status_compra.sql` e teste específico. O módulo usa `checkout_uk.pedidos` como fonte oficial, protege comprador/admin por backend, mantém pagamento separado da logística, registra auditoria e preserva atribuição histórica. A criação definitiva via `POST /api/checkout-uk/pedido` não chama gateway e exige idempotência. A migration ainda não foi aplicada: o ambiente configurado aponta para Neon e não foi acessado.
## Status da Compra - Ponto 02 - 2026-12-02

Foi adicionada a área comercial da página do comprador: recompra baseada em pedidos próprios e catálogo atual, além de vitrine espelhada progressiva com categorias reais. Não há nova tabela, migration, catálogo ou recomendação persistida. O Ponto 01 permanece preservado. Testes locais de sintaxe, contratos e regressão devem ser executados antes da homologação visual autenticada.
### GATILHO VITRINE - COMPACTACAO MOBILE DOS CARDS - 2026-12-01

O catalogo principal possui regra mobile para cards comerciais em duas colunas, sem categoria ou acoes de compra embutidas, com navegacao integral ao detalhe. O desktop, os cards compartilhados e os botoes da pagina de produto permanecem preservados. A quantidade vendida somente e exibida quando ja fornecida pela API publica; nao foi criado dado novo. Nao houve alteracao de banco ou publicacao. Testes de contrato foram adicionados; validacao visual em navegador ainda esta pendente.
### Ambiente local reativado - 2026-12-01

O desenvolvimento local esta ativo em `http://localhost:3000`, utilizando exclusivamente `127.0.0.1:5432/utilike_local` pelo [INICIAR_UTI_LIKE_LOCAL.bat](../INICIAR_UTI_LIKE_LOCAL.bat). O modo seguro recusa conexoes remotas e valida banco, host e porta. A migration 021 do Status da Compra foi aplicada somente no banco local apos backup verificavel. Neon, Render, GitHub, push e deploy permanecem preservados. A continuidade dos gatilhos autorizados deve usar o ambiente local, sem fallback para o `.env` remoto.

### Gatilho Layout - barra de pesquisa fixa e cabeçalho retrátil - 2026-12-01

A vitrine local utiliza o cabeçalho original em estado completo no topo e estado compacto sticky durante a rolagem. A pesquisa, câmera e lupa permanecem acessíveis; marca, atalhos e categorias são ocultados apenas no estado compacto. O comportamento foi verificado em 320, 360, 390, 430, 768, 1024, 1366 e 1920 pixels, sem overflow horizontal. Nenhuma migration ou alteração de banco foi realizada.

### Correção urgente do cabeçalho da vitrine - 2026-12-01

A piscagem foi corrigida no localhost. A causa era o `ResizeObserver` do layout desktop observando um cabeçalho cuja altura era alterada pelo estado compacto, combinado com limiar baseado em `header.offsetHeight`. O observador deixou de acompanhar o cabeçalho e o limiar passou a ser fixo; a barra sticky agora possui fundo branco opaco e isolamento de camada.

Foram executados `node --check`, `npm.cmd run check`, testes focados da vitrine e `git diff --check`. A verificação visual cobriu rolagem lenta, rápida e repetitiva, retorno ao topo, pesquisa, categorias, mobile/desktop e 320, 390, 768, 1366 e 1920 px, sem overflow horizontal ou erros de console observados. Não houve migration, alteração do banco, Neon, Render, commit, push ou deploy. Não é necessário reiniciar o servidor; basta recarregar a página.

### Correção financeira Precificação Central + Integração CJ - 2026-12-01

No localhost, a Precificação Central salva somente as regras financeiras no PostgreSQL `utilike_local`. A Integração CJ consulta essas regras e reutiliza o motor `affiliate-pricing.js` para custo operacional, margem individual, preço, comissões previstas e lucro real. O botão de recálculo completo foi removido; salvar regras não altera o catálogo publicado.

A validação confirmou os parâmetros existentes e o cenário com custo BRL 30 e margem 50%: custo operacional R$ 55,88, preço R$ 81,38, lucro comercial R$ 25,50, comissões R$ 5,10/R$ 1,28/R$ 1,28/R$ 0,00 e lucro real previsto R$ 17,84. Neon, Render, commit, push, deploy e migrations não foram executados.

### Conclusão da interface administrativa CJ - 2026-12-02

`public/cj-dropshipping.html` agora apresenta a hierarquia oficial da CJ, filtros combinados, resultados com PID/SKU/origem/disponibilidade, seleção em lote, progresso de importação e localização de produtos pendentes de tradução. O fluxo em lote reutiliza `/gerencial/decidir` e `/gerencial/atualizar-detalhes/:id`; a publicação continua condicionada à tradução PT-BR e aprovação comercial.

Foram validados sintaxe do backend, script inline da página, `npm.cmd run check` e `git diff --check`. A página administrativa carregou no localhost e exibiu os novos controles; as chamadas protegidas retornaram 401 sem sessão, portanto não foi feita homologação autenticada, consulta do PID 1387692550646796288 ou importação adicional. Neon, Render e LAYOUT permanecem inalterados.

### CJ Dropshipping + Vitrine - enriquecimento local - 2026-12-02

Continuidade homologada localmente: 578 categorias, 14 grupos e 89 subgrupos foram consultados; um produto real foi aprovado na curadoria, importado sem cobrança e enriquecido com 20 variantes e 11 imagens. A publicação continua exigindo tradução PT-BR aprovada. O iniciador local agora carrega somente as variáveis CJ autorizadas do `.env`, mantendo `UTI_LIKE_LOCAL_SAFE_MODE=true`.

O backend e o painel CJ possuem atualização controlada de detalhes e variantes usando os contratos oficiais, com armazenamento interno em `cj_produtos.dados` apenas quando o produto já está registrado. A publicação da variante reaproveita variantes, imagens, tabela de medidas configurada e somente vídeos marcados como autorizados; a API pública continua omitindo custo, JSON bruto e vídeos sem autorização. A migration 022 foi aplicada exclusivamente em `utilike_local` após backup. A amostra real validada retornou 8 variantes e 13 imagens, sem tamanho/vídeo elegível. Importação, publicação, compras externas, pagamentos, Neon e Render continuam bloqueados ou não executados.
### Gatilho Vitrine - sticky e carrossel promocional - 2026-12-01

A vitrine mantém uma única barra de pesquisa com câmera e lupa, usando cabeçalho sticky também em mobile, tablet e desktop. O carrossel promocional preserva os quatro banners e seus destinos existentes, gira em 5,6 segundos, permite setas, indicadores, pausa/reprodução e swipe sem disparar clique acidental. A pausa ocorre durante interação, modais e ocultação da aba; `prefers-reduced-motion` permanece respeitado. A pesquisa visual continua sem reconhecimento server-side ativo e não apresenta resultados simulados. Implementação e testes são exclusivamente locais; nenhuma migration, Neon, Render, commit, push ou deploy foi realizado.

## Gestão de Fretes e Cupons - preparação local - 2026-12-02

Foi preparada a Central administrativa independente com quarto acesso em Campanhas, abas de fretes, criação, cadastro, distribuição e histórico, além da central pública de cupons e do link Meus Cupons em Minha Conta. O módulo backend adiciona criação administrativa protegida, publicação, distribuição individual, resgate autenticado, carteira, validação financeira por centavos, reserva idempotente e consulta pública.

Foi preparada a migration incremental `database/024_gestao_fretes_cupons.sql`. Ela não foi aplicada. Nenhum SQL estrutural, Neon, Render, pedido real, pagamento real, Mercado Pago, comissão, reprecificação CJ, migration 023 ou deploy foi executado.

Sintaxe dos módulos novos, `npm.cmd run check`, `git diff --check` e seis testes focados passaram. A integração de checkout aceita código e recalcula o preview pela API, mas permanece aguardando migration local aplicada, homologação autenticada, frete legítimo por CEP/configuração e integração definitiva da reserva ao pedido/pagamento.

### Gestão de Fretes e Cupons — cotação autenticada — 2026-12-02

A cotação de descontos em produtos usa preços publicados e carteira autenticada. Frete e total continuam a confirmar enquanto falta uma cotação logística confiável. A finalização com cupom aguarda integração transacional ao pedido e aos eventos de pagamento. A migration 024 continua preparada e depende de autorização específica para aplicação local.

### Registro — Central Financeira e Catraca Digital — 2026-12-02

**Solicitação:** implementar a Central administrativa e a Catraca com fontes reais, sem dados demonstrativos e sem execução de migrations.
**Diagnóstico:** auditoria somente leitura em utilike_local confirmou pedidos, itens, Status da Compra, contas, afiliados e ledger. Migration 024 não encontrada no banco local. A liquidação via gateway e a conciliação seguem pendentes.
**Implementação:** acesso administrativo, doze áreas, marco protegido, indicadores e históricos sob demanda, metas e despesas auditadas, CSV e impressão, snapshot previsto de novos pedidos e Catraca com consentimento, deduplicação e separação de ambientes.
**Arquivos e verificação:** detalhados em docs/RELATORIO_CENTRAL_FINANCEIRA.md. Seis testes focados passaram. Chrome validado a 1366 e 390 px com API simulada, sem rolagem horizontal. Nenhuma movimentação fictícia persistida.
**Banco e entrega:** migration 026 preparada. Nenhuma migration, cobrança, commit, push ou deploy. Gatilho parcial, aguardando autorização e homologação em PostgreSQL.

### Registro - integração AliExpress e Central de Fornecedores - 2026-12-02

Gatilho INTEGRAÇÃO ALIEXPRESS. Implementação parcial do adaptador, autorização, consulta, revisão comercial, publicação e reprecificação manual no catálogo compartilhado. A Central Cronjob recebeu o acesso Fornecedores e preservou os atalhos CJ. O relatório em `docs/RELATORIO_INTEGRACAO_ALIEXPRESS.md` registra arquivos, contratos, limites e etapas de homologação.

A migration 027 foi aplicada e registrada somente em `127.0.0.1:5432/utilike_local`, mediante autorização direta e após backup custom testado com `pg_restore -l`. A 023 permaneceu pendente. Status e listagem foram verificados contra o esquema local com autenticação simulada, sem API externa. Verificações de sintaxe, `npm.cmd run check`, `git diff --check` e 12 testes focados passaram. Sem commit, push, Neon, Render ou movimentação comercial. Homologação dos cinco produtos reservada ao administrador. Agendamento, catálogo enriquecido completo e operações com pedidos e remessas permanecem pendentes.

### Inicialização local segura — 2026-12-03

Em `UTI_LIKE_LOCAL_SAFE_MODE=true`, o bootstrap não executa reconciliação/fechamento financeiro. Os agendadores de reprecificação CJ e AliExpress também não são montados; rotas e ações manuais administrativas permanecem disponíveis. A identidade e o schema do PostgreSQL local continuam sendo verificados somente por leitura. Não há migration automática no bootstrap. O servidor em execução não foi iniciado nem interrompido nesta validação; o administrador pode usar `.\INICIAR_UTI_LIKE_LOCAL.bat` após aprovar este relatório.

Validação isolada: 22 testes focados passaram, incluindo timers e rotas com mocks; `npm.cmd run check` e `git diff --check` passaram. Nenhuma consulta a fornecedor, migration, escrita no PostgreSQL, commit, push ou deploy foi executado.
