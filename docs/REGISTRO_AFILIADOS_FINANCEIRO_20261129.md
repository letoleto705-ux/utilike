# Registro — motor financeiro de afiliados — 2026-11-29

**Gatilho:** AFILIADOS.
**Solicitação:** Implementar interface em cinco áreas, estados financeiros, entrega verificável, Meta A, Meta B, ciclos 22–21, extratos, política administrativa e pagamentos Pix externos controlados, sem alterar módulos protegidos.
**Diagnóstico:** O legado possuía baixa individual e em lote baseada em `pedidos.status='pago'`; esse caminho não satisfaz entrega, proteção, metas, fechamento e confirmação de Pix.
**Arquivos criados:** `affiliate-finance.js`, `affiliate-finance-routes.js`, `database/015_afiliados_motor_financeiro.sql`, `public/afiliados-finance-ui.js`, `public/affiliate-finance-admin.js`, `tests/afiliados-finance.test.js`, `docs/POLITICA_COMISSIONAMENTO_UTI_LIKE.md`.
**Arquivos modificados:** `server.js`, `public/afiliados.html`, `public/gerencia-afiliados.html`.
**Backend:** Ledger com estados e transições auditáveis, eventos de entrega deduplicados, política versionada, ciclos, resultados, lotes e pagamentos Pix com idempotência. A confirmação registra referência e responsável, mas não executa transferência. Baixas legadas foram desativadas.
**Frontend:** Navegação horizontal por cinco abas, dados financeiros separados e rede paginada. A gerência recebeu configuração de Meta A, Meta B e mínimo, além de registro administrativo de entrega.
**Banco:** Migration 015 preparada e não executada automaticamente. Nenhum SQL, Neon, Render ou produção foi acessado.
**Testes:** `node --check`, `npm.cmd run check`, `git diff --check`, `node --test tests/afiliados-finance.test.js`, `node --test tests/afiliados-3-niveis.test.js` e `node --test tests/afiliados-precificacao.test.js`.
**Resultado:** 12 testes focados aprovados; sintaxe e check do projeto aprovados. Não houve teste HTTP autenticado, navegador, PostgreSQL local ou integração automática de entrega/pagamento.
**Commit/Push/Deploy:** Não realizados.
**Situação:** Parcial, implementado e testado em nível de código; não homologado end-to-end.
**Pendências:** Aplicar a migration 015 somente após backup/autorização operacional local; criar lançamentos de homologação por adaptador controlado; testar rotas autenticadas e validar visualmente desktop/mobile.
