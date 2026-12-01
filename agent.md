# Uti Like — registro técnico do Gatilho AFILIADOS

## Ponto 01 — Meu Desempenho e detalhamento das comissões

**Data:** 2026-12-01
**Implementado:** consulta autenticada de desempenho, novos detalhes diretos/rede, ciclo 22–21, pesquisa e paginação 25 na área individual.
**Arquivos:** `affiliate-finance-routes.js`, `public/afiliados.html`, `public/afiliados-uk.js`, `public/detalhes-comissao.html`, `public/detalhes-comissao.js`, `public/uk-portao.css`, `server.js`, `tests/afiliados-desempenho.test.js`.
**Gerência:** nenhuma alteração em `public/gerencia-afiliados.html`, em seus scripts ou na Central de Pagamentos.
**Banco:** nenhuma migration, SQL de escrita ou criação de dados fictícios nesta etapa.
**Validação:** 12 testes focados passaram; sintaxe/check/diff passaram; saúde local em 3001 passou; página sem sessão redirecionou e API sem sessão retornou 401; sonda administrativa autenticada retornou 200.
**Homologação:** visual e autenticada com afiliado real permanece pendente.

## GATILHO AFILIADOS — ETAPA 3 — precificação central e Comissão Extra

**Data:** 2026-11-27  
**Gatilho:** AFILIADOS  
**Solicitação do administrador:** Implementar incrementalmente a precificação baseada no custo operacional, quatro percentuais de comissão, Comissão Extra com vigência na Gerência de Afiliados, espelhamento na Integração CJ/Reprecificação CJ e exibição na Vitrine do Afiliado.  
**Diagnóstico realizado:** A Precificação Central usava `reservaAfiliados`; a Reprecificação CJ e a Integração CJ repetiam a fórmula antiga; a Gerência não tinha vigência da Extra; `comissoes.html` informava comissão indisponível. O checkout possui lógica operacional legada de comissões e não foi alterado. A conexão do banco local não pôde ser confirmada nesta sessão porque as credenciais protegidas do script local não estavam carregadas.  
**Arquivos analisados:** `AGENTS.md`, `agent.md`, `docs/ESTADO_ATUAL_PROJETO.md`, `docs/HISTORICO_DESENVOLVIMENTO.md`, `precificacao-central.js`, `cj-reprecificacao.js`, `cj-dropshipping-routes.js`, `vitrine-routes.js`, `affiliate-governance-routes.js`, `server.js`, páginas CJ, `public/gerencia-afiliados.html`, `public/comissoes.html`, migrations 001–013 e testes existentes.  
**Arquivos modificados:** `precificacao-central.js`, `cj-reprecificacao.js`, `cj-dropshipping-routes.js`, `vitrine-routes.js`, `affiliate-governance-routes.js`, `public/cronjob.html`, `public/cj-reprecificacao.html`, `public/cj-dropshipping.html`, `public/gerencia-afiliados.html`, `public/gerencia-afiliados-uk.js`, `public/comissoes.html`.  
**Arquivos criados:** `affiliate-pricing.js`, `affiliate-extra.js`, `database/014_afiliados_comissao_extra_precificacao.sql`, `tests/afiliados-precificacao.test.js`.  
**Arquivos excluídos:** Nenhum.  
**Dependências identificadas:** `config` continua sendo a origem dos percentuais; `cj_curadoria` fornece a margem individual; `cj_reprecificacao` fornece custo/câmbio/variante; `afiliado-governance-routes.js` fornece RBAC; a tabela `afiliado_alocacoes_comissao` da migration 012 é a base preparada para alocações. O checkout registra atribuição em `checkout_uk.uk_pedido_atribuicoes` e mantém colunas legadas de comissão em `pedidos`; qualquer fotografia financeira de venda exige autorização específica para alterar essa rota compartilhada.  
**Alterações no backend:** Criado motor único com custo bruto operacional, lucro comercial antes das comissões, lucro real previsto e arredondamento determinístico. `reservaAfiliados` deixou de ser campo administrativo e é aceito apenas como compatibilidade de leitura/escrita para migração; percentuais novos são direta, indireta 1, indireta 2 e extra. Criadas rotas administrativas de campanhas Extra, com percentual somente leitura da Precificação Central, vigência, status e bloqueio de sobreposição/soma acima de 100%. Integração CJ, Reprecificação CJ e vitrine consultam o mesmo motor.  
**Alterações no frontend:** Precificação Central exibe os quatro percentuais. Reprecificação CJ e Integração CJ exibem as colunas financeiras e recalculam a prévia sem publicar automaticamente. Gerência de Afiliados ganhou Gerência da Comissão Extra. `comissoes.html` mostra comissão direta e `+ Comissão Extra` quando vigente, sem expor indiretas ou custos internos.  
**Alterações no banco de dados:** Não executadas. A migration 014 prepara auditoria de configuração, campanhas versionadas e campos de fotografia de alocação. A confirmação/backup do PostgreSQL local `utilike_local` ficou pendente por falta das credenciais protegidas carregadas no ambiente. Neon/Render não foram acessados.  
**Fórmulas implementadas:** reservas/proteção incidem sobre a base operacional; taxas de pagamento/tributos incidentes sobre venda entram por resolução algébrica; preço = base operacional acrescida da margem e dividida por `1 - taxas de venda`; comissões incidem sobre o lucro comercial antes das comissões; Central é o residual; posições inelegíveis revertem à Central sem comprimir níveis.  
**Testes executados:** `node --check` nos módulos backend/JS alterados, `node --test tests/afiliados-precificacao.test.js`, `node --test tests/afiliados-3-niveis.test.js`, `npm.cmd run check` e `git diff --check`.  
**Resultado dos testes:** Todos os quatro testes financeiros novos, os três testes da cadeia de afiliados, o check do projeto e a verificação do diff passaram. Não houve execução de migration, backup, servidor, login, navegador, pedido, pagamento ou homologação no Neon/Render.  
**Commit realizado:** Não. **Push realizado:** Não.  
**Situação atual:** Parcial, código preparado para homologação local.  
**Pendências:** Confirmar credenciais/conexão local, realizar backup verificável, revisar/aplicar migration 014 somente no `utilike_local`, testar rotas administrativas autenticadas e browser, e obter autorização específica antes de adaptar checkout para congelar fotografia financeira de vendas.  
**Próxima etapa recomendada:** Rodar a migration 014 localmente após backup, validar campanhas futura/ativa/expirada/desativada, comparar os dois módulos CJ com o mesmo produto e decidir a autorização separada para a fotografia financeira no registro de venda.

## GATILHO AFILIADOS — ETAPA 1 — atribuição e rede

Implementação preservada e complementada em 2026-11-27. A identidade autenticada, o perfil de cliente/afiliado/administrador, o identificador comercial, o patrocinador permanente, a atribuição de pedido, o cookie comercial e a distribuição limitada a vendedor, pai, avô e Central permanecem separados. Os links novos usam `index.html?ref=admin` para a Central, `index.html?ref=afiliado&afiliado=IDENTIFICADOR` para afiliados, `login.html?ref=afiliado&afiliado=PATROCINADOR` para convites e `produto.html?id=ID_REAL&ref=afiliado&afiliado=IDENTIFICADOR` para produtos.

`uk_indicacao` é assinado pelo backend, HttpOnly, SameSite=Lax, Secure sob HTTPS e expira em 15 dias. O último clique comercial válido substitui a referência anterior; o cookie é apenas atribuição temporária e não concede autenticação nem altera patrocinador já registrado. A árvore é resolvida por chaves do banco, com Central como raiz, proteção contra autoconvite/ciclos e sem limitar a quantidade de pessoas por nível. A comissão continua limitada às posições financeiras configuradas; não foi criada fórmula nova, pagamento Pix ou confirmação financeira simulada.

## GATILHO AFILIADOS — ETAPA 2 — GESTÃO, APROVAÇÃO E ANTIFRAUDE

### Objetivos e arquivos

Foi criada a camada [affiliate-governance-routes.js](./affiliate-governance-routes.js) e a migração incremental [database/011_afiliados_gestao_aprovacao_antifraude.sql](./database/011_afiliados_gestao_aprovacao_antifraude.sql). Foram modificados `server.js`, `uk-central-routes.js`, `public/login-uk.js`, `public/vitrine-uk.js`, `public/afiliados.html`, `public/afiliados-uk.js` e `public/gerencia-afiliados-uk.js`. Backups locais dos arquivos editados foram criados com sufixo `backup-20261127-afil` e permanecem fora do controle normal do Git pelo `.gitignore`.

### Cadastro, patrocínio e aprovação

O botão de afiliação respeita a referência válida da vitrine, o cookie vigente ou a Central. A prioridade é URL válida, último clique/cookie válido, convite válido e Central como padrão. O patrocinador é registrado no momento da solicitação com origem e data; a expiração posterior do cookie não remove o vínculo. A mesma identidade de cliente pode solicitar afiliação, sem duplicação.

Todo cadastro novo entra como `EM_ANALISE`, exige aceite técnico da versão `afiliados-v1` e não recebe sessão de afiliado ativo. Enquanto aguarda, o usuário continua podendo comprar como cliente e consulta o estado da solicitação. A administração pode aprovar/reativar (`ATIVO`), suspender (`SUSPENSO`) ou desativar (`DESATIVADO`) com motivo e auditoria. Desativar não apaga identidade, pedidos, histórico ou rede; não há reorganização automática dos descendentes. O administrador é tratado como Central e não como afiliado de si mesmo.

### Gestão administrativa e privacidade

As rotas governadas incluem `/api/afiliados-governanca/status`, `/termos`, `/admin/afiliados`, `/admin/rede`, `/admin/afiliados/:id/status` e `/admin/comissoes/analise`. A busca administrativa suporta nome, `@usuário`, ID, CPF e e-mail; dados pessoais só são retornados sob autenticação administrativa. A recuperação continua exigindo procedimento de token temporário no servidor. O contato por WhatsApp abre mensagem preenchida para revisão, sem envio automático em massa.

### Rede, desempenho e extratos

O painel individual mostra patrocinador direto e segundo patrocinador reais, primeiro e segundo níveis sem limite artificial de quantidade, mas não expõe níveis mais profundos. O administrador pode consultar a árvore completa. Desempenho utiliza dados reais de pedidos; ausência de vendas resulta em zero. Extratos exibem somente vendas diretas do afiliado autenticado. Comunicados permanecem em seção própria e são consultados pela rota existente de notificações.

### Comissões e antifraude

O residual da Central e as taxas existentes não foram alterados. A migração cria `afiliado_comissoes_controle` idempotente por pedido/beneficiário/geração, `afiliado_risco_pedido`, auditoria e aceite de termos. A estrutura admite pendente, análise, aprovada, rejeitada, estornada e paga. Compra própria não deve gerar comissão própria; sinais como IP, endereço, telefone ou dispositivo podem reter comissão para análise, sem bloqueio definitivo automático apenas por IP. A administração pode aprovar ou rejeitar uma comissão em análise uma única vez. O gateway, webhook e pagamentos reais não foram alterados; pedidos de teste continuam sem cobrança e não foram executados nesta tarefa.

### Banco e ambiente

A migração 011 foi executada somente em `127.0.0.1:5432/utilike_local`, após confirmação do PostgreSQL local. Ela é aditiva, sem `DELETE`, `TRUNCATE`, recriação de tabelas ou inserção de dados operacionais. As tabelas novas de auditoria, aceite, risco e controle de comissão ficaram com zero registros após a aplicação. Neon, Render e GitHub não foram acessados ou modificados.

### Testes e limitações

Passaram: `node --check` nos módulos backend e frontend alterados, `git diff --check` e aplicação/verificação da migration 011 local. Não foi iniciado o servidor, não houve login autenticado, teste visual end-to-end, webhook, pagamento, comissão liquidada ou homologação contra Render/Neon nesta etapa. A validação de produção permanece pendente. O regulamento textual definitivo e a política financeira da Central ainda dependem de aprovação do proprietário.

Nenhum afiliado, cliente, pedido, venda, comissão ou comunicado fictício foi criado. Não houve commit, push ou deploy.

## GATILHO VITRINE — BANNERS E CAMPANHAS INTEGRADAS

**Data:** 2026-11-27  
**Gatilho:** VITRINE  
**Solicitação do administrador:** Integrar banners, cabeçalho, atalhos de campanhas e `promocao.html` à vitrine, com responsividade e sem alterações em produção.  
**Diagnóstico realizado:** O carrossel já existia em `public/index.html`, mas a faixa `DESTAQUES UTI LIKE` ficava antes dele. `campanhas.html` e `campanhas-store.js` usavam exclusivamente `localStorage`, embora já existissem as rotas e a tabela `public.vitrine_campanhas`.  
**Arquivos analisados:** `AGENTS.md`, `docs/HISTORICO_DESENVOLVIMENTO.md`, `docs/ESTADO_ATUAL_PROJETO.md`, `public/index.html`, `public/vitrine-uk.js`, `public/vitrine-uk.css`, `public/responsive.css`, `public/campanhas.html`, `public/campanhas-store.js`, `public/campanhas-vitrine.js`, `public/campanhas-vitrine.css`, `public/promocao.html`, `vitrine-routes.js`, `database/006_vitrine_uk.sql` e `package.json`.  
**Arquivos modificados:** `public/index.html`, `public/campanhas-store.js`, `public/campanhas-vitrine.js`, `public/campanhas-vitrine.css`, `vitrine-routes.js` e este arquivo. `public/promocao.html` foi auditado e manteve a estrutura visual existente.  
**Arquivos criados:** `.backups/vitrine-20261127/*` como cópias locais dos arquivos do escopo e `.tsupgrader/runtime-validation/eval-plan.json` para validação.  
**Arquivos excluídos:** Nenhum.  
**Componentes reutilizados:** carrossel e controles existentes, catálogo público `/api/vitrine/catalogo`/`/api/produtos`, `UK.contextHref`, tabela/rotas `public.vitrine_campanhas` e cards/link original de produto.  
**Cabeçalho e banners:** A faixa antiga foi ocultada para não ocupar espaço antes do banner. No mobile, o cabeçalho deixa de ser sticky e o carrossel sobe naturalmente com a rolagem; a navegação inferior permanece fixa. O desktop mantém o carrossel e a rolagem independente já existente.  
**Campanhas:** Campanhas vigentes são consultadas em `/api/vitrine/campanhas/ativas` e aparecem como atalhos horizontais no mobile e flexíveis no desktop. A administração continua em `campanhas.html` e usa as rotas autenticadas existentes; os critérios de preço/quantidade são serializados no campo textual `mensagem` da tabela existente, sem nova tabela.  
**Promoções:** `promocao.html` continua usando o catálogo público atual, filtra preço mínimo/máximo e limita a quantidade por campanha; não cria produtos, estoque, desconto ou preço fictício.  
**Persistência:** Com a migration 006 instalada no ambiente local, campanhas cadastradas pela administração autenticada são persistidas na infraestrutura existente e podem ser consultadas por outros dispositivos. Se a tabela não existir no ambiente, o recurso exige a aplicação prévia da infraestrutura já prevista; nenhuma migration foi executada nesta tarefa.  
**Afiliados:** Os parâmetros `ref` e `afiliado` continuam sendo propagados por `UK.contextHref`; links de campanha não substituem nem recalculam a atribuição comercial.  
**Testes executados:** `npm.cmd run check`, `node --check` nos módulos alterados, `git diff --check`, `node --test tests/checkout-sacola.test.js` e `node --test tests/afiliados-3-niveis.test.js`.  
**Resultado dos testes:** Check e sintaxe passaram; os 2 testes de afiliados passaram. O teste legado de checkout/sacola permaneceu falho por incompatibilidades preexistentes registradas no histórico, incluindo `affiliate-chain` ausente no checkout do estado atual. A validação runtime automatizada não pôde ser executada porque a ferramenta específica não ficou disponível após a descoberta; não houve servidor, browser, Neon ou Render acessados.  
**Banco/produção:** Nenhum SQL, migration, consulta Neon, Render, cronjob, checkout, gateway, precificação ou comissão financeira foi alterado/executado.  
**Commit realizado:** Não. **Push realizado:** Não.  
**Situação atual:** Parcial, preparada para homologação local.  
**Pendências:** Validar visualmente em localhost nas resoluções mobile/tablet/desktop, confirmar a migration 006 no banco local e executar fluxo autenticado de cadastro/ativação de campanha sem dados fictícios.  
**Próxima etapa recomendada:** Iniciar o servidor local com PostgreSQL de homologação, criar uma campanha real de teste administrativo e verificar atalhos, filtro, limite, links de produto e preservação de `ref`/`afiliado`.

### Registro - consolidação de campanhas promocionais e afiliadas

**Data:** 2026-11-27  
**Gatilho:** VITRINE / CAMPANHAS / BANNERS / PROMOÇÕES  
**Solicitação do administrador:** Consolidar campanhas promocionais e campanhas exclusivas para afiliados, com banners por URL, carrossel temporizado, chips configuráveis, prévia administrativa, página pública de promoções responsiva e preparação para persistência compartilhada, sem alterar checkout, pagamentos, cronjob, precificação, Neon ou Render.  
**Diagnóstico realizado:** A estrutura administrativa era uma página local baseada em `localStorage`; as rotas e a tabela `public.vitrine_campanhas` já existiam, mas os campos de banners, público, timer e cores ainda não eram serializados nem renderizados. A página pública filtrava o catálogo, porém não apresentava o banner da campanha. A área de afiliados não possuía bloco visual de campanhas afiliadas.  
**Arquivos analisados:** `AGENTS.md`, `agent.md`, `vitrine-routes.js`, `public/index.html`, `public/campanhas.html`, `public/campanhas-store.js`, `public/campanhas-vitrine.js`, `public/campanhas-vitrine.css`, `public/campanhas.css`, `public/promocao.html`, `public/afiliados.html`, `public/vitrine-uk.js`, `database/006_vitrine_uk.sql` e testes existentes.  
**Arquivos modificados:** `vitrine-routes.js`, `public/campanhas-store.js`, `public/campanhas-vitrine.js`, `public/campanhas-vitrine.css`, `public/campanhas.css`, `public/vitrine-uk.js` e este arquivo.  
**Arquivos criados:** `public/campanhas-admin.js`, `public/campanhas-promocoes.js` e `public/campanhas-afiliado.js`.  
**Arquivos excluídos:** Nenhum.  
**Alterações no backend:** A campanha agora serializa no campo textual já existente: público (`public`/`affiliate`), banners, timer, cores, faixa, limite e período. A API pública retorna somente campanhas promocionais vigentes; uma rota autenticada separada retorna somente campanhas afiliadas para afiliado/admin. Foi adicionada edição administrativa, mantendo ativação/desativação e exclusão existentes. Nenhuma tabela nova ou SQL foi executado.  
**Alterações no frontend:** A administração ganhou campos de tipo, URLs múltiplas, timer, cores, prévia do botão, prévia desktop/mobile, edição e validação de contraste; o status inicial é desativado. A vitrine mostra apenas chips promocionais públicos, com moldura branca, rolagem horizontal mobile e permanência sticky da faixa enquanto o banner rola. `promocao.html` recebe carrossel da campanha selecionada, e a área de afiliados recebe somente campanhas afiliadas. O catálogo e os links originais dos produtos foram preservados.  
**Persistência:** A administração usa as rotas autenticadas e a tabela `public.vitrine_campanhas` já existente; não depende exclusivamente de `localStorage` quando o backend local está disponível. O fallback local permanece somente para degradação segura. A sincronização entre dispositivos depende da infraestrutura/migration 006 estar presente no ambiente local; não foi aplicado schema nem acessado Neon.  
**Afiliados e segurança:** Os chips públicos e afiliados são obtidos por endpoints separados. Os links continuam passando por `UK.contextHref`, preservando `ref` e `afiliado`; cálculo de comissão, árvore, cadastro jurídico e checkout não foram tocados.  
**Testes executados:** `node --check` em `vitrine-routes.js`, `public/campanhas-store.js`, `public/campanhas-admin.js`, `public/campanhas-promocoes.js`, `public/campanhas-afiliado.js` e `public/campanhas-vitrine.js`; `npm.cmd run check`; `git diff --check`.  
**Resultado dos testes:** Sintaxe, check do projeto e diff passaram. Não houve teste visual em navegador, autenticação real, criação de dados fictícios, acesso ao Neon/Render ou homologação em Android/iPhone/desktop.  
**Banco/produção:** Nenhum SQL, migration, Neon, Render, deploy, cronjob, checkout, gateway, precificação ou comissão financeira foi alterado/executado.  
**Commit realizado:** Não. **Push realizado:** Não.  
**Situação atual:** Implementação local preparada para homologação; não considerar produção concluída.  
**Pendências:** Executar servidor local com autenticação administrativa e PostgreSQL de homologação para testar criação, ativação, edição, exclusão, filtros, banners e a área de afiliados; realizar validação visual nas resoluções previstas.  
**Próxima etapa recomendada:** Fazer smoke test local sem produtos fictícios e confirmar que a migration 006 está instalada antes de validar persistência entre dispositivos.

## GATILHO COMPLEMENTAR — SEGURANÇA DE PERFIS, CAMPANHAS E VITRINE DO AFILIADO

**Data:** 2026-11-27  
**Falha original:** Após logout, documentos administrativos ainda eram entregues pelo `express.static`, e `promocao.html` apresentava o link de administração sem revalidar o perfil. `ref=admin` permanecia como referência comercial, mas não deve representar autenticação.  
**Causa identificada:** As APIs privadas já utilizavam `auth`/`soAdmin`, porém o middleware estático era registrado antes de qualquer proteção de documentos HTML. A interface pública também possuía o link administrativo embutido.  
**Arquivos analisados:** `AGENTS.md`, `agent.md`, `docs/HISTORICO_DESENVOLVIMENTO.md`, `docs/ESTADO_ATUAL_PROJETO.md`, `server.js`, `uk-central-routes.js`, `vitrine-routes.js`, `public/vitrine-uk.js`, `public/login-uk.js`, `public/afiliados.html`, `public/afiliados-uk.js`, `public/campanhas.html`, `public/promocao.html`, `public/campanhas-store.js`, `public/campanhas-vitrine.js` e arquivos de testes.  
**Arquivos modificados:** `server.js`, `vitrine-routes.js`, `public/vitrine-uk.js`, `public/promocao.html`, `public/afiliados.html`, `public/afiliados-uk.js` e este arquivo.  
**Arquivo criado:** `public/comissoes.html`.  
**Arquivos preservados:** checkout, gateway, cronjob estrutural, robôs, precificação, árvore de afiliados e configurações financeiras não foram reconstruídos nem alterados. `public/campanhas-afiliado.js` permaneceu no projeto, mas a publicação de campanhas afiliadas foi concentrada em `comissoes.html`.  
**Autenticação e logout:** O cookie `uk_sessao` continua sendo a credencial de sessão e o endpoint `/api/uk/sair` o expira. `UK.setUser(null)` agora limpa cache privado em memória e emite evento de desautenticação. A referência comercial e o cookie de indicação permanecem independentes da sessão.  
**RBAC:** Visitantes e clientes continuam limitados às áreas públicas; afiliados precisam estar `APROVADO` ou `ATIVO`; administradores usam a identidade administrativa real. `ref`, `afiliado`, `mode`, `cad` e valores semelhantes não concedem privilégios.  
**Proteção de páginas:** Antes do middleware estático, o Express protege `campanhas.html`, `comissoes.html`, `afiliados.html`, `admin.html`, `admin_operacoes.html`, `cronjob.html`, `gerencia-afiliados.html`, `notificacoes.html` e `minhas-notificacoes.html`. Sessão ausente é redirecionada ao login ou recebe 403 conforme o caso; afiliado inativo não acessa a vitrine privada.  
**Proteção de endpoints:** APIs administrativas continuam protegidas por `auth` e `soAdmin`. A nova `/api/vitrine/afiliado/vitrine` exige afiliado ativo ou administrador e retorna apenas catálogo público sanitizado. `/api/vitrine/campanhas/afiliadas` permanece separado da API pública promocional.  
**Link administrativo:** `promocao.html` agora mantém `Administrar campanhas` oculto e só o revela após consultar `/api/uk/sessao` com perfil `admin`.  
**Central de campanhas:** A estrutura administrativa existente mantém dois tipos serializados nas campanhas: promocional, publicada na vitrine/promoções, e afiliada, publicada somente na Vitrine do Afiliado em `comissoes.html`.  
**Vitrine do Afiliado:** `comissoes.html` foi criada como página privada responsiva com cabeçalho, busca, categorias, campanhas afiliadas, banners, cards reais, preço atual e botão `Compartilhar produto`. `afiliados.html` recebeu o botão `Vitrine do Afiliado`, separado do link `Vitrine`.  
**Produtos e comissões:** Os produtos vêm do catálogo público atual e mantêm IDs, imagens, preços e links originais. Não foram criados produtos fictícios. Como não há fórmula aprovada para comissão estimada por produto, a interface exibe `Comissão estimada: não disponível`; nenhum percentual ou cálculo foi inventado. Administrador não recebe identidade afiliada fictícia para compartilhar.  
**Compartilhamento:** Para afiliado ativo, o identificador é obtido do backend/sessão e o link usa `produto.html?id=...&ref=afiliado&afiliado=...`. O navegador não escolhe o beneficiário.  
**Testes executados:** `node --check` em `server.js`, `vitrine-routes.js`, `uk-central-routes.js`, `public/vitrine-uk.js`, `public/afiliados-uk.js`, `public/campanhas-admin.js` e `public/campanhas-promocoes.js`; `npm.cmd run check`; `git diff --check`; teste de cadeia de afiliados já existente.  
**Resultado e limitações:** Sintaxe, check do projeto e diff passaram; os 2 testes de cadeia de afiliados passaram anteriormente. Não foi possível executar a validação runtime/browser especializada porque a ferramenta não ficou disponível nesta sessão. Não houve servidor autenticado, teste HTTP end-to-end, Neon, Render ou dispositivos móveis.  
**Migrações SQL:** Nenhuma migration foi criada ou executada nesta correção.  
**Preservação:** Nenhuma alteração foi feita em Neon, Render, commit, push, deploy, checkout, gateway, cronjob, precificação, pagamentos, comissões liquidadas ou árvore de afiliados.  
**Situação atual:** Implementação local preparada para homologação de segurança e fluxo autenticado.  
**Pendências:** Validar com contas de teste já existentes, sem criar registros permanentes, os retornos HTTP 401/403, logout entre abas, histórico do navegador, campanhas separadas e compartilhamento em navegador real.
## GATILHO AFILIADOS — TERCEIRA ETAPA — CONSOLIDAÇÃO DEFINITIVA DA REDE

**Data:** 2026-11-27  
**Diagnóstico:** A rede preservava a genealogia e limitava a distribuição a três posições, mas a cotação não revalidava o status atual; a governança não diferenciava exclusão permanente nem oferecia prévia de impacto; CPF podia ser reutilizado; e as comunicações não preenchiam todas as variáveis.
**Arquivos analisados:** AGENTS.md, agent.md, docs de histórico/estado, server.js, affiliate-chain.js, affiliate-governance-routes.js, checkout-uk-routes.js, uk-central-routes.js, gerência de afiliados, comissoes.html, migration 011 e testes.
**Arquivos modificados:** affiliate-chain.js, affiliate-governance-routes.js, checkout-uk-routes.js, server.js, tests/afiliados-3-niveis.test.js e este arquivo.
**Arquivo criado:** database/012_afiliados_participacoes_alocacoes.sql, preparado para revisão e não executado.
**Rede e elegibilidade:** A genealogia continua ilimitada e a distribuição limitada a afiliado direto, patrocinador e segundo patrocinador. A referência direta é revalidada contra ATIVO/APROVADO; afiliado suspenso, desativado ou excluído não gera nova atribuição remunerada.
**Governança:** A desativação preserva identidade, ID, patrocinador, descendentes e histórico. A exclusão permanente agora exige confirmação, motivo e auditoria, e não pode ser reativada pela rota comum. A prévia de impacto informa patrocinador, descendentes, pendências financeiras e consequências.
**Central substituta:** A posição inelegível é redirecionada à Central em memória de cotação, sem afiliado fictício e sem mudar percentuais. A migration 012 prepara o ledger auditável por pedido/posição, aguardando revisão e aplicação autorizada.
**CPF e reingresso:** Novos cadastros e conversões bloqueiam CPF já vinculado a outra participação. O reingresso excepcional com novo ID depende da separação pessoa/participação preparada na migration 012.
**Comunicações:** Notificações de afiliados agora exigem status ativo e resolvem `{nome}`, `{nome_completo}`, `{primeiro_nome}`, `{usuario}`, `{id_afiliado}` e `{patrocinador}` com dados do backend; o frontend permanece baseado em texto.
**Vitrine e comissões:** `comissoes.html`, campanhas afiliadas e compartilhamento seguro foram preservados. Sem base financeira aprovada, a comissão por produto continua indisponível; nenhum valor, pedido ou lançamento foi inventado.
**Testes:** `node --check` dos módulos alterados, `npm.cmd run check`, `git diff --check` e `node --test tests/afiliados-3-niveis.test.js` passaram. Não foram executados servidor, HTTP autenticado, navegador, PostgreSQL, migration 012, Neon, Render ou dispositivos reais.
**Limitações:** Reingresso com nova participação, data futura de elegibilidade e ledger financeiro dependem da revisão/aplicação da migration 012. Nenhum checkout, gateway, cronjob, robô, importador, precificação, comissão liquidada, árvore histórica, commit, push ou deploy foi alterado/executado.
**Situação atual:** Implementação parcial e segura, preparada para homologação local e revisão da migration 012.
## GATILHO AFILIADOS — POSTGRESQL LOCAL, MIGRAÇÕES 011/012 E HOMOLOGAÇÃO ESTRUTURAL

**Data:** 2026-11-27
**Ambiente confirmado:** PostgreSQL 18.7 local em `127.0.0.1:5432`, banco `utilike_local`, usuário `postgres`. O `.env` do projeto aponta para Neon e não foi usado. As credenciais locais foram lidas somente do armazenamento DPAPI já existente, sem registro de segredo.
**Backup:** Criado e validado antes da escrita em `C:\Users\USER-2026\AppData\Local\UtiLikeLocal\backups\utilike_local-20261127-135912.dump`, formato custom, 141366 bytes, 280 entradas reconhecidas por `pg_restore --list`.
**Migrações:** A 011 foi verificada como já aplicada pelas tabelas, colunas e índices existentes e registrada como `verificada_existente`, sem reaplicação. SHA-256 da 011: `7f821bbce4eccb5d3791ddcb1b95b013479160d98f70e7a17d6067ed400de1f9`. A 012 foi revisada, recebeu backfill determinístico somente de registros existentes e foi aplicada no banco local. SHA-256 aplicada: `53111899476b84cc20b25d0f398df83cca31a959cff00e3c2a958a9d43017e35`.
**Estruturas:** Foram validadas `afiliado_participacoes`, `afiliado_alocacoes_comissao`, controle `uti_like_migrations`, constraints de status/posição/valor, unicidade por CPF ativo e unicidade de pedido/posição. O banco local não possuía afiliados, contas ou alocações; nenhum dado operacional foi criado.
**Persistência:** Dados críticos do módulo AFILIADOS usam PostgreSQL local. Preferências e estados transitórios de interface permanecem no navegador quando aplicável. Não foi feita migração geral de localStorage.
**Financeiro:** Removidos os fallbacks automáticos 30%, 10% e 10%. Sem os três percentuais aprovados, a configuração retorna `configurada: false` e a cotação não gera comissões. Nenhuma fórmula, pagamento ou comissão real foi criada.
**Testes:** Passaram `node --check` dos módulos alterados, `npm.cmd run check`, `git diff --check` e `node --test tests/afiliados-3-niveis.test.js` (3/3). Foram executadas consultas locais somente leitura de identidade, tabelas, colunas, constraints, índices e contagens. Não foi iniciado o servidor nem executado teste HTTP/browser, pois o bootstrap da aplicação contém alterações automáticas de schema/configuração que exigem homologação controlada separada.
**Produção:** Nenhum acesso ou alteração no Neon/Render, deploy, commit ou push. Checkout, gateway, Cronjob e Precificação foram preservados.
## GATILHO VITRINE - DIAGNOSTICO DIRETO DA CONEXAO LOCAL E DO CATALOGO

**Data:** 2026-11-27
**Diagnostico:** O procedimento local confirmou `utilike_local` em `127.0.0.1:5432`; o `.env` apontando para Neon nao foi usado. `public.cj_produtos` tem 99 registros: 72 publicados com preco e imagem, 2 em revisao com preco e 25 em revisao sem preco. `config.produtos` tem 75 itens, dos quais 72 sao CJ.
**Causa exata:** `cj-publicacao-segura.js` consultava `status_traducao`, `traduzido_em` e `descricao_ptbr`, mas essas colunas nao existem no schema local. Por isso `/api/produtos` e `/api/vitrine/catalogo` retornavam HTTP 500. Os 72 publicados possuem curadoria aprovada, mas apenas 1 possui `nome_ptbr`; nao havia prova local suficiente de traducao PT-BR aprovada para liberar os produtos.
**Fluxo:** `public.cj_produtos` -> `config.produtos` -> `server.js` (`lerCatalogoSincronizado`/`lerCatalogoPublico`) -> `filtrarCatalogoPublicoCJ` -> `/api/produtos` e `/api/vitrine/catalogo` -> `public/index.html`. Itens em revisao nao sao forcados para a vitrine.
**Correcao:** `cj-publicacao-segura.js` agora verifica os campos obrigatorios por consulta somente leitura. Quando o schema local nao os possui, retorna somente itens nao-CJ, evitando 500 e sem publicar produtos sem aprovacao. Nenhum SQL, coluna, produto, curadoria ou configuracao foi criado ou alterado por esta correcao.
**Bootstrap:** `server.js` executa `iniciarBanco()` antes de abrir a porta; esse bootstrap cria/altera tabelas, normaliza `config.produtos` e remove a chave legada `pixChave`, portanto nao e read-only. A validacao usou somente o banco local, backup existente e `UTI_LIKE_LOCAL_SAFE_MODE=true`.
**Teste real:** Antes, saude=200 e catalogo=500. Depois, `/api/saude`, `/api/produtos`, `/api/vitrine/catalogo` e `/index.html` retornaram 200; a API retornou 0 produtos reais e o navegador mostrou apenas o `Produto Teste` preexistente no frontend. Resultado: 99 registros no banco, 72 publicados com preco, 0 liberados pela API e 0 produtos reais exibidos.
**Pendencia:** Alinhar schema/dados do fluxo Robo Tradutor e fornecer aprovacao PT-BR verificavel antes de os 72 publicados aparecerem. Nao foi executado SQL, importacao, traducao ou publicacao forcada.
**Escopo:** Nenhum acesso ao Neon/Render, deploy, commit ou push. Checkout, pagamentos, Cronjob, Robos, importadores, precificacao e regras financeiras foram preservados.
## GATILHO CHECKOUT — COMPRA SIMULADA LOCAL E VALORES RESPONSIVOS

**Data:** 2026-11-27  
**Solicitação:** Permitir homologação local do Produto Teste de R$ 100,00, sem gateway, sem pedido financeiro real e sem alterar Neon/Render, além de impedir a quebra visual dos valores monetários no checkout.

**Diagnóstico:** O checkout já possuía um caminho antigo de rascunho de teste e uma prévia de comissões calculada no navegador. Esse fluxo não era uma confirmação isolada de homologação, aceitava estado local como fonte visual e não atendia ao isolamento exigido. O resumo também não mantinha todos os valores monetários unidos em todas as linhas.

**Arquivos analisados:** `AGENTS.md`, `agent.md`, `docs/HISTORICO_DESENVOLVIMENTO.md`, `public/checkout.html`, `public/checkout-uk.js`, `checkout-uk-routes.js`, `affiliate-chain.js`, `affiliate-governance-routes.js`, `server.js`, `INICIAR_UTI_LIKE_LOCAL.bat`, SQLs 011/012 e o bootstrap local.

**Arquivos modificados:** `server.js`, `checkout-uk-routes.js`, `INICIAR_UTI_LIKE_LOCAL.bat`, `public/checkout.html` e este arquivo.  
**Arquivo criado:** `public/checkout-simulacao.js`.  
**Migração criada e aplicada somente no PostgreSQL local:** `database/013_checkout_simulacoes_homologacao.sql`.

**Modo de homologação:** A rota `POST /api/checkout-uk/simulacao` só é habilitada quando o servidor está em modo seguro local, conectado ao banco local autorizado e com `CHECKOUT_UK_TEST_MODE=true`. Além disso, exige sessão autenticada de administrador. A ativação explícita foi adicionada ao `INICIAR_UTI_LIKE_LOCAL.bat`; a configuração fica desabilitada por padrão fora desse procedimento.

**Isolamento:** O Produto Teste é aceito apenas pelo identificador validado no backend, com preço fixo de R$ 100,00. O preço enviado pelo navegador é ignorado. A tabela `public.checkout_simulacoes_homologacao` registra somente o evento `pagamento_simulado_aprovado`, com `cobranca_real=false`, separado de pedidos, atribuições operacionais e saldos. A chave de idempotência impede duplicação do evento.

**Atribuição e comissões:** A referência comercial e a cadeia existente são apenas identificadas pelo backend. A configuração oficial de comissões não é usada para criar valores financeiros. Sem taxas hipotéticas explicitamente fornecidas para um cenário de teste, o resultado informa que as comissões não estão configuradas, sem percentual inventado e sem crédito. O cálculo hipotético, quando solicitado em teste, permanece isolado no evento de homologação.

**Interface:** `public/checkout-simulacao.js` habilita o botão `Finalizar compra` somente depois da confirmação do backend, exibe `Pagamento simulado aprovado — ambiente de teste` e o aviso de que nenhum pagamento real foi realizado. Os campos de taxas são opcionais e vazios por padrão. `public/checkout.html` recebeu regras responsivas com `white-space: nowrap`, `min-width: 0` e numeração tabular aplicadas aos valores monetários, preservando centavos sem criar overflow horizontal.

**Testes executados:** `node --check` dos arquivos backend/frontend envolvidos; `npm.cmd run check`; `git diff --check`; recurso JS local HTTP 200; POST sem autenticação HTTP 401; login local de administrador HTTP 200; simulação real local HTTP 201; repetição da mesma chave retornando o mesmo evento como duplicado; preço adulterado no corpo ignorado, total retornado R$ 100,00; produto diferente rejeitado HTTP 400; modo desligado rejeitado HTTP 403; contagem local confirmou 2 eventos isolados, 0 pedidos operacionais e 0 atribuições operacionais criados por este fluxo.

**Limitações:** A validação de navegador autenticado e de dispositivos físicos Android/iPhone não foi concluída nesta sessão; a validação HTTP real e a checagem estrutural do checkout local foram concluídas. O catálogo local continua sujeito às regras legítimas de publicação já documentadas. A integração futura com Mercado Pago ainda exige eventos e webhooks reais verificados.

**Banco/produção:** Foi utilizado o backup local já existente antes da migration 013. Nenhuma conexão ou alteração no Neon, Render ou produção; nenhum pagamento, comissão, saldo, pedido real, webhook, commit, push ou deploy foi realizado. Checkout, gateway, Cronjob, robôs, importadores, precificação e regras financeiras foram preservados.

**Situação atual:** Homologação simulada local implementada e testada por HTTP; não homologada em produção.  
**Próxima etapa recomendada:** Revisar o relatório isolado com os responsáveis financeiros e, somente em etapa futura autorizada, conectar a confirmação legítima do gateway sem reutilizar o evento simulado.

## GATILHO CHECKOUT — CORREÇÃO INTEGRADA DA SACOLA, CARRINHO E SIMULAÇÃO

**Data:** 2026-11-27  
**Solicitação:** Corrigir a resolução do Produto Teste entre Sacola, Carrinho e Checkout, eliminar erro de inicialização de evento e validar totais da compra simulada somente no PostgreSQL local.

**Diagnóstico:** A Sacola consultava apenas `/api/vitrine/produtos/resumo`, que retorna somente produtos publicados do catálogo CJ; o identificador local `produto-teste` nunca existia nessa resposta. Por isso o item permanecia armazenado, mas aparecia como indisponível e o subtotal ficava zerado. O Carrinho já possuía uma representação local separada, mas dependia da habilitação de homologação no estado do frontend. O erro de `onclick` era causado pela rotina antiga `mostrarSimulacaoTeste`, que podia tentar acessar `authorizeTestPayment` quando o painel antigo não existia ou havia sido substituído pelo painel novo.

**Arquivos analisados:** `AGENTS.md`, `agent.md`, histórico técnico, `public/sacola.html`, `public/sacola-uk.js`, `public/carrinho.html`, `public/carrinho-uk.js`, `public/checkout.html`, `public/checkout-uk.js`, `public/checkout-simulacao.js`, `public/vitrine-uk.js`, `checkout-uk-routes.js`, `server.js`, `affiliate-chain.js`, `INICIAR_UTI_LIKE_LOCAL.bat` e `database/013_checkout_simulacoes_homologacao.sql`.

**Arquivos modificados nesta correção:** `public/vitrine-uk.js`, `public/sacola-uk.js`, `public/checkout-simulacao.js` e este arquivo. Nenhuma rota de produção, catálogo CJ, checkout real ou gateway foi reconstruída.

**Correção:** O estado do Produto Teste agora só é mesclado na Sacola/Carrinho quando a sessão administrativa recebe `modoTeste=true` do endpoint privado `/api/checkout-uk/perfil`. A Sacola usa um resumo local validado de R$ 100,00 para o item de homologação, mantendo produtos comerciais dependentes do catálogo público. Fora do modo local, o Produto Teste não é tratado como produto comercial.

**Checkout:** A prévia administrativa antiga não é fonte de autorização nem de comissão. O novo `checkout-simulacao.js` cria o painel quando necessário, utiliza o endpoint isolado de simulação e mantém o backend como autoridade de preço, quantidade, sessão e idempotência. O código não libera gateway real.

**Testes locais:** Sintaxe dos scripts envolvidos, `npm.cmd run check`, `git diff --check`, login administrativo local e POSTs reais ao localhost. O endpoint retornou `modoTeste=true`; quantidades 1, 3 e 4 retornaram R$ 100,00, R$ 300,00 e R$ 400,00; produto/preço manipulados foram tratados pelo servidor; o evento foi `pagamento_simulado_aprovado` com `cobranca=false`.

**Limitação de interface:** A página de navegador compartilhada nesta sessão deixou de estar disponível para nova captura após o reinício do servidor; portanto a validação visual interativa de Sacola/Carrinho em desktop e mobile permanece pendente. A ferramenta especializada de runtime também não estava exposta como chamada executável. Não declarar homologação visual ou em dispositivo físico.

**Banco e produção:** A migration 013 foi apenas verificada como existente/aplicada localmente; não foi reaplicada. Nenhuma conexão Neon, alteração Render, pagamento, pedido operacional pago, comissão real, estoque, commit, push ou deploy foi realizado.

## GATILHO VITRINE — CENTRAL DE CAMPANHAS EM DUAS ABAS

**Data:** 2026-11-27  
**Diagnóstico:** `campanhas.html` carregava o formulário legado e `campanhas-admin.js` já possuía o seletor de tipo e o CRUD remoto, mas não renderizava uma navegação administrativa por abas. A separação de dados já era feita pelo backend usando `audience` (`public`/`affiliate`).

**Alterações locais:** `public/campanhas-admin.js` passou a criar as abas **Campanhas de Clientes** e **Campanhas de Afiliados**, filtrar a listagem pela aba ativa, esconder campos de preço no módulo afiliado, exibir mensagem opcional para afiliados, manter prévia, CRUD e confirmação de descarte de alterações não salvas. O destino enviado para campanhas afiliadas passou a ser `/comissoes.html`. `public/campanhas.css` recebeu o estilo responsivo das abas. `public/campanhas-store.js` recebeu o fallback correto para `/comissoes.html`.

**Persistência e segurança:** O fluxo continua usando as APIs administrativas existentes e exige a sessão administrativa já validada no backend; não foi criado armazenamento paralelo, tabela ou rota pública. Campanhas públicas e afiliadas continuam consultadas por endpoints separados.

**Testes executados:** `node --check public/campanhas-admin.js`, inspeção das rotas e `git diff --check` após a alteração. Não foram criadas campanhas de teste, não houve SQL, Neon, Render, commit, push ou deploy.

**Limitação:** A validação visual interativa em navegador/dispositivos não foi concluída nesta etapa. A persistência real depende da disponibilidade do PostgreSQL local e da sessão administrativa; o código não declara sincronização com produção.
## GATILHO CAMPANHAS — BOTÃO VER MAIS E GERENCIAMENTO MODAL

**Data:** 2026-11-27  
**Diagnóstico:** A Central já possuía abas, listagem e operações administrativas remotas, mas não oferecia uma visão ampliada da lista. Não foi necessário alterar banco, APIs ou persistência.

**Arquivos modificados:** `public/campanhas-admin.js`, `public/campanhas.css` e este arquivo. O modal reutiliza a mesma consulta `remoteAdmin`, o mesmo filtro da aba ativa e os mesmos controles de prévia, edição, ativação/desativação e exclusão.

**Implementação:** Foi adicionado o botão `Ver mais` à seção de campanhas cadastradas. A janela apresenta título e contagem conforme o módulo selecionado, lista completa do tipo ativo, status, vigência, banners, timer, cores e ações administrativas. Possui rolagem vertical própria, foco inicial no botão fechar, tecla Esc, clique no fundo, bloqueio da rolagem da página e restauração do foco/posição ao fechar.

**Segurança e persistência:** Nenhuma autorização foi movida para o frontend. As consultas e operações continuam protegidas pelas APIs administrativas existentes e os dados vêm do backend local; não foi criado armazenamento paralelo nem registro fictício.

**Testes:** `node --check public/campanhas-admin.js`, `node --check server.js`, `npm.cmd run check` e `git diff --check` executados com sucesso. A validação runtime especializada não estava disponível como chamada executável e o servidor local não estava ativo para teste visual autenticado. Nenhum SQL, Neon, Render, commit, push ou deploy foi realizado.
## GATILHO AFILIADOS — CONTRASTE DOS BOTÕES DO CABEÇALHO

**Data:** 2026-11-27  
Aplicado ajuste exclusivamente visual nos links `.affiliate-store-header nav a` da Vitrine do Afiliado: fundo preto, texto branco e borda clara nos estados normal, hover, foco e ativo. Dimensões, espaçamento, posição, links, JavaScript, autenticação e demais módulos foram preservados.
## GATILHO VITRINE — AJUSTE VISUAL DA MINHA CONTA

**Data:** 2026-11-27  
Na página `public/minha-conta.html`, a inicialização do carrossel de destaques foi removida somente para esta página. O banner azul `.profile` e a saudação dinâmica por sessão foram preservados. A classe visual local `account-page` aplica fundo branco, texto/ícones pretos e borda discreta aos links Notificações, Carrinho e Sacola, incluindo hover, foco e active. Nenhuma autenticação, rota, funcionalidade de carrinho/sacola ou outra página foi alterada.
## GATILHO MINHA CONTA — TOPO AZUL E IDENTIFICAÇÃO INTEGRADA

**Data:** 2026-11-27  
O cabeçalho da Minha Conta passou a usar o azul institucional somente com a classe `account-page`; os links Notificações, Carrinho e Sacola usam fundo preto, texto e ícones brancos. O breadcrumb existente é movido para dentro do bloco `.profile`, que ocupa toda a largura visual disponível sem `position: fixed` ou `sticky`. A saudação continua vindo da sessão real e o carrossel permanece desativado apenas nesta página. Nenhuma funcionalidade, autenticação ou outro módulo foi alterado.
## GATILHO VITRINE — PADRONIZAÇÃO VISUAL DAS PÁGINAS INTERNAS

**Data:** 2026-11-27  
**Diagnóstico:** As cinco páginas internas utilizavam cabeçalhos visuais diferentes. Quatro reutilizam `vitrine-uk.css` e a Área do Afiliado utiliza `uk-portao.css`; a Minha Conta já tinha a remoção do carrossel antigo e o breadcrumb integrado.

**Arquivos modificados:** `public/vitrine-uk.css`, `public/uk-portao.css`, `public/sacola-uk.js`, `public/carrinho-uk.js`, `public/minha-conta-uk.js`, `public/afiliados-uk.js` e este arquivo. `minhas-notificacoes.html` foi estilizada por seletores específicos do seu DOM, sem alteração de conteúdo.

**Alterações:** Os cabeçalhos autorizados usam azul institucional e os controles usam fundo preto, texto/ícones brancos, borda clara e estados de foco/hover/ativo contrastantes. A classe visual é aplicada somente às páginas autorizadas; links, contadores, permissões, APIs, banners internos e conteúdo de carrinho/sacola foram preservados.

**Testes:** `node --check` nos scripts modificados e `git diff --check` executados. A validação visual interativa das cinco páginas em desktop/mobile permanece pendente nesta etapa. O erro funcional preexistente `insertBefore` do Carrinho não foi mascarado nem alterado.

**Banco e publicação:** Nenhum SQL, migração, acesso ao Neon/Render, commit, push ou deploy foi realizado. Nenhuma regra de negócio foi modificada.
## Auditoria incremental do Ponto 01 - 2026-11-30

Foi corrigida a normalizacao do ciclo na consulta de comissoes diretas, o snapshot passou a associar o item do ledger ao item correspondente do pedido e a resposta informa a quantidade total do pedido. A consulta da rede prioriza o ledger por afiliado de origem e preserva fallback legado somente quando necessario. Nao houve migration, escrita financeira ou alteracao na Gerencia de Afiliados.

`npm.cmd run check`, sintaxe, `git diff --check` e 7 testes focados passaram. O servidor local respondeu `/api/saude` com banco conectado em `utilike_local`; pagina protegida sem sessao retornou 302 e APIs financeiras sem sessao retornaram 401. A homologacao visual autenticada continua pendente.

### Registro - Pontos 02 a 05 - 2026-11-30

Implementacao local incremental parcial nos pontos autorizados. Sintaxe, check, contratos e smoke HTTP passaram; nenhuma migration ou escrita estrutural foi executada. Ponto 01 preservado. Pendentes homologacao autenticada e finalizacao do contador/central compartilhada.


### Registro - GATILHO LAYOUT PONTO 01 - 2026-12-01

Aplicada padronização visual inicial nas páginas administrativas e de produto, com `public/layout.css` como componente compartilhado. `admin.html` recebeu cabeçalho institucional azul somente com identidade e Abrir vitrine pública, seguido dos seis atalhos solicitados; `campanhas.html` e `notificacoes.html` passaram a reutilizar o logo UK e a navegação escura; `produto.html` recebeu a marcação visual interna azul. Nenhuma regra funcional, autenticação, permissão, banco ou integração foi alterada.


### Atualizacao de validacao - GATILHO LAYOUT - 2026-12-01

A versao atual foi iniciada em `http://localhost:3001` porque `localhost:3000` ja estava ocupado por uma instancia anterior, preservada sem encerramento. `npm.cmd run check` e `git diff --check` passaram. A checagem de links locais das cinco paginas prioritarias nao encontrou destinos ausentes. O navegador confirmou azul institucional, navegacao preta/branca e ausencia de overflow horizontal na pagina de produto em 320, 360, 390, 430, 768, 1024 e 1366 px. As paginas administrativas redirecionaram para login sem sessao; homologacao autenticada permanece pendente.
## GATILHO STATUS DA COMPRA - PONTO 01 - 2026-12-02

Foi preparado o módulo de acompanhamento de pedidos com backend autenticado, migration 021 aditiva, identificação pública, máquina de estados, eventos, remessas, ocorrências, auditoria e interfaces de comprador/admin. A fonte principal permanece `checkout_uk.pedidos`; o ledger financeiro existente é apenas atualizado para `ENTREGA_CONFIRMADA` na entrega administrativa, sem liberação antecipada. Não houve SQL executado, acesso ao Neon/Render, pagamento, fornecedor ou deploy.
## GATILHO STATUS DA COMPRA - PONTO 02 - 2026-12-02

Vitrine de recompra preparada dentro de `public/status_compra.html`, sem catálogo paralelo. O frontend reutiliza as APIs públicas existentes, mantém pedidos como prioridade, oculta recompra quando não há produtos elegíveis, suporta categorias e carregamento progressivo, e preserva referência comercial sem transformar histórico em nova atribuição. Nenhum banco, gateway, fornecedor ou publicação externa foi acessado.
### Registro - GATILHO VITRINE - COMPACTACAO MOBILE DOS CARDS - 2026-12-01

Implementada a compactacao mobile dos cards comerciais da vitrine principal em `public/index.html`: duas colunas, imagem, titulo e preco; categoria e botoes embutidos ficam ocultos no mobile, e o card passa a ser navegavel para o detalhe por clique/teclado. Cards compartilhados de recomendacao e controles da pagina de produto foram preservados. Nenhuma alteracao de banco, migration, catalogo, Neon ou Render foi realizada. Criado `tests/vitrine-mobile-cards.test.js`; homologacao visual permanece pendente.
### Registro - REATIVACAO DO AMBIENTE LOCAL - 2026-12-01

O PostgreSQL local foi confirmado em `127.0.0.1:5432/utilike_local` e a aplicacao foi iniciada pelo [INICIAR_UTI_LIKE_LOCAL.bat](./INICIAR_UTI_LIKE_LOCAL.bat) em `http://localhost:3000`. O `.env` remoto nao foi utilizado. Foi criado backup custom local antes da escrita e aplicada somente a migration 021 do Status da Compra, com registro de checksum em `public.uti_like_migrations`. Health HTTP, protecao sem sessao, `npm.cmd run check`, 8 testes focados, `git diff --check` e verificacao mobile passaram. Neon, Render, push e deploy permaneceram intocados.

### GATILHO CJ DROPSHIPPING + VITRINE - enriquecimento local - 2026-12-02

O schema local de `cj_produtos` foi compatibilizado com o tradutor/publicador por migration 022, sem alterar a migration 021. O painel `public/cj-dropshipping.html` agora oferece atualização manual e controlada de detalhes/variantes CJ; o backend consulta os endpoints oficiais de detalhe, variantes, medidas e vídeos, filtra vídeos por autorização retornada e bloqueia operações externas de escrita no modo seguro. A amostra controlada confirmou 8 variantes e 13 imagens para um produto real. Nenhum registro de catálogo foi criado, nenhuma publicação foi feita e Neon/Render permaneceram intocados.
