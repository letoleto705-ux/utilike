# Uti Like — instruções permanentes

### Registro - GATILHO VITRINE / Central de Edição Integrada - 2026-12-02

Auditoria inicial registrada em `docs/AUDITORIA_VITRINES_20261202.md`. Criada a primeira fatia da Central de Edição com página administrativa independente, botão em Campanhas, API pública/administrativa versionada e renderer visual compartilhado. A persistência usa a chave JSONB existente `public.config.vitrineVisual`; nenhuma migration foi criada ou executada.

Foram executados `node --check`, `npm.cmd run check` e `git diff --check`. Homologação autenticada/browser permanece pendente. Nenhum SQL, Neon, Render, commit, push ou deploy foi realizado; a Reprecificação CJ permaneceu pausada e a migration 023 não foi executada.

### Registro - GATILHO VITRINE / ajustes pontuais após homologação - 2026-12-02

Corrigidos exclusivamente os quatro pontos homologados na Central de Edição: mensagem comercial no canto superior direito, selo preservado no canto superior esquerdo, cores independentes para selo/mensagem e alternância visual efetiva entre desktop e celular. Modelos antigos continuam válidos porque o backend aplica defaults quando as novas propriedades não existem.

Foram modificados `vitrine-routes.js`, `public/vitrine-visual.js`, `public/vitrine-visual.css`, `public/vitrine-visual-editor.js` e criado `tests/vitrine-visual-ajustes.test.js`. Não houve SQL, migration, alteração de banco, CJ, commit, push ou deploy.

Testes executados: quatro testes focados passaram; `node --check`, `npm.cmd run check` e `git diff --check` passaram. A prévia local confirmou selo/mensagem lado a lado sem sobreposição ao preço, cores independentes e larguras distintas de desktop/mobile. Homologação autenticada nas vitrines publicadas permanece pendente.

## Identidade

Uti Like é uma plataforma de comércio eletrônico em Node.js, Express e PostgreSQL/Neon, hospedada no Render. O frontend está em `public/`; integrações, automações e módulos de fornecedores ficam na raiz, em `robot/` e em `robo-copy/`.

## Regras

- Preservar funcionalidades existentes e trabalhar em alterações pequenas.
- Não duplicar módulos nem misturar gatilhos sem autorização.
- Não expor credenciais, dados pessoais ou tokens.
- Não executar SQL, migrações, cobranças ou deploys sem autorização específica.
- Não excluir arquivos fora do escopo autorizado.
- Executar verificações seguras antes de concluir.
- Não executar `git add .`, commit, push, merge, reset ou rebase sem autorização explícita.

## Gatilhos

- **VITRINE:** catálogo, busca, categorias, produto, conta, carrinho e experiência visual.
- **CHECKOUT:** checkout UK, cliente, pedido, frete, cupons e futura integração de pagamento.
- **CRONJOB:** automações, sincronização e publicação.
- **ROBÔ COPY:** geração e publicação de textos comerciais.
- **ROBÔ TRADUTOR:** tradução, aprovação e publicação PT-BR.
- **AFILIADOS:** APIs e dados preservados, interface antiga removida nesta fase.

## Continuidade

## IDENTIDADE DO PROJETO

- Nome: Uti Like.
- Plataforma de comercio eletronico.
- Frontend: HTML, CSS e JavaScript.
- Backend: Node.js e Express.
- Banco de dados: Neon PostgreSQL.
- Hospedagem: Render.
- Desenvolvimento: VS Code e Git.
- Ambiente local: Windows 10.

## GATILHOS DE DESENVOLVIMENTO

- **VITRINE:** `index.html`, apresentacao dos produtos, pesquisa, categorias, detalhes e experiencia visual.
- **CHECKOUT:** `checkout.html`, carrinho, identificacao de clientes, enderecos, pedidos e pagamentos.
- **CRONJOB:** automacoes, importacoes, fornecedores e sincronizacoes.
- **CJ:** integracao, importacao, publicacao e reprecificacao.
- **ROBO COPY:** textos comerciais por IA local.
- **ROBO TRADUTOR:** traducao dos produtos.
- **AFILIADOS:** modulo independente, sujeito a autorizacao especifica.

Os gatilhos devem permanecer separados.

## REGRAS PERMANENTES

1. Preservar todas as funcionalidades existentes.
2. Nao reconstruir modulos do zero sem autorizacao.
3. Nao excluir arquivos antigos apenas por parecerem desnecessarios.
4. Nao alterar modulos fora do gatilho autorizado.
5. Nao executar SQL de producao sem autorizacao.
6. Nao modificar credenciais.
7. Nao realizar cobrancas reais durante testes.
8. Nao fazer commit ou push sem autorizacao expressa.
9. Executar testes adequados apos alteracoes.
10. Documentar cada servico realizado.
11. Diferenciar codigo implementado, testado e homologado.
12. Nunca afirmar que uma alteracao funciona em producao apenas por passar na verificacao de sintaxe.

## HISTÓRICO DE PROCESSOS E ALTERAÇÕES

O historico deve permanecer em ordem cronologica e registrar somente fatos verificados. Para cada tarefa futura, utilizar este modelo:

**Data:**
**Gatilho:**
**Solicitacao do administrador:**
**Diagnostico realizado:**
**Arquivos analisados:**
**Arquivos modificados:**
**Arquivos criados:**
**Arquivos excluidos:**
**Alteracoes no backend:**
**Alteracoes no frontend:**
**Alteracoes no banco de dados:**
**Testes executados:**
**Resultado dos testes:**
**Commit realizado:** Sim/Nao
**Push realizado:** Sim/Nao
**Situacao atual:** Concluido/Parcial/Bloqueado
**Pendencias:**
**Proxima etapa recomendada:**

### Registro inicial - documentacao local

**Data:** 2026-11-25
**Gatilho:** Documentacao de continuidade
**Solicitacao do administrador:** Criar ou completar este manual local e adicionar sua regra ao `.gitignore`.
**Diagnostico realizado:** O arquivo ja existia e estava rastreado pelo Git; seu conteudo original foi preservado e as secoes solicitadas foram acrescentadas.
**Arquivos analisados:** `AGENTS.md`, `.gitignore` e estado do Git.
**Arquivos modificados:** `AGENTS.md`, `.gitignore`.
**Arquivos criados:** Nenhum; `AGENTS.md` ja existia.
**Arquivos excluidos:** Nenhum.
**Alteracoes no backend:** Nenhuma.
**Alteracoes no frontend:** Nenhuma.
**Alteracoes no banco de dados:** Nenhuma.
**Testes executados:** Verificacao de existencia, secoes, regra de ignore, rastreamento e `git status --short`.
**Resultado dos testes:** As secoes e a regra foram confirmadas. O `AGENTS.md` continua rastreado pelo Git, portanto o ignore nao interrompe seu rastreamento atual.
**Commit realizado:** Nao
**Push realizado:** Nao
**Situacao atual:** Concluido
**Pendencias:** Remover o arquivo do indice do Git somente mediante autorizacao explicita, caso ele precise se tornar exclusivamente local.
**Proxima etapa recomendada:** Consultar este arquivo antes de qualquer novo servico.

### Registro - correção local de entrada, regulamento, notificações e gestão

**Data:** 2026-11-30
**Gatilho:** AFILIADOS
**Solicitação:** Reorganizar Afilie-se, separar cliente/afiliado, exigir leitura declarada do regulamento oficial, integrar notificações, criar gestão independente, preservar CENTRAL/Ricardo, limpar homologações fictícias e corrigir vigência de políticas localmente.
**Diagnóstico:** O cadastro aceitava somente um booleano de termos; não havia leitura pública versionada com validação server-side; notificações não eram idempotentes na Central do cliente; a gestão estava no resumo; e `homolog-*` incluía pagamento confirmado sem ledger.
**Arquivos modificados:** `server.js`, `affiliate-regulation-routes.js`, `affiliate-governance-routes.js`, `affiliate-finance-routes.js`, `public/login.html`, `public/login-uk.js`, `public/gerencia-afiliados.html`, `public/afiliados-uk.js` e testes.
**Arquivos criados:** `public/termos.html`, `public/termos.js`, `public/affiliate-governance-admin.js`, `database/020_vitrine_notificacoes_eventos.sql`.
**Banco:** Backup `.backups/afiliados-correcao-20261130/utilike_local.dump`, SHA-256 `86FD8E4839AD2F847B570201368B9C152A5A3174C2F6BBE85FFEECEAC93719AE`; migration 020 aplicada somente em `utilike_local`; `homolog-a/b/c` e dependentes foram removidos após backup; Ricardo permaneceu ativo sob CENTRAL; a minuta 1.0 continua rascunho e não foi publicada.
**Testes:** Auditoria/exclusão transacional local, sintaxe, `npm.cmd run check`, `git diff --check` e 16 testes focados passaram. Neon, Render, produção, cobranças e pagamentos reais não foram acessados.
**Situação atual:** Parcial, preparada para homologação local; validação runtime/browser especializada e homologação visual/autenticada permanecem pendentes.

## REGRA DE CONTINUIDADE

### Registro - GATILHO LAYOUT / barra de pesquisa fixa - 2026-12-01

Foi implementado em `public/vitrine-uk.js` o estado compacto do cabeçalho da vitrine. No topo, o cabeçalho completo permanece; durante a rolagem, somente a pesquisa original com câmera e lupa permanece sticky, sem duplicação, chamadas ao banco ou chamadas CJ. A navegação inferior mobile, referências comerciais, contadores e categorias foram preservados. Validação visual local concluída em 320, 360, 390, 430, 768, 1024, 1366 e 1920 pixels, sem overflow horizontal. Nenhuma migration, alteração de banco, Neon, Render, commit ou deploy foi realizado.

Antes de iniciar um novo servico, consultar este arquivo para compreender o contexto do projeto. Ao concluir uma alteracao autorizada, atualizar o historico com as operacoes efetivamente realizadas. O historico deve ser compreensivel para o administrador e nunca deve conter senhas, tokens, dados pessoais ou connection strings.

Antes de iniciar uma tarefa, consultar este arquivo, `docs/HISTORICO_DESENVOLVIMENTO.md`, `docs/ESTADO_ATUAL_PROJETO.md`, o código do módulo e os testes correspondentes.

### Registro - integração CJ, Precificação, Robô Copy e Reprecificação - 2026-12-02

Foi corrigida a herança indevida de margem padrão na publicação CJ: novos produtos exigem margem individual aprovada e o sincronizador não publica registros sem essa margem. A interface CJ deixou de oferecer margem padrão e passou a encaminhar produtos aprovados à fila existente `public.robo_copy_produtos` por endpoint administrativo idempotente. A reprecificação automática passou a aplicar, quando explicitamente ativada, o novo preço calculado pelo motor `affiliate-pricing.js`, preservando margem, histórico e último preço válido em falhas. Mensagens do painel foram ajustadas para PostgreSQL local/localhost.

Foram executados `node --check`, validação do script inline, `npm.cmd run check`, `git diff --check`, `/api/saude` HTTP 200 e testes financeiros. O teste legado de sincronização CJ precisou explicitar margem individual no fixture; os demais testes financeiros passaram. A homologação autenticada, execução real do Robô Copy/Ollama, amostra CJ, PID 1387692550646796288 e reprecificação contra a API continuam pendentes sem sessão administrativa compartilhada. Nenhum Neon, Render, commit, push ou deploy foi acessado.

Nenhuma funcionalidade deve ser descrita como homologada sem evidência no ambiente pretendido.

### Registro - integracao local Vitrine, Sacola e Checkout

**Data:** 2026-11-25
**Gatilho:** VITRINE e CHECKOUT
**Solicitacao do administrador:** Integrar a vitrine, uma sacola independente, compra direta, carrinho existente e o checkout, sem commit, push, deploy, SQL, pagamentos reais ou alteracoes nos demais gatilhos.
**Diagnostico realizado:** O projeto possuia carrinho persistente no Neon e checkout existente, mas nao possuia uma sacola independente para visitantes. O checkout tambem apresentava faixa visual de etapas e valores iniciais ficticios no HTML.
**Arquivos analisados:** `AGENTS.md`, `docs/HISTORICO_DESENVOLVIMENTO.md`, `docs/ESTADO_ATUAL_PROJETO.md`, `public/index.html`, `public/produto.html`, `public/produto-uk.js`, `public/vitrine-uk.js`, `public/carrinho.html`, `public/carrinho-uk.js`, `public/checkout.html`, `public/checkout-uk.js`, `vitrine-routes.js`, `checkout-uk-routes.js` e testes relacionados.
**Arquivos modificados:** `public/index.html`, `public/produto-uk.js`, `public/vitrine-uk.js`, `public/checkout.html`, `public/checkout-uk.js`, `vitrine-routes.js` e `checkout-uk-routes.js`.
**Arquivos criados:** `public/sacola.html`, `public/sacola-uk.js` e `tests/checkout-sacola.test.js`.
**Arquivos excluidos:** Nenhum.
**Alteracoes no backend:** A resposta publica de recomendacoes passou a informar variacoes publicas; o checkout passou a aceitar ate 100 itens da sacola e exigir variacao quando o produto possui variacoes. Os precos continuam sendo validados no backend.
**Alteracoes no frontend:** A sacola independente usa armazenamento local do navegador, possui contagem propria, permite adicionar sem login, recuperar itens apos autenticacao, alterar quantidades e iniciar o checkout. A vitrine e a pagina de produto foram conectadas a adicionar a sacola e compra direta. O checkout deixou de exibir a faixa azul de etapas e valores ficticios iniciais.
**Alteracoes no banco de dados:** Nenhuma. Nao foi executado SQL, migracao, pedido ou pagamento.
**Testes executados:** `git diff --check`; `npm.cmd run check`; verificacao de sintaxe JavaScript dos arquivos alterados e modulos preservados; `node --test tests/checkout-sacola.test.js`; `node testes/testar-robo-copy-publicador.js`; `node --test tests/etapa7.test.js`.
**Resultado dos testes:** As verificacoes de sintaxe, o check do projeto, o contrato da sacola e o teste do Robô Copy passaram. `tests/etapa7.test.js` permaneceu com 1 teste aprovado e 3 falhos, pelos mesmos problemas preexistentes de `pool.connect` no mock e da expectativa do sincronizador. Nao houve homologacao autenticada contra Neon ou Render.
**Commit realizado:** Nao
**Push realizado:** Nao
**Situacao atual:** Parcial
**Pendencias:** Validar visualmente com servidor local e ambiente de teste autenticado, confirmar catalogo e fluxo de checkout sem producao, e revisar os tres testes legados quando o mock do banco puder ser corrigido.
**Proxima etapa recomendada:** Executar a homologacao local com credenciais de teste, sem criar pedidos nem cobranças, e somente depois avaliar eventual publicacao autorizada.

### Registro - correção integrada de compras, perfis e frete embutido

**Data:** 2026-11-25
**Gatilho:** CHECKOUT, dependências mínimas da VITRINE
**Solicitação do administrador:** Preservar o login existente em `index.html`; permitir compra com sessão de cliente, afiliado ou administrador; adicionar Comprar agora à sacola inteira, manter o carrinho futuro isolado, destacar o frete já embutido pela Precificação Central sem cobrança dupla, recuperar endereço do cadastro e organizar controles de conta e sacola.
**Diagnóstico:** A compra direta anterior enviava um único item; o checkout aceitava apenas o perfil cliente; a sacola usava a mesma chave local para todos; `produto.html` não possuía ícone/contador de sacola; o backend tratava todo frete como pendente apesar do campo de preço `freteEstimado`.
**Arquivos alterados:** `checkout-uk-routes.js`, `vitrine-routes.js`, `public/index.html`, `public/vitrine-uk.js`, `public/produto.html`, `public/produto-uk.js`, `public/sacola-uk.js`, `public/carrinho-uk.js`, `public/minha-conta.html`, `public/minha-conta-uk.js`, `public/checkout.html`, `public/checkout-uk.js`, `tests/checkout-sacola.test.js` e este arquivo.
**Arquivo criado:** `database/009_sacola_perfis_compradores.sql` (migração preparada, **NÃO executada**).
**Arquivos excluídos:** Nenhum.
**Banco de dados:** Nenhum acesso ao Neon de produção realizado. A persistência da sacola entre dispositivos e o rascunho administrativo dependem de revisão e aplicação manual da migração 009, após backup. Sem ela a sacola utiliza armazenamento local separado por perfil.
**Frete:** A Precificação Central soma o frete ao custo antes do cálculo de `precoPor` e registra `freteEstimado`. O checkout informa `subtotalSemFrete + freteEmbutido = total`, sem cobrança dupla. Zero representa frete grátis. Ausência do campo NÃO representa frete grátis.
**Pagamento:** Mercado Pago e webhooks não alterados nem ativados; pedido-teste continua dependendo de `CHECKOUT_UK_TEST_MODE=true`.
**Testes:** `node --check` nos JavaScripts envolvidos e checagem de sintaxe dos scripts inline; oito verificações `node --test tests/checkout-sacola.test.js` aprovadas, incluindo perfis, cálculo do frete, isolamento de contas e alterações da sacola. Visualização estática do checkout em 1366 px e 390 px sem overflow horizontal. A execução end-to-end em navegador com backend real não foi possível no ambiente de análise (navegação bloqueada), e requer homologação local.
**Commit realizado:** Não
**Push realizado:** Não
**Situação atual:** Implementação preparada para homologação; não considerar produção concluída.
**Pendências:** Validar integração com o repositório completo no VS Code, revisar e aprovar SQL 009, aplicar em ambiente apropriado, realizar testes reais de login/conta/sacola/checkout e confirmar o campo `freteEstimado` dos produtos publicados antes do deploy.

### Registro - cadeia estrita de afiliados e atribuicao no checkout

**Data:** 2026-11-26
**Gatilho:** AFILIADOS e CHECKOUT
**Solicitacao do administrador:** Auditar e implementar a cadeia de afiliados de exatamente 3 niveis, preservando a atribuicao na vitrine, sacola, carrinho e vitrines extras do checkout, sem alterar layout, SQL, commit, push ou deploy.
**Diagnostico realizado:** O cadastro aceitava qualquer patrocinador existente sem validar a profundidade da arvore, e a arvore administrativa percorria descendentes sem teto. O checkout UK registrava somente o afiliado direto em `uk_pedido_atribuicoes`; a sessao/cookie assinado ja preservava a origem entre vitrine, sacola, carrinho e sugestoes, mas a cadeia superior nao era resolvida nem retornada para o checkout.
**Arquivos analisados:** `AGENTS.md`, `docs/HISTORICO_DESENVOLVIMENTO.md`, `docs/ESTADO_ATUAL_PROJETO.md`, `server.js`, `uk-central-routes.js`, `checkout-uk-routes.js`, `public/vitrine-uk.js`, `public/produto-uk.js`, `public/carrinho-uk.js`, `public/sacola-uk.js`, `public/checkout-uk.js`, `database/008_checkout_uti_like.sql`, `database/010_identidade_sacola_seguranca.sql` e testes existentes.
**Arquivos modificados:** `server.js`, `uk-central-routes.js`, `checkout-uk-routes.js` e este arquivo.
**Arquivos criados:** `affiliate-chain.js` e `tests/afiliados-3-niveis.test.js`.
**Arquivos excluidos:** Nenhum.
**Alteracoes no backend:** Criada regra compartilhada com limite `MAX_AFFILIATE_LEVELS=3`, protecao contra ciclos e distribuicao direta/pai/avo. O cadastro tradicional e a conversao UK rejeitam um novo afiliado abaixo de um patrocinador de nivel 3. A arvore administrativa nao expande um quarto nivel. O checkout resolve o afiliado atribuido pela identidade autenticada, reconstroi vendedor/pai/avo, aplica as taxas configuradas e devolve a atribuicao no rascunho; o registro existente do afiliado direto foi preservado. Nenhum pagamento foi ativado.
**Alteracoes no frontend:** Nenhuma alteracao visual ou de layout. O fluxo existente de `public/vitrine-uk.js` captura `ref`/`afiliado` em cookie assinado, e `public/checkout-uk.js`, `public/carrinho-uk.js` e `public/sacola-uk.js` continuam enviando os itens pela mesma sessao central; por isso recomendacoes adicionadas no checkout herdam a mesma atribuicao na cotacao seguinte.
**Alteracoes no banco de dados:** Nenhuma. Nenhum SQL, migracao ou consulta ao Neon de producao foi executado.
**Exemplo validado:** Com `a1` patrocinado por `admin`, `a2` por `a1` e `a3` por `a2`, uma venda atribuida a `a3` resolve `[a3,a2,a1]`. Em uma venda de R$ 100 com taxas 30%, 10% e 10%, registra/calcula R$ 30 para `a3`, R$ 10 para `a2`, R$ 10 para `a1` e R$ 50 para a Central. Um item recomendado adicionado no checkout permanece na mesma sacola/sessao e entra na mesma cotacao e cadeia.
**Testes executados:** `node --test tests/afiliados-3-niveis.test.js`, `node --check` nos modulos backend e frontend envolvidos, `npm.cmd run check` e `git diff --check`.
**Resultado dos testes:** Os dois testes da cadeia passaram; verificacoes de sintaxe e `npm.cmd run check` passaram. Nao houve homologacao autenticada contra Neon/Render nem criacao de pedido real.
**Commit realizado:** Nao
**Push realizado:** Nao
**Situacao atual:** Implementacao preparada para homologacao; nao considerar producao concluida.
**Pendencias:** Validar no Neon de homologacao a migration 010 e o fluxo de pagamento que futuramente consumira a distribuicao. O schema atual de `checkout_uk` armazena uma atribuicao direta por pedido; a comissao efetivamente liquidada continua fora do rascunho de teste e deve ser ligada ao webhook/fluxo de pedido pago quando autorizado.
**Proxima etapa recomendada:** Testar com a cadeia admin/a1/a2/a3, acessar a vitrine com `?ref=admin&afiliado=a3`, adicionar um produto da vitrine extra no checkout e confirmar no JSON da cotacao/pedido-teste a cadeia de tres niveis, sem habilitar cobranca.

### Registro - auditoria de carrinho, referências e enquadramento

**Data:** 2026-11-26
**Gatilho:** VITRINE e CHECKOUT
**Solicitação do administrador:** Auditar e corrigir referências `ref`/`afiliado`, erro interno de `carrinho.html`, vínculo do carrinho à sessão/perfil, favoritos, Sacola e layout responsivo, sem SQL, pagamento ou deploy.
**Diagnóstico realizado:** As rotas do carrinho consultavam somente `checkout_uk.carrinhos_guardados`/`carrinho_itens_guardados`, embora o conjunto de identidade mais novo disponibilize `public.uk_identidades`/`public.uk_carrinho_itens`; isso causa erro 500 quando a migration 009 não está presente. A rota também convertia afiliado para cliente ao criar o carrinho, divergindo da consulta do checkout. O favorito da página de produto bloqueava qualquer perfil diferente de cliente no frontend.
**Arquivos analisados:** `vitrine-routes.js`, `checkout-uk-routes.js`, `uk-central-routes.js`, `public/vitrine-uk.js`, `public/carrinho-uk.js`, `public/produto.html`, `public/produto-uk.js`, `public/index.html`, `public/checkout.html`, `public/checkout-uk.js`, migrations 006/009/010 e testes existentes.
**Arquivos modificados:** `vitrine-routes.js`, `checkout-uk-routes.js`, `public/vitrine-uk.js`, `public/produto-uk.js`, `public/index.html`, `public/checkout.html`, `public/checkout-uk.js` e este arquivo.
**Arquivos criados:** Nenhum.
**Arquivos excluídos:** Nenhum.
**Alterações no backend:** Seleção compatível entre tabelas de identidade e schema legado; carrinho agora é indexado pelo usuário autenticado, sem usar ID do corpo; checkout consulta o mesmo armazenamento; favoritos usam identidade para admin/afiliado quando disponível; endereço do checkout pode ser recuperado de `public.uk_enderecos`.
**Alterações no frontend:** Captura e propagação de `ref`/`afiliado`; favoritar respeita a sessão ativa; feedback da Sacola ficou explícito; links internos preservam contexto; checkout foi reordenado para produtos, cupom, endereço e resumo, com contenção de overflow; busca/cabeçalho foram reorganizados responsivamente.
**Alterações no banco de dados:** Nenhuma. Nenhum SQL foi executado.
**Testes executados:** `node --check` nos módulos alterados, `npm.cmd run check`, `git diff --check` e `node --test tests/checkout-sacola.test.js`.
**Resultado dos testes:** Sintaxe e check do projeto passaram. O teste legado `tests/checkout-sacola.test.js` permaneceu incompatível com o estado atual (8 falhas, incluindo expectativas antigas de contrato e mock incompleto); não houve acesso autenticado ao Neon/Render. A validação runtime especializada não estava disponível como ferramenta executável nesta sessão e não foi simulada.
**Commit realizado:** Não
**Push realizado:** Não
**Situação atual:** Parcial, preparada para homologação local.
**Pendências:** Confirmar no Neon de homologação qual conjunto de migrations está instalado; testar login admin/cliente/afiliado, carrinho, favoritos, referência e checkout sem criar pedido; validar visualmente em Render antes de publicar.
**Próxima etapa recomendada:** Executar smoke test autenticado em ambiente de homologação, sem cobrança, e revisar os testes legados para o contrato atual.

### Registro - propagação de ref e afiliado pela URL

**Data:** 2026-11-26
**Gatilho:** VITRINE, CHECKOUT e AFILIADOS
**Solicitação do administrador:** Priorizar `ref` e `afiliado` visíveis na URL e reduzir a dependência do cookie `uk_indicacao`, sem alterar layout, CSS, SQL, commit, push ou deploy.
**Diagnóstico realizado:** A referência era capturada na URL, mas a navegação dependia principalmente do cookie `uk_indicacao` e alguns redirecionamentos removiam os parâmetros. O checkout também não recebia explicitamente o contexto ativo da URL.
**Arquivos analisados:** `AGENTS.md`, `docs/HISTORICO_DESENVOLVIMENTO.md`, `docs/ESTADO_ATUAL_PROJETO.md`, `public/index.html`, `public/vitrine-uk.js`, `public/login-uk.js`, `public/produto-uk.js`, `public/carrinho-uk.js`, `public/sacola-uk.js`, `public/checkout-uk.js`, `server.js`, `uk-central-routes.js` e `checkout-uk-routes.js`.
**Arquivos modificados:** `public/index.html`, `public/vitrine-uk.js`, `public/login-uk.js`, `public/produto-uk.js`, `public/carrinho-uk.js`, `public/sacola-uk.js`, `public/checkout-uk.js`, `server.js`, `uk-central-routes.js`, `checkout-uk-routes.js` e este arquivo.
**Arquivos criados:** Nenhum.
**Arquivos excluídos:** Nenhum.
**Alterações no backend:** A rota de referência passou a receber `ref` e `afiliado` do estado ativo, sem criar/ler o cookie `uk_indicacao`. O cadastro e a conversão para afiliado aceitam a indicação enviada pela URL. O checkout resolve a atribuição pela URL enviada no payload, usando a atribuição da conta apenas como fallback; pedidos de teste gravam o afiliado direto atribuído.
**Alterações no frontend:** Criado estado de aba `uk_ref_context_v2` para manter o contexto quando uma página não o recebe diretamente. A URL é atualizada com `history.replaceState`, os links internos, login, produto, carrinho, sacola e checkout preservam os parâmetros, e o checkout envia `ref`/`afiliado` explicitamente em cotação, sugestões e pedido-teste. Nenhum CSS ou layout foi alterado.
**Alterações no banco de dados:** Nenhuma. Nenhum SQL, migração ou acesso ao Neon foi executado.
**Testes executados:** `node --check` nos módulos backend/frontend alterados, `npm.cmd run check`, `node --test tests/afiliados-3-niveis.test.js`, `git diff --check` e busca por `uk_indicacao` em JavaScript/HTML.
**Resultado dos testes:** Sintaxe, check do projeto e os dois testes da cadeia de três níveis passaram. Não foram encontrados usos de `uk_indicacao` em JavaScript ou HTML. Não houve homologação autenticada no Render/Neon.
**Commit realizado:** Não
**Push realizado:** Não
**Situação atual:** Implementação preparada para homologação; não considerar produção concluída.
**Pendências:** Validar no navegador com afiliados reais de níveis 1, 2 e 3, confirmar cookies/URL no Render e verificar o fluxo de pedido pago quando a cobrança for autorizada.
**Próxima etapa recomendada:** Testar `index.html?ref=admin&afiliado=nivel3`, seguir para produto, login, sacola, carrinho e checkout, confirmando os parâmetros na barra de endereço e a atribuição no JSON do checkout.

### Registro - infraestrutura local de Normas e Regulamento / aceite eletrônico

**Data:** 2026-11-29
**Gatilho:** AFILIADOS
**Solicitação do administrador:** Implementar a seção Normas e Regulamento, versionamento, aceite eletrônico obrigatório, bloqueio backend de recursos comerciais e gestão administrativa, aguardando a minuta jurídica completa para inserção integral em homologação.
**Diagnóstico realizado:** Já existiam autenticação por sessão, `public.afiliados`, status de aprovação, gerência administrativa, `afiliado_termos_aceites` legado e motor financeiro. O mecanismo legado não vinculava hash de conteúdo, publicação, checkbox e integridade suficientes para o novo requisito.
**Arquivos analisados:** `AGENTS.md`, `docs/HISTORICO_DESENVOLVIMENTO.md`, `docs/ESTADO_ATUAL_PROJETO.md`, `server.js`, `affiliate-governance-routes.js`, `affiliate-finance-routes.js`, `public/afiliados.html`, `public/afiliados-uk.js`, `public/gerencia-afiliados.html`, `public/gerencia-afiliados-uk.js`, migrations 011 e 015 e testes existentes.
**Arquivos modificados:** `server.js`, `affiliate-finance-routes.js`, `public/afiliados.html`, `public/afiliados-uk.js`, `public/gerencia-afiliados-uk.js` e este arquivo.
**Arquivos criados:** `affiliate-regulation-routes.js`, `database/016_afiliados_regulamento_aceite.sql`, `public/regulamento-afiliado.html`, `public/regulamento-afiliado.js` e `tests/afiliados-regulamento.test.js`.
**Arquivos excluídos:** Nenhum.
**Alterações no backend:** Criada estrutura incremental para versões, hash SHA-256, publicação, vigência, situação, aceite por identidade real do afiliado, checkbox obrigatório, auditoria, IP/agente proporcional e idempotência. Criadas rotas autenticadas de consulta, aceite, versões, gestão, publicação explícita e consulta de aceites. APIs comerciais de rede, cupom e rede financeira exigem aceite vigente; extratos históricos permanecem preservados na resposta limitada de pendência. A rota administrativa antiga de governança foi mantida e montada junto da nova.
**Alterações no frontend:** Criada área responsiva de leitura segura por `textContent`, índice de capítulos/anexos, declaração integral obrigatória, checkbox desmarcado, botão desabilitado até seleção, confirmação somente após resposta positiva e link na área do afiliado. A gerência recebeu formulário de rascunho, visualização, contagem de aceites/pendências e publicação com confirmação.
**Alterações no banco de dados:** Somente criada a migration 016; ela não foi executada. Nenhuma minuta jurídica foi criada, resumida ou inserida. Neon/Render não foram acessados ou alterados.
**Testes executados:** `node --test tests/afiliados-regulamento.test.js`, `node --check` nos módulos alterados, `npm.cmd run check` e `git diff --check`.
**Resultado dos testes:** 4 testes de contrato passaram; sintaxe e check do projeto passaram. Não houve execução da migration, conexão ao PostgreSQL local, teste autenticado de APIs, navegador, múltiplas sessões ou homologação runtime.
**Commit realizado:** Não
**Push realizado:** Não
**Situação atual:** Parcial, preparada para homologação local após recebimento da minuta. Não considerar produção ou aceite juridicamente aprovado.
**Pendências:** Receber a minuta jurídica completa; revisar e aplicar manualmente a migration 016 somente em `utilike_local`; cadastrar a minuta como rascunho; testar publicação, aceite, bloqueios diretos, exceções financeiras, suspensão, concorrência e layout.
**Próxima etapa recomendada:** Após receber a minuta, inserir o conteúdo exatamente como fornecido, sem alteração jurídica, e executar o roteiro de homologação local sem Neon, Render, cobrança ou deploy.

### Registro - recebimento e preparação da minuta jurídica integral

**Data:** 2026-11-29
**Gatilho:** AFILIADOS
**Solicitação do administrador:** Inserir a minuta jurídica recebida no local correto do regulamento, preservando integralmente o texto e mantendo-a como rascunho de homologação.
**Diagnóstico realizado:** O arquivo recebido é somente leitura, contém a Minuta Jurídica nº 01/2026, versão 1.0, capítulos, artigos e anexos. O `DATABASE_URL` configurado no ambiente aponta para Neon (`neondb`), não para `utilike_local`.
**Arquivos analisados:** Anexo `Pasted text #1.txt`, `database/016_afiliados_regulamento_aceite.sql`, `affiliate-regulation-routes.js`, `tests/afiliados-regulamento.test.js` e configuração de ambiente sem exposição de credenciais.
**Arquivos modificados:** `tests/afiliados-regulamento.test.js` e este arquivo.
**Arquivos criados:** `database/017_afiliados_regulamento_minuta_01_2026.sql`.
**Arquivos excluídos:** Nenhum.
**Alterações no backend:** Nenhuma.
**Alterações no frontend:** Nenhuma.
**Alterações no banco de dados:** Nenhuma execução. A migration 017 contém o texto integral, com 42.681 caracteres e hash SHA-256 `6876b84d336dafc6076629cb2d87cb59f20d112607b098b0435ca8be93c69b9c`, em `rascunho`, com `aceite_obrigatorio=false`.
**Testes executados:** Verificação de correspondência integral entre anexo e migration, conferência de hash, contagem de marcadores SQL, `node --test tests/afiliados-regulamento.test.js` e `git diff --check`.
**Resultado dos testes:** O conteúdo embutido corresponde exatamente ao anexo; 5 testes de contrato passaram. A migration não foi executada porque o ambiente configurado é Neon, não `utilike_local`.
**Commit realizado:** Não
**Push realizado:** Não
**Situação atual:** Parcial, minuta preparada para aplicação controlada no PostgreSQL local.
**Pendências:** Configurar explicitamente uma conexão local `utilike_local`, aplicar primeiro a migration 016 e depois a 017 somente com autorização operacional para SQL local; revisar juridicamente antes de qualquer publicação.
**Próxima etapa recomendada:** Executar as migrations em uma sessão local confirmada, consultar a versão criada e manter o status como rascunho até aprovação administrativa e jurídica.

### Registro - encapsulamento visual e responsividade da área de afiliados

**Data:** 2026-11-29
**Gatilho:** AFILIADOS
**Solicitação do administrador:** Corrigir a navegação interna, o layout desktop/mobile e o cabeçalho da área do afiliado sem reconstruir o sistema nem alterar regras financeiras.
**Diagnóstico realizado:** Os cinco controles existiam, mas os conteúdos permaneciam visíveis simultaneamente, sem associação acessível entre abas e painéis. O cabeçalho permitia quebra excessiva e não reutilizava o componente visual UK.
**Arquivos analisados:** `public/afiliados.html`, `public/afiliados-uk.js`, `public/uk-portao.css` e padrões de identidade visual UK existentes em `public/carrinho.html` e `public/login.html`.
**Arquivos modificados:** `public/afiliados.html`, `public/afiliados-uk.js`, `public/uk-portao.css`.
**Arquivos criados:** `tests/afiliados-layout.test.js`.
**Arquivos excluídos:** Nenhum.
**Alterações no backend:** Nenhuma. O bloqueio de aceite, as permissões administrativas e as rotas existentes foram preservados.
**Alterações no frontend:** Painéis encapsulados com abas acessíveis, navegação por teclado, faixa horizontal com toque no desktop estreito/mobile, cabeçalho compacto e logotipo UK oficial restaurado.
**Alterações no banco de dados:** Nenhuma. Neon, Render e produção não foram acessados ou alterados.
**Testes executados:** `node --test tests/afiliados-layout.test.js tests/afiliados-regulamento.test.js`, `node --check public/afiliados-uk.js`, `npm.cmd run check` e `git diff --check`.
**Resultado dos testes:** 8 testes passaram; verificações de sintaxe e integridade do diff passaram. A validação runtime/browser não foi concluída porque o servidor local exige variáveis de ambiente ausentes (`DATABASE_URL`, `JWT_SECRET` e `ADMIN_SENHA`).
**Commit realizado:** Não
**Push realizado:** Não
**Situação atual:** Implementação preparada para homologação local.
**Pendências:** Reexecutar a verificação visual/autenticada em `localhost:3000` com ambiente de homologação local configurado.
**Próxima etapa recomendada:** Validar as larguras 320, 360, 390, 430, tablet e desktop com sessão de afiliado de teste, sem publicar em produção.

### Registro - correção exclusiva da navegação desktop das abas

**Data:** 2026-11-29
**Gatilho:** AFILIADOS
**Solicitação do administrador:** Corrigir somente a versão PC, mantendo a versão mobile aprovada.
**Diagnóstico realizado:** A rotina de comunicados procurava apenas `affiliateNotices` e criava um painel duplicado em vez de reutilizar `panel-comunicados`. A regra de abas desktop também não tinha uma media query explícita para garantir a faixa única.
**Arquivos analisados:** `public/afiliados.html`, `public/afiliados-uk.js`, `public/uk-portao.css` e `tests/afiliados-layout.test.js`.
**Arquivos modificados:** `public/afiliados-uk.js`, `public/uk-portao.css`.
**Arquivos criados:** Nenhum.
**Arquivos excluídos:** Nenhum.
**Alterações no backend:** Nenhuma.
**Alterações no frontend:** Comunicados passou a reutilizar o painel existente; a faixa desktop recebeu `display:flex`, `flex-wrap:nowrap`, alinhamento central, largura proporcional e overflow localizado. Nenhuma regra mobile foi alterada.
**Alterações no banco de dados:** Nenhuma.
**Testes executados:** `node --check public/afiliados-uk.js`, testes de layout e regulamento, `npm.cmd run check` e `git diff --check`.
**Resultado dos testes:** 8 testes passaram; sintaxe, check do projeto e diff passaram. O navegador não foi executado por ausência das variáveis locais obrigatórias do servidor.
**Commit realizado:** Não
**Push realizado:** Não
**Situação atual:** Parcial, aguardando homologação visual desktop em localhost.
**Pendências:** Executar alternância real das cinco abas em navegador com ambiente local configurado.
**Próxima etapa recomendada:** Validar PC e não regressão mobile nas larguras autorizadas, sem alterar produção.

### Registro - alerta individual de novos comunicados

**Data:** 2026-11-29
**Gatilho:** AFILIADOS
**Solicitação do administrador:** Adicionar alerta animado no botão Comunicados, com reconhecimento individual persistido por afiliado.
**Diagnóstico realizado:** A tabela existente armazenava apenas `lida_em` global no comunicado; não havia estado individual nem contador de pendências.
**Arquivos analisados:** `server.js`, `public/afiliados.html`, `public/afiliados-uk.js`, `public/uk-portao.css`, `public/gerencia-afiliados.html`, `public/gerencia-afiliados-uk.js` e migrations existentes.
**Arquivos modificados:** `server.js`, `public/afiliados.html`, `public/afiliados-uk.js`, `public/uk-portao.css`.
**Arquivos criados:** `database/018_afiliados_comunicados_leitura.sql`, `tests/afiliados-comunicados.test.js`.
**Arquivos excluídos:** Nenhum.
**Alterações no backend:** Criados status de pendências e reconhecimento transacional idempotente, sempre vinculado ao afiliado autenticado; filtros consideram ativo, destinatário e expiração.
**Alterações no frontend:** Contador e pulsação suave no botão Comunicados, polling de 60 segundos, reconhecimento somente após abertura e fallback acessível para movimento reduzido.
**Alterações no banco de dados:** Migration 018 preparada, não executada. Neon/Render e produção não foram alterados.
**Testes executados:** `node --check server.js`, `node --check public/afiliados-uk.js`, 11 testes de contrato, `npm.cmd run check` e `git diff --check`.
**Resultado dos testes:** 11 testes passaram. A validação visual/autenticada aguarda configuração do PostgreSQL local e das variáveis do servidor.
**Commit realizado:** Não
**Push realizado:** Não
**Situação atual:** Parcial, preparada para homologação local.
**Pendências:** Aplicar a migration 018 somente em `utilike_local` com autorização operacional e testar dois afiliados com estados independentes.
**Próxima etapa recomendada:** Homologar abertura, falha de reconhecimento, sincronização entre dispositivos e preservação dos layouts desktop/mobile.

### Registro - modernização da Gerência de Afiliados

**Data:** 2026-11-29
**Gatilho:** AFILIADOS
**Solicitação do administrador:** Modernizar `public/gerencia-afiliados.html` com cabeçalho azul fixo, logo UK, navegação administrativa encapsulada em oito módulos e responsividade PC/mobile.
**Diagnóstico realizado:** A página apresentava cartões em fluxo único; a política financeira era injetada dinamicamente no final do dashboard; governança e regulamento também eram criados/reutilizados por JavaScript. A migration 015 existe no repositório, mas suas rotas dependem de `public.afiliado_politicas_financeiras`; não foi aplicada nem substituída.
**Arquivos analisados:** `public/gerencia-afiliados.html`, `public/gerencia-afiliados-uk.js`, `public/affiliate-finance-admin.js`, `public/uk-portao.css`, `server.js`, `affiliate-finance-routes.js`, `database/015_afiliados_motor_financeiro.sql` e testes de afiliados.
**Arquivos modificados:** `public/gerencia-afiliados.html`, `public/gerencia-afiliados-uk.js`, `public/uk-portao.css` e este arquivo.
**Arquivos criados:** `public/gerencia-afiliados-finance-placement.js`, `tests/gerencia-afiliados-layout.test.js`.
**Arquivos excluídos:** Nenhum.
**Alterações no backend:** Nenhuma. A proteção administrativa existente e as rotas financeiras foram preservadas.
**Alterações no frontend:** Cabeçalho azul sticky com logo UK e links pretos/brancos; oito abas acessíveis com troca de um painel por vez, teclado, overflow horizontal localizado e posicionamento do módulo financeiro dinâmico no painel próprio. Governança e regulamento continuam nos componentes/IDs existentes.
**Alterações no banco de dados:** Nenhuma. A migration 015 não foi executada; Neon, Render e produção não foram acessados.
**Testes executados:** `node --test tests/gerencia-afiliados-layout.test.js tests/afiliados-layout.test.js tests/afiliados-regulamento.test.js tests/afiliados-comunicados.test.js`, `node --check` nos scripts administrativos, `npm.cmd run check`, `git diff --check` e tentativa segura de `npm.cmd start`.
**Resultado dos testes:** 17 testes passaram, sintaxe/check/diff passaram. O servidor não iniciou por ausência de `DATABASE_URL`, `JWT_SECRET` e `ADMIN_SENHA`; portanto não houve teste visual/autenticado em navegador.
**Commit realizado:** Não
**Push realizado:** Não
**Situação atual:** Parcial, preparada para homologação local.
**Pendências:** Configurar explicitamente o ambiente local seguro, confirmar `utilike_local`, aplicar 015 somente com autorização operacional separada e testar os oito módulos no navegador com sessão administrativa.
**Próxima etapa recomendada:** Reexecutar homologação visual PC/mobile e consultar a causa HTTP real da integração após o ambiente local estar configurado, sem acessar Neon/Render.
### Registro - Central de Pagamentos e rede de dois níveis

**Data:** 2026-11-30
**Gatilho:** AFILIADOS
**Solicitação do administrador:** Implementar a Central de Pagamentos, fechamento/recuperação de ciclos, baixa Pix manual idempotente e navegação Filhos/Netos exclusivamente no PostgreSQL local `utilike_local`.
**Diagnóstico realizado:** A migration 015 e o motor financeiro existiam, mas a rota de pagamentos aceitava valor e chave Pix enviados pelo cliente, permitia pagamento sem lançamentos correspondentes e exigia referência bancária na confirmação. A área administrativa não possuía fila paginada da Central, e a área do afiliado não separava Filhos e Netos em consultas paginadas.
**Arquivos analisados:** `AGENTS.md`, `docs/HISTORICO_DESENVOLVIMENTO.md`, `docs/ESTADO_ATUAL_PROJETO.md`, `server.js`, `affiliate-finance.js`, `affiliate-finance-routes.js`, `database/015_afiliados_motor_financeiro.sql`, `public/gerencia-afiliados.html`, `public/gerencia-afiliados-uk.js`, `public/afiliados.html`, `public/afiliados-uk.js` e testes financeiros/layout.
**Arquivos modificados:** `server.js`, `affiliate-finance.js`, `affiliate-finance-routes.js`, `public/gerencia-afiliados.html`, `public/afiliados.html`.
**Arquivos criados:** `database/019_afiliados_central_pagamentos.sql`, `public/affiliate-payment-central.js`, `public/affiliate-payment-central.css`, `public/affiliate-network-ui.js`.
**Arquivos excluídos:** Nenhum.
**Alterações no backend:** A Central passou a listar somente saldo habilitado de ciclos fechados, com Meta A/B, paginação, filtros e busca. A preparação do pagamento deriva o valor do ledger e da chave Pix cadastrada, cria vínculos em transação e impede saldo inexistente, duplicidade, ciclo aberto e afiliado sem chave. A confirmação não exige comprovante ou referência, revalida e marca cada lançamento como `PAGA` em transação, registra transições/auditoria e rejeita repetição. A inicialização local abre o ciclo vigente e reconcilia ciclos anteriores pendentes; o fuso do ciclo é `America/Recife`. A rede consulta somente um nível por vez, até Filhos ou Netos.
**Alterações no frontend:** A Gerência recebeu a Central dentro de Pagamentos e Comissões, com resumo, busca, filtros, paginação, chave Pix restrita ao admin, confirmação explícita e indicador verde apenas para pagamento confirmado. A área do afiliado recebeu abas Filhos/Netos e paginação sem expor dados sensíveis. Nenhuma página HTML redundante foi criada.
**Alterações no banco de dados:** Backup local verificável criado em `.backups/central-pagamentos-20261130/utilike_local.dump`; conexão confirmada em `127.0.0.1:5432/utilike_local`. Aplicada somente a migration incremental 019 com três índices da Central. Neon, Render e produção não foram acessados.
**Testes executados:** `node --check` dos módulos alterados, `npm.cmd run check`, 18 testes focados de financeiro/central/layout, `git diff --check`, login administrativo local, consulta da Central, preparação/confirmacão de pagamento fictício, rejeição de duplicidade e saldo inexistente, rede Filhos/Netos e verificação pós-limpeza dos dados fictícios.
**Resultado dos testes:** Sintaxe, check e 18 testes passaram. O fluxo integrado local passou: Meta B reteve indireta, baixa marcou ledger como `PAGA`, duplicidade e saldo sem lançamentos retornaram HTTP 409, e o histórico financeiro anterior permaneceu preservado. O servidor novo foi validado em `localhost:3001` porque `localhost:3000` já estava ocupado por uma instância existente; nenhum processo foi encerrado.
**Commit realizado:** Não
**Push realizado:** Não
**Situação atual:** Implementação local preparada para homologação visual final; não considerar produção concluída.
**Pendências:** Revisar visualmente a Central em desktop/mobile com sessão administrativa no endereço oficial `localhost:3000`, confirmar a política de retenção do registro histórico sem lançamentos e manter os dados de homologação claramente separados dos dados reais.
**Próxima etapa recomendada:** Reiniciar o servidor pelo `INICIAR_UTI_LIKE_LOCAL.bat` em janela autorizada, abrir Gerência de Afiliados e verificar a Central em 320, 390, 768 e desktop, sem executar Pix real.

### Registro - correção definitiva da rede relativa e separação da Central

**Data:** 2026-11-30
**Gatilho:** AFILIADOS
**Solicitação do administrador:** Corrigir a Minha Rede em dois níveis relativos, não confundir administrador com patrocinador, separar gestão cadastral da Central de Pagamentos e auditar registros `homolog-*` sem criar novos dados fictícios no banco principal.
**Diagnóstico realizado:** A rede era renderizada simultaneamente pelo script legado e pelo script paginado, e a rota legada entregava árvore administrativa completa. A rota financeira já possuía CTE limitada a dois níveis, mas não restringia explicitamente a identidade de afiliado nem retornava o patrocinador direto para a apresentação. A aba administrativa ainda se chamava Pagamentos e Comissões e mantinha uma lista financeira legada no mesmo painel.
**Arquivos analisados:** `AGENTS.md`, `docs/HISTORICO_DESENVOLVIMENTO.md`, `docs/ESTADO_ATUAL_PROJETO.md`, `affiliate-finance-routes.js`, `server.js`, `public/afiliados.html`, `public/afiliados-uk.js`, `public/affiliate-network-ui.js`, `public/gerencia-afiliados.html`, `public/gerencia-afiliados-uk.js` e testes relacionados.
**Arquivos modificados:** `affiliate-finance-routes.js`, `server.js`, `public/afiliados-uk.js`, `public/affiliate-network-ui.js`, `public/gerencia-afiliados.html` e este arquivo.
**Arquivos criados:** `tests/afiliados-genealogia-relativa.test.js`.
**Arquivos excluídos:** Nenhum.
**Alterações no backend:** A consulta financeira da rede exige perfil de afiliado autenticado, resolve o nível relativo a partir do próprio usuário, pagina no PostgreSQL e retorna patrocinador direto; a resposta administrativa explicita que não é uma Minha Rede do administrador. Nenhuma regra de comissão ou patrocinador persistido foi alterada.
**Alterações no frontend:** Removida a segunda renderização legada da rede; Filhos e Netos usam uma única consulta por vez, com proteção contra respostas fora de ordem, mensagens coerentes para zero resultado e patrocinador direto visível. A aba passou a se chamar Central de Pagamentos e o painel financeiro não exibe a lista cadastral legada.
**Alterações no banco de dados:** Nenhuma inserção, atualização, exclusão, migration nova ou pagamento. Foi feita somente consulta de auditoria no `utilike_local`: `homolog-a` é patrocinado por `admin`, `homolog-b` por `homolog-a` e `homolog-c` por `homolog-b`; há um pagamento histórico confirmado de `homolog-c` no valor de R$ 10,00, sem vínculos de ledger, preservado sem alteração.
**Testes executados:** Auditoria SQL somente leitura, `node --check` nos módulos alterados, `node --test tests/afiliados-genealogia-relativa.test.js tests/afiliados-central-pagamentos.test.js tests/afiliados-3-niveis.test.js` e `git diff --check`.
**Resultado dos testes:** 10 testes passaram; sintaxe e diff passaram. Não foram criados dados fictícios nesta correção e não houve acesso a Neon, Render ou produção.
**Commit realizado:** Não
**Push realizado:** Não
**Situação atual:** Implementação local preparada para homologação visual, sem homologação de produção.
**Pendências:** Validar visualmente com sessão de afiliado real de homologação, usando somente registros autorizados pelo administrador, e revisar separadamente o pagamento histórico sem vínculo antes de qualquer decisão de retenção.
**Próxima etapa recomendada:** Abrir `Minha Rede` com afiliados autorizados e confirmar as cadeias relativas em desktop/mobile; não executar inserts, pagamentos ou exclusões durante o teste.

### Registro - Ponto 01: Meu Desempenho e detalhamento das comissões

**Data:** 2026-12-01
**Gatilho:** AFILIADOS
**Solicitacao do administrador:** Implementar o Ponto 01 exclusivamente na área individual do afiliado: ciclo vigente, vendas diretas, comissões apuradas, rede, total a receber, nova página de detalhamento, paginação 25, pesquisa e responsividade, sem alterar a Gerência.
**Diagnostico realizado:** A aba Meu Desempenho exibia valores legados misturados e não tinha navegação para detalhamento; o motor financeiro já fornece ledger, políticas, ciclos e estados, mas faltavam consultas individuais paginadas e uma página privada de detalhes.
**Arquivos analisados:** `AGENTS.md`, `agent.md`, documentação de estado/histórico, `public/afiliados.html`, `public/afiliados-uk.js`, `public/affiliate-network-ui.js`, `public/uk-portao.css`, `affiliate-finance.js`, `affiliate-finance-routes.js`, `affiliate-chain.js`, `affiliate-pricing.js`, `affiliate-extra.js`, `server.js`, migrations 015/019/020 e testes de afiliados.
**Arquivos modificados:** `affiliate-finance-routes.js`, `public/afiliados.html`, `public/afiliados-uk.js`, `public/uk-portao.css`, `server.js`, `docs/ESTADO_ATUAL_PROJETO.md`, `docs/HISTORICO_DESENVOLVIMENTO.md`, `AGENTS.md`, `agent.md`.
**Arquivos criados:** `public/detalhes-comissao.html`, `public/detalhes-comissao.js`, `tests/afiliados-desempenho.test.js`.
**Arquivos excluidos:** Nenhum.
**Alteracoes no backend:** Criadas consultas autenticadas de desempenho, detalhes diretos e totais da rede, utilizando ledger/ciclos/políticas existentes e dados legados somente como compatibilidade. A página exige autenticação e as APIs usam a identidade do backend. Não foram criadas regras novas de comissão nem migration.
**Alteracoes no frontend:** Meu Desempenho passou a identificar o ciclo 22–21, mostrar vendas reais, comissões diretas, rede e total apto. Os títulos financeiros são links somente para suas respectivas seções. Criada página privada com estados direto pendente/concluído/cancelado, rede Filhos/Netos, pesquisa, paginação 25 e botão de retorno.
**Alteracoes no banco de dados:** Nenhuma migration ou escrita financeira. Nenhum dado fictício foi criado. Neon, Render, pagamento e cobrança não foram acessados.
**Testes executados:** `node --check server.js`, `node --check affiliate-finance-routes.js`, `node --check public/afiliados-uk.js`, `node --check public/detalhes-comissao.js`, `npm.cmd run check`, testes focados de desempenho/rede/financeiro e `git diff --check`.
**Resultado dos testes:** 12 testes focados passaram; a proteção da página retornou 302 sem autenticação, a API retornou 401 sem autenticação e, como administrador autenticado somente para sonda, desempenho retornou 200 com ciclo e total. A instância atualizada ficou disponível localmente em `localhost:3001`; `localhost:3000` permanece ocupado por uma instância anterior e não foi encerrada.
**Commit realizado:** Não
**Push realizado:** Não
**Situacao atual:** Implementado e testado em sintaxe/contratos/local runtime; homologacao visual autenticada com afiliado real permanece pendente.
**Pendencias:** Validar com usuário afiliado autorizado em `localhost:3001`, conferir ledger real, pedidos reais, imagens históricas, metas, estornos e transição de ciclo. Não executar pagamento real.
**Proxima etapa recomendada:** Abrir Meu Desempenho e os dois detalhamentos em navegador autenticado de homologação local, sem alterar a Gerência de Afiliados ou dados financeiros.
### Registro - auditoria incremental do Ponto 01

**Data:** 2026-11-30
**Gatilho:** AFILIADOS
**Solicitacao:** Revisar a implementacao do Ponto 01 antes da avaliacao manual, preservando a area administrativa e o motor financeiro.
**Diagnostico realizado:** A auditoria confirmou a implementacao existente e corrigiu a normalizacao do ciclo quando `periodo` e omitido, o snapshot correspondente ao item do pedido e a quantidade total do pedido. A rede prioriza os valores do ledger por afiliado de origem.
**Arquivos modificados:** `affiliate-finance-routes.js`, `public/detalhes-comissao.js`.
**Banco:** Nenhuma escrita, migration ou modificacao financeira; servidor somente contra `127.0.0.1:5432/utilike_local`.
**Testes:** `node --check`, `npm.cmd run check`, 7 testes focados, sondas HTTP locais e `git diff --check` passaram. Sem sessao, pagina protegida retornou 302 e APIs financeiras retornaram 401.
**Situacao atual:** Implementacao corrigida e testada localmente; homologacao visual autenticada pendente.
**Restricao confirmada:** Nenhuma funcionalidade da Gerencia de Afiliados foi modificada nesta correcao.

### Registro - Pontos 02 a 05 - 2026-11-30

Implementacao local incremental parcial: cadastro/endereco, login por identificadores, conversao cliente-afiliado, recuperacao publica generica e gestao paginada de cadastrados. Nenhuma migration, deploy, pagamento ou commit foi executado. Ponto 01 e Gerencia de Afiliados foram preservados; homologacao autenticada e completude da Central de Comunicacao permanecem pendentes.


### Registro - GATILHO LAYOUT PONTO 01

**Data:** 2026-12-01
**Gatilho:** LAYOUT
**Solicitacao do administrador:** Padronizar visualmente a plataforma usando `public/minhas-notificacoes.html` como referência, priorizando `public/admin.html`, sem alterar funcionalidades, banco, autenticação, permissões, integrações ou produção.
**Diagnostico realizado:** A Central da Administração misturava atalhos na faixa azul, links sem padrão e um script que injetava Campanhas no cabeçalho. `campanhas.html` e `notificacoes.html` usavam cabeçalhos diferentes; `produto.html` já reutilizava a base UK, mas não estava marcado como página interna azul.
**Arquivos modificados:** `public/admin.html`, `public/produto.html`, `public/campanhas.html`, `public/notificacoes.html` e este arquivo.
**Arquivo criado:** `public/layout.css`.
**Banco, backend e produção:** Nenhum SQL, migration, Neon, Render, pagamento, cobrança ou deploy foi executado.
**Testes:** A executar após a conclusão da padronização: `npm.cmd run check`, verificações de sintaxe, links, responsividade, runtime local e `git diff --check`.
**Commit/Push:** Não/Não.
**Situacao atual:** Em execução, aguardando validação local visual.
**Pendencias:** Homologar as páginas em `localhost:3000` nas larguras autorizadas e atualizar este registro com os resultados verificados.


### Atualizacao de validacao - GATILHO LAYOUT - 2026-12-01

A versao atual foi iniciada em `http://localhost:3001` porque `localhost:3000` ja estava ocupado por uma instancia anterior, preservada sem encerramento. `npm.cmd run check` e `git diff --check` passaram. A checagem de links locais das cinco paginas prioritarias nao encontrou destinos ausentes. O navegador confirmou azul institucional, navegacao preta/branca e ausencia de overflow horizontal na pagina de produto em 320, 360, 390, 430, 768, 1024 e 1366 px. As paginas administrativas redirecionaram para login sem sessao; homologacao autenticada permanece pendente.
### Registro - GATILHO STATUS DA COMPRA - PONTO 01 - 2026-12-02

Implementação local preparada do acompanhamento de pedidos. Reutiliza `checkout_uk.pedidos` e `pedido_itens`, adiciona migration incremental 021 para status, eventos, remessas, ocorrências e auditoria, além das páginas protegidas `status_compra.html` e `gerencia-status-compra.html`. O Checkout recebeu POST definitivo idempotente sem gateway, com snapshot do comprador e atribuição comercial. A gestão logística não confirma pagamento; entrega registra evento no ledger existente sem habilitar comissão. Testes de sintaxe, `npm.cmd run check`, contrato do módulo e `git diff --check` passaram. Neon, Render, gateway, fornecedores e cobranças não foram acessados; aplicação da migration local aguarda conexão PostgreSQL local explícita, pois `.env` aponta para Neon.
### Registro - GATILHO STATUS DA COMPRA - PONTO 02 - 2026-12-02

Acrescentada vitrine espelhada à interface do comprador em `status_compra.html`, com Compre novamente e Continue comprando. A recompra consulta pedidos/itens do usuário, revalida disponibilidade e preço atual em `/api/vitrine/produtos/:id`, elimina produtos repetidos e não cria pedidos. A vitrine usa `/api/vitrine/catalogo` com carregamento progressivo, categorias reais, embaralhamento por visita e links para o produto existente. Nenhuma migration ou alteração de catálogo foi criada; Ponto 01 e Gerência do Status da Compra foram preservados.
### Registro - GATILHO VITRINE - COMPACTACAO MOBILE DOS CARDS - 2026-12-01

**Data:** 2026-12-01
**Gatilho:** VITRINE
**Solicitacao do administrador:** Compactar cards comerciais no mobile, remover categoria e botoes embutidos, tornar o card navegavel ao detalhe e preservar desktop e botoes da pagina de produto.
**Diagnostico realizado:** A vitrine principal possuia acoes comerciais visiveis no card mobile. Os cards compartilhados de recomendacao ja eram links integrais e nao exibiam botoes. A API publica atual nao foi ampliada para quantidade vendida; somente informacao ja fornecida pelo backend continua sendo exibida.
**Arquivos modificados:** `public/index.html`.
**Arquivos criados:** `tests/vitrine-mobile-cards.test.js`.
**Banco de dados:** Nenhuma alteracao, migration ou consulta executada.
**Alteracoes no frontend:** No breakpoint mobile, cards principais usam duas colunas, imagem, titulo, preco e informacao publica existente; categoria e acoes comerciais sao ocultadas. Foi adicionada navegacao por clique e teclado para `produto.html`, preservando os controles no detalhe. Desktop e cards compartilhados foram preservados.
**Testes executados:** `node --check` dos scripts envolvidos, testes focados do gatilho, `npm.cmd run check` e `git diff --check`.
**Resultado dos testes:** 8 testes focados passaram; `npm.cmd run check`, `node --check public/status-compra-commercial.js` e `git diff --check` passaram. Nao houve homologacao visual em navegador nesta sessao.
**Commit realizado:** Nao
**Push realizado:** Nao
**Situacao atual:** Parcial, preparada para homologacao local.
**Pendencias:** Validar visualmente em Android/Safari/iPhone/tablet e confirmar, com dados reais de homologacao, se a quantidade vendida publica disponivel e confiavel deve ser exibida.
**Proxima etapa recomendada:** Executar smoke test visual autenticado e anonimo em larguras 320, 390, 768 e desktop, sem alterar Neon ou Render.
### Registro - REATIVACAO DO AMBIENTE LOCAL - 2026-12-01

**Data:** 2026-12-01
**Gatilho:** Infraestrutura local de desenvolvimento, preservando STATUS DA COMPRA e VITRINE.
**Solicitacao do administrador:** Retomar desenvolvimento e migrations somente no PostgreSQL local `utilike_local`, sem alterar Neon, Render, GitHub ou producao.
**Diagnostico realizado:** PostgreSQL local estava escutando em `127.0.0.1:5432`; o `.env` do repositorio continua apontando para ambiente remoto, por isso nao foi usado. O iniciador oficial utiliza credenciais DPAPI e injeta uma `DATABASE_URL` local somente no processo do servidor, com `UTI_LIKE_LOCAL_SAFE_MODE=true`.
**Arquivos analisados:** `INICIAR_UTI_LIKE_LOCAL.bat`, `server.js`, `database/021_status_compra.sql`, configuracao de runtime e estado do Git.
**Arquivos modificados:** Nenhum arquivo de aplicacao; documentacao atualizada.
**Arquivos criados:** Backup local `.backups/reativacao-local-20261202/utilike_local-before-021.dump`.
**Alteracoes no backend:** Servidor local iniciado na porta 3000 pelo iniciador oficial. A migration 021 foi aplicada exclusivamente em `utilike_local` e registrada em `public.uti_like_migrations` com checksum `1ff71cebb8a03c709ff8d72b5108fd44e4aaadab790de9e03bee0a71a66fba66`.
**Alteracoes no banco de dados:** Criadas as estruturas do Status da Compra em `checkout_uk`: pedidos, eventos, remessas, ocorrencias, auditoria e sequencia. O banco possuia zero pedidos no momento da verificacao; nenhum cadastro ficticio foi criado.
**Backup:** Custom dump com 219469 bytes, SHA-256 `F40D1E7587EEBD6AA405ECCF4729B410933CB7ED9FF63B232E4714DA831D0B30`; listado com `pg_restore --list`.
**Testes executados:** `/api/saude`, `index.html`, protecao de `status_compra.html`, `npm.cmd run check`, 8 testes focados, `git diff --check` e verificacao visual Playwright em 390 px.
**Resultado dos testes:** Health HTTP 200 com banco conectado; vitrine HTTP 200; pagina Status sem sessao retornou 302 para login; testes, check e diff passaram; mobile confirmou duas colunas, categoria/acoes ocultas e card focavel.
**Neon/Render:** Nao acessados ou alterados. Nenhum push, deploy ou migration remota executado.
**Commit realizado:** Nao
**Push realizado:** Nao
**Situacao atual:** Ambiente local reativado e migration 021 aplicada localmente.

### Correção urgente - GATILHO LAYOUT / piscagem e sobreposição - 2026-12-01

O ciclo foi identificado na interação entre o estado `uk-compact` de `public/vitrine-uk.js` e o `ResizeObserver` do layout em `public/index.html`: a compactação alterava a altura do cabeçalho, o observador recalculava o layout e a nova medição alimentava novamente a rolagem. O limiar também dependia de `header.offsetHeight`, que mudava durante a transição.

Foram removidos somente o observador acoplado ao cabeçalho e a medição dinâmica do limiar. O estado compacto agora usa limiar fixo, a barra tem fundo branco opaco, isolamento de camada e z-index moderado. A pesquisa, câmera, lupa, navegação inferior, referências comerciais e rolagem independente desktop foram preservadas.

Validados no localhost: rolagem lenta, rápida, alternada, retorno ao topo, redimensionamento, categoria, pesquisa, mobile e desktop em 320, 390, 768, 1366 e 1920 px. Não houve migration, SQL, alteração no PostgreSQL, Neon, Render, commit, push ou deploy.
**Pendencias:** Homologacao autenticada e verificacao adicional de migrations anteriores ausentes permanecem dependentes de escopo especifico; a atualizacao futura do Neon exige backup e autorizacao separada.
**Proxima etapa recomendada:** Continuar os gatilhos autorizados exclusivamente no `utilike_local`, mantendo o iniciador oficial e sem usar o `.env` remoto para testes.

### Registro - GATILHO CJ DROPSHIPPING - conclusão da interface administrativa - 2026-12-02

O painel existente `public/cj-dropshipping.html` foi conectado à hierarquia devolvida por `/api/admin/cj/categorias`, com grupos, categorias secundárias, subcategorias, nomes/IDs oficiais e seleção pelo navegador. A pesquisa gerencial recebeu filtros combinados de origem, disponibilidade, custo mínimo/máximo, palavra-chave e paginação; a seleção em lote registra curadoria e chama o enriquecimento existente de detalhes, variantes, imagens, medidas e vídeos autorizados.

Também foi adicionado acompanhamento real de processados, importados/atualizados, aguardando tradução e falhas. A tabela de produtos registrados permite localizar PID, SKU, nome e situação de tradução. Nenhum produto foi reimportado nesta etapa; a homologação autenticada do navegador e a confirmação do PID 1387692550646796288 dependem de sessão administrativa local.

Não houve Neon, Render, commit, push, deploy, compra externa ou alteração do gatilho LAYOUT. A migration 022 e as estruturas locais existentes foram preservadas.

### Registro - GATILHO CJ DROPSHIPPING + VITRINE - enriquecimento local - 2026-12-02

Foi auditado o contrato real de `public.cj_produtos` e criada a migration incremental `database/022_cj_schema_compatibilidade_detalhes.sql`, aplicada somente em `utilike_local` após backup verificável `.backups/cj-vitrine-20261202/utilike_local-before-022.dump` (SHA-256 `8FEC7D9E02E2438211BABCAF098382DA6B54C16BEC725C52A6E9A35AF723E746`). O painel CJ ganhou atualização controlada de detalhes, variantes, imagens, tabela de medidas e vídeos autorizados, sem publicação ou importação em massa. Uma amostra real de busca `dress` retornou 3 produtos; a atualização de um produto retornou 8 variantes e 13 imagens, sem tabela de medidas e sem vídeo autorizado, e não persistiu porque o produto não havia sido importado. Neon, Render, pedidos, pagamentos, compras CJ, commit e push não foram acessados/executados.

### Registro - GATILHO REPRECIFICAÇÃO CJ - 2026-12-04

Foi auditado o módulo existente de Reprecificação CJ, suas rotas, motor `affiliate-pricing.js`, `precificacao-central.js`, `cambio-awesome.js`, curadoria e persistência. Foram corrigidas somente dependências necessárias: margem individual acima de 100% quando o denominador é positivo, recuperação da margem persistida na curadoria, prévia via motor backend único, cotação forçada por ciclo, diferenciação automática de aumento/redução/sem alteração, proteção para catálogo vazio e `colspan` da tabela.

As duas barras horizontais, setas, paginação de 25, consulta de produtos CJ publicados, validação conservadora de variante e proteção contra publicação sem custo/margem válidos foram preservadas. Foi criada `database/023_cj_reprecificacao_margens_acima_100.sql`, não executada; nenhuma migration, SQL, Neon, Render, produção, atualização em massa, commit, push ou deploy foi realizado.

**Testes:** 53 testes focados de precificação/CJ passaram; `npm.cmd run check`, sintaxe JavaScript e `git diff --check` passaram. A regressão completa teve 113 aprovados e 10 falhas legadas fora do gatilho CJ, concentradas em Sacola/Carrinho e contratos antigos de Produto Teste. `/api/saude` não foi validado porque não havia servidor local ativo nas portas 3000/3001. A validação runtime especializada ficou bloqueada porque o executor não estava disponível nesta sessão.

**Situação:** implementação local testada, homologação administrativa/browser e aplicação controlada da migration pendentes. A automação de produção não foi ativada e não houve atualização financeira massiva não autorizada.
### Registro - GATILHO LAYOUT / padronização do cabeçalho da Central de Edição - 2026-12-02

Foi aplicado exclusivamente o padrão visual administrativo compartilhado ao cabeçalho de `public/edicao-vitrine.html`, usando os estilos existentes como referência: faixa azul integral, marca Uti Like e subtítulo à esquerda, além dos links independentes Administração, Campanhas e Vitrine pública à direita, com comportamento responsivo.

**Arquivos modificados:** `public/edicao-vitrine.css` e este arquivo.
**Arquivos criados:** Nenhum.
**Backend, banco de dados, regras operacionais e outras páginas:** Não alterados.
**Testes executados:** validação visual local do cabeçalho no navegador, `node --check public/vitrine-visual-editor.js`, `npm.cmd run check` e `git diff --check`.
**Commit realizado:** Não
**Push realizado:** Não
**Deploy realizado:** Não
**Situação atual:** Concluído, aguardando nova homologação visual.
**Pendências:** Confirmar a apresentação nos dispositivos reais durante a próxima homologação.

### Registro - GATILHO GESTÃO DE FRETES E CUPONS - 2026-12-02

**Data:** 2026-12-02
**Gatilho:** GESTÃO DE FRETES E CUPONS
**Solicitação do administrador:** implementar a Central administrativa, cupons públicos, carteira, checkout e persistência incremental sem executar SQL ou alterar gateways.
**Arquivos criados:** `coupon-routes.js`, `database/024_gestao_fretes_cupons.sql`, `public/gestao-fretes-cupons.html`, `public/gestao-fretes-cupons.css`, `public/gestao-fretes-cupons.js`, `public/cupons.html`, `public/cupons.css`, `public/cupons.js`, `tests/gestao-fretes-cupons.test.js`.
**Arquivos modificados:** `server.js`, `public/campanhas.html`, `public/campanhas.css`, `public/checkout.html`, `public/checkout-uk.js`, `public/minha-conta.html`, `docs/ESTADO_ATUAL_PROJETO.md`, `docs/HISTORICO_DESENVOLVIMENTO.md`.
**Banco de dados:** Nenhuma migration aplicada. A migration 024 foi preparada, não executada, sem alteração de Neon, Render ou dados.
**Backend:** criado módulo protegido de campanhas, fretes, distribuição, resgate, carteira, validação em centavos e reserva idempotente.
**Frontend:** quarto acesso em Campanhas, central administrativa por abas, central pública e link Meus Cupons, além de campo funcional no checkout.
**Testes:** seis testes focados passaram; `node --check`, `npm.cmd run check` e `git diff --check` passaram.
**Commit realizado:** Não
**Push realizado:** Não
**Situação atual:** Parcial, aguardando homologação e aplicação explícita da migration 024.
**Pendências:** homologação autenticada local, frete legítimo por CEP/configuração, consumo/liberação ligada ao pedido e pagamento, e teste visual desktop/mobile.

### Registro — Gestão de Fretes e Cupons / cotação autenticada — 2026-12-02

**Solicitação:** continuar a implementação incremental dos 30 pontos do gatilho.
**Diagnóstico:** a base administrativa, pública e de carteira já existia. Marcadores de conflito impediam a sintaxe de server.js. A validação anterior usava subtotal e frete do navegador; a reserva aceitava pedido informado pelo cliente.
**Arquivos modificados:** server.js, coupon-routes.js, checkout-uk-routes.js, public/checkout.html, public/checkout-uk.js, tests/gestao-fretes-cupons.test.js e os documentos de continuidade.
**Implementação:** cotação autenticada de desconto sobre produtos com catálogo, carteira, vigência, limites e elegibilidade. O checkout permite escolher na carteira, aplicar e remover. Resgate e distribuição respeitam estoque global e limite por cliente, e a configuração de fretes aceita atualização. O conteúdo do gatilho foi preservado nos três arquivos conflitantes; o índice do Git ainda registra o conflito.
**Banco e infraestrutura:** nenhuma migration executada. Sem commit, push ou deploy. O gatilho financeiro e a reprecificação CJ não foram alterados.
**Testes:** oito testes de cupons, incluindo cálculo e elegibilidade com banco simulado.
**Situação:** parcial. Homologação com PostgreSQL/migration 024 e navegador, frete por CEP, reserva por pedido, pagamento e propagação comercial nas vitrines permanecem pendentes.

### Registro — Gestão de Fretes e Cupons / navegação de Campanhas — 2026-12-02

A página Campanhas passou a usar uma única grade responsiva de quatro acessos. Os dois seletores continuam usando o controlador administrativo e seu estado ativo. Edição da Vitrine e Gestão de Fretes e Cupons mantêm os destinos existentes. Foram ajustados public/campanhas.html, public/campanhas-admin.js e public/campanhas.css. Sintaxe, check do projeto, oito testes focados e verificação dos quatro acessos com DOM simulado passaram. A tentativa de validação no Edge headless não produziu resultado verificável. Nenhum SQL, migration, commit, push ou deploy foi realizado.

### Registro — Layout de Gestão de Fretes e Cupons — 2026-12-02

**Solicitação:** padronizar cabeçalho, tipografia, formulários e abas da página Gestão de Fretes e Cupons.
**Arquivos modificados:** public/gestao-fretes-cupons.html, public/gestao-fretes-cupons.css e este registro.
**Implementação:** reaproveitados o cabeçalho, a marca UK e a base tipográfica compartilhada. Os três links têm largura uniforme e passam para baixo da marca em telas estreitas. Formulários, cartões e abas receberam ajustes de contraste, espaçamento e dimensionamento responsivo.
**Verificações:** oito testes focados, check do projeto, diff e comparação dos controles e links com o HTML anterior. A tentativa com Chrome headless não retornou medições verificáveis; validação visual autenticada pendente.
**Escopo:** alteração visual local. Nenhuma migration, operação de banco, commit, push ou deploy.

### Registro — Ajuste Fino / login e campos de senha — 2026-12-02

**Solicitação:** integrar o controle de visibilidade aos campos de senha e ajustar a vitrine complementar e o layout do login.
**Diagnóstico:** o controle antigo era um botão fora do campo; o login usava cards próprios com ações comerciais. O formulário de solicitação de recuperação estava desconectado de sua rota, e a redefinição preenchia um seletor antigo do login.
**Arquivos modificados:** public/login.html, public/login-uk.js, public/uk-portao.css, public/vitrine-visual.js, public/index.html, public/index-autonomo-com-banners-embutidos.html, public/minha-conta.html e este registro.
**Arquivos criados:** public/password-field.js, public/password-field.css e tests/login-ajuste-fino.test.js.
**Implementação:** componente acessível em cada campo, inclusive nos campos dinâmicos de Minha Conta. A vitrine complementar usa o card existente e mantém o catálogo, a navegação contextual, a rolagem e a decoração da Central de Edição. Contagem de vendas só aparece quando fornecida no catálogo. Solicitação e redefinição usam as rotas existentes.
**Verificações:** dez testes focados aprovados, 128 aprovados e dez falhas já registradas na suíte completa, sintaxe, check do projeto e diff. Login e recuperação validados com respostas de API simuladas. Chrome headless não permitiu verificar as larguras e a homologação autenticada em navegador permanece pendente.
**Escopo:** alteração no frontend, sem banco, migrations, commit, push ou deploy.

### Registro — Ajuste Fino / recuperação de acesso em etapas — 2026-12-02

**Solicitação:** separar solicitação, autorização administrativa, validação do código e redefinição no login central.
**Diagnóstico:** os formulários eram simultâneos; o endpoint aceitava código e nova senha juntos e a emissão administrativa podia ocorrer sem solicitação selecionada.
**Arquivos modificados:** server.js, uk-central-routes.js, public/login.html, public/login-uk.js, public/uk-portao.css, public/gerencia-afiliados.html, public/gerencia-afiliados-uk.js, tests/login-ajuste-fino.test.js e documentação de continuidade.
**Arquivos criados:** recovery-routes.js, public/login-recovery.js, public/recovery-admin.js, database/025_recuperacao_acesso_etapas.sql e tests/recuperacao-etapas.test.js.
**Backend:** referências opacas em cookies HttpOnly com hash no servidor, aviso administrativo, decisões auditáveis, código de 128 bits com HMAC e validade de 15 minutos, cinco tentativas, reemissão limitada e autorização de dez minutos de uso único. A redefinição usa bcrypt, revoga sessões anteriores e publica aviso privado quando há identidade UK. A conta administrativa permanece no processo próprio.
**Frontend:** etapas mutuamente exclusivas, retomada no mesmo navegador, consulta a cada 15 segundos enquanto visível, campos sensíveis limpos e confirmação sem login automático. Rejeições aparecem no painel administrativo; no público, a resposta permanece genérica para proteger a existência da conta.
**Banco:** migration 025 preparada, sem execução. Reusa public.uk_recuperacoes da migration 010 de referências UK. Esta migration é pré-requisito para homologar o novo fluxo em utilike_local.
**Testes:** nove focados passaram. Suíte geral com 134 aprovados e as mesmas dez falhas já conhecidas. Check do projeto e diff passaram. O banco foi simulado e o bcrypt executado com dados fictícios.
**Situação:** parcial, aguardando autorização da migration e homologação autenticada em PostgreSQL e navegador. Sem alteração de senha real, commit, push ou deploy.

### Registro — Ajuste Fino / correção funcional do Carrinho UK — 2026-12-02

**Diagnóstico:** render() em public/carrinho-uk.js chamava row.insertBefore(media,info) antes de info pertencer à linha. O catch do carregamento apresentava a exceção de interface como falha de consulta. A vitrine complementar também tinha dois responsáveis pela montagem, e o encaminhamento selecionava produtos pelo ID do catálogo e somava as quantidades à Sacola.
**Arquivos modificados:** public/carrinho.html, public/carrinho-uk.js, public/vitrine-uk.js, public/checkout.html, public/checkout-uk.js, vitrine-routes.js, checkout-uk-routes.js, tests/entrega-integrada.test.js e docs de continuidade.
**Arquivos criados:** catalog-variant.js e tests/carrinho-ajuste-fino.test.js.
**Correção:** a linha é montada por append, com seleção, resumo e controles reconciliados após respostas do servidor. Carrinho e checkout usam preço, disponibilidade e imagem da variante publicada. O checkout recebe IDs das linhas e resolve a seleção na conta autenticada, sem somar itens à Sacola. A seção de sugestões usa o card compartilhado e mantém erros isolados do carrinho.
**Verificações:** teste funcional em DOM simulado e sondas HTTP com banco simulado nos esquemas por identidade e legado. Confirmados situação vazia, seleção e desmarcação, atualização, remoção, preço de variante, isolamento, falha de sugestões e cotação de cupom sem consumo. Suite geral com 138 aprovados e nove falhas legadas. O teste de contrato do carrinho foi atualizado para a seleção por linha e a montagem atual. Check do projeto e diff passaram.
**Situação:** implementação testada em ambiente simulado. Chrome headless não respondeu ao canal de inspeção; validação visual desktop/mobile, console real e homologação autenticada em utilike_local seguem pendentes. Nenhuma operação em banco real, migration, commit, push ou deploy.

### Registro — Central Financeira e Catraca Digital — 2026-12-02

**Solicitação:** implementar a Central administrativa e a Catraca com fontes reais, sem dados demonstrativos e sem execução de migrations.
**Diagnóstico:** auditoria somente leitura em utilike_local confirmou pedidos, itens, Status da Compra, contas, afiliados e ledger. Migration 024 não encontrada no banco local. A liquidação via gateway e a conciliação seguem pendentes.
**Implementação:** acesso administrativo, doze áreas, marco protegido, indicadores e históricos sob demanda, metas e despesas auditadas, CSV e impressão, snapshot previsto de novos pedidos e Catraca com consentimento, deduplicação e separação de ambientes.
**Arquivos e verificação:** detalhados em docs/RELATORIO_CENTRAL_FINANCEIRA.md. Seis testes focados passaram. Chrome validado a 1366 e 390 px com API simulada, sem rolagem horizontal. Nenhuma movimentação fictícia persistida.
**Banco e entrega:** migration 026 preparada. Nenhuma migration, cobrança, commit, push ou deploy. Gatilho parcial, aguardando autorização e homologação em PostgreSQL.

### Registro — Ajuste Fino / estabilidade visual da vitrine principal — 2026-12-02

**Diagnóstico:** Chrome a 1366 px reproduziu a oscilação em localhost com catálogo simulado. Com rolagem em 105 px, o cabeçalho encolhia de 136 para 63 px; a ancoragem do navegador baixava a rolagem para 32 px. Ao cruzar o limiar de 72 px, o cabeçalho expandia e o navegador devolvia a rolagem a 105 px, repetindo o ciclo.
**Correção:** em public/vitrine-uk.js, a ancoragem é suspensa somente no quadro que muda a altura do cabeçalho e restaurada no quadro seguinte. Layout, limiar, carrossel e fluxo de catálogo foram preservados.
**Testes:** Chrome com API simulada, desktop 1366 px com modelo inativo e mobile 390 px com modelo ativo. Uma troca de estado e rolagem preservada em 105 px. Em 120 segundos sem interação, zero mutações nos cards e zero trocas no cabeçalho, com 22 e 21 trocas de banner, respectivamente, sem variação de altura, overflow ou exceções de JavaScript. Categoria reduziu 140 para 70 cards. O index usa uma carga de catálogo e não exibiu etapa adicional de paginação. 17 testes focados, npm.cmd run check e git diff --check passaram.
**Arquivos:** public/vitrine-uk.js, tests/vitrine-estabilidade.test.js e registros de continuidade. Sem banco, migrations, commit, push ou deploy.

### Registro — Afiliados / apresentação da Comissão Extra — 2026-12-02

Correção pontual autorizada em vitrine-routes.js, public/comissoes.html, affiliate-governance-routes.js e public/gerencia-afiliados-uk.js. A vitrine apresenta percentual e valores estimados calculados pelo motor compartilhado em uma única montagem por card. A Gerência distingue campanha agendada, vigente e encerrada, e permite desativar a campanha existente sem editar o percentual capturado. Testes HTTP isolados, análise do PostgreSQL local exclusivamente em leitura e Chrome com dados simulados. A campanha local de 2% permaneceu com as datas originais. Nenhum ciclo, pagamento, registro histórico ou configuração financeira do banco foi alterado.

### Registro - integração AliExpress e Central de Fornecedores - 2026-12-02

Gatilho INTEGRAÇÃO ALIEXPRESS. Implementação parcial do adaptador, autorização, consulta, revisão comercial, publicação e reprecificação manual no catálogo compartilhado. A Central Cronjob recebeu o acesso Fornecedores e preservou os atalhos CJ. O relatório em `docs/RELATORIO_INTEGRACAO_ALIEXPRESS.md` registra arquivos, contratos, limites e etapas de homologação.

A migration 027 foi aplicada e registrada somente em `127.0.0.1:5432/utilike_local`, mediante autorização direta e após backup custom testado com `pg_restore -l`. A 023 permaneceu pendente. Status e listagem foram verificados contra o esquema local com autenticação simulada, sem API externa. Verificações de sintaxe, `npm.cmd run check`, `git diff --check` e 12 testes focados passaram. Sem commit, push, Neon, Render ou movimentação comercial. Homologação dos cinco produtos reservada ao administrador. Agendamento, catálogo enriquecido completo e operações com pedidos e remessas permanecem pendentes.
