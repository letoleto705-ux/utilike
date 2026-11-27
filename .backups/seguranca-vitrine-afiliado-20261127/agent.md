# Uti Like — registro técnico do Gatilho AFILIADOS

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
