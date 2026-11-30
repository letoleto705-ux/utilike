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
