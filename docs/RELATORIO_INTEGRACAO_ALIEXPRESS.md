# Integração AliExpress na Uti Like

**Data:** 2 de dezembro de 2026  
**Situação:** implementação parcial. Esquema local aplicado. Conexão, pesquisa e fluxo comercial aguardam homologação administrativa.

## Arquitetura e implantação local

A Central Cronjob fornece cinco acessos. O primeiro, Fornecedores, reúne CJ Dropshipping e AliExpress. Os atalhos antigos da CJ, os painéis incorporados e a opção de abrir em página inteira continuam disponíveis. A Central de Robôs mantém o painel do Tradutor CJ. O Robô Copy usa o mesmo catálogo e a mesma fila já existentes. O encaminhamento automático a partir do novo painel ainda está pendente.

O catálogo publicado permanece em `public.config`, chave `produtos`. A API administrativa guarda detalhes da fonte, revisões, vínculos e eventos em tabelas auxiliares. A chave primária do registro de origem é fornecedor mais ID externo. A publicação gera um UUID estável. A verificação de duplicidade também examina links explícitos no catálogo existente e impede publicação se encontrar correspondência. Vincular um produto da Garimpagem a um registro oficial da AliExpress ainda exige uma operação específica.

A migration [027](../database/027_fornecedores_api.sql) foi aplicada em uma transação a `127.0.0.1:5432/utilike_local`, com registro de checksum em `public.uti_like_migrations`. As quatro tabelas confirmadas foram `fornecedor_api_autorizacoes`, `fornecedor_api_estados`, `fornecedor_api_produtos` e `fornecedor_api_eventos`. A migration depende do catálogo existente na aplicação. A migration 023 permaneceu fora da execução.

Backup custom verificado com `pg_restore -l`: `.backups/aliexpress-20261202/utilike_local-before-027-5c8ecc7dfd5a43458ad93e74eae1e6fc.dump`. SHA-256 `CDF735CBC70AE101EA9EDD6BF9F39160752EA82216B3056C5DD3E06294A24454`.

## Arquivos e rotas

- Adaptador HTTP, autorização e catálogo administrativo em `aliexpress-client.js`, `aliexpress-routes.js`, `aliexpress-catalog.js` e montagem com autenticação administrativa em `server.js`.
- Configuração em `.env.example`, complemento dos campos ausentes em `.env` e carregamento seletivo em `INICIAR_UTI_LIKE_LOCAL.ps1`. O `.env` está ignorado e fora do índice Git.
- Interfaces em `public/cronjob.html`, `public/integracao-aliexpress.html`, `public/reprecificacao-aliexpress.html`, `public/aliexpress-admin.css` e `public/aliexpress-admin.js`. A Integração CJ ganhou controle suplementar de colunas em `public/cj-dropshipping.html` e `public/tabela-rolagem-admin.js`. A Reprecificação CJ usa o controle existente.
- Galeria e destino em `vitrine-routes.js` e `public/produto-uk.js`. O produto AliExpress pode expor a galeria completa de URLs HTTPS aprovadas. A página pula imagens que falham e distingue entrega ao Brasil de origem brasileira.
- Testes em `tests/aliexpress.test.js` e registros em `AGENTS.md`, `docs/HISTORICO_DESENVOLVIMENTO.md`, `docs/ESTADO_ATUAL_PROJETO.md` e neste relatório.

Todas as rotas abaixo usam o prefixo `/api/admin/aliexpress`.

| Método | Caminho | Ação |
|---|---|---|
| GET | `/status` | Configuração, situação do token, expiração conhecida e comunicação deste processo |
| POST | `/autorizar` | Inicia OAuth com estado descartável vinculado ao administrador |
| GET | `/callback` | Consome o estado e troca o código pela autorização |
| POST | `/renovar` | Renova e persiste as credenciais |
| POST | `/testar` | Consulta categorias por acionamento administrativo |
| GET | `/categorias` | Solicita o catálogo de categorias |
| GET | `/pesquisa` | Pesquisa paginada e filtra os campos observados na resposta |
| GET | `/produto` | Consulta detalhes e confere o ID exato |
| GET / POST | `/importados` | Lista em páginas ou consulta e salva um produto para revisão |
| POST | `/importados/:id/revisao` | Valida SKU e valores confirmados, calcula e registra proposta |
| POST | `/importados/:id/publicar` | Publica ou aplica reprecificação após confirmação e controle de versão |

## Inventário da API

O SDK e as permissões efetivas devem ser conferidos no App Console. O gateway de sistema usa `/rest` e assinatura com prefixo de caminho. As operações comerciais usam `/sync` com método, sessão OAuth e HMAC-SHA256. O portal público atual não abriu durante a consulta. A referência oficial disponível para produto descreve a família legada e serviu para validar parâmetros de negócio e campos, enquanto o protocolo de transporte foi conferido nas referências do gateway e em um exemplo recente. [Autorização oficial](https://developer.alibaba.com/docs/doc.htm?articleId=120687&docType=1&treeId=727), [assinatura oficial](https://developer.alibaba.com/docs/doc.htm?articleId=120692&docType=1&treeId=727), [referência do gateway](https://ae-br-doc.teeki.com.br/) e [exemplo de Dropshipping](https://github.com/wuTims/shopping-assistant/blob/main/docs/aliexpress-api.md).

| Capacidade | Método e parâmetros principais | Situação |
|---|---|---|
| OAuth | `/auth/token/create` com código e `/auth/token/refresh` com refresh token | Implementado. Depende do callback registrado e de autorização da conta compradora. A expiração usa a resposta da API. |
| Categorias e subcategorias | `aliexpress.ds.category.get` com idioma | Invocação preparada. Árvore, parâmetros finais e permissões dependem do App Console. |
| Pesquisa | `aliexpress.ds.text.search` com palavra-chave, paginação, destino, moeda e locale | Implementada para homologação. Categoria, origem e preço observado são filtrados na página recebida quando os campos estão presentes. Preço de pesquisa não vira custo. |
| Produto, estoque, variantes, mídia, especificações, logística e indicadores externos | `aliexpress.ds.product.get` com ID, destino, moeda e idioma | Detalhes persistidos integralmente na revisão administrativa. A publicação implementa um SKU conferido, especificações e galeria principal. Armazéns, origem, vídeos autorizados e logística detalhada aguardam mapeamento e confirmação. [Ficha oficial de produto](https://developer.alibaba.com/docs/api.htm?apiId=60452) |
| Cotação e métodos de frete | Método legado `aliexpress.logistics.buyer.freight.calculate`; contrato atual por SKU, destino e CEP a confirmar | Pendente. A revisão exige confirmação do frete embutido em BRL pelo administrador. |
| Criar e consultar pedido | Métodos legados `aliexpress.trade.buy.placeorder`, `aliexpress.trade.ds.order.get` e `aliexpress.ds.trade.order.get` | Identificados. Autorização, contrato vigente e integração transacional pendentes. |
| Rastreamento e atualizações de remessa | Método legado `aliexpress.logistics.ds.trackinginfo.query`; pedido externo e identificadores de remessa a confirmar | Pendente. A página existente de Status da Compra permanece disponível. |
| Notificações e webhooks | Contrato, assinatura e permissões específicas da aplicação | Dependem de documentação e confirmação externa. [Índice oficial de API Dropshipper](https://developer.alibaba.com/docs/api.htm?apiId=60454) |

A pesquisa solicita de 1 a 50 itens por página como proteção operacional. Esse tamanho não limita o catálogo total. As cotas da aplicação Test precisam ser consultadas no App Console. O cliente limita o tempo de cada consulta, recusa redirecionamentos e classifica erros de cota e autorização. A importação de lista processa os itens em sequência e para em falhas de cota ou autorização.

## Precificação, catálogo e operações

A revisão usa `precificacao-central.js`, `affiliate-pricing.js` e `cambio-awesome.js`. Custos em BRL seguem diretamente para o motor. Custos em USD usam a cotação compartilhada e registram fonte e data quando disponíveis. Outras moedas aguardam conversor. O cálculo usa o frete confirmado para o item como componente único. O estoque informado é confrontado com a disponibilidade retornada do SKU quando esse dado existe. A Comissão Extra da prévia administrativa fica em zero até um contexto elegível. A vitrine de afiliados usa a lógica vigente de campanha e elegibilidade.

A reprecificação manual registra uma nova proposta e conserva a margem e o SKU publicados. Falha de consulta ou revisão preserva o preço anterior. A aplicação confere o preço vigente e registra histórico na mesma transação do catálogo. A atualização manual dos dados do fornecedor passa por revisão e pode ocorrer sem alteração do preço publicado. Sincronização independente de estoque, orquestração automática, agendamento e regras de desativação permanecem pendentes.

O produto publicado entra pelo catálogo compartilhado, que atende vitrine, recomendações, afiliados, sacola, carrinho e cotação do checkout. A vitrine principal já embaralha o catálogo a cada carregamento e seleção de categoria. A mídia, preço e categoria continuam disponíveis às regras de campanha e moldura existentes. A aprovação PT-BR automatizada, a publicação automática universal, o embaralhamento de todas as vitrines complementares e a homologação ponta a ponta permanecem pendentes. Cupons, Financeiro e Catraca Digital continuam usando as estruturas existentes. Consolidação por fornecedor, remessas, estados de entrega parcial e confirmação de pedidos externos ainda não foram implementados.

## Homologação administrativa

1. Preencha App Key e App Secret no `.env` local. Use `ALIEXPRESS_TARGET_LANGUAGE=PT`, `ALIEXPRESS_TARGET_CURRENCY=BRL` e `ALIEXPRESS_SHIP_TO_COUNTRY=BR`. Access Token e Refresh Token podem ficar vazios usando OAuth.
2. Configure `ALIEXPRESS_TOKEN_ENCRYPTION_KEY` com 32 bytes aleatórios representados por 64 caracteres hexadecimais. Guarde o valor junto das configurações protegidas do ambiente. A rotação exige reautorizar a integração ou recriptografar o registro existente.
3. Confirme no App Console se o aplicativo de teste aceita um callback local. Registre a URL exata aceita e use o mesmo valor em `ALIEXPRESS_CALLBACK_URL`, terminando em `/api/admin/aliexpress/callback`. Abra o site local na mesma origem configurada. O callback atualmente cadastrado no Render exige ajuste no App Console para o fluxo local ou uso inicial de token obtido em um fluxo autorizado. A origem pública deve usar HTTPS e evitar logs de query do callback.
4. Defina `ALIEXPRESS_ENABLED=true` e reinicie pelo iniciador local. Entre como administrador, acesse Cronjob, Fornecedores e Integração AliExpress. Autorize a conta compradora e depois acione Testar conexão. Confira os grupos System Tool e Drop Shipping e registre os erros por operação.
5. Pesquise a amostra de cinco produtos escolhidos por você. Use seleção no resultado ou cole IDs e links diretos, um por linha. Consulte os detalhes e salve a amostra para revisão. Confira imagens, direitos de uso, variantes, SKU, estoque, destino e origem. Em cada produto, informe categoria interna, título, custo recorrente, moeda, frete, margem e evidência.
6. Confira a proposta financeira antes de publicar localmente. Valide detalhe, vitrine principal, recomendações, vitrine de afiliado e cotação do checkout. Confirme a persistência e o vínculo pelo ID interno. Na Reprecificação AliExpress, atualize os dados e revise a proposta com a margem vigente. A publicação e a aplicação do novo preço são confirmações separadas.
7. Confirme a ausência de divergências de autorização, SKU, imagens, preço e frete antes de considerar o fluxo comercial homologado.

## Neon e Render em etapa futura autorizada

Primeiro valide o inventário de migrations e o catálogo em uma branch de teste no Neon. Faça backup, execute somente a 027 com `psql -X -1 -v ON_ERROR_STOP=1 -f database/027_fornecedores_api.sql` e registre checksum e ambiente no controle correspondente. Verifique tabelas, índices, referências e compatibilidade antes de considerar aplicação à produção. Evite transportar dados de homologação.

Após autorização específica para publicar, configure as variáveis no Render, registre o callback HTTPS exato e implante com `ALIEXPRESS_ENABLED=false`. Valide o serviço, autenticação administrativa e os módulos existentes. Ative a integração com credenciais do ambiente apropriado após homologação. Para reversão, desative o módulo, reverta o código por implantação e preserve as tabelas enquanto houver necessidade de auditoria ou vínculos em uso.

## Verificações

- Esquema 027 confirmado em PostgreSQL local após backup. Rotas de status e listagem responderam HTTP 200 com autenticação simulada, sem sessão retornaram 401 e a consulta desativada retornou 423. A verificação consultou o banco local e usou um adaptador simulado.
- `npm.cmd run check`, `node --check`, `git diff --check` e testes focados estão descritos no registro de continuidade.
- Nenhum produto real consultado, importado, aprovado, publicado ou reprecificado. Nenhum pedido, pagamento, commit, push, execução no Neon ou deploy.


## Ajuste fino da Integração AliExpress — 2026-12-02

A Integração CJ serviu de referência para a sequência Filtro Inteligente, hierarquia oficial, indicadores, seleção e ações por produto. O padrão de colunas da Reprecificação CJ serviu de referência para a tabela AliExpress. A Central Cronjob passou a abrir a Integração AliExpress no painel de Fornecedores e em página inteira.

| Referência administrativa | Integração AliExpress |
|---|---|
| Busca e filtros | Palavra-chave, página e quantidade solicitada à API. Filtros por categoria, origem, disponibilidade, moeda, custo conferido e teto da prévia. Candidatos sem evidência podem permanecer para investigação, com aprovação condicionada à confirmação dos filtros. |
| Hierarquia | Árvore expansível, seleção múltipla e seletores encadeados sem limite fixo de níveis. IDs e nomes da resposta, com cache de uma hora por processo e atualização explícita. |
| Indicadores e tabela | Dez indicadores, 28 colunas, identificadores separados, SKU, link direto, dados financeiros e botões individuais. Controle fixo com setas e rolagem nativa sincronizada. A tabela exibe 25 itens por página e permite consultar mais páginas da API. |
| Detalhes e aprovação | Galeria, vídeos quando a resposta marca aprovação e fornece URL, ficha, descrição, SKUs e resposta técnica. A prévia reutiliza o motor financeiro e o câmbio existente. A aprovação individual ou coletiva salva revisão na estrutura da migration 027. A rejeição do candidato é reversível e vale para a consulta em andamento. |
| Fluxos existentes | Autorização, testes de conexão, renovação, consulta/importação individual, revisão, publicação e atualização da lista continuam acessíveis. A nova curadoria impede alteração de registros já publicados. |
| Robôs | Encaminhamento idempotente para a fila existente do Copy após publicação local. O Tradutor atual consome registros CJ. A AliExpress permite sinalizar tradução pendente e confirmar a revisão humana em português antes de publicar. Falta uma interface de tradução para produtos de outros fornecedores. |

Os campos de custo e margem dependem de confirmação administrativa. Um preço promocional retornado pela busca não é usado como custo de aquisição. Categoria, estoque e origem ausentes continuam sem confirmação. Pesquisa só por categoria e quantidade efetiva por categoria dependem de suporte do endpoint, que na referência consultada exige palavra-chave e pagina o resultado por consulta. [Contrato de pesquisa consultado](https://github.com/wuTims/shopping-assistant/blob/main/docs/aliexpress-api.md#aliexpressdstextsearch)

Arquivos de interface alterados: `public/integracao-aliexpress.html`, `public/aliexpress-integracao.css`, `public/aliexpress-integracao.js`, `public/aliexpress-admin.js` e `public/cronjob.html`. Dependências: `aliexpress-routes.js`, `aliexpress-catalog.js` e `tests/aliexpress.test.js`.

A homologação técnica usou Chrome em 1366 × 768 e 390 × 844, em página inteira e no Cronjob. Com mocks em memória, verificou árvore de quatro níveis, pesquisa, paginação de 25 + 1, edição da margem, prévia, aprovação coletiva, rejeição, ação do Copy, alinhamento dos 28 cabeçalhos e sincronização das barras e setas. Capturas em `.backups/aliexpress-ajuste-20261202/`. Passaram 14 testes focados, sintaxe, `npm.cmd run check` e `git diff --check`.

A conexão e a amostra real de cinco produtos aguardam o administrador. Esta verificação não executou consultas na AliExpress, jobs dos robôs, escrita persistente, migrations, operações no Neon, commit, push ou deploy.

## Ajuste fino da Reprecificação AliExpress — 2026-12-02

**Diagnóstico do 404.** O Node que atendia `localhost:3000` foi iniciado em 02/12 às 09h43 e ainda retornava HTTP 404 inclusive para a rota AliExpress já presente em `server.js`. Como uma rota carregada retornaria 401 sem sessão, esse retorno indicava o backend antigo em memória. A resposta vinha do fallback genérico, cujo texto estava gravado com codificação corrompida. O fallback foi corrigido em UTF-8. O processo ativo não foi reiniciado porque o bootstrap chama a reconciliação financeira, que pode escrever fora do escopo. O código atualizado foi verificado em um servidor isolado com PostgreSQL `127.0.0.1:5432/utilike_local` bloqueado para escrita. Status, catálogo vazio e histórico retornaram HTTP 200 com autenticação simulada, e a mesma listagem retornou HTTP 401 sem sessão.

**Arquivos deste ajuste.** `aliexpress-reprecificacao.js`, `aliexpress-routes.js` e `server.js` no backend. `public/reprecificacao-aliexpress.html`, `public/aliexpress-reprecificacao.js` e `public/aliexpress-reprecificacao.css` no painel. `public/aliexpress-scroll.js`, `public/aliexpress-scroll-host.js` e `public/aliexpress-scroll.css` compartilham a barra com a Integração AliExpress. Os ajustes em `public/integracao-aliexpress.html`, `public/aliexpress-integracao.js`, `public/aliexpress-integracao.css` e `public/aliexpress-admin.css` se limitam a essa barra. `public/cronjob.html` abre o painel e hospeda o controle fixo. Testes em `tests/aliexpress-reprecificacao.test.js`.

### Referências da CJ e operação

O painel reaproveita a organização da Reprecificação CJ: calculadora, indicadores, lote manual, agenda, catálogo publicado, histórico e colunas de financeiro e ações. São 24 colunas, com seleção e largura explícita por meio de `colgroup`. A barra convencional e a auxiliar sincronizam nos dois sentidos, com setas. No Cronjob, o controle fixo é hospedado pela janela principal. A Integração AliExpress usa o mesmo controlador. A Integração CJ segue com o controle suplementar acima da tabela. A Reprecificação CJ conserva suas duas barras existentes.

| Recurso | Comportamento |
|---|---|
| Catálogo local | O painel abre sem chamar a AliExpress. Usa somente produtos publicados identificados como AliExpress e vinculados ao ID externo. Filtra por nome, IDs, SKU, categoria e situação. Tem modo de último lote e paginação de 25 itens, sem limite total. |
| Consulta manual | Quantidade livre, todos no filtro ou seleção individual/coletiva. Estima até uma consulta de detalhe por produto. Consulta o SKU exato e gera proposta, preservando o preço vigente até aprovação. |
| Financeiro | Usa custo base `sku_price` e moeda confirmada pela resposta. Usa BRL direto e o câmbio AwesomeAPI existente para USD. Exibe custo operacional, margem, lucro, comissões, frete existente, preço sugerido e vigente. A prévia usa a Precificação Central, incluindo Comissão Extra quando há campanha vigente. [Campos do detalhe AliExpress](https://developer.alibaba.com/docs/api.htm?apiId=60452) |
| Republicação | Na aprovação manual, o servidor valida evento, SKU, preço, custo, margem, frete e valor apresentado na prévia. Preserva o ID interno. A aprovação explícita pode aplicar margem editada. A execução automática mantém a margem existente, aceita aumentos e reduções válidos e só publica com estoque positivo confirmado. Consulta inválida preserva o preço vigente. |
| Monitoramento e agenda | Dois agendamentos em `public.config`, independentes da CJ e um do outro. Permitem intervalo de 1 a 720 horas ou horário diário de Brasília. O estado inicial é desativado. A republicação automática exige ativação independente dentro do monitoramento de custos. Progresso, última execução, próxima execução e falhas aparecem no painel. |
| Atualização do catálogo | Lote manual ou agendado atualiza o cadastro de origem armazenado na migration 027. O histórico e a ficha ficam disponíveis no painel. O merge preserva campos ausentes em respostas parciais. O lote não republica textos, preço ou mídia na vitrine. |
| Proteção da API | Lotes consultam em sequência e interrompem em falta de autorização, desativação ou cota. Custos desconhecidos, moedas sem conversor e SKU divergente ficam como falha ou pendência. Produtos legados sem vínculo verificável ficam fora dos lotes. |

### Rotas administradas

Prefixo `/api/admin/aliexpress/reprecificacao`, montado sob `auth` e `soAdmin`.

- `GET /status`, `GET /produtos` e `GET /historico`.
- `GET /produtos/:id/catalogo` para consultar a última ficha de origem.
- `PUT /agenda/:modo` e `POST /lotes/:modo`, com `custos` ou `catalogo`.
- `POST /produtos/:id/previsao`, `POST /produtos/:id/aprovar` e `POST /produtos/:id/rejeitar`.

Persistência usa `public.config`, `fornecedor_api_produtos` e `fornecedor_api_eventos`. Nenhuma migration adicional foi executada. O alarme depende do servidor atualizado estar em execução e das credenciais/permissões efetivas da AliExpress. Não houve disparo de agenda real, chamadas comerciais, alteração de produtos, acesso ao Neon, commit, push ou deploy.

**Homologação técnica.** Chrome passou em 1366 × 768 e 390 × 844, no Cronjob e em página inteira, com catálogo vazio e 26 produtos em memória. Validaram-se colunas, paginação 25 + 1, último lote, edição de margem, agenda isolada, atualização separada, os dois extremos, ambas as setas e o controle fixo nas linhas 1, 10 e 25. A mesma barra foi validada também na Integração AliExpress. Evidências em .backups/aliexpress-reprecificacao-20261202/. Passaram 16 testes focados, sintaxe JavaScript, npm.cmd run check e git diff --check.
