# Histórico de desenvolvimento — Uti Like

## Registro — correção integrada de convite, vitrines e checkout — 2026-11-26

**Gatilho:** VITRINE, CHECKOUT e AFILIADOS
**Solicitação:** Corrigir URL de convite sem duplicação, login limpo para convidados, vitrines completas no Carrinho/Sacola e enquadramento do checkout, preservando o Produto Teste local.
**Arquivos modificados:** `public/vitrine-uk.js`, `public/login-uk.js`, `public/checkout-uk.js` e `checkout-uk-routes.js`.
**Diagnóstico confirmado:** O contexto era apenas mesclado por `set` condicional; o login permitia autofill; o Carrinho carregava uma página de 12 produtos e a Sacola não tinha espelho; o checkout não recebia descrição estruturada.
**Produto Teste:** ID `produto-teste`, SKU `UTI-TESTE-100`, R$ 100,00; dados locais em `uk_produto_teste_v1`, `uk_produto_teste_id_v1`, `uk_produto_teste_sku_v1` e `uk_produto_teste_resultado_v1`.
**Banco/pagamento:** Nenhum SQL, pedido real, cobrança, fornecedor, Mercado Pago ou acesso ao Neon foi executado.
**Testes:** `node --check`, `npm.cmd run check`, `node --test tests/entrega-integrada.test.js` e `git diff --check` passaram; `npm test` não existe no projeto.
**Commit/Push/Deploy:** Não realizados.
**Situação:** Implementado e testado localmente; não homologado em Neon/Render.
**Próxima etapa:** Validar visualmente em navegador e executar o roteiro manual com contas de teste, sem habilitar cobrança.

## Fase 1 — limpeza e consolidação

**Data:** 2026-11-25
**Gatilho:** limpeza de códigos legados
**Objetivo:** remover páginas antigas e o checkout legado, preservando o checkout UK e os módulos operacionais.

### Ações realizadas

- Removidos `public/afiliados.html`, `public/checkout-da-sacola.html` e `public/status_compra.html`.
- Removidas referências de navegação às páginas excluídas.
- Removidas as rotas e o webhook exclusivos do checkout legado em `server.js`.
- Preservadas as APIs, tabelas e dados de afiliados.
- Mantido `admin_operacoes.html` por utilizar operações administrativas atuais.
- Mantido `database/008_checkout_uti_like.sql` sem execução.
- Criados `AGENTS.md` e `docs/ESTADO_ATUAL_PROJETO.md`.

### Verificações

- `node --check` nos arquivos JavaScript: passou.
- Busca por referências às páginas removidas e rotas antigas: nenhuma ocorrência fora do histórico/documentação.
- `node testes/testar-robo-copy-publicador.js`: passou.
- `node --test tests/etapa7.test.js`: 1 teste passou e 3 falharam por mocks/expectativas incompatíveis com o código atual; nenhuma falha foi mascarada.
- Git: alterações locais presentes; nenhum `git add`, commit ou push executado.

### Pendências

- Homologar o checkout UK em branch de teste do Neon.
- Implementar frete, cupons e pagamentos em fases futuras autorizadas.
- Reavaliar e atualizar testes legados incompatíveis.

## Verificação final antes da publicação

**Data:** 2026-11-25

- Branch confirmada: `main`.
- Remote `origin` confirmado como `https://github.com/letoleto705-ux/utilike.git`.
- `checkoutHabilitado` mantido como `false`; a navegação para inspeção do checkout UK permanece, mas a API não anuncia checkout comercial.
- `CHECKOUT_UK_TEST_MODE` não foi verificado no Render; no código, o padrão é desabilitado e o pedido de teste exige valor explícito `true`.
- Sintaxe JavaScript, rotas essenciais, referências legadas e arquivos preservados foram conferidos.
- Um BOM UTF-8 não intencional causado pela edição anterior foi removido dos arquivos afetados.
- Corrigido o fechamento condicional em `public/minha-conta-uk.js` após a remoção do acesso antigo de afiliados.
- Nenhum pedido, cobrança, SQL, migração ou acesso ao Neon de produção foi executado.

## Investigação de inicialização após c31d5eb

**Data:** 2026-11-25
**Gatilho:** estabilidade do servidor

- O deploy no Render foi informado como falho; o log completo e a primeira exceção do Render não estavam disponíveis para confirmação.
- No Node.js 26.13.1, a inicialização local do commit c31d5eb reproduziu `ReferenceError: lerCatalogoPublico is not defined` em `server.js:861`, durante o registro da vitrine, antes de conectar ao banco. A limpeza removeu as funções compartilhadas de catálogo e o filtro CJ, apesar de ainda serem necessários às rotas atuais.
- Em `server.js`, restauradas somente `lerCatalogoSincronizado`, `lerCatalogoPublico` e a importação do filtro existente; o checkout legado não foi restaurado.
- `npm run check` passou. Com `pg.Pool.query` simulado em memória e conexão real bloqueada, o servidor iniciou e `/api/produtos` e `/api/vitrine/catalogo` responderam 200; carrinho, administração e perfil do checkout UK responderam 401 sem autenticação; login vazio respondeu 401. Uma expectativa inicial incorreta de 400 para login foi corrigida para o comportamento observado e o teste passou.
- Busca pelas páginas removidas e pelas rotas antigas de checkout e webhook no servidor e frontend não encontrou ocorrências. Não houve SQL real, cobrança ou acesso ao Neon. Os fluxos autenticados, dados reais e o deploy Render não foram homologados; falta conferir os logs do deploy.
\n+## Registro complementar — entrega integrada 2026-11-26\n+\n+Implementação registrada em `docs/ESTADO_ATUAL_PROJETO.md`; testes focados, sintaxe e `npm.cmd run check` passaram. Nenhum SQL, pagamento, commit, push ou deploy foi executado.

## Registro — ajustes integrados de interface e vitrines 2026-11-26

**Gatilho:** VITRINE, CHECKOUT e AFILIADOS.
**Solicitação:** Corrigir cabeçalho mobile/desktop, vitrine espelhada do login/carrinho/sacola, enquadramento do checkout, links de convite e cópia responsiva, sem SQL, pagamentos, commit, push ou deploy.
**Diagnóstico:** O cartão administrativo mobile não acionava a área de opções; a identificação do usuário não tinha bloco nome/papel; login, carrinho e sacola não tinham todas as vitrines com rolagem própria; preço do carrinho ficava junto da imagem; checkout mostrava descrição extensa e só o nome era clicável; links de afiliado e botão de cópia não tinham canonização/feedback uniforme.
**Arquivos modificados:** `public/index.html`, `public/login-uk.js`, `public/carrinho-uk.js`, `public/sacola-uk.js`, `public/checkout-uk.js`, `public/vitrine-uk.js`, `public/afiliados-uk.js`.
**Banco/pagamentos:** Nenhum SQL foi executado; nenhum pedido real, pagamento, fornecedor, commit, push ou deploy foi executado.
**Testes:** `node --check` nos JavaScripts alterados, validação dos scripts inline de `index.html` e `login.html`, `npm.cmd run check`, `node --test tests/entrega-integrada.test.js tests/afiliados-3-niveis.test.js` e `git diff --check`.
**Resultado:** Verificações passaram; homologação visual/autenticada local ainda é necessária.
**Situação:** Preparado para revisão local; não homologado em produção.

## Registro — pós-cadastro e patrocinador direto 2026-11-26

**Gatilho:** AFILIADOS.
**Solicitação:** Exigir login próprio após cadastro de afiliado, limpar link de produto e destacar o patrocinador direto, sem vitrine exclusiva, SQL, pagamentos, commit, push ou deploy.
**Diagnóstico:** O cadastro retornava usuário autenticado e redirecionava diretamente ao painel; o painel não possuía limpeza do link específico nem saudação com patrocinador.
**Arquivos modificados:** `public/login-uk.js`, `public/afiliados.html`, `public/afiliados-uk.js`.
**Banco/pagamentos:** Nenhum SQL, pagamento, commit, push ou deploy foi executado.
**Testes:** `node --check`, validação dos scripts inline, `npm.cmd run check`, testes integrados de afiliados e `git diff --check`.
**Resultado:** Verificações passaram; falta homologação visual autenticada no navegador local.
**Situação:** Preparado para revisão local.

## Registro — aprovação pendente e gerência de afiliados 2026-11-26

**Gatilho:** AFILIADOS.
**Solicitação:** Criar ID automático, manter hierarquia de até três gerações, deixar novos afiliados pendentes por até 72 horas e adicionar aprovação/busca na Gerência de Afiliados.
**Diagnóstico:** O cadastro gerava ID e patrocinador, mas ativava imediatamente; a gerência não possuía aprovação nem seleção dinâmica para recuperação/comunicados.
**Arquivos modificados:** `server.js`, `public/gerencia-afiliados.html`, `public/gerencia-afiliados-uk.js`.
**Comissões:** Nenhuma fórmula ou rotina de cálculo central foi alterada.
**Banco/pagamentos:** Nenhum SQL foi executado; nenhuma cobrança, commit, push ou deploy foi executado. Foram apenas preparadas garantias de colunas no bootstrap existente.
**Testes:** `node --check`, validação inline, `npm.cmd run check`, testes integrados de afiliados e `git diff --check`.
**Situação:** Preparado para revisão local e aplicação controlada do schema no ambiente autorizado.

## Registro — persistência da referência do afiliado autenticado 2026-11-26

**Gatilho:** AFILIADOS e VITRINE.
**Solicitação:** Manter a referência do usuário afiliado autenticado visível na barra de endereço durante a navegação, preservando prioridade da URL e fallback de 15 dias.
**Diagnóstico:** A referência dependia apenas de parâmetros presentes na URL ou do estado temporário salvo; quando ambos desapareciam, a navegação mostrava somente o nome da página.
**Arquivo modificado:** `public/vitrine-uk.js`.
**Alteração:** Após consultar a sessão autenticada, o frontend reconstrói `?afiliado=usuario` apenas para afiliados, sem substituir `ref` ou `afiliado` explícitos na URL.
**Banco/pagamentos:** Nenhum SQL, pagamento, commit, push ou deploy foi executado.
**Testes:** `node --check`, validação dos scripts inline, `npm.cmd run check`, testes integrados de afiliados e `git diff --check`.
**Situação:** Preparado para revisão local.

## Registro — inicializador local seguro 2026-11-27

**Gatilho:** preparação do ambiente local Windows 10.
**Solicitação:** Criar um iniciador para abrir a Uti Like em `http://localhost:3000` usando exclusivamente o PostgreSQL local `127.0.0.1:5432/utilike_local`, sem expor senha, sem migrar banco e sem executar o servidor durante a preparação.
**Diagnóstico:** O `server.js` carrega rotas operacionais e os módulos CJ, cronjob e reprecificação criavam timers de agendamento durante o bootstrap. Também havia endpoints administrativos capazes de importar, consultar fornecedor, sincronizar e publicar.
**Arquivos criados:** `INICIAR_UTI_LIKE_LOCAL.bat`.
**Arquivos modificados:** `server.js`, `cj-dropshipping-routes.js`, `cj-reprecificacao.js` e este histórico.
**Arquivos excluídos:** Nenhum.
**Banco/dados:** Nenhuma migração, exclusão, SQL manual, consulta ao Neon, alteração de produção ou pagamento executado. O inicializador não altera `.env`.
**Proteção local:** `UTI_LIKE_LOCAL_SAFE_MODE=true` desliga os timers de cronjob, sincronização CJ e reprecificação CJ; operações não-GET dos módulos de importação, publicação, automação, precificação, CJ e garimpagem são bloqueadas com HTTP 423 durante a execução local.
**Credenciais:** O BAT solicita as senhas com `Read-Host -AsSecureString`, não grava senha em arquivo e cria `DATABASE_URL` em memória com host local, banco local e SSL desabilitado. O segredo JWT é efêmero por execução.
**Testes executados:** `node --check` nos módulos JavaScript modificados e `git diff --check`; inspeção textual do BAT sem executá-lo.
**Resultado:** Preparação concluída e não executada; não houve inicialização do servidor, abertura de conexão PostgreSQL ou homologação do fluxo.
**Commit/Push/Deploy:** Não realizados.
**Situação:** Concluído quanto à preparação; pendente executar manualmente o BAT e validar o ambiente local.

## Registro — credenciais locais persistentes com DPAPI 2026-11-27

**Gatilho:** inicialização local automática da Uti Like.
**Solicitação:** Evitar novas perguntas de senha no iniciador, armazenando as credenciais protegidas e oferecendo redefinição manual.
**Backup:** O BAT anterior foi preservado fora do projeto em `%LOCALAPPDATA%\UtiLikeLocal\backups\` antes da modificação.
**Arquivos criados:** `REDEFINIR_CREDENCIAIS_UTI_LIKE_LOCAL.bat`.
**Arquivos modificados:** `INICIAR_UTI_LIKE_LOCAL.bat` e este histórico.
**Proteção:** As senhas são convertidas com DPAPI via `ConvertFrom-SecureString`, vinculadas ao usuário Windows atual e armazenadas fora do projeto em `%LOCALAPPDATA%\UtiLikeLocal\credentials.json`.
**Redefinição:** Executar `REDEFINIR_CREDENCIAIS_UTI_LIKE_LOCAL.bat` quando uma senha for alterada; o fluxo solicita novamente as credenciais e substitui o arquivo protegido.
**Banco/ambiente:** Mantidos `127.0.0.1:5432/utilike_local`, `PGSSLMODE=disable`, porta 3000 e `UTI_LIKE_LOCAL_SAFE_MODE=true`. Nenhuma migração, alteração de registro, conexão ao banco, Neon, Render, Cronjob ou robô foi executada.
**Testes:** Inspeção do BAT, verificação de ausência de senha literal e `git diff --check`; o servidor não foi iniciado.
**Situação:** Preparado para inicialização automática; ainda não homologado em execução.

## Registro — organização do controle de código-fonte 2026-11-27

**Gatilho:** organização do Git do projeto Uti Like.
**Solicitação:** Consolidar o `.gitignore`, preservar `package-lock.json`, não apagar nem reverter alterações e revisar as proteções de desenvolvimento local sem executar operações Git de staging ou publicação.
**Arquivo modificado:** `.gitignore`.
**Revisão realizada:** `server.js`, `cj-dropshipping-routes.js` e `cj-reprecificacao.js` foram revisados estaticamente. O modo seguro só é ativado com `UTI_LIKE_LOCAL_SAFE_MODE=true`; sem essa variável, o comportamento de produção permanece no caminho normal. Hosts locais usam SSL desabilitado e hosts externos continuam usando SSL.
**Proteção de arquivos:** `node_modules/`, ambientes `.env`, backups e temporários passaram a ser ignorados; `package-lock.json`, migrations e arquivos reais do projeto permanecem elegíveis para versionamento.
**Testes:** `npm.cmd run check`, `git diff --check` e `git check-ignore` para confirmar as regras e as exceções.
**Git:** Nenhum `git add`, commit, push, deploy, Neon ou Render foi executado.
**Situação:** Concluído; staging futuro deve ser seletivo e revisar as alterações preexistentes de `server.js` antes do commit.
## Registro - campanhas locais na vitrine 2026-11-27

**Gatilho:** VITRINE e Administração.
**Solicitação:** Reaproveitar o carrossel promocional existente, criar gestão local de campanhas, exibir promoções filtráveis e preparar a migração futura da persistência para SQL/Neon sem criar tabela agora.
**Diagnóstico:** O painel já possuía uma aba antiga de cupons P10, mas não havia uma página operacional de campanhas nem um fluxo local compartilhado para vigência, faixa de preço e quantidade exibida. A vitrine possuía um único carrossel, que foi preservado.
**Arquivos criados:** `public/campanhas-store.js`, `public/campanhas.css`, `public/campanhas.html`, `public/promocao.html`, `public/campanhas-vitrine.js`, `public/campanhas-vitrine.css`.
**Arquivos modificados:** `public/index.html`, `public/admin.html` e este histórico.
**Alterações:** A persistência usa funções centralizadas em `UtiLikeCampanhas`, com expiração automática, ativação/desativação, exclusão, validação de datas/faixas e embaralhamento. A administração ganhou a página própria ligada ao lado do Cron Job; a promoção filtra por campanha/faixa; a vitrine mantém o banner único e recebe um bloco de produtos ativos embaralhados, com selo e link para a campanha.
**Banco/pagamentos/automações:** Nenhum SQL, migration, pagamento, Cronjob, robô, CJ, Neon ou Render foi alterado ou executado.
**Testes:** `node --check` nos módulos JavaScript criados, validação dos scripts inline de `campanhas.html` e `promocao.html`, `npm.cmd run check` e `git diff --check`.
**Resultado:** Sintaxe e verificações estáticas passaram. O servidor não foi iniciado e não houve homologação de navegador autenticado.
**Commit/Push/Deploy:** Não realizados.
**Situação:** Preparado para teste local; não homologado em produção.
**Próxima etapa:** Cadastrar uma campanha em `campanhas.html`, confirmar a exibição local em `promocao.html` e testar o acesso por IP na rede local.
## Registro - organização desktop do checkout 2026-11-27

**Gatilho:** CHECKOUT.
**Solicitação:** Organizar exclusivamente a interface desktop do checkout em duas colunas, preservando o layout mobile e a lógica de pagamento/gateway.
**Diagnóstico:** O checkout já possuía todos os blocos funcionais e uma rotina específica de reordenação mobile. A alteração necessária foi limitada à ordem desktop e à grade desktop.
**Arquivo modificado:** `public/checkout-uk.js`.
**Alteração:** No desktop, a coluna esquerda passa a exibir produtos da sacola com rolagem, cupom, resumo e pagamento. A coluna direita exibe recomendações com rolagem e botão de adicionar à sacola, seguida do endereço de entrega. A regra de duas colunas usa somente `@media(min-width:801px)`.
**Mobile/pagamentos:** A sequência mobile existente não foi alterada; métodos PIX, crédito e débito, gateway, cobrança e rotas não foram modificados.
**Banco:** Nenhum SQL, migration, pagamento, Neon, Render ou dado foi acessado ou alterado.
**Testes:** `node --check public/checkout-uk.js`, `npm.cmd run check`, `git diff --check` e verificações estáticas confirmando a ordem desktop, a regra exclusiva `min-width:801px` e a sequência mobile original.
**Commit/Push/Deploy:** Não realizados.
**Situação:** Interface preparada para conferência visual no navegador desktop; mobile não homologado nesta sessão.

## Registro - Gatilho AFILIADOS etapa 2 2026-11-27

**Gatilho:** AFILIADOS.
**Solicitação:** Implementar atribuição por URL/cookie, cadastro supervisionado, gestão de status, preservação da rede e controles antifraude somente no PostgreSQL local.
**Arquivos criados:** `affiliate-governance-routes.js`, `database/011_afiliados_gestao_aprovacao_antifraude.sql`, `agent.md`.
**Arquivos modificados:** `server.js`, `uk-central-routes.js`, `public/login-uk.js`, `public/vitrine-uk.js`, `public/afiliados.html`, `public/afiliados-uk.js`, `public/gerencia-afiliados-uk.js` e este histórico.
**Backups:** Criados backups locais dos arquivos editados com o sufixo `backup-20261127-afil`.
**Backend:** Cadastro novo entra em `EM_ANALISE`, patrocínio é validado por afiliado ativo e gravado no cadastro, árvore não tem limite artificial de profundidade, extrato individual é direto e remoção virou desativação auditável. Rotas de governança oferecem consulta, aprovação, suspensão, reativação, desativação e decisões idempotentes de comissões em análise.
**Banco:** Migração 011 aditiva executada apenas em `127.0.0.1:5432/utilike_local`; nenhum registro operacional foi inserido e as tabelas novas de controle permaneceram vazias. Neon e Render não foram acessados.
**Frontend:** Links usam `ref=admin` ou `ref=afiliado&afiliado=IDENTIFICADOR`; login exige aceite de termos para afiliação; painel distingue Central, análise, patrocinadores, rede de dois níveis, extratos diretos e comunicados; gerência ganhou status, auditoria, WhatsApp manual e comissões em análise.
**Testes:** `node --check` nos módulos alterados, `git diff --check`, aplicação da migração e consultas de contagem local passaram. Não foi iniciado o servidor nem realizado teste autenticado end-to-end, pagamento ou webhook.
**Dados e produção:** Nenhum afiliado, cliente, venda, pedido, comissão ou comunicado fictício foi criado. Cronjob, Robôs, CJ, catálogo, precificação e gateway não foram alterados. Commit, push e deploy não realizados.
**Situação:** Implementação local preparada; homologação visual/autenticada e regulamento financeiro definitivo permanecem pendentes.
## Registro — Gatilho AFILIADOS terceira etapa — 2026-11-27

**Gatilho:** AFILIADOS.
**Solicitação:** Consolidar elegibilidade, exclusão auditada, prévia de impacto, bloqueio de CPF, substituição financeira pela Central e variáveis de comunicação, preservando a vitrine e a rede.
**Arquivos modificados:** `affiliate-chain.js`, `affiliate-governance-routes.js`, `checkout-uk-routes.js`, `server.js`, `tests/afiliados-3-niveis.test.js` e `agent.md`.
**Arquivo criado:** `database/012_afiliados_participacoes_alocacoes.sql`, preparado para revisão e não executado.
**Alterações:** A cotação revalida o afiliado direto como ativo; posições superiores inelegíveis são identificadas para substituição pela Central sem alterar percentuais. A governança ganhou prévia de impacto e exclusão permanente confirmada/auditada. CPF já associado a outra participação é bloqueado em novo cadastro/conversão. Notificações exigem afiliado ativo e resolvem as variáveis personalizadas por dados do backend.
**Limitação:** Reingresso excepcional com novo ID, data futura de elegibilidade e ledger persistente dependem da migration 012, que não foi executada por restrição de segurança e autorização separada.
**Testes:** `node --check` dos módulos alterados, `npm.cmd run check`, `git diff --check` e `node --test tests/afiliados-3-niveis.test.js` passaram. Não houve servidor, HTTP autenticado, PostgreSQL, Neon, Render, commit, push ou deploy.
**Situação:** Parcial, preparada para revisão da migration 012 e homologação local.
## Registro — PostgreSQL local, migrações 011/012 e homologação estrutural — 2026-11-27

**Gatilho:** AFILIADOS.
**Solicitação:** Preparar, executar e homologar localmente as estruturas PostgreSQL do módulo AFILIADOS, sem Neon, Render, commit ou push.
**Diagnóstico:** O `.env` apontava para Neon; a configuração local segura já existente apontava para `127.0.0.1:5432/utilike_local`. PostgreSQL 18.7 estava em execução. A 011 já estava aplicada; a 012 ainda não existia no banco.
**Backup:** `C:\Users\USER-2026\AppData\Local\UtiLikeLocal\backups\utilike_local-20261127-135912.dump`, formato custom, 141366 bytes, validado com `pg_restore --list` (280 entradas).
**Migrações:** A 011 foi registrada como `verificada_existente`, sem reaplicação. A 012 foi revisada para incluir controle `uti_like_migrations` e backfill determinístico, depois aplicada em transação no banco local. Não havia CPFs duplicados nem dados de afiliados para migrar.
**Estruturas validadas:** tabelas de participação e alocação, colunas, constraints, índices, unicidade por CPF ativo, unicidade pedido/posição e contagens. O controle financeiro ficou vazio.
**Financeiro:** Removidos os fallbacks operacionais 30/10/10; percentuais ausentes deixam a configuração como não configurada. Nenhum pagamento, comissão ou pedido foi gerado.
**Testes:** `node --check`, `npm.cmd run check`, `git diff --check`, teste de afiliados 3/3 e consultas estruturais locais passaram. HTTP/browser não foram executados porque o bootstrap do servidor altera schema/configuração automaticamente e requer uma janela de homologação própria.
**Resultado:** Migração local concluída e estrutura preparada. Neon, Render, produção, checkout, gateway, Cronjob e Precificação não foram acessados ou modificados. Commit e push não realizados.
## Registro - diagnostico direto da conexao local e do catalogo - 2026-11-27

**Solicitacao:** Identificar por que produtos de `public.cj_produtos` nao apareciam em `localhost:3000`, sem acessar Neon/Render ou alterar regras de publicacao.
**Diagnostico:** O `.bat` local substitui o `.env` em memoria por `utilike_local` em `127.0.0.1:5432`. O fluxo usa `config.produtos` e o portao `cj-publicacao-segura.js`. O banco tinha 99 registros, 72 publicados com preco e imagem, mas faltavam `status_traducao`, `traduzido_em` e `descricao_ptbr`; a consulta publica quebrava com HTTP 500. Apenas 1 publicado tinha `nome_ptbr`.
**Arquivos modificados:** `cj-publicacao-segura.js` e `agent.md`.
**Alteracoes:** Verificacao read-only dos campos obrigatorios antes da consulta CJ; sem liberar produtos sem prova de traducao aprovada.
**Banco:** Nenhum SQL/migracao executado nesta correcao; somente consultas locais de diagnostico. Neon nao acessado.
**Testes:** `node --check cj-publicacao-segura.js`, `npm.cmd run check`, `git diff --check`, servidor local real, HTTP 200 em saude/catalogo/HTML e inspeçao real no navegador. API final: 0 produtos reais.
**Commit/Push/Deploy:** Nao/Nao/Nao.
**Situacao:** Parcial: erro 500 corrigido, catalogo real continua vazio ate alinhar o schema/dados do Robo Tradutor.
## Registro — Gatilho CHECKOUT — compra simulada local — 2026-11-27

**Solicitação:** Homologar a compra do Produto Teste de R$ 100,00 e a identificação da cadeia de afiliados sem pagamento real, além de corrigir a quebra visual dos valores monetários no checkout.
**Diagnóstico:** O caminho anterior era um rascunho de teste ligado ao checkout operacional e havia cálculo visual de comissão no navegador. Foi criado um endpoint separado, com validação no servidor, modo local explícito, sessão administrativa e idempotência.
**Arquivos modificados:** `server.js`, `checkout-uk-routes.js`, `INICIAR_UTI_LIKE_LOCAL.bat`, `public/checkout.html` e `agent.md`.
**Arquivo criado:** `public/checkout-simulacao.js`.
**Migration local:** `database/013_checkout_simulacoes_homologacao.sql`, aplicada somente em `utilike_local` após uso do backup local existente. A tabela é isolada e não representa pedido, pagamento, comissão ou saldo operacional.
**Segurança:** A simulação exige `UTI_LIKE_LOCAL_SAFE_MODE`, banco local autorizado, `CHECKOUT_UK_TEST_MODE=true` e perfil `admin` na sessão. O backend aceita somente `produto-teste`, fixa R$ 100,00 e ignora preço do navegador. O evento é `pagamento_simulado_aprovado` e sempre registra `cobranca_real=false`.
**Comissões:** A cadeia é reconhecida usando as regras existentes, mas nenhuma taxa oficial é inventada ou creditada. Sem taxas hipotéticas explicitamente fornecidas, o resultado lógico informa comissão não configurada.
**Layout:** Valores do resumo usam `nowrap`, `min-width:0` e numeração tabular para manter `R$ 100,00` e valores maiores unidos em telas estreitas.
**Testes:** Sintaxe, `npm.cmd run check`, diff, endpoint JS 200, não autenticado 401, modo desligado 403, simulação autorizada 201, preço adulterado ignorado, produto inválido 400, idempotência e consultas locais. Resultado: 2 eventos isolados, 0 pedidos operacionais e 0 atribuições operacionais; nenhum pagamento real.
**Não executado:** Mercado Pago, webhook, Neon, Render, deploy, commit, push, dispositivos físicos e homologação de produção.
**Situação:** Concluído para homologação simulada local; integração financeira futura permanece pendente de configuração aprovada e gateway legítimo.
## Registro — Gatilho CHECKOUT — correção integrada Sacola/Carrinho/Checkout — 2026-11-27

**Solicitação:** Corrigir o fluxo do Produto Teste entre Sacola, Carrinho e Checkout, eliminar o erro `Cannot set properties of null (setting 'onclick')`, alinhar totais e validar a compra simulada local.
**Causa da Sacola:** `/api/vitrine/produtos/resumo` consulta o catálogo público CJ e não contém o identificador reservado `produto-teste`; o item local permanecia armazenado, mas sem resumo/preço. A Sacola foi ajustada para usar o resumo sintético apenas quando o backend autoriza homologação local para a sessão administrativa.
**Causa do Carrinho:** O Carrinho já mantinha o Produto Teste em armazenamento local separado, porém a habilitação não estava centralizada no retorno seguro de `modoTeste`. A camada compartilhada agora só mescla e altera esse item após confirmação do backend.
**Causa do onclick:** A rotina antiga de prévia referenciava controles que não existiam ou já tinham sido substituídos pelo novo painel. O painel de simulação agora é criado quando necessário e a inicialização não depende de controles opcionais ausentes.
**Arquivos modificados:** `public/vitrine-uk.js`, `public/sacola-uk.js`, `public/checkout-simulacao.js` e `agent.md`.
**Fluxo validado no backend local:** Produto Teste com quantidade 1, 3 e 4 retornou, respectivamente, R$ 100,00, R$ 300,00 e R$ 400,00. O evento retornou `pagamento_simulado_aprovado` e `cobranca=false`; preço enviado pelo navegador não foi usado.
**Segurança:** Fora de `modoTeste=true`, o identificador não é mesclado como produto comercial. A autorização continua exigindo modo seguro local, banco local, flag explícita e sessão administrativa. A migration 013 e o endpoint isolado foram reutilizados.
**Testes:** `node --check` dos scripts, `npm.cmd run check`, `git diff --check`, login local, perfil de homologação e simulações HTTP reais. A página do navegador compartilhada não pôde ser reaberta após o reinício do servidor; testes visuais interativos em desktop/mobile e dispositivos físicos permanecem pendentes.
**Produção:** Nenhum acesso ao Neon/Render, gateway, pedido operacional, comissão real, estoque, commit, push ou deploy.
**Situação:** Correção de integração e validação backend local concluídas; homologação visual pendente.
## Registro — Gatilho VITRINE — Central de Campanhas em duas abas — 2026-11-27

**Solicitação:** Concluir a Central de Campanhas em `campanhas.html` com duas abas independentes para clientes e afiliados, sem duplicar páginas ou armazenamento.
**Diagnóstico:** A implementação anterior tinha campos dinâmicos, CRUD remoto e separação por `audience`, porém não apresentava os botões de navegação. Por isso o formulário aparecia diretamente e as campanhas eram administradas em uma tela única.
**Arquivos modificados:** `public/campanhas-admin.js`, `public/campanhas.css`, `public/campanhas-store.js` e `agent.md`.
**Implementação:** A aba de clientes exibe o formulário promocional e filtra somente campanhas públicas; a aba de afiliados exibe o formulário próprio, mensagem opcional, banners, timer e cores, filtrando somente campanhas afiliadas. O destino configurado para afiliados é `/comissoes.html`; clientes usam `/promocao.html`. A troca de aba reseta o contexto, pede confirmação para alterações não salvas e mantém a listagem, edição, prévia, ativação/desativação e exclusão no mesmo componente.
**Persistência:** Foram reutilizadas as APIs administrativas existentes. Nenhuma tabela, migração ou armazenamento paralelo foi criado.
**Testes:** `node --check public/campanhas-admin.js` executado com sucesso. Não foram inseridos registros de demonstração. Validação visual interativa completa permanece pendente.
**Produção:** Nenhum acesso ao Neon, alteração no Render, SQL, commit, push ou deploy foi realizado.
**Situação:** Implementação local parcial, aguardando validação visual autenticada.
## Registro — Gatilho CAMPANHAS — botão Ver mais e modal administrativo — 2026-11-27

**Solicitação:** Adicionar `Ver mais` às duas abas da Central de Campanhas e abrir uma janela com todas as campanhas do módulo selecionado.
**Diagnóstico:** Não existia botão nem modal; a lista resumida e os controles já estavam implementados em `public/campanhas-admin.js` e consultavam o backend local.
**Arquivos modificados:** `public/campanhas-admin.js`, `public/campanhas.css` e `agent.md`.
**Implementação:** O botão abre modal reutilizando o array filtrado por `public` ou `affiliate`. A janela exibe título, contagem, lista completa, situação de vigência, status, banners, timer, cores e os controles existentes de prévia, edição, ativação/desativação e exclusão. Ações confirmadas recarregam simultaneamente a lista principal e o modal.
**Acessibilidade/responsividade:** Modal com rolagem vertical independente, foco inicial, Esc, fechamento pelo botão/fundo, retorno do foco e bloqueio temporário da rolagem de fundo. CSS adaptado para telas pequenas.
**Testes:** Sintaxe dos scripts, `npm.cmd run check` e `git diff --check` passaram. Runtime HTTP e teste visual não foram executados porque `localhost:3000` estava indisponível; a ferramenta especializada de runtime não estava exposta como chamada executável.
**Banco/produção:** Nenhum registro foi criado, nenhuma migração ou SQL foi executada, e não houve acesso ao Neon, deploy, commit ou push.
**Situação:** Implementação local concluída; homologação visual autenticada pendente.
# Registro — precificação por margem e Comissão Extra de afiliados

**Data:** 2026-11-27
**Gatilho:** AFILIADOS
**Solicitação:** Integrar Precificação Central, CJ, Gerência de Afiliados e `comissoes.html` com comissões sobre o lucro comercial.
**Diagnóstico:** A implementação anterior usava reserva genérica e não calculava comissão por produto na vitrine. O checkout/gateway possui lógica compartilhada e foi preservado.
**Implementado:** Motor compartilhado em `affiliate-pricing.js`; quatro percentuais na Precificação Central; campanhas versionadas de Comissão Extra na Gerência; cálculo espelhado na Integração CJ/Reprecificação CJ; comissão direta e Extra na vitrine do afiliado.
**Banco:** Migration 014 criada, não executada. A conexão e o backup do PostgreSQL local `utilike_local` não puderam ser confirmados nesta sessão por ausência das credenciais protegidas no ambiente. Neon/Render não foram acessados.
**Testes:** `node --test tests/afiliados-precificacao.test.js`, `node --test tests/afiliados-3-niveis.test.js`, `npm.cmd run check`, `git diff --check` e `node --check` dos arquivos alterados passaram.
**Situação:** Parcial, preparada para homologação local. Pendentes migration/backup local, testes autenticados e autorização específica para congelar a fotografia financeira no checkout.
## Registro — infraestrutura de Normas e Regulamento de afiliados — 2026-11-29

**Gatilho:** AFILIADOS.
**Solicitação:** Preparar em homologação local o versionamento do regulamento, aceite eletrônico obrigatório, bloqueio backend de recursos comerciais e gestão administrativa, aguardando a minuta jurídica completa.
**Implementação:** Criada a migration aditiva `database/016_afiliados_regulamento_aceite.sql`, as rotas `affiliate-regulation-routes.js`, a tela `public/regulamento-afiliado.html`/`public/regulamento-afiliado.js` e o painel administrativo integrado à Gerência de Afiliados. O aceite usa identidade autenticada do afiliado, versão/hash consultados no servidor, transação, checkbox obrigatório, CSRF de ação, auditoria e unicidade por afiliado/versão. APIs comerciais protegidas rejeitam acesso sem aceite vigente; consulta financeira histórica não é apagada.
**Conteúdo jurídico:** Nenhum texto foi inventado, resumido ou inserido. Não há versão publicada.
**Testes:** `node --test tests/afiliados-regulamento.test.js` (4 aprovados), `node --check`, `npm.cmd run check` e `git diff --check` passaram.
**Banco/produção:** A migration não foi executada. Neon, Render, pagamentos, checkout, cronjobs, robôs e deploy não foram alterados.
**Situação:** Parcial, preparada para receber a minuta e para homologação local runtime.
**Pendências:** Receber a minuta; inserir o conteúdo integral como rascunho; aplicar migration somente em `utilike_local`; executar os cenários autenticados e de concorrência antes de qualquer ativação.

## Registro — preparação da minuta jurídica integral — 2026-11-29

**Gatilho:** AFILIADOS.
**Solicitação:** Colocar a minuta recebida no local correto, preservando texto, capítulos, artigos e anexos.
**Resultado:** Criada `database/017_afiliados_regulamento_minuta_01_2026.sql` como carga de rascunho da versão 1.0. O conteúdo foi comparado byte a byte com o anexo e possui 42.681 caracteres. Hash SHA-256: `6876b84d336dafc6076629cb2d87cb59f20d112607b098b0435ca8be93c69b9c`.
**Status:** `rascunho`, sem publicação e com `aceite_obrigatorio=false`. Nenhuma cláusula foi inventada, resumida ou alterada.
**Banco/produção:** A execução não foi realizada porque o ambiente configurado aponta para Neon (`neondb`), e não para o PostgreSQL local `utilike_local`. Neon, Render e produção não foram alterados.
**Testes:** Correspondência integral, hash, marcadores SQL, `node --test tests/afiliados-regulamento.test.js` (5 aprovados) e `git diff --check`.
**Pendências:** Aplicar 016 e 017 somente numa conexão local confirmada, após autorização operacional de SQL, e manter a versão como rascunho até aprovação jurídica e administrativa.

## Registro — encapsulamento visual e responsividade da área de afiliados

**Data:** 2026-11-29
**Gatilho:** AFILIADOS
**Solicitação:** Corrigir a navegação interna, o layout desktop/mobile e o cabeçalho da área do afiliado sem reconstruir o sistema nem alterar regras financeiras.
**Arquivos modificados:** `public/afiliados.html`, `public/afiliados-uk.js`, `public/uk-portao.css`.
**Arquivo criado:** `tests/afiliados-layout.test.js`.
**Resultado:** Cinco painéis passaram a ser controlados por abas acessíveis, com apenas um painel visível por vez. A navegação recebeu teclado, rolagem horizontal por toque, cabeçalho compacto e o logotipo UK oficial.
**Banco/produção:** Nenhuma migration, consulta de banco ou alteração em Neon/Render foi realizada.
**Testes:** 8 testes de contrato passaram; `node --check`, `npm.cmd run check` e `git diff --check` passaram. A validação visual/autenticada foi bloqueada porque o servidor local exige `DATABASE_URL`, `JWT_SECRET` e `ADMIN_SENHA` ausentes.
**Status:** Implementação preparada para homologação local, sem commit, push ou deploy.

## Registro — correção exclusiva da navegação desktop das abas

**Data:** 2026-11-29
**Gatilho:** AFILIADOS
**Solicitação:** Corrigir somente a versão PC, mantendo a versão mobile aprovada.
**Diagnóstico:** O painel de comunicados era duplicado pelo JavaScript e a faixa desktop não tinha uma regra explícita de linha única.
**Arquivos modificados:** `public/afiliados-uk.js`, `public/uk-portao.css`.
**Alterações:** Comunicados reutiliza o painel existente; desktop usa faixa flexível sem quebra, com largura proporcional e overflow localizado. Regras mobile não foram alteradas.
**Banco/produção:** Nenhuma alteração em banco, Neon, Render ou backend.
**Testes:** `node --check`, 8 testes de contrato, `npm.cmd run check` e `git diff --check` passaram. O navegador permaneceu bloqueado pela ausência das variáveis locais obrigatórias do servidor.
**Status:** Parcial, aguardando homologação visual desktop em localhost, sem commit, push ou deploy.

## Registro — alerta individual de novos comunicados

**Data:** 2026-11-29
**Gatilho:** AFILIADOS
**Solicitação:** Adicionar alerta animado no botão Comunicados, com reconhecimento individual persistido por afiliado.
**Diagnóstico:** O sistema tinha comunicados ativos e destinados, mas o campo `lida_em` era global e não distinguia afiliados.
**Arquivos modificados:** `server.js`, `public/afiliados.html`, `public/afiliados-uk.js`, `public/uk-portao.css`.
**Arquivos criados:** `database/018_afiliados_comunicados_leitura.sql`, `tests/afiliados-comunicados.test.js`.
**Alterações:** Criada tabela individual de leituras, status de pendências, reconhecimento transacional idempotente, expiração opcional, contador, animação suave, polling de 60 segundos e suporte a movimento reduzido.
**Banco/produção:** Migration 018 não executada; Neon, Render e produção não foram alterados.
**Testes:** 11 testes passaram, além de `node --check`, `npm.cmd run check` e `git diff --check`. Teste visual/autenticado pendente por ausência do ambiente local configurado.
**Status:** Parcial, preparada para homologação local.

## Registro — modernização da Gerência de Afiliados — 2026-11-29

**Gatilho:** AFILIADOS.
**Solicitação:** Modernizar `public/gerencia-afiliados.html` com cabeçalho azul fixo, logo UK e oito módulos administrativos encapsulados em uma única página, preservando permissões e regras financeiras.
**Diagnóstico:** A página usava cartões em fluxo único; o módulo de política financeira era criado dinamicamente fora de um painel, enquanto governança/regulamento também eram injetados por JavaScript. A migration 015 existe no repositório e define `public.afiliado_politicas_financeiras`, mas não foi executada nesta tarefa.
**Implementado:** Criados oito painéis com abas `role=tab`/`role=tabpanel`, seleção exclusiva, teclado, faixa horizontal localizada no desktop/mobile e cabeçalho sticky azul com logo UK e links pretos/brancos. O posicionamento financeiro dinâmico foi isolado em `public/gerencia-afiliados-finance-placement.js`; não foram criadas páginas administrativas novas.
**Arquivos modificados:** `public/gerencia-afiliados.html`, `public/gerencia-afiliados-uk.js`, `public/uk-portao.css`.
**Arquivo criado:** `public/gerencia-afiliados-finance-placement.js`, `tests/gerencia-afiliados-layout.test.js`.
**Backend/banco/produção:** Backend, rotas, migration 015, Neon, Render e produção não foram alterados ou executados.
**Testes:** 17 testes de contrato passaram; `node --check`, `npm.cmd run check` e `git diff --check` passaram. A tentativa de iniciar o servidor foi bloqueada por `DATABASE_URL`, `JWT_SECRET` e `ADMIN_SENHA` ausentes; navegador, HTTP autenticado e PostgreSQL não foram homologados.
**Commit/Push/Deploy:** Não/Não/Não.
**Situação:** Parcial, preparada para homologação local.
**Pendências:** Configurar ambiente local seguro, confirmar `utilike_local`, aplicar 015 somente com autorização separada e executar testes visuais PC/mobile com sessão admin.

## Registro — correção e homologação incremental do PostgreSQL local — 2026-11-29

**Gatilho:** UTI LIKE — PostgreSQL local.
**Solicitação:** Diagnosticar e corrigir a integração exclusivamente no PostgreSQL local `utilike_local`, com backup prévio, sem acessar Neon/Render, sem pagamentos reais, sem checkout/gateway, Cronjob ou robôs fora do escopo.
**Diagnóstico confirmado:** O `.env` carregado historicamente apontava para Neon (`neondb`), enquanto o iniciador local usa credenciais DPAPI e `127.0.0.1:5432/utilike_local`. O `server.js` fazia DDL e reescrita de configuração durante a inicialização. O banco local não possuía as estruturas das migrations 014, 015, 016 e 018; a migration 017 também ainda não estava aplicada. O catálogo local tinha 75 produtos em `config.produtos`, mas `importacao_urls` estava vazio, fazendo a leitura antiga descartar a fotografia local.
**Backup:** Criado antes das alterações em `C:\Users\USER-2026\AppData\Local\Temp\vscode-agent-codex-sandbox-vIOiiT\utilike_local_backup_20261129_225432.dump`; `pg_restore --list` concluído com sucesso; SHA-256 `16971776C54AA68C1F3255FE66B56393D3F570E8FEECCB494E099F35ABA2D46C`. O caminho é externo ao projeto e não contém credenciais no histórico.
**Arquivos modificados nesta etapa:** `server.js`, este histórico e `docs/ESTADO_ATUAL_PROJETO.md`. O iniciador `INICIAR_UTI_LIKE_LOCAL.bat` não foi alterado.
**Banco local:** Aplicadas somente em `utilike_local` as migrations 014, 015, 016, 017 e 018, com registro de hash/status em `public.uti_like_migrations`. A 017 permanece `rascunho`, sem publicação e sem aceite obrigatório. Nenhuma migration foi executada no Neon.
**Dados locais de homologação:** Criados somente no banco local três afiliados fictícios em cadeia de três níveis, um comunicado direcionado, uma política financeira, um ciclo fechado e um pagamento simulado confirmado. A idempotência do pagamento duplicado retornou conflito, e nenhuma transferência real ocorreu. Esses dados são de homologação local e não representam produção.
**Alterações no backend:** O início do servidor passou a validar banco, endereço, porta e schema local em modo seguro, recusando conexão remota; deixou de executar DDL/limpeza/regravação durante o startup; a leitura do catálogo passou a preservar produtos da fotografia local, salvo desativação explícita.
**Homologação runtime:** `INICIAR_UTI_LIKE_LOCAL.bat` iniciou o servidor em `localhost:3000`; `/api/saude` retornou banco conectado; catálogo retornou 3 produtos publicáveis; autenticação, genealogia, comunicados, política, ciclo, pagamento simulado e persistência após reinício foram verificados.
**Dependência externa/schema:** 72 dos 75 itens são registros CJ e permanecem bloqueados pelo portão seguro por ausência de colunas modernas de curadoria/tradução em `public.cj_produtos`; não houve importação, publicação ou alteração no CJ/Cronjob/robôs. Isso não foi tratado como falha de conexão.
**Testes:** `npm.cmd run check`, `node --check` dos módulos envolvidos e `git diff --check` passaram. O conjunto focado teve 20 aprovados e 8 falhas no teste legado `tests/checkout-sacola.test.js`, por contratos antigos, mocks incompletos e resolução incorreta de `affiliate-chain.js`; nenhum desses testes foi alterado nesta etapa.
**Produção:** Neon, Render, gateway, checkout real, pagamentos reais, importações e deploy não foram acessados ou alterados.
**Commit/Push:** Não/Não.
**Situação:** Parcial — integração local do núcleo de afiliados, comunicados e financeiro homologada; catálogo local público funcionando; itens CJ e testes legados do checkout permanecem pendentes.
**Próxima etapa recomendada:** Autorizar separadamente a regularização da estrutura CJ/curadoria e revisar o harness dos testes legados do checkout; manter a migration 017 como rascunho até aprovação jurídica e administrativa.
## Registro — Central de Pagamentos e rede de dois níveis — 2026-11-30

**Gatilho:** AFILIADOS.
**Solicitação:** Implementar a Central de Pagamentos com ciclos 22–21, Meta A/B, fila paginada, baixa Pix manual idempotente e abas Filhos/Netos, exclusivamente no PostgreSQL local autorizado.
**Diagnóstico:** A rota financeira aceitava valor/chave enviados pelo cliente, permitia pagamento sem lançamentos e exigia referência bancária. A interface administrativa não tinha fila da Central e a rede não separava consultas por nível.
**Arquivos modificados:** `server.js`, `affiliate-finance.js`, `affiliate-finance-routes.js`, `public/gerencia-afiliados.html`, `public/afiliados.html`.
**Arquivos criados:** `database/019_afiliados_central_pagamentos.sql`, `public/affiliate-payment-central.js`, `public/affiliate-payment-central.css`, `public/affiliate-network-ui.js`.
**Backend:** Central paginada por ciclo/situação/busca, derivação de valores exclusivamente do ledger, chave Pix somente do cadastro, vínculos atômicos, confirmação sem comprovante/referência obrigatórios, transições/auditoria e bloqueios HTTP 409 para duplicidade, ausência de saldo, ciclo aberto ou Meta A não atingida. A inicialização reconcilia ciclos vencidos e usa `America/Recife`.
**Frontend:** Central inserida em Pagamentos e Comissões, com resumo, copiar chave, confirmação explícita e verde exclusivo para `PAGO`. Minha Rede consulta um nível por vez, com Filhos/Netos e paginação.
**Banco:** Backup verificável em `../.backups/central-pagamentos-20261130/utilike_local.dump`; conexão confirmada em `127.0.0.1:5432/utilike_local`; migration 019 aplicada somente em `utilike_local`, com três índices. Dados fictícios do smoke test foram removidos; o pagamento histórico anterior permaneceu.
**Testes:** `npm.cmd run check`, sintaxe dos arquivos alterados, 18 testes focados de financeiro/central/layout, `git diff --check` e smoke test HTTP autenticado em `localhost:3001` passaram. Meta B reteve indireta, confirmação marcou ledger como `PAGA`, duplicidade/saldo inexistente retornaram 409 e rede não expôs dados sensíveis.
**Produção:** Neon, Render, gateway, checkout, Cronjob e robôs não foram acessados ou alterados. Nenhum Pix real foi executado.
**Commit/Push/Deploy:** Não/Não/Não.
**Situação:** Implementação local preparada para homologação visual final; `localhost:3000` estava ocupado por instância existente, por isso a versão nova foi validada em `localhost:3001` sem encerrar processos.

## Registro — entrada de afiliados, regulamento, notificações e gestão local — 2026-11-30

**Gatilho:** AFILIADOS.
**Solicitação:** Reorganizar Afilie-se e separar cliente/afiliado; exigir termos oficiais antes da candidatura; integrar notificações; criar Gestão independente; preservar CENTRAL/Ricardo; remover homologações fictícias e corrigir políticas localmente.
**Diagnóstico:** Havia booleano de termos sem leitura versionada validada pelo servidor, ausência de idempotência na Central do cliente, gestão no resumo e pagamento fictício isolado sem ledger.
**Implementação:** Criados public/termos.html, public/termos.js, public/affiliate-governance-admin.js e migration 020. Cadastro de cliente não expõe Pix; afiliado usa versão/hash/token HMAC; notificações usam evento único; Gestão pagina 25; CENTRAL consulta sua rede; política fecha vigência anterior em transação.
**Banco local:** Backup .backups/afiliados-correcao-20261130/utilike_local.dump, SHA-256 86FD8E4839AD2F847B570201368B9C152A5A3174C2F6BBE85FFEECEAC93719AE; migration 020 aplicada em utilike_local; homolog-a/b/c, dependentes e pagamento isolado removidos. Ricardo, auditorias legítimas e regulação foram preservados; a minuta 1.0 continua rascunho.
**Testes:** Auditoria/exclusão transacional local, sintaxe, npm.cmd run check, git diff --check e 16 testes focados passaram. Validação runtime/browser especializada e homologação visual/autenticada permanecem pendentes.
**Commit/Push/Deploy:** Não/Não/Não. Neon, Render e produção não foram acessados.

## Registro — correção definitiva da rede relativa e separação da Central — 2026-11-30

**Gatilho:** AFILIADOS.
**Solicitação:** Corrigir a Minha Rede em dois níveis relativos, separar gestão cadastral e Central de Pagamentos e auditar registros `homolog-*` somente em leitura.
**Diagnóstico:** Havia renderização concorrente legada/nova da rede; a rota legada expunha árvore administrativa completa; a rota paginada não exigia explicitamente perfil de afiliado nem retornava o patrocinador direto.
**Arquivos modificados:** `affiliate-finance-routes.js`, `server.js`, `public/afiliados-uk.js`, `public/affiliate-network-ui.js`, `public/gerencia-afiliados.html` e `AGENTS.md`.
**Arquivo criado:** `tests/afiliados-genealogia-relativa.test.js`.
**Banco:** Nenhuma escrita. Auditoria confirmou `homolog-a → homolog-b → homolog-c`; `homolog-c` mantém pagamento histórico confirmado de R$ 10,00 sem vínculo de ledger. Tudo foi preservado.
**Testes:** Auditoria SQL somente leitura, sintaxe JavaScript, 10 testes focados e `git diff --check` passaram. Não foram criados dados fictícios nesta correção.
**Commit/Push/Deploy:** Não/Não/Não.
**Situação:** Implementação local preparada para homologação visual; Neon, Render e produção não foram acessados.
**Próxima etapa:** Validar a rede com sessões autorizadas, sem inserts, pagamentos ou exclusões.

## Registro — Ponto 01 Meu Desempenho e detalhamento das comissões — 2026-12-01

**Gatilho:** AFILIADOS.
**Solicitação:** Implementar o Ponto 01 da nova etapa, somente na área individual do afiliado, sem alterar a Gerência de Afiliados ou o motor financeiro.
**Diagnóstico:** Meu Desempenho apresentava valores legados misturados e não possuía acesso ao detalhamento por estado, pedido ou nível relativo.
**Infraestrutura reaproveitada:** ledger `afiliado_comissao_ledger`, políticas/ciclos, transições, pedidos legados, checkout UK para snapshots de item quando disponível e rota paginada existente da rede.
**Arquivos modificados:** `affiliate-finance-routes.js`, `public/afiliados.html`, `public/afiliados-uk.js`, `public/uk-portao.css`, `server.js`, `AGENTS.md`, `agent.md`, `docs/ESTADO_ATUAL_PROJETO.md`.
**Arquivos criados:** `public/detalhes-comissao.html`, `public/detalhes-comissao.js`, `tests/afiliados-desempenho.test.js`.
**Backend:** consultas autenticadas de desempenho, diretas e rede; filtro pelo ciclo 22–21; estados de comissão; paginação 25; pesquisa por pedido/produto/nome; identidade determinada pelo backend.
**Frontend:** títulos clicáveis com destino direto/rede, total informativo não clicável, estados diretos encapsulados, cartões de pedido com snapshot, dois níveis da rede e retorno para Meu Desempenho.
**Banco/produção:** nenhuma migration, nenhum SQL de escrita, nenhum dado fictício, nenhuma alteração em Neon/Render, checkout, cronjob, robôs, pagamento ou cobrança.
**Testes:** sintaxe passou; `npm.cmd run check` passou; 12 testes focados passaram; `git diff --check` passou.
**Runtime local:** `/api/saude` 200 em `localhost:3001`, página protegida respondeu 302 sem sessão, API respondeu 401 sem sessão e sonda administrativa autenticada respondeu 200 com ciclo e total.
**Situação:** implementação/testes concluídos; homologação visual autenticada com afiliado real pendente.
## Registro - auditoria incremental do Ponto 01 - 2026-11-30

**Gatilho:** AFILIADOS.
**Diagnostico:** A rota direta podia usar chave de ciclo vazia quando o parametro `periodo` nao era enviado; o snapshot do pedido usava somente o primeiro item e nao informava o total de produtos. A consulta da rede precisava priorizar o ledger para atribuir os valores ao afiliado de origem.
**Correcao:** `affiliate-finance-routes.js` agora normaliza o ciclo, associa o item correspondente ao lancamento, calcula `quantidade_total` por pedido e usa o ledger por origem na rede. `public/detalhes-comissao.js` exibe quantidade do item e total do pedido.
**Banco/producao:** Nenhuma escrita, migration ou alteracao financeira. Servidor local confirmado em `127.0.0.1:5432/utilike_local`; Neon, Render e producao nao foram acessados.
**Testes:** Sintaxe, `npm.cmd run check`, `git diff --check` e 7 testes focados passaram. `/api/saude` retornou 200, a pagina protegida sem sessao retornou 302 e APIs financeiras sem sessao retornaram 401.
**Status:** Implementacao corrigida/testada localmente; homologacao visual autenticada pendente.
**Restricao confirmada:** Nenhuma funcionalidade, interface ou organizacao de `gerencia-afiliados.html` foi modificada nesta correcao.

## Registro - Pontos 02 a 05, integracao incremental local - 2026-11-30

**Gatilho:** AFILIADOS, com dependencias autorizadas de cadastro, autenticacao, administracao e notificacoes.
**Situacao:** Implementacao incremental parcial preparada para homologacao local. O Ponto 01 nao foi alterado.
**Diagnostico:** Cadastro novo redirecionava sempre para Minha Conta; login aceitava somente usuario; recuperacao nao recebia solicitacoes publicas de clientes; nao havia gestao geral paginada.
**Implementado:** Cadastro valida confirmacao de senha e endereco e sincroniza a identidade unificada quando as tabelas 010 existem; login aceita usuario, CPF, e-mail ou telefone; conversao consulta status, rejeita duplicidade e preserva atribuicao persistida; recuperacao publica generica e pagina administrativa de cadastrados foram acrescentadas.
**Arquivos criados:** `public/gestao-cadastros.html`, `public/gestao-cadastros.js`.
**Banco:** Nenhuma migration ou escrita estrutural executada; nenhum cadastro, token, senha, pagamento ou pedido foi criado.
**Testes:** Sintaxe, `npm.cmd run check`, 16 testes focados existentes, `git diff --check`, smoke HTTP local, `/api/saude` 200 e endpoints privados sem sessao 401.
**Pendencias:** Homologacao autenticada com Pedro/Ricardo, fluxo de recuperacao ponta a ponta em fixture isolada e completude do contador/central compartilhada de notificacoes.


## Registro - GATILHO LAYOUT PONTO 01 - 2026-12-01

**Solicitacao:** Padronizar visualmente as páginas ativas da Uti Like usando `minhas-notificacoes.html` como referência, priorizando `admin.html`, sem misturar gatilhos ou alterar funcionalidades.
**Implementado:** Criado `public/layout.css`; `admin.html` passou a ter faixa azul institucional apenas com marca e Abrir vitrine pública, além dos seis atalhos em faixa própria. `campanhas.html` e `notificacoes.html` passaram a usar o cabeçalho UK compartilhado, e `produto.html` passou a usar o estado visual interno azul.
**Preservado:** Destinos, abas, formulários, scripts, ações comerciais, permissões, autenticação e referências comerciais existentes. A vitrine principal não foi reconstruída.
**Banco/producao:** Nenhuma migration, SQL, acesso ao Neon, alteração no PostgreSQL, pagamento, cobrança, deploy, commit ou push.
**Validacao:** Pendente a execução final de `npm.cmd run check`, links, responsividade, runtime visual em `localhost:3000` e `git diff --check`.


### Atualizacao de validacao - GATILHO LAYOUT - 2026-12-01

A versao atual foi iniciada em `http://localhost:3001` porque `localhost:3000` ja estava ocupado por uma instancia anterior, preservada sem encerramento. `npm.cmd run check` e `git diff --check` passaram. A checagem de links locais das cinco paginas prioritarias nao encontrou destinos ausentes. O navegador confirmou azul institucional, navegacao preta/branca e ausencia de overflow horizontal na pagina de produto em 320, 360, 390, 430, 768, 1024 e 1366 px. As paginas administrativas redirecionaram para login sem sessao; homologacao autenticada permanece pendente.
## Registro — migração estrutural Neon e preparação de publicação — 2026-12-02

**Gatilho:** MIGRAÇÃO NEON, GITHUB E RENDER.
**Solicitação:** Executar a atualização estrutural do Neon e preparar a publicação da versão atual, sem pagamentos reais, produtos fictícios ou exclusão indiscriminada.
**Diagnóstico:** Neon confirmado como `neondb` PostgreSQL 18.7. Havia 3 afiliados sem coluna `status`, ausência das tabelas `checkout_uk.carrinhos_guardados` e `checkout_uk.carrinho_itens_guardados` e ausência das estruturas financeiras recentes. O servidor exige essas relações no startup.
**Backup:** Dump customizado criado em `.backups/neon-production-20261202/neondb-pre-migracao-20261202.dump`, 401315 bytes, SHA-256 verificado localmente; catálogo `pg_restore --list` com 238 entradas.
**Banco:** Pacote consolidado executado no Neon com `ON_ERROR_STOP=1`. Foram criadas as estruturas ausentes e adicionada `public.afiliados.status` como anulável, sem preencher os 3 afiliados. Participações não foram geradas para registros sem classificação. Reexecução concluída sem alterações de dados. Catálogo permaneceu com 1130 produtos, 4 contas, 3 afiliados e 0 pedidos.
**Checksum:** `database/PRODUCAO_NEON_UPGRADE_20261201.sql` aplicado com SHA-256 canônico `c031851c57701402fcf8688be5c7872b7bab6f2860276ad99820cba24371dc22`.
**Arquivos modificados:** `.gitignore`, `database/PRODUCAO_NEON_UPGRADE_20261201.sql`, `docs/PLANO_MIGRACAO_NEON_PRODUCAO_20261201.md`, este histórico.
**Testes:** `npm.cmd run check` passou; sintaxe dos JavaScripts envolvidos passou; `/api/saude` respondeu 200; páginas públicas principais responderam 200; endpoints administrativos sem sessão não foram liberados. O conjunto `tests/checkout-sacola.test.js` ainda apresentou falhas legadas/contratuais e não foi usado como aprovação comercial.
**Render/GitHub:** Ainda não publicados nesta etapa. Commit e push seletivos pendentes de revisão final do diff e dos testes falhos.
**Pagamentos:** Nenhum pagamento ou compra foi realizado. Regulamento jurídico 017 e estruturas de simulação permaneceram fora do pacote.
**Situação:** Neon atualizado; publicação bloqueada até corrigir/aceitar formalmente as falhas dos testes de checkout e revisar o conjunto exato de arquivos do commit.
## Registro - GATILHO STATUS DA COMPRA - PONTO 01 - 2026-12-02

**Solicitação:** Implementar integralmente o acompanhamento de pedidos e a gerência administrativa, integrado ao Checkout, atribuição, notificações e motor financeiro, sem publicação externa.
**Diagnóstico:** `checkout_uk.pedidos` e `pedido_itens` são a fonte do Checkout; `public.pedidos` permanece legado/financeiro. Não havia linha do tempo, remessas, ocorrências ou telas protegidas para esse fluxo.
**Implementado:** Migration 021 aditiva; `POST /api/checkout-uk/pedido` transacional e idempotente; rotas autenticadas de consulta do comprador e gestão administrativa; número público UK; máquina de transições; snapshots; eventos, remessas, ocorrências e auditoria; integração de entrega com `afiliado_eventos_entrega` e ledger sem liberar comissão; notificações internas idempotentes por conteúdo; novas páginas e atalhos em Minha Conta/Admin.
**Arquivos criados:** `database/021_status_compra.sql`, `status-compra.js`, `status-compra-routes.js`, `public/status_compra.html`, `public/status-compra-uk.js`, `public/gerencia-status-compra.html`, `public/gerencia-status-compra-uk.js`, `public/status-account-integration.js`, `tests/status-compra.test.js`.
**Arquivos modificados:** `server.js`, `checkout-uk-routes.js`, `public/admin.html`, `public/minha-conta.html`, `AGENTS.md`, `agent.md`, `docs/ESTADO_ATUAL_PROJETO.md`.
**Banco:** Migration preparada, não aplicada. Nenhum pedido, pagamento, comissão, fornecedor ou registro real foi criado/alterado.
**Testes:** `node --check` nos módulos; `npm.cmd run check`; 3 testes de contrato; `git diff --check` — todos passaram. Homologação HTTP autenticada e visual depende da aplicação controlada em PostgreSQL local.
**Commit/Push/Deploy:** Não/Não/Não.
**Situação:** Parcial, implementação preparada para homologação local.
**Pendências:** Aplicar 021 somente em `utilike_local` após backup verificável e conexão explicitamente local; testar fluxos autenticados, múltiplas remessas, notificações e reconciliação financeira; revisar a publicação no Neon/Render em etapa separada.
## Registro - GATILHO STATUS DA COMPRA - PONTO 02 - 2026-12-02

**Solicitação:** Acrescentar recompra e vitrine espelhada ao `status_compra.html`, preservando o acompanhamento e sem catálogo paralelo.
**Implementado:** `status-compra-commercial.js` cria Compre novamente e Continue comprando; recompra usa pedidos autenticados e revalida cada produto no catálogo público; duplicidades são removidas e itens indisponíveis são ocultados; vitrine usa `/api/vitrine/catalogo`, ordem por visita, categorias reais, paginação progressiva e links `produto.html` com contexto comercial atual.
**Arquivos criados:** `public/status-compra-commercial.js`.
**Arquivos modificados:** `public/status_compra.html`, `AGENTS.md`, `agent.md`, `docs/ESTADO_ATUAL_PROJETO.md`.
**Banco:** Nenhuma migration, tabela, consulta privada nova ou gravação foi criada.
**Preservação:** Ponto 01, APIs de sacola/carrinho/Checkout, sessão, referência comercial e Gerência do Status da Compra permanecem inalterados.
**Testes:** Validação de sintaxe e testes de contrato/regressão executados após a implementação; homologação visual autenticada depende do ambiente local configurado.
**Commit/Push/Deploy:** Não/Não/Não.
**Situação:** Implementação preparada para homologação local.
### Registro - GATILHO VITRINE - COMPACTACAO MOBILE DOS CARDS - 2026-12-01

**Data:** 2026-12-01
**Gatilho:** VITRINE
**Solicitacao:** Compactar cards comerciais somente no mobile, remover categoria e botoes embutidos, tornar o card clicavel para o detalhe e preservar desktop e pagina de produto.
**Arquivos modificados:** `public/index.html`.
**Arquivos criados:** `tests/vitrine-mobile-cards.test.js`.
**Banco:** Nenhuma migration, SQL ou consulta executada.
**Resultado:** 8 testes focados passaram; `npm.cmd run check` e `git diff --check` passaram. Homologacao visual permanece pendente.
**Commit/Push:** Nao/Nao.
### Registro - REATIVACAO DO AMBIENTE DE DESENVOLVIMENTO LOCAL - 2026-12-01

**Data:** 2026-12-01
**Gatilho:** Infraestrutura local, com continuidade de STATUS DA COMPRA e VITRINE.
**Solicitacao:** Retomar desenvolvimento no PostgreSQL local `utilike_local`, sem usar Neon nos testes e sem alterar Render/producao.
**Diagnostico:** PostgreSQL local ativo em `127.0.0.1:5432`; iniciador oficial disponivel e credenciais DPAPI presentes. O `.env` remoto foi preservado e nao foi usado.
**Backup:** `.backups/reativacao-local-20261202/utilike_local-before-021.dump`, 219469 bytes, SHA-256 `F40D1E7587EEBD6AA405ECCF4729B410933CB7ED9FF63B232E4714DA831D0B30`; validado com `pg_restore --list`.
**Banco:** Migration 021 aplicada somente em `utilike_local`, com estruturas de pedidos, eventos, remessas, ocorrencias e auditoria. Registro local em `public.uti_like_migrations`, checksum `1ff71cebb8a03c709ff8d72b5108fd44e4aaadab790de9e03bee0a71a66fba66`.
**Testes:** `/api/saude` retornou 200; `index.html` retornou 200; `status_compra.html` sem sessao retornou 302; `npm.cmd run check`, 8 testes focados e `git diff --check` passaram. A verificacao visual mobile confirmou duas colunas e acoes ocultas.
**Neon/Render:** Nao acessados ou alterados. Push e deploy nao realizados.
**Situacao:** Ambiente local reativado; desenvolvimento deve continuar exclusivamente em `utilike_local` ate nova autorizacao.

## GATILHO LAYOUT - CORREÇÃO URGENTE DE PISCAGEM E SOBREPOSIÇÃO - 2026-12-01

**Solicitação:** Corrigir a instabilidade visual introduzida pelo cabeçalho retrátil, mantendo a pesquisa fixa no localhost.
**Causa identificada:** O estado compacto alterava a altura de `header.top` enquanto o `ResizeObserver` do layout desktop observava esse mesmo elemento e recalculava a área rolável. O limiar de compactação também era calculado a partir de `header.offsetHeight`, criando dependência de uma medida que mudava durante a alteração de classe.
**Arquivos modificados:** `public/vitrine-uk.js`, `public/index.html`, `tests/vitrine-scroll-header.test.js`, `AGENTS.md`, `docs/HISTORICO_DESENVOLVIMENTO.md`, `docs/ESTADO_ATUAL_PROJETO.md`.
**Correção:** Removido o observador acoplado ao cabeçalho; mantido apenas o recálculo por redimensionamento da janela; adotado limiar fixo de 72 px; fundo branco opaco, isolamento estrutural e z-index moderado na barra sticky; nenhuma barra duplicada foi criada.
**Testes:** `node --check public/vitrine-uk.js`, `npm.cmd run check`, 6 testes focados de vitrine, `git diff --check` e verificação visual local com rolagem lenta/rápida/repetitiva, retorno ao topo, pesquisa, categoria, console sem erros e larguras 320, 390, 768, 1366 e 1920 px.
**Banco/produção:** Nenhuma migration, SQL ou alteração no PostgreSQL; Neon, Render, CJ, cronjob, commit, push e deploy não foram acessados.
**Situação:** Correção implementada e disponível no localhost; atualização da página é suficiente, sem reinício do servidor.

## GATILHO LAYOUT - BARRA DE PESQUISA FIXA E CABEÇALHO RETRÁTIL - 2026-12-01

**Solicitação:** manter a pesquisa da vitrine acessível durante a rolagem em desktop, mobile e tablets, preservando o cabeçalho completo no topo e as funções existentes.
**Arquivos modificados:** `public/vitrine-uk.js`, `AGENTS.md`, `docs/ESTADO_ATUAL_PROJETO.md`.
**Arquivo criado:** `tests/vitrine-scroll-header.test.js`.
**Implementação:** o cabeçalho original recebe `position: sticky` e estado `uk-compact` controlado por `requestAnimationFrame`; marca, atalhos e categorias são ocultados somente durante a rolagem, enquanto a mesma pesquisa, câmera e lupa permanecem disponíveis. A navegação inferior mobile e contadores foram preservados.
**Validação visual local:** larguras 320, 360, 390, 430, 768, 1024, 1366 e 1920; barra no topo durante rolagem, retorno ao cabeçalho completo em `scrollY=0`, sem overflow horizontal. Em mobile a barra inferior permaneceu visível; em desktop permaneceu oculta.
**Testes:** `tests/vitrine-scroll-header.test.js` e `tests/vitrine-mobile-cards.test.js` passaram; `npm.cmd run check`, `node --check public/vitrine-uk.js` e `git diff --check` passaram.
**Banco/produção:** nenhuma migration, SQL, Neon, Render, CJ, cronjob, commit, push ou deploy foi executado.
**Situação:** Concluído localmente; reinicialização do servidor não é necessária para arquivos estáticos, embora uma atualização da página seja recomendada.

## GATILHO CJ DROPSHIPPING - CONCLUSÃO DA INTERFACE ADMINISTRATIVA - 2026-12-02

**Solicitação:** Conectar no navegador as categorias hierárquicas, filtros, resultados, seleção, curadoria, importação e enriquecimento já existentes no backend local.
**Arquivos modificados:** `public/cj-dropshipping.html`, `cj-dropshipping-routes.js`, `AGENTS.md`, `docs/ESTADO_ATUAL_PROJETO.md`, `docs/HISTORICO_DESENVOLVIMENTO.md`.
**Implementado:** árvore oficial grupo → categoria secundária → subcategoria final com IDs; filtros de Brasil/origem, disponibilidade, custo mínimo/máximo, palavra-chave, quantidade e página; resultados com foto, PID, SKU, categoria, disponibilidade e situação; seleção individual/lote; progresso real de processamento, importação, tradução e falhas; busca de produtos registrados por PID/SKU/nome/tradução.
**Integração preservada:** `/gerencial/previsualizar`, `/gerencial/decidir` e `/gerencial/atualizar-detalhes/:id`; o fluxo continua exigindo tradução PT-BR e aprovação comercial para publicação.
**Testes:** `node --check cj-dropshipping-routes.js`, validação do script inline via `new Function`, `npm.cmd run check` e `git diff --check` passaram. O navegador carregou `cj-dropshipping.html` no localhost e mostrou os controles; as APIs protegidas retornaram 401 sem sessão administrativa.
**Banco/produção:** nenhuma migration criada/executada nesta etapa; nenhum produto foi reimportado; PID `1387692550646796288` não foi consultado sem sessão. Neon, Render, compras externas, commit, push e deploy não foram acessados.
**Situação:** interface implementada; homologação funcional autenticada e confirmação do produto existente permanecem pendentes por falta de sessão administrativa compartilhada.

## GATILHO CJ DROPSHIPPING + VITRINE - ENRIQUECIMENTO INCREMENTAL - 2026-12-02

**Continuidade local verificada em 2026-12-01:** o modo seguro passou a permitir apenas operações administrativas CJ que gravam localmente. Foram consultadas 578 categorias (14 grupos e 89 subgrupos); um produto real foi aprovado, importado sem cobrança e enriquecido com 20 variantes e 11 imagens. A publicação pública permaneceu bloqueada pela ausência de tradução PT-BR aprovada. `tests/etapa7.test.js` passou 4/4, junto com `npm.cmd run check`, sintaxe e `git diff --check`.

**Solicitacao:** Auditar e reparar o pipeline CJ local e preparar o enriquecimento da página de produto sem importação em massa, publicação, compra ou pagamento.
**Diagnostico:** `public.cj_produtos` não possuía cinco colunas já exigidas pelo tradutor/publicador: `nome_ptbr`, `descricao_ptbr`, `idioma_origem`, `status_traducao` e `traduzido_em`. O modo seguro também não liberava a consulta controlada de frete/detalhes.
**Arquivos modificados:** `server.js`, `cj-dropshipping-routes.js`, `vitrine-routes.js`, `public/cj-dropshipping.html`.
**Arquivo criado:** `database/022_cj_schema_compatibilidade_detalhes.sql`.
**Banco:** backup local validado com `pg_restore --list`; migration 022 aplicada e registrada em `public.uti_like_migrations` somente em `utilike_local`. Nenhum Neon/Render foi acessado.
**Validação CJ:** busca controlada `dress` retornou 3 produtos; detalhe controlado de um produto retornou 8 variantes, 13 imagens, sem tabela de medidas e sem vídeo autorizado. Como o produto não estava registrado localmente, a amostra não foi persistida.
**Testes:** `node --check` dos módulos alterados, `npm.cmd run check` e `git diff --check`; o teste legado `tests/etapa7.test.js` continua com mocks incompatíveis com `pool.connect`/consulta atual e não foi alterado para mascarar a falha.
**Commit/Push/Deploy:** Não/Não/Não.
**Situacao:** Implementação parcial, preparada para homologação local; importação e publicação continuam bloqueadas no modo seguro.
### Registro - GATILHO PRECIFICAÇÃO CENTRAL + INTEGRAÇÃO CJ - 2026-12-01

**Solicitação:** Corrigir exclusivamente a comunicação financeira entre a Precificação Central e a Integração CJ no localhost, mantendo a margem individual na CJ e sem recalcular o catálogo.
**Diagnóstico:** As comissões ficavam zeradas porque a prévia só calculava quando havia margem individual; os custos operacionais não eram enviados ao primeiro argumento do motor oficial; e a ordem de propagação permitia que a margem legada sobrescrevesse a margem individual. A tabela também renderizava margem antes do custo operacional.
**Arquivos modificados:** `precificacao-central.js`, `cj-dropshipping-routes.js`, `server.js`, `public/cronjob.html`, `public/cj-dropshipping.html`.
**Arquivo criado:** `tests/precificacao-cj-integracao.test.js`.
**Banco:** `utilike_local`, PostgreSQL local, confirmado por `current_database()`. A configuração existente foi lida, gravada com os mesmos valores para validar o endpoint e lida novamente; nenhuma migration foi criada ou executada.
**Parâmetros recuperados:** frete 20; reserva 2%; pagamento 6%; tributos 0%; comissão direta 20%; indireta 1 5%; indireta 2 5%; extra 0%; despesa fixa 0; proteção cambial 0%.
**Validação financeira:** com custo BRL 30 e margem individual 50%, o motor real retornou custo bruto operacional R$ 55,88, preço de vitrine R$ 81,38, lucro comercial R$ 25,50, comissões R$ 5,10/R$ 1,28/R$ 1,28/R$ 0,00 e lucro real previsto R$ 17,84.
**Testes:** teste focado de integração, `node --check`, scripts inline, `npm.cmd run check`, `git diff --check`, login local, persistência/leitura e cálculo via rota. O botão de recálculo completo foi removido e salvar regras não altera produtos publicados.
**Commit/Push/Deploy:** Não/Não/Não. Neon e Render não foram acessados.
**Situação:** Concluído no escopo local; consulta externa da CJ não foi repetida nesta etapa e permanece pendente para homologação específica.

### Registro - GATILHO VITRINE - sticky e carrossel promocional - 2026-12-01

**Data:** 2026-12-01
**Gatilho:** VITRINE
**Solicitação:** Ajustar o cabeçalho sticky e o carrossel promocional exclusivamente no localhost, preservando banners, campanhas, indicação, autenticação, carrinho, sacola e notificações.
**Diagnóstico realizado:** A regra mobile tornava `.top` relativo; o carrossel não distinguia swipe de clique e não pausava de forma centralizada durante modais. O patch de referência `Uti_Like_vitrine_sticky_carrossel.patch` não foi localizado no repositório.
**Arquivos modificados:** `public/index.html`, `tests/vitrine-scroll-header.test.js`.
**Arquivos criados:** Nenhum.
**Arquivos excluídos:** Nenhum.
**Alterações no backend:** Nenhuma.
**Alterações no frontend:** Sticky explícito em mobile com `top: 0` e `z-index: 100`; carrossel com rotação de 5,6 segundos, setas, indicadores, pausa/reprodução, swipe sem clique acidental, pausa durante interação, modais e aba oculta; modal de pesquisa por foto com retorno de foco. A pesquisa visual continua informando a indisponibilidade do mecanismo server-side quando a rota não existe.
**Alterações no banco de dados:** Nenhuma. Nenhuma migration, SQL, Neon ou Render foi acessado.
**Testes executados:** `node --check public/vitrine-uk.js`, sintaxe dos scripts inline de `public/index.html`, `node --test tests/vitrine-scroll-header.test.js`, `npm.cmd run check` e `git diff --check`.
**Resultado dos testes:** 5 testes focados passaram; check do projeto, sintaxe e diff passaram. O servidor localhost ainda precisou ser iniciado para validação de navegador.
**Commit realizado:** Não
**Push realizado:** Não
**Deploy realizado:** Não
**Situação atual:** Implementação local preparada para validação visual.
**Pendências:** Confirmar no navegador local as resoluções 320, 360, 390, 414, 768, 1024, 1366 e 1920 pixels.
**Próxima etapa recomendada:** Executar a checagem visual local sem autenticação, sem pedidos e sem chamadas de produção.
### Correção da base do markup financeiro - 2026-12-01

**Gatilho:** PRECIFICAÇÃO CENTRAL. **Solicitação:** aplicar a margem individual ao custo operacional completo, sem atualizar catálogo ou produção.

**Diagnóstico:** o motor aplicava markup antes dos encargos sobre venda; a prévia da reprecificação não passava seus encargos ao motor. A publicação segura usa o preço armazenado na aprovação, inclusive para aprovações antigas.

**Arquivos modificados:** `affiliate-pricing.js`, `cj-curadoria.js`, `cj-reprecificacao.js`, `tests/precificacao-cj-integracao.test.js` e este registro. **Criado:** `tests/precificacao-markup.test.js`. Nenhum arquivo excluído.

**Alterações:** preço resolvido por B*(1+M)/(1-T*(1+M)); aprovação rejeita denominador não positivo. Bases dos encargos e percentuais das comissões preservados. Nenhum frontend, banco, catálogo ou parâmetro persistido foi alterado.

**Testes:** 59 testes automatizados aprovados, incluindo 40 combinações de custos e margens, regressões financeiras e CJ; `node --check`, `npm.cmd run check` e `git diff --check` aprovados. Não houve validação autenticada de ponta a ponta nem publicação. Servidor existente não reiniciado; requer reinício seguro para carregar o código novo. Produtos aprovados com preço anterior conservam esse preço armazenado.

**Commit/push/deploy:** não. **Situação:** implementação local testada, homologação administrativa pendente. **Próxima etapa:** reiniciar pelo iniciador seguro e homologar com dados de teste sem atualizar o catálogo.
### Calculadora Universal de Precificação - 2026-12-01

**Gatilho:** CALCULADORA DE PRECIFICAÇÃO. **Solicitação:** criar uma calculadora administrativa única para simular custos BRL/USD, encargos, markup, comissões e projeção de vendas sem persistir simulações.

**Arquivos criados:** `calculadora-routes.js`, `public/calculadora.html`, `tests/calculadora-precificacao.test.js`. **Arquivos modificados:** `server.js`, `public/cj-dropshipping.html`, `public/cj-reprecificacao.html`, `public/cronjob.html`.

**Implementação:** rota administrativa `/api/admin/calculadora` com `/regras`, `/cambio` e `/simular`; a simulação reutiliza `affiliate-pricing.js` e a cotação existente `cambio-awesome.js`. BRL dispensa câmbio; USD pode usar AwesomeAPI/cache ou cotação manual não persistida. A página oferece carregamento de regras sem margem padrão, projeção, distribuição visual, cópia do demonstrativo, limpeza e navegação compartilhada.

**Preservação:** nenhum produto, preço publicado, comissão oficial, pedido, extrato, migration ou registro de simulação foi alterado. A calculadora é protegida por autenticação administrativa.

**Testes:** 52 testes focados/regressivos aprovados nesta rodada; `node --check`, `npm.cmd run check`, `git diff --check` e `/api/saude` HTTP 200. A rota nova ainda não foi exercitada pelo processo HTTP porque o servidor atual antecede esta alteração; reinício pelo iniciador seguro é pendência de homologação. Neon, Render, commit, push e deploy não foram acessados.

**Situação:** implementação local preparada; homologação de navegador e autenticação pendente. **Próxima etapa:** reiniciar com `INICIAR_UTI_LIKE_LOCAL.bat` e validar acesso admin, modalidade BRL, modalidade USD com cotação controlada e retorno pelos dois módulos CJ.

### Reprecificação CJ — auditoria e correções incrementais — 2026-12-04

**Gatilho:** REPRECIFICAÇÃO CJ. **Solicitação:** corrigir e homologar o módulo existente sobre produtos CJ publicados, preservando motor compartilhado, margens individuais, duas barras horizontais, paginação, consulta cambial por ciclo e atualização para mais ou para menos, sem incorporar atualização de catálogo.

**Diagnóstico:** o cálculo do painel duplicava a fórmula do backend e arredondava diferente; margens acima de 100% eram rejeitadas mesmo quando matematicamente válidas; a margem da curadoria não era usada como fallback antes do primeiro snapshot; o ciclo reutilizava cache cambial sem forçar consulta; o progresso não separava aumentos, reduções e preços mantidos; e havia `colspan` incorreto para a tabela de 16 colunas.

**Arquivos modificados:** `affiliate-pricing.js`, `cj-curadoria.js`, `precificacao-central.js`, `cj-reprecificacao.js`, `public/cj-reprecificacao.html`, este histórico e `AGENTS.md`. **Arquivos criados:** `database/023_cj_reprecificacao_margens_acima_100.sql`, `tests/cj-reprecificacao.test.js`. Nenhum arquivo foi excluído.

**Implementação:** a prévia do painel passou a chamar `/api/admin/cj/reprecificacao/previsualizar`, que reutiliza `calculateProduct`; margens são aceitas até o limite técnico da coluna quando o denominador é positivo; a curadoria é atualizada ao confirmar uma margem; cada ciclo usa `getRate(...,{force:true})`; o automático preserva preço quando o resultado monetário não muda e registra aumentos/reduções; o catálogo vazio é tratado sem índice inválido. A migration somente ajusta constraints e permanece preparada, sem aplicação.

**Testes:** 53 testes focados passaram; `npm.cmd run check`, sintaxe JavaScript e `git diff --check` passaram. A regressão integral registrou 113 aprovados e 10 falhas legadas fora do módulo CJ, em Sacola/Carrinho e Produto Teste. O servidor local não estava ativo em 3000/3001; portanto `/api/saude`, navegador autenticado, Neon e Render não foram homologados.

**Situação:** concluído e testado localmente no escopo de código; aguardando homologação administrativa/browser e decisão explícita para aplicar a migration 023. Não houve SQL executado, atualização massiva, ativação da automação de produção, commit, push ou deploy.

### Reprecificação CJ — homologação complementar — 2026-12-04

**Gatilho:** REPRECIFICAÇÃO CJ — HOMOLOGAÇÃO COMPLEMENTAR. **Solicitação:** auditar os 29 pontos originais, validar o ambiente local seguro, conferir a interface e classificar pendências sem executar SQL, migration, atualização em massa, automação de produção, commit, push ou deploy.

**Verificações:** o inicializador local usa exclusivamente `127.0.0.1:5432/utilike_local`, `PGSSLMODE=disable`, modo seguro e porta 3000; o processo estava ativo e `/api/saude` respondeu HTTP 200 com banco conectado. A página CJ abriu no navegador, exibindo os 16 cabeçalhos, paginação, campo de margem e barra auxiliar com setas; as chamadas protegidas retornaram 401 por ausência de sessão administrativa compartilhada.

**Evidências:** 53 testes focados CJ/financeiros passaram; a suíte geral repetiu 113 aprovados e 10 falhas legadas em Sacola/Carrinho e Produto Teste. A simulação controlada do motor confirmou o cenário de R$ 84,07 e R$ 19,62, além de aumentos/reduções, margem de 120% válida e denominador inválido rejeitado. A comparação estática identificou que a Integração CJ ainda limita visualmente a margem a 99%, enquanto a Reprecificação aceita o limite técnico; não foi alterada nesta etapa.

**Migration 023:** auditada, não executada. Ela altera constraints nomeadas de `cj_curadoria` e `cj_reprecificacao`; a existência desses nomes no banco compartilhado e a validação autenticada dos dados permanecem pendentes. A reversão exige estratégia própria caso existam margens acima de 100%.

**Situação:** homologação parcial. Servidor local e saúde aprovados; testes de código aprovados; homologação administrativa, consulta real ao Neon local pela rota protegida, chamadas CJ/AwesomeAPI controladas, edição persistida, paginação com dados e sincronização efetiva das barras permanecem bloqueadas por autenticação e pela regra de não executar SQL/consultas externas sem autorização adicional. Nenhum arquivo funcional foi alterado nesta etapa; somente este registro foi atualizado.

## Gestão de Fretes e Cupons - primeira implementação incremental - 2026-12-02

**Gatilho:** GESTÃO DE FRETES E CUPONS.
**Solicitação:** auditar estruturas existentes, adicionar o quarto acesso em Campanhas, preparar central administrativa pública e carteira, integrar campo de cupom ao checkout e preservar todos os demais gatilhos.
**Diagnóstico:** não havia estrutura comercial completa reaproveitável; existia somente um legado restrito de cupons de afiliados em `afiliado_cupons`, separado deste novo benefício. O checkout já possuía painel visual de cupons desabilitado e validação única de itens no servidor.
**Arquivos criados:** `coupon-routes.js`, `database/024_gestao_fretes_cupons.sql`, `public/gestao-fretes-cupons.html`, `public/gestao-fretes-cupons.css`, `public/gestao-fretes-cupons.js`, `public/cupons.html`, `public/cupons.css`, `public/cupons.js`, `tests/gestao-fretes-cupons.test.js`.
**Arquivos modificados:** `server.js`, `public/campanhas.html`, `public/campanhas.css`, `public/checkout.html`, `public/checkout-uk.js`, `public/minha-conta.html`, `docs/ESTADO_ATUAL_PROJETO.md`.
**Banco:** nenhuma migration aplicada. A migration 024 foi preparada, não executada, e o GATILHO FINANCEIRO não foi implementado.
**Testes:** `node --check`, `npm.cmd run check`, `node --test tests/gestao-fretes-cupons.test.js` e `git diff --check` passaram. Os seis testes focados passaram.
**Commit/Push/Deploy:** não realizados.
**Situação:** implementação incremental preparada para homologação, não homologada em banco local ou navegador autenticado.
**Pendências:** aplicar explicitamente a migration 024 em `utilike_local` após backup, homologar administração, resgate, carteira e checkout, conectar frete legítimo por CEP/configuração e concluir consumo/liberação após gateway.

### Registro — Gestão de Fretes e Cupons / cotação autenticada — 2026-12-02

**Solicitação:** continuar a implementação incremental dos 30 pontos do gatilho.
**Diagnóstico:** a base administrativa, pública e de carteira já existia. Marcadores de conflito impediam a sintaxe de server.js. A validação anterior usava subtotal e frete do navegador; a reserva aceitava pedido informado pelo cliente.
**Arquivos modificados:** server.js, coupon-routes.js, checkout-uk-routes.js, public/checkout.html, public/checkout-uk.js, tests/gestao-fretes-cupons.test.js e os documentos de continuidade.
**Implementação:** cotação autenticada de desconto sobre produtos com catálogo, carteira, vigência, limites e elegibilidade. O checkout permite escolher na carteira, aplicar e remover. Resgate e distribuição respeitam estoque global e limite por cliente, e a configuração de fretes aceita atualização. O conteúdo do gatilho foi preservado nos três arquivos conflitantes; o índice do Git ainda registra o conflito.
**Banco e infraestrutura:** nenhuma migration executada. Sem commit, push ou deploy. O gatilho financeiro e a reprecificação CJ não foram alterados.
**Testes:** oito testes de cupons, incluindo cálculo e elegibilidade com banco simulado.
**Situação:** parcial. Homologação com PostgreSQL/migration 024 e navegador, frete por CEP, reserva por pedido, pagamento e propagação comercial nas vitrines permanecem pendentes.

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

### Registro - integração AliExpress e Central de Fornecedores - 2026-12-02

Gatilho INTEGRAÇÃO ALIEXPRESS. Implementação parcial do adaptador, autorização, consulta, revisão comercial, publicação e reprecificação manual no catálogo compartilhado. A Central Cronjob recebeu o acesso Fornecedores e preservou os atalhos CJ. O relatório em `docs/RELATORIO_INTEGRACAO_ALIEXPRESS.md` registra arquivos, contratos, limites e etapas de homologação.

A migration 027 foi aplicada e registrada somente em `127.0.0.1:5432/utilike_local`, mediante autorização direta e após backup custom testado com `pg_restore -l`. A 023 permaneceu pendente. Status e listagem foram verificados contra o esquema local com autenticação simulada, sem API externa. Verificações de sintaxe, `npm.cmd run check`, `git diff --check` e 12 testes focados passaram. Sem commit, push, Neon, Render ou movimentação comercial. Homologação dos cinco produtos reservada ao administrador. Agendamento, catálogo enriquecido completo e operações com pedidos e remessas permanecem pendentes.


### Registro — AJUSTE FINO / cabeçalho da Reprecificação CJ — 2026-12-02

Alteração visual em `public/cj-reprecificacao.html`. O layout fixo definia largura somente para as nove primeiras colunas. O Chrome mediu 0 px nas sete restantes em 390 px. A célula de ações também tinha `display:flex`, fora do modelo de célula da tabela. O `colgroup` passou a definir as 16 larguras, totalizando 2253 px, e os botões ficaram em um contêiner flex interno ao `td`. A linha inicial usa as 16 colunas.

Validação em Chrome local com respostas simuladas em memória. Página independente e painel embutido no Cronjob, a 1366 × 768 e 390 × 844, com zero e 25 itens e a rolagem nos dois extremos. Foram confirmados alinhamento, títulos com até três linhas, sincronização nos dois sentidos, deslocamento por seta e barra fixa visível durante a rolagem vertical. Capturas em `.backups/cj-cabecalho-20261202/`. Cinco testes da reprecificação, `npm.cmd run check` e `git diff --check` passaram. Sem acesso ao banco ou à API CJ, commit, push ou deploy.


### Registro — AJUSTE FINO / Integração AliExpress — 2026-12-02

Reorganizada a Integração AliExpress conforme o fluxo administrativo CJ, com Filtro Inteligente, hierarquia com cache, 10 indicadores, tabela de 28 colunas, duas barras sincronizadas, prévia financeira, aprovação individual/coletiva e painel no Cronjob. A curadoria usa as tabelas existentes da migration 027. A fila atual do Copy exige produto publicado, e a tradução AliExpress segue revisão humana até existir uma interface do Tradutor para outros fornecedores.

Chrome com mocks em memória passou em 1366 × 768 e 390 × 844, tanto no Cronjob quanto na página independente. Passaram 14 testes focados, sintaxe, `npm.cmd run check` e `git diff --check`. Relatório e limitações em `docs/RELATORIO_INTEGRACAO_ALIEXPRESS.md`. Sem API real, acesso ao PostgreSQL, migrations, robôs executados, alterações na CJ ou deploy.

### Registro — AJUSTE FINO / Reprecificação AliExpress — 2026-12-02

Implementados painel dedicado, listagem do catálogo local, consulta por SKU, edição de margem com prévia, aprovação, histórico e agendas independentes para financeiro e cadastro de origem. A barra fixa passou a funcionar no Cronjob e em página inteira e foi compartilhada com a Integração AliExpress. A instância da porta 3000 ainda atendia com o backend antigo e retornava o fallback HTTP 404 com codificação corrompida. O código atualizado respondeu em processo isolado com o PostgreSQL local bloqueado para escrita.

Sem novas migrations, alterações de produtos, agenda real ou consulta à AliExpress. A CJ permaneceu fora do escopo de alterações. Relatório em `docs/RELATORIO_INTEGRACAO_ALIEXPRESS.md`.

### Registro — AJUSTE FINO / rota da Integração AliExpress — 2026-12-03

A instância da porta 3000 (Node PID 18172, iniciado em 02/12 às 09h43) servia o HTML atualizado e devolvia HTTP 404 para as rotas AliExpress. O código atual registra essas rotas administrativas antes do fallback. No Chrome com o backend atual isolado e mocks em memória, o endereço com ref=admin e hash integracao-aliexpress abriu o iframe. O atalho abriu a mesma página inteira. As APIs de situação e importados retornaram HTTP 200 com sessão de teste e a leitura sem sessão retornou HTTP 401.

Normalizados os caminhos do iframe e do atalho em public/cronjob.html. A Integração AliExpress agora informa quando o backend carregado não possui a rota e o formulário OAuth abre a janela principal. O processo da porta 3000 precisa recarregar o código. O reinício foi mantido fora deste teste porque a inicialização normal pode gravar na conciliação financeira. Sem acesso ao banco, alterações de credenciais, migrações, chamadas à AliExpress, autorização, commit, push ou deploy. Seis testes focados, npm.cmd run check e git diff --check passaram.

O callback usa GET /api/admin/aliexpress/callback. A chave de criptografia deve conter 32 bytes representados por 64 caracteres hexadecimais. Após o consentimento e um callback válido, o backend guarda o token de acesso e o de renovação, quando fornecido, cifrados no PostgreSQL.

### Registro — AJUSTE FINO / inicialização local segura — 2026-12-03

**Gatilho:** Ajuste Fino — Inicialização Local Segura.
**Solicitação:** Evitar reconciliação financeira, consultas externas e tarefas agendadas durante o bootstrap com `UTI_LIKE_LOCAL_SAFE_MODE=true`, preservando a inicialização de produção e as rotas manuais.
**Diagnóstico:** Além da reconciliação/fechamento financeiro em `server.js`, a montagem das rotas criava timers CJ e AliExpress. O timer CJ de reprecificação recebia `safeMode`, mas não o respeitava; o timer da AliExpress não recebia a configuração local.
**Arquivos alterados/criados:** `server.js`, `server-startup.js`, `aliexpress-routes.js`, `cj-reprecificacao.js`, `tests/server-startup.test.js`, `tests/aliexpress.test.js`, `docs/ESTADO_ATUAL_PROJETO.md` e este histórico. `INICIAR_UTI_LIKE_LOCAL.bat` e `INICIAR_UTI_LIKE_LOCAL.ps1` foram preservados.
**Correção:** O bootstrap ignora a reconciliação somente no modo seguro; em ambiente normal continua aguardando a reconciliação antes de abrir o listener. Os timers comerciais de reprecificação CJ/AliExpress não são montados no modo seguro. A automação Cronjob já não é montada nesse modo; o caminho CJ já suprimia seus timers. Rotas administrativas/autenticação e ações manuais existentes foram preservadas. A conexão e verificação de identidade/schema local seguem somente leitura.
**Banco e fornecedores:** Nenhum acesso ao PostgreSQL real, migration, consulta externa, importação, reprecificação ou operação financeira foi executado. Neon e Render não foram acessados.
**Testes:** 22 testes isolados focados passaram, incluindo reconciliação e timers simulados, disponibilidade de rotas administrativas e fluxo AliExpress mockado; `npm.cmd run check` e `git diff --check` passaram.
**Servidor/entrega:** O servidor atualmente em execução não foi iniciado nem interrompido. Sem commit, push ou deploy. Após aprovar este relatório, o administrador deve parar a instância antiga no terminal que a iniciou e, na raiz do projeto, executar `.\INICIAR_UTI_LIKE_LOCAL.bat`.
