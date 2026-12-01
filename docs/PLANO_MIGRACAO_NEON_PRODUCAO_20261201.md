# Plano de migração comercial do Neon — 2026-12-01

Status: preparado para revisão; nenhuma instrução SQL deste plano foi executada.

## Escopo e evidências

O inventário remoto fornecido informa `neondb`, PostgreSQL 18.7, 51 tabelas, 1.130 registros em `cj_produtos`, 582 produtos publicados, 548 em revisão, três afiliados, 16 configurações e ausência de `public.uti_like_migrations` e das principais estruturas financeiras recentes.

Não houve consulta ao Neon nesta etapa. Também não foi possível listar o dump local com `pg_restore`, pois o executável não está disponível. A comparação local foi feita por leitura do código, das migrations e da documentação. Antes da execução, o inventário SQL deste documento deve ser confirmado contra `pg_catalog`/`information_schema` remoto e contra o PostgreSQL local.

## Regras de exclusão

Ficam fora do pacote comercial:

- `database/013_checkout_simulacoes_homologacao.sql`;
- `database/REFERENCIA_NAO_EXECUTAR_migration_legada.sql`;
- `database/017_afiliados_regulamento_minuta_01_2026.sql`, pois contém minuta jurídica em rascunho;
- qualquer produto, pedido, pagamento, comissão ou registro de teste;
- qualquer ativação de `CHECKOUT_UK_TEST_MODE` ou rota de homologação.

`database/DIAGNOSTICO_NEON_SOMENTE_LEITURA.sql` continua sendo apenas diagnóstico.

## Matriz das migrations

| Arquivo | Conteúdo principal | Dados/efeitos | Dependências | Classificação para produção |
|---|---|---|---|---|
| 001 | contas, afiliados, pedidos, config, cupons e notificações base | Insere configurações padrão, inclusive percentuais 30/10/10 | Extensão UUID não é necessária nesta versão | Base legada; confirmar estrutura, não reaplicar sobre tabelas incompatíveis |
| 002 | lotes e URLs de importação | Nenhum insert | Base de importação | Necessária somente se ausente; abortar se estrutura divergente |
| 003 | galeria de imagens | Backfill de imagens HTTPS de `importacao_urls` | 002 | Aplicar somente se a tabela/colunas estiverem ausentes e o backfill for aprovado |
| 004 | histórico de preços | Backfill histórico de preços BRL | 002 | Aplicar somente após conferir duplicidade e política de histórico |
| 005 | `cj_produtos` | Nenhum insert | Extensão UUID não usada | Estrutura já indicada como existente; não copiar catálogo local |
| 006 | clientes, carrinhos, favoritos, campanhas e notificações da vitrine | Nenhum insert | contas, `gen_random_uuid()` | Necessária para fallback legado da vitrine; validar antes |
| 007 | `robo_copy_produtos` | Nenhum insert | Nenhuma nova tabela operacional | Aplicar se a funcionalidade de Copy for publicada |
| 008 | schema `checkout_uk`, pedidos e itens | Nenhum insert | contas | Exige validação de `checkout_uk.pedidos`; aborta em estrutura anterior incompatível |
| 009 compras | carrinho guardado, itens e dados de comprador; coluna `perfil` em pedidos | Não cria dados comerciais | 006 e 008; remove FK específica de checkout | Variante legada compatível apenas se validada individualmente; não entra no pacote consolidado |
| 009 sacola | `checkout_uk.sacola_itens`; colunas comprador em pedidos; backfill de pedidos | Atualiza pedidos antigos | 001, 006, 008 | Variante incompatível com a anterior para execução cega; fora do pacote |
| 010 identidade | identidades, sacolas, carrinho, perfis, endereços, favoritos, referências e recuperação | Backfill conservador de contas, afiliados, favoritos e carrinhos existentes | 001, 006, 008 e estruturas legadas opcionais | Parte do pacote, com preflight de compatibilidade |
| 010 segurança | sacola central, migrações, atribuições e recuperação | Nenhum registro comercial | `checkout_uk.pedidos` | Parte do pacote |
| 011 | status, aprovação, auditoria, termos legados, controle de comissão e risco | Nenhum insert | `afiliados`, notificações | Parte do pacote; inclui colunas usadas pelo backend atual |
| 012 | participações e alocações auditáveis | Backfill derivado dos afiliados existentes | 011 e `afiliados` | Parte do pacote financeiro real; não copia dados locais |
| 013 | eventos de compra simulada | Cria somente estrutura de teste | Local seguro | Excluída obrigatoriamente |
| 014 | auditoria de precificação e Comissão Extra | Nenhum insert | 012 | Parte do motor comercial real |
| 015 | políticas, entrega, ledger, ciclos e pagamentos administrativos | Nenhum insert | 012/014; `gen_random_uuid()` | Parte do motor financeiro real; revisar antes de executar |
| 016 | regulamento versionado e aceites | Nenhum insert | afiliados | Parte estrutural; não publica regulamento |
| 017 | minuta jurídica 1.0 | Insere documento em rascunho | 016 | Excluída do pacote comercial |
| 018 | expiração de comunicados e leituras individuais | Nenhum insert | notificações e afiliados | Parte do pacote |
| 019 | índices da Central de Pagamentos | Nenhum insert | 015 | Parte do pacote |
| 020 | chave de idempotência de notificações | Nenhum insert | 006 | Parte do pacote |

Operações destrutivas encontradas: a migration 009 de compras remove a FK de `checkout_uk.pedidos`; a migration legada contém `DELETE` e alterações de percentuais/configurações; nenhuma dessas operações foi incluída no pacote consolidado.

Nenhuma migration 001–020 cria função permanente, trigger permanente ou `NOTIFY`; os blocos `DO $$` são verificações/backfills executados durante a migration. As únicas alterações de dados do pacote são a criação de identidades derivadas de `contas`/`afiliados`, a reconstrução de perfis dessas mesmas linhas, o backfill de participações derivado dos afiliados remotos e o marcador técnico de execução.

## Estado remoto conhecido e lacunas

| Evidência do inventário remoto | Conclusão de preparação |
|---|---|
| `neondb`, PostgreSQL 18.7, 51 tabelas | Confirmar nomes, schemas e colunas por consulta de catálogo antes do pacote |
| `cj_produtos` com 1.130 registros | Preservar; o pacote não insere nem atualiza catálogo |
| 582 publicados e 548 em revisão | Preservar; comparar contagens antes/depois |
| três afiliados e 16 registros em `config` | Preservar; não copiar dados locais nem alterar percentuais |
| estruturas antigas de sacola, carrinho, checkout e autenticação presentes | Resolver se são as variantes compatíveis; o preflight aborta em bases ausentes/incompatíveis |
| `public.uti_like_migrations` ausente | O pacote cria somente o controle técnico e registra o próprio pacote |
| principais tabelas financeiras recentes ausentes | O pacote prepara participações, ledger, ciclos, pagamentos administrativos, regulamento e índices |

Não é possível afirmar, sem a consulta remota detalhada, se cada operação está integralmente aplicada, parcialmente aplicada ou ausente. Essa distinção deve ser preenchida pelas consultas de catálogo e de contagem antes da execução; ausência do histórico não será usada como prova de não execução.

O pacote adiciona `afiliados.status` como coluna anulável quando ausente, sem preencher os três afiliados remotos. O backfill de participações ignora registros sem classificação explícita; eles permanecem preservados e fora da elegibilidade comercial. A classificação posterior continua sendo decisão do proprietário.

## Variantes 009/010

Correção aplicada: o pacote inclui somente as duas tabelas de armazenamento da `009_compras_integradas_uk.sql` que o backend atual exige (`carrinhos_guardados` e `carrinho_itens_guardados`). Não inclui a remoção da FK de pedidos, a alteração de nulabilidade de `usuario`, nem a variante `009_sacola_perfis_compradores.sql`. A existência prévia dessas tabelas é validada por colunas, defaults, PK, unicidade, FK e CHECK antes de qualquer `CREATE TABLE IF NOT EXISTS`.

As variantes 009 não são equivalentes e não devem ser combinadas automaticamente. A variante `009_compras_integradas_uk.sql` cria o armazenamento por carrinho/perfil; `009_sacola_perfis_compradores.sql` cria outro armazenamento e altera a nulabilidade de `checkout_uk.pedidos.usuario`.

As variantes 010 são complementares: `010_identidade_sacola_referencias_uk.sql` cria o modelo público de identidade; `010_identidade_sacola_seguranca.sql` cria a sacola central e atribuições no schema `checkout_uk`. O pacote usa ambas, mas não usa nenhuma 009 automaticamente.

## Compatibilidade exigida antes do deploy

O `server.js` exige, no startup, entre outras, as relações `contas`, `afiliados`, `pedidos`, `config`, `importacao_urls`, `robo_copy_produtos`, as estruturas financeiras 014–020, identidades 010, sacola/carrinho e relações `checkout_uk`. A aplicação também executa `reconciliarCiclosFinanceiros()` após a validação, realizando escritas financeiras automáticas.

O startup não aplica SQL de migration, mas não é somente leitura. Por isso, o Render só deve receber o backend depois de confirmar todas as relações obrigatórias e de decidir conscientemente se a reconciliação automática pode ocorrer no primeiro boot.

## Procedimento autorizado para uma etapa futura

1. Criar branch de banco e backup completo do Neon.
2. Executar as consultas de preflight do pacote.
3. Se qualquer preflight abortar, corrigir a decisão manualmente; não remover tabelas nem continuar.
4. Executar o pacote em transação, com `ON_ERROR_STOP` no cliente SQL.
5. Executar as consultas pós-migration e comparar contagens de `cj_produtos`, `contas`, `afiliados`, `pedidos` e pagamentos.
6. Testar restauração do backup em destino descartável.
7. Fazer deploy do código sem `CHECKOUT_UK_TEST_MODE`.
8. Consultar `/api/saude` e logs do Render; não executar checkout, compra ou pagamento como teste comercial.

Remover uma migration não reverte seus efeitos. O rollback de banco deve ser restauração controlada ou script específico aprovado; o rollback de código pode apontar o Render para o commit anterior.

## Backup e restauração futura

Comandos propostos, não executados e sem credenciais embutidas:

```powershell
pg_dump --format=custom --no-owner --file=neon-pre-migracao-20261201.dump "$env:DATABASE_URL"
pg_restore --list neon-pre-migracao-20261201.dump > neon-pre-migracao-20261201.list.txt
createdb utilike_restore_20261201
pg_restore --exit-on-error --no-owner --dbname=utilike_restore_20261201 neon-pre-migracao-20261201.dump
```

O teste de restauração deve ocorrer em destino descartável e separado do Neon comercial. A conferência mínima deve comparar contagens e hashes de catálogo, além de usuários, afiliados, pedidos, ledger e pagamentos. Não usar `DROP`, `TRUNCATE` ou restauração sobre o banco original para testar reversão.

## Arquivos privados

`.env` está ignorado, mas `.venv/` na raiz não está coberto pela regra atual. `.backups/` possui arquivos rastreados pelo Git e há um dump novo não rastreado em `.backups/auditoria-ponto03-20261201/`. O Dockerfile não possui exclusões visíveis e usa `COPY . .`; a imagem deve ser revisada para impedir inclusão de dumps, ambientes virtuais e credenciais. Nenhum arquivo foi removido ou desindexado nesta etapa.

## Correção final do pacote

O pacote consolidado foi corrigido sem recriar as migrations. As duas estruturas ausentes da variante `009_compras_integradas_uk.sql` agora são criadas de forma aditiva: `checkout_uk.carrinhos_guardados` e `checkout_uk.carrinho_itens_guardados`, com colunas, chaves, unicidade, FK `ON DELETE CASCADE`, default de quantidade e índice de itens. Se qualquer uma já existir com coluna, default ou constraint incompatível, o preflight interrompe; nenhuma FK existente é removida.

O pacote não atribui status aos três afiliados existentes. Ele executa uma consulta somente leitura com `DECISAO_ADMINISTRATIVA_NECESSARIA`, adiciona a coluna como anulável e mantém essas linhas fora do backfill comercial. As opções posteriores são: `EM_ANALISE` sem elegibilidade financeira; `SUSPENSO` sem comissões novas; `DESATIVADO` ou `EXCLUIDO` somente com fundamento documentado; `ATIVO` somente mediante aprovação comercial explícita. Este pacote não aprova, liquida nem cria comissões.

O backfill usa `regexp_replace(cpf, '\D', '', 'g')`, rejeita CPF vazio e colisões normalizadas antes de qualquer alteração e usa `ON CONFLICT (id) DO NOTHING` para a participação. A identidade administrativa também é protegida: `admin` em `public.afiliados` ou nome/e-mail divergente entre `contas` e `afiliados` interrompe o pacote. Os inserts de identidade/perfil têm conflito explícito e não sobrescrevem contas existentes.

O marcador técnico agora exige um checksum canônico SHA-256 do próprio conteúdo. Antes da execução, substituir por `<CONTENT_SHA256>` todas as três ocorrências do hash (comentário, guarda de checksum e INSERT), calcular o hash dos bytes UTF-8 e preencher as três ocorrências. Se `package-20261201` já existir com outro checksum, a transação aborta.

Ainda exigem decisão ou evidência administrativa: a classificação dos afiliados; a confirmação de defaults, índices, constraints e FKs que o inventário remoto não detalhou; e a autorização para o primeiro boot executar `reconciliarCiclosFinanceiros()`, que grava ciclos/resultados e pode fechar ciclos antigos. O startup não aplica migrations e não é somente leitura.

Consulta remota obrigatória, somente leitura, antes da execução:

```sql
SELECT n.nspname AS schema_name, c.relname AS table_name,
       a.attname AS column_name, pg_get_expr(d.adbin,d.adrelid) AS default_expr,
       con.contype, pg_get_constraintdef(con.oid) AS constraint_def,
       i.indexrelid::regclass AS index_name, pg_get_indexdef(i.indexrelid) AS index_def
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
JOIN pg_attribute a ON a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped
LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
LEFT JOIN pg_constraint con ON con.conrelid=c.oid
LEFT JOIN pg_index i ON i.indrelid=c.oid
WHERE n.nspname IN ('public','checkout_uk')
  AND c.relname IN ('afiliados','uk_identidades','uk_perfis','uk_sacolas',
    'uk_carrinho_itens','carrinhos_guardados','carrinho_itens_guardados',
    'afiliado_participacoes','afiliado_comissao_ledger','afiliado_ciclos_financeiros',
    'afiliado_pagamentos_pix')
ORDER BY 1,2,3;
```

Após a aplicação, conferir contagens de `cj_produtos`, `contas`, `afiliados` e `pedidos`, além de `count(*)` e `count(DISTINCT cpf_normalizado)` em `afiliado_participacoes`, inexistência de CPF normalizado vazio e a linha do pacote com checksum. A consulta de decisão, o checksum e o marcador não são prova de aprovação comercial.

## Publicação seletiva futura

Não executar agora:

```powershell
git diff --check
git add -- checkout-uk-routes.js public/carrinho-uk.js public/checkout-uk.js public/checkout.html public/index.html public/sacola-uk.js public/vitrine-uk.js
git commit -m "Remover homologacao comercial da vitrine e checkout"
git push origin main
```

Antes do `git add`, confirmar que o dump, `.env`, `.venv` e `.backups` não estão no índice.
