# Auditoria incremental das vitrines comerciais

Data: 2026-12-02  
Gatilho: VITRINE  
Situação: primeira fatia implementada; homologação autenticada pendente.

## Inventário identificado

| Página/área | Arquivos e componente | Fonte | Desktop/mobile | Integração desta fatia |
|---|---|---|---|---|
| Vitrine principal, categorias, busca e ofertas | `public/index.html` + `public/vitrine-uk.js`; cards `.product` | `/api/produtos` | Grade responsiva já existente; mobile 2 colunas | Renderer visual carregado dinamicamente |
| Detalhe e recomendações | `public/produto.html` + `public/produto-uk.js`; `recommend-card` | `/api/vitrine/recomendacoes/:id` | Grade responsiva e carregamento incremental | Renderer visual por card |
| Checkout espelhado | `public/checkout.html` + `public/checkout-uk.js`; cards `rec` | `/api/checkout-uk` e catálogo público | Layout próprio, sem alterar resumo/pagamento | Renderer visual compartilhado; smoke test pendente |
| Carrinho comercial | `public/carrinho.html` + `public/carrinho-uk.js`; `recommend-card` | catálogo público | Grade compacta responsiva | Renderer visual compartilhado |
| Sacola comercial | `public/sacola.html` + `public/sacola-uk.js` | catálogo público | Grade responsiva | Renderer visual compartilhado |
| Login/cadastro | `public/login.html` + `public/login-uk.js`; `.login-product` | `UK.catalogoCompleto()` | Grade própria responsiva | Renderer visual compartilhado |
| Status da Compra/recompra | `public/status_compra.html` + `public/status-compra-commercial.js` | catálogo e pedidos | Grade responsiva e carregamento progressivo | Renderer visual compartilhado |
| Vitrine de afiliados | `public/afiliados.html`, `public/afiliados-uk.js` | `/api/vitrine/afiliado/vitrine` | Depende da sessão | Verificar card comercial efetivo |
| Campanhas públicas | `public/campanhas-vitrine.js`, `public/vitrine-extras-uk.js` | `public.vitrine_campanhas` | Banners/popup | Preservada |

## Arquitetura e limites

- A fonte oficial nova é a chave JSONB `vitrineVisual` da tabela existente `public.config`; nenhuma tabela nova foi criada e nenhuma migration foi executada.
- Rotas administrativas foram adicionadas a `vitrine-routes.js`, protegidas por `auth` e `soAdmin`; a rota pública retorna somente modelos publicados e vigentes.
- `public/vitrine-visual.js` interpreta contexto, produto/categoria, prioridade e vigência e aplica CSS independente. Falhas de consulta deixam o card convencional.
- `public/edicao-vitrine.html` permite salvar rascunho, editar, pré-visualizar, publicar e desativar. A publicação é separada do salvamento.
- O botão `Edição da Vitrine` foi incluído em Campanhas sem reconstruir campanhas de clientes/afiliados.

## Homologação

Desktop/mobile em todas as áreas: aguardando sessão administrativa local, modelo publicado e teste de navegador. Sintaxe, `npm.cmd run check` e `git diff --check` foram executados.

## Pendências

Duplicação, arquivamento, restauração, histórico detalhado, estados completos de programação, seleção paginada avançada, animações configuráveis e testes automatizados de contrato permanecem para fatias posteriores. Não foram alterados preços, custos, margens, estoque, recomendações, checkout, pagamentos, sacola, carrinho, CJ, cronjob, Robô Copy, Robô Tradutor ou motor financeiro. A Reprecificação CJ permaneceu pausada e a migration 023 não foi executada.
