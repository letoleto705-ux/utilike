# Uti Like — instruções permanentes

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

## REGRA DE CONTINUIDADE

Antes de iniciar um novo servico, consultar este arquivo para compreender o contexto do projeto. Ao concluir uma alteracao autorizada, atualizar o historico com as operacoes efetivamente realizadas. O historico deve ser compreensivel para o administrador e nunca deve conter senhas, tokens, dados pessoais ou connection strings.

Antes de iniciar uma tarefa, consultar este arquivo, `docs/HISTORICO_DESENVOLVIMENTO.md`, `docs/ESTADO_ATUAL_PROJETO.md`, o código do módulo e os testes correspondentes.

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
