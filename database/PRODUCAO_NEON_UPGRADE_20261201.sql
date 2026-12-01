-- UTI LIKE | Pacote estrutural comercial Neon | 2026-12-01
-- REVISÃO OBRIGATÓRIA ANTES DA EXECUÇÃO.
-- Não executar em utilike_local. Não contém simulações, pedidos, pagamentos ou catálogo.
-- Não inclui 013, 017, nenhuma migration legada nem as variantes 009.
-- Execute somente com cliente configurado para abortar em erro (psql: -v ON_ERROR_STOP=1).

-- CONSULTA DE DECISAO ADMINISTRATIVA (somente leitura; executar separadamente se necessario).
-- Nao classifica, aprova, suspende nem altera os tres afiliados existentes.
SELECT id, usuario, nome, email, cpf, patrocinador_id,
       'DECISAO_ADMINISTRATIVA_NECESSARIA' AS classificacao_proposta
FROM public.afiliados
ORDER BY id;

BEGIN;

DO $$
DECLARE
  missing text[];
  pair text[];
  required_columns text[][] := ARRAY[
    ARRAY['public.afiliado_participacoes','afiliado_id'],
    ARRAY['public.afiliado_alocacoes_comissao','pedido_id'],
    ARRAY['public.afiliado_comissao_ledger','pedido_id'],
    ARRAY['public.afiliado_ciclos_financeiros','chave'],
    ARRAY['public.afiliado_regulamentos','numero_versao'],
    ARRAY['public.afiliado_regulamento_aceites','regulamento_id'],
    ARRAY['public.afiliado_notificacao_leituras','notificacao_id'],
    ARRAY['public.vitrine_notificacoes','cliente_id']
  ];
  required text[] := ARRAY[
    'public.contas','public.afiliados','public.pedidos','public.config',
    'public.notificacoes_afiliados','public.cj_produtos',
    'public.vitrine_clientes','public.vitrine_carrinhos','public.vitrine_carrinho_itens',
    'public.vitrine_favoritos','public.vitrine_campanhas','public.vitrine_notificacoes',
    'checkout_uk.pedidos','checkout_uk.pedido_itens'
  ];
BEGIN
  IF current_database() = 'utilike_local' THEN
    RAISE EXCEPTION 'ABORTADO: este pacote é exclusivo para revisão do Neon comercial, não para utilike_local';
  END IF;
  SELECT array_agg(x) INTO missing FROM unnest(required) AS t(x) WHERE to_regclass(x) IS NULL;
  IF missing IS NOT NULL THEN
    RAISE EXCEPTION 'ABORTADO: estruturas-base ausentes ou não confirmadas: %; aplicar decisão específica para 006/008/009 antes deste pacote', missing;
  END IF;
  IF to_regprocedure('gen_random_uuid()') IS NULL THEN
    RAISE EXCEPTION 'ABORTADO: gen_random_uuid() não está disponível';
  END IF;
  IF to_regclass('checkout_uk.carrinhos_guardados') IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='checkout_uk' AND table_name='carrinhos_guardados' AND column_name='id')
       OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='checkout_uk' AND table_name='carrinhos_guardados' AND column_name='perfil')
       OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='checkout_uk' AND table_name='carrinhos_guardados' AND column_name='usuario') THEN
      RAISE EXCEPTION 'ABORTADO: carrinhos_guardados existente sem nucleo compativel com 009_compras_integradas_uk';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='checkout_uk.carrinhos_guardados'::regclass AND contype='p' AND pg_get_constraintdef(oid) LIKE 'PRIMARY KEY (id)%')
       OR NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='checkout_uk.carrinhos_guardados'::regclass AND contype='u' AND pg_get_constraintdef(oid) LIKE 'UNIQUE (perfil, usuario)%') THEN
      RAISE EXCEPTION 'ABORTADO: constraints de carrinhos_guardados divergem da migration 009';
    END IF;
  END IF;
  IF to_regclass('checkout_uk.carrinho_itens_guardados') IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='checkout_uk' AND table_name='carrinho_itens_guardados' AND column_name='carrinho_id')
       OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='checkout_uk' AND table_name='carrinho_itens_guardados' AND column_name='produto_id')
       OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='checkout_uk' AND table_name='carrinho_itens_guardados' AND column_name='quantidade') THEN
      RAISE EXCEPTION 'ABORTADO: carrinho_itens_guardados existente sem nucleo compativel com 009_compras_integradas_uk';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='checkout_uk.carrinho_itens_guardados'::regclass AND contype='u' AND pg_get_constraintdef(oid) LIKE 'UNIQUE (carrinho_id, produto_id, variacao_id)%')
       OR NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='checkout_uk.carrinho_itens_guardados'::regclass AND contype='f' AND pg_get_constraintdef(oid) LIKE 'FOREIGN KEY (carrinho_id) REFERENCES checkout_uk.carrinhos_guardados(id)%')
       OR NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='checkout_uk.carrinho_itens_guardados'::regclass AND contype='c' AND pg_get_constraintdef(oid) LIKE '%quantidade%') THEN
      RAISE EXCEPTION 'ABORTADO: constraints de carrinho_itens_guardados divergem da migration 009';
    END IF;
  END IF;
  IF EXISTS (SELECT 1 FROM public.afiliados WHERE lower(usuario)='admin') THEN
    RAISE EXCEPTION 'ABORTADO: usuario admin tambem esta em public.afiliados; resolver identidade sem sobrescrita';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.contas c JOIN public.afiliados a ON lower(a.usuario)=lower(c.usuario)
    WHERE COALESCE(NULLIF(trim(c.email),''),'') <> COALESCE(NULLIF(trim(a.email),''),'')
       OR COALESCE(NULLIF(trim(c.nome),''),'') <> COALESCE(NULLIF(trim(a.nome),''),'')
  ) THEN
    RAISE EXCEPTION 'ABORTADO: usuario compartilhado entre contas e afiliados possui nome/email divergente';
  END IF;
  IF EXISTS (
    SELECT 1 FROM (SELECT NULLIF(regexp_replace(COALESCE(cpf,''), '\D', '', 'g'), '') AS cpf_normalizado, count(*) AS quantidade
                   FROM public.afiliados GROUP BY 1) x
    WHERE x.cpf_normalizado IS NULL OR x.quantidade > 1
  ) THEN
    RAISE EXCEPTION 'ABORTADO: CPF ausente ou colisao apos normalizacao; corrigir base remota antes do backfill';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='checkout_uk' AND table_name='pedidos' AND column_name='usuario') THEN
    RAISE EXCEPTION 'ABORTADO: checkout_uk.pedidos existe sem a coluna usuario; não mascarar incompatibilidade de 008';
  END IF;
  -- CREATE TABLE IF NOT EXISTS não corrige uma tabela parcial. Interromper antes
  -- de tocar no banco se alguma relação moderna existente não tiver seu núcleo.
  IF to_regclass('public.uk_identidades') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='uk_identidades' AND column_name='usuario') THEN
    RAISE EXCEPTION 'ABORTADO: public.uk_identidades existente sem coluna usuario';
  END IF;
  IF to_regclass('public.uk_sacolas') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='uk_sacolas' AND column_name='identidade_id') THEN
    RAISE EXCEPTION 'ABORTADO: public.uk_sacolas existente sem coluna identidade_id';
  END IF;
  IF to_regclass('checkout_uk.uk_sacola_itens') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='checkout_uk' AND table_name='uk_sacola_itens' AND column_name='identidade') THEN
    RAISE EXCEPTION 'ABORTADO: checkout_uk.uk_sacola_itens existente com modelo incompatível';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='afiliados' AND column_name='status')
     AND FALSE AND EXISTS (SELECT 1 FROM public.afiliados) THEN
    RAISE EXCEPTION 'ABORTADO: afiliados existentes não possuem status; definir explicitamente o enquadramento dos registros antes de adicionar a coluna';
  END IF;
  FOREACH pair SLICE 1 IN ARRAY required_columns LOOP
    IF to_regclass(pair[1]) IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM information_schema.columns c
      WHERE c.table_schema=split_part(pair[1],'.',1)
        AND c.table_name=split_part(pair[1],'.',2)
        AND c.column_name=pair[2]
    ) THEN
      RAISE EXCEPTION 'ABORTADO: relação existente % não possui a coluna núcleo %', pair[1], pair[2];
    END IF;
  END LOOP;
END $$;

-- Colunas usadas pelo backend atual, adicionadas somente se ausentes.
ALTER TABLE public.afiliados
  ADD COLUMN IF NOT EXISTS status TEXT,
  ADD COLUMN IF NOT EXISTS status_motivo TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS solicitacao_em TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS aprovado_em TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS aprovado_por TEXT,
  ADD COLUMN IF NOT EXISTS aprovacao_ate TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS desativado_em TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS desativado_por TEXT,
  ADD COLUMN IF NOT EXISTS termos_versao TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS termos_aceitos_em TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS patrocinador_origem TEXT NOT NULL DEFAULT 'central',
  ADD COLUMN IF NOT EXISTS patrocinador_registrado_em TIMESTAMPTZ;

ALTER TABLE public.notificacoes_afiliados
  ADD COLUMN IF NOT EXISTS destinatario_usuario TEXT,
  ADD COLUMN IF NOT EXISTS lida_em TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS expira_em TIMESTAMPTZ;

-- Modelo canônico de identidade/sacola/carrinho da variante 010.
CREATE TABLE IF NOT EXISTS public.uk_identidades (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), usuario TEXT NOT NULL UNIQUE,
 criado_em TIMESTAMPTZ NOT NULL DEFAULT now(), senha_trocada_em TIMESTAMPTZ
);
ALTER TABLE public.uk_identidades ADD COLUMN IF NOT EXISTS senha_trocada_em TIMESTAMPTZ;
CREATE TABLE IF NOT EXISTS public.uk_sacolas (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), identidade_id UUID UNIQUE REFERENCES public.uk_identidades(id) ON DELETE CASCADE,
 visitante_id UUID UNIQUE, atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT uk_sacola_um_dono CHECK ((identidade_id IS NOT NULL) <> (visitante_id IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS public.uk_sacola_itens (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), sacola_id UUID NOT NULL REFERENCES public.uk_sacolas(id) ON DELETE CASCADE,
 produto_id TEXT NOT NULL, variacao_id TEXT NOT NULL DEFAULT '', quantidade INTEGER NOT NULL CHECK(quantidade BETWEEN 1 AND 99),
 atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE(sacola_id,produto_id,variacao_id)
);
CREATE INDEX IF NOT EXISTS uk_sacola_itens_sacola ON public.uk_sacola_itens(sacola_id);
CREATE TABLE IF NOT EXISTS public.uk_carrinho_itens (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), identidade_id UUID NOT NULL REFERENCES public.uk_identidades(id) ON DELETE CASCADE,
 produto_id TEXT NOT NULL, variacao_id TEXT NOT NULL DEFAULT '', quantidade INTEGER NOT NULL CHECK(quantidade BETWEEN 1 AND 99),
 criado_em TIMESTAMPTZ NOT NULL DEFAULT now(), atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE(identidade_id,produto_id,variacao_id)
);
CREATE INDEX IF NOT EXISTS uk_carrinho_identidade ON public.uk_carrinho_itens(identidade_id);
CREATE TABLE IF NOT EXISTS public.uk_perfis (
 identidade_id UUID PRIMARY KEY REFERENCES public.uk_identidades(id) ON DELETE CASCADE,
 nome TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', telefone TEXT NOT NULL DEFAULT '', atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.uk_enderecos (
 identidade_id UUID PRIMARY KEY REFERENCES public.uk_identidades(id) ON DELETE CASCADE,
 destinatario TEXT NOT NULL DEFAULT '', cep TEXT NOT NULL DEFAULT '', logradouro TEXT NOT NULL DEFAULT '', numero TEXT NOT NULL DEFAULT '', complemento TEXT NOT NULL DEFAULT '', bairro TEXT NOT NULL DEFAULT '', cidade TEXT NOT NULL DEFAULT '', uf TEXT NOT NULL DEFAULT '', atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.uk_favoritos (
 identidade_id UUID NOT NULL REFERENCES public.uk_identidades(id) ON DELETE CASCADE, produto_id TEXT NOT NULL, criado_em TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY(identidade_id,produto_id)
);
CREATE TABLE IF NOT EXISTS public.uk_notificacoes (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), identidade_id UUID NOT NULL REFERENCES public.uk_identidades(id) ON DELETE CASCADE,
 tipo TEXT NOT NULL DEFAULT 'mensagem', titulo TEXT NOT NULL, corpo TEXT NOT NULL DEFAULT '', destino TEXT NOT NULL DEFAULT '', lida_em TIMESTAMPTZ, criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS uk_notificacoes_identidade ON public.uk_notificacoes(identidade_id,criado_em DESC);
CREATE TABLE IF NOT EXISTS public.uk_ultimo_produto (
 identidade_id UUID PRIMARY KEY REFERENCES public.uk_identidades(id) ON DELETE CASCADE, produto_id TEXT NOT NULL, visto_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.uk_referencias_visitantes (
 visitante_id UUID PRIMARY KEY, indicador_usuario TEXT NOT NULL DEFAULT 'admin', patrocinador_usuario TEXT NOT NULL DEFAULT 'admin', origem TEXT NOT NULL DEFAULT 'central', criado_em TIMESTAMPTZ NOT NULL DEFAULT now(), expira_em TIMESTAMPTZ NOT NULL DEFAULT now()+interval '30 days'
);
CREATE INDEX IF NOT EXISTS uk_referencias_expira ON public.uk_referencias_visitantes(expira_em);
CREATE TABLE IF NOT EXISTS public.uk_referencias_contas (
 identidade_id UUID PRIMARY KEY REFERENCES public.uk_identidades(id) ON DELETE CASCADE, indicador_usuario TEXT NOT NULL DEFAULT 'admin', patrocinador_usuario TEXT NOT NULL DEFAULT 'admin', criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.uk_repasses_comprovados (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), afiliado_id TEXT NOT NULL, afiliado_usuario TEXT NOT NULL, valor NUMERIC(14,2) NOT NULL CHECK(valor>0), comprovante_pix TEXT NOT NULL UNIQUE, comprovante_url TEXT NOT NULL DEFAULT '', confirmado_por TEXT NOT NULL, data_pagamento TIMESTAMPTZ NOT NULL DEFAULT now(), registrado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS uk_repasses_usuario ON public.uk_repasses_comprovados(afiliado_usuario,registrado_em DESC);
CREATE TABLE IF NOT EXISTS public.uk_recuperacoes (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), usuario TEXT NOT NULL, criado_em TIMESTAMPTZ NOT NULL DEFAULT now(), token_hash TEXT, gerado_em TIMESTAMPTZ, expira_em TIMESTAMPTZ, utilizado_em TIMESTAMPTZ,
 CHECK((token_hash IS NULL AND expira_em IS NULL) OR (token_hash IS NOT NULL AND expira_em IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS uk_recuperacoes_usuario ON public.uk_recuperacoes(usuario,criado_em DESC);
CREATE INDEX IF NOT EXISTS uk_recuperacoes_hash ON public.uk_recuperacoes(token_hash) WHERE token_hash IS NOT NULL;

CREATE SCHEMA IF NOT EXISTS checkout_uk;
-- Estruturas necessarias da 009_compras_integradas_uk.sql, sem remover FK.
CREATE TABLE IF NOT EXISTS checkout_uk.carrinhos_guardados (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 perfil TEXT NOT NULL CHECK(perfil IN ('cliente','admin','afiliado')),
 usuario TEXT NOT NULL,
 migrado_legado BOOLEAN NOT NULL DEFAULT FALSE,
 criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
 atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
 UNIQUE(perfil,usuario)
);
CREATE TABLE IF NOT EXISTS checkout_uk.carrinho_itens_guardados (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 carrinho_id UUID NOT NULL REFERENCES checkout_uk.carrinhos_guardados(id) ON DELETE CASCADE,
 produto_id TEXT NOT NULL,
 variacao_id TEXT NOT NULL DEFAULT '',
 quantidade INTEGER NOT NULL DEFAULT 1 CHECK(quantidade BETWEEN 1 AND 99),
 criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
 atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
 UNIQUE(carrinho_id,produto_id,variacao_id)
);
CREATE INDEX IF NOT EXISTS checkout_uk_carrinho_itens_guardados_idx ON checkout_uk.carrinho_itens_guardados(carrinho_id,criado_em);
CREATE TABLE IF NOT EXISTS checkout_uk.compradores_dados (
 perfil TEXT NOT NULL CHECK(perfil IN ('cliente','admin','afiliado')), usuario TEXT NOT NULL, nome TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', telefone TEXT NOT NULL DEFAULT '', atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY(perfil,usuario)
);
CREATE TABLE IF NOT EXISTS checkout_uk.uk_sacola_itens (
 identidade TEXT NOT NULL, produto_id TEXT NOT NULL, variacao_id TEXT NOT NULL DEFAULT '', quantidade INTEGER NOT NULL CHECK(quantidade BETWEEN 1 AND 99), atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY(identidade,produto_id,variacao_id)
);
CREATE INDEX IF NOT EXISTS uk_sacola_itens_atualizado_idx ON checkout_uk.uk_sacola_itens(atualizado_em);
CREATE TABLE IF NOT EXISTS checkout_uk.uk_sacola_migracoes (identidade TEXT NOT NULL, origem TEXT NOT NULL, migrado_em TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY(identidade,origem));
CREATE TABLE IF NOT EXISTS checkout_uk.uk_atribuicoes (identidade TEXT PRIMARY KEY, afiliado_usuario TEXT NOT NULL, origem TEXT NOT NULL DEFAULT 'loja', registrado_em TIMESTAMPTZ NOT NULL DEFAULT now(), expira_em TIMESTAMPTZ NOT NULL);
CREATE TABLE IF NOT EXISTS checkout_uk.uk_pedido_atribuicoes (pedido_id UUID PRIMARY KEY REFERENCES checkout_uk.pedidos(id) ON DELETE CASCADE, afiliado_usuario TEXT NOT NULL, registrado_em TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS checkout_uk.uk_recuperacoes (usuario TEXT PRIMARY KEY, token_hash TEXT NOT NULL, expira_em TIMESTAMPTZ NOT NULL, utilizado_em TIMESTAMPTZ, tentativas INTEGER NOT NULL DEFAULT 0, emitido_em TIMESTAMPTZ NOT NULL DEFAULT now());

-- Backfill somente de dados já existentes no Neon; nenhum dado local é lido.
INSERT INTO public.uk_identidades(usuario) SELECT usuario FROM public.contas WHERE usuario IS NOT NULL ON CONFLICT (usuario) DO NOTHING;
INSERT INTO public.uk_identidades(usuario) SELECT usuario FROM public.afiliados WHERE usuario IS NOT NULL ON CONFLICT (usuario) DO NOTHING;
INSERT INTO public.uk_identidades(usuario) VALUES ('admin') ON CONFLICT (usuario) DO NOTHING;
INSERT INTO public.uk_perfis(identidade_id,nome,email,telefone)
 SELECT i.id,c.nome,c.email,COALESCE(c.telefone,'') FROM public.contas c JOIN public.uk_identidades i ON i.usuario=c.usuario ON CONFLICT (identidade_id) DO NOTHING;
INSERT INTO public.uk_perfis(identidade_id,nome,email,telefone)
 SELECT i.id,a.nome,a.email,COALESCE(a.telefone,'') FROM public.afiliados a JOIN public.uk_identidades i ON i.usuario=a.usuario ON CONFLICT (identidade_id) DO NOTHING;

-- Participações e alocações do motor financeiro real.
CREATE TABLE IF NOT EXISTS public.uti_like_migrations (id TEXT PRIMARY KEY, checksum TEXT NOT NULL, ambiente TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('aplicada','verificada_existente')), executada_em TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS public.afiliado_participacoes (
 id TEXT PRIMARY KEY, afiliado_id TEXT NOT NULL, cpf_normalizado TEXT NOT NULL, usuario TEXT NOT NULL, patrocinador_id TEXT NOT NULL DEFAULT 'admin', status TEXT NOT NULL DEFAULT 'EM_ANALISE' CHECK(status IN ('EM_ANALISE','ATIVO','SUSPENSO','DESATIVADO','EXCLUIDO','ENCERRADO')), motivo_status TEXT NOT NULL DEFAULT '', iniciado_em TIMESTAMPTZ NOT NULL DEFAULT now(), encerrado_em TIMESTAMPTZ, elegivel_a_partir_de TIMESTAMPTZ, criado_por TEXT NOT NULL DEFAULT 'sistema', UNIQUE(afiliado_id,id)
);
CREATE INDEX IF NOT EXISTS afiliado_participacoes_cpf_idx ON public.afiliado_participacoes(cpf_normalizado);
CREATE INDEX IF NOT EXISTS afiliado_participacoes_status_idx ON public.afiliado_participacoes(status);
CREATE UNIQUE INDEX IF NOT EXISTS afiliado_participacao_ativa_cpf_idx ON public.afiliado_participacoes(cpf_normalizado) WHERE status IN ('EM_ANALISE','ATIVO','SUSPENSO','DESATIVADO');
INSERT INTO public.afiliado_participacoes(id,afiliado_id,cpf_normalizado,usuario,patrocinador_id,status,motivo_status,iniciado_em,elegivel_a_partir_de,criado_por)
 SELECT a.id,a.id,regexp_replace(COALESCE(a.cpf,''),'\D','','g'),a.usuario,a.patrocinador_id,CASE WHEN upper(a.status) IN ('ATIVO','APROVADO') THEN 'ATIVO' WHEN upper(a.status) IN ('PENDENTE','EM_ANALISE') THEN 'EM_ANALISE' WHEN upper(a.status)='SUSPENSO' THEN 'SUSPENSO' WHEN upper(a.status)='EXCLUIDO' THEN 'EXCLUIDO' WHEN upper(a.status)='ENCERRADO' THEN 'ENCERRADO' ELSE 'DESATIVADO' END,COALESCE(a.status_motivo,''),COALESCE(a.criado_em,now()),CASE WHEN upper(a.status) IN ('ATIVO','APROVADO') THEN COALESCE(a.aprovado_em,a.criado_em,now()) ELSE NULL END,'package-20261201' FROM public.afiliados a WHERE NULLIF(trim(a.status),'') IS NOT NULL ON CONFLICT (id) DO NOTHING;
CREATE TABLE IF NOT EXISTS public.afiliado_alocacoes_comissao (
 id BIGSERIAL PRIMARY KEY, pedido_id TEXT NOT NULL, posicao SMALLINT NOT NULL CHECK(posicao BETWEEN 1 AND 3), afiliado_original_id TEXT, afiliado_original_usuario TEXT, beneficiario_tipo TEXT NOT NULL CHECK(beneficiario_tipo IN ('afiliado','central')), beneficiario_id TEXT, beneficiario_usuario TEXT, valor NUMERIC(14,2) NOT NULL CHECK(valor>=0), regra_versao TEXT NOT NULL DEFAULT 'afiliados-v1', status_evento TEXT NOT NULL DEFAULT 'ATIVO', motivo_substituicao TEXT NOT NULL DEFAULT '', criado_em TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE(pedido_id,posicao)
);
CREATE INDEX IF NOT EXISTS afiliado_alocacoes_pedido_idx ON public.afiliado_alocacoes_comissao(pedido_id);
CREATE INDEX IF NOT EXISTS afiliado_alocacoes_beneficiario_idx ON public.afiliado_alocacoes_comissao(beneficiario_usuario,criado_em DESC);
ALTER TABLE public.afiliado_alocacoes_comissao ADD COLUMN IF NOT EXISTS tipo_comissao TEXT NOT NULL DEFAULT 'normal';
ALTER TABLE public.afiliado_alocacoes_comissao ADD COLUMN IF NOT EXISTS percentual_aplicado NUMERIC(7,2);
ALTER TABLE public.afiliado_alocacoes_comissao ADD COLUMN IF NOT EXISTS campanha_extra_id UUID;

-- Precificação, Comissão Extra e motor financeiro legítimo.
CREATE TABLE IF NOT EXISTS public.precificacao_auditoria (id BIGSERIAL PRIMARY KEY, administrador_usuario TEXT NOT NULL, valor_anterior JSONB NOT NULL DEFAULT '{}'::jsonb, valor_novo JSONB NOT NULL DEFAULT '{}'::jsonb, criado_em TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS public.afiliado_comissao_extra_campanhas (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), identificador TEXT NOT NULL UNIQUE, inicio_em TIMESTAMPTZ NOT NULL, termino_em TIMESTAMPTZ NOT NULL, status TEXT NOT NULL DEFAULT 'DESATIVADA' CHECK(status IN ('ATIVA','DESATIVADA')), percentual_extra NUMERIC(7,2) NOT NULL CHECK(percentual_extra BETWEEN 0 AND 100), criado_em TIMESTAMPTZ NOT NULL DEFAULT now(), atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(), criado_por TEXT NOT NULL, atualizado_por TEXT NOT NULL, CHECK(termino_em>inicio_em));
CREATE INDEX IF NOT EXISTS afiliado_comissao_extra_vigencia_idx ON public.afiliado_comissao_extra_campanhas(status,inicio_em,termino_em);
CREATE TABLE IF NOT EXISTS public.afiliado_politicas_financeiras (id BIGSERIAL PRIMARY KEY, versao TEXT NOT NULL UNIQUE, meta_a NUMERIC(14,2) NOT NULL CHECK(meta_a>=0), meta_b NUMERIC(14,2) NOT NULL CHECK(meta_b>=meta_a), minimo_pagamento NUMERIC(14,2) NOT NULL CHECK(minimo_pagamento>=0), inicio_vigencia DATE NOT NULL, fim_vigencia DATE, calendario TEXT NOT NULL DEFAULT '22-21', prazo_protecao_dias INTEGER NOT NULL DEFAULT 7 CHECK(prazo_protecao_dias>=0), prazo_pagamento_dias_uteis INTEGER NOT NULL DEFAULT 5, criado_por TEXT NOT NULL, criado_em TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE UNIQUE INDEX IF NOT EXISTS afiliado_politica_vigente_idx ON public.afiliado_politicas_financeiras(inicio_vigencia) WHERE fim_vigencia IS NULL;
CREATE TABLE IF NOT EXISTS public.afiliado_eventos_entrega (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), pedido_id TEXT NOT NULL, item_id TEXT, entregue_em TIMESTAMPTZ NOT NULL, origem TEXT NOT NULL, identificador_externo TEXT, justificativa TEXT NOT NULL DEFAULT '', criado_por TEXT NOT NULL, criado_em TIMESTAMPTZ NOT NULL DEFAULT now(), corrigido_em TIMESTAMPTZ, corrigido_por TEXT, UNIQUE(pedido_id,item_id,origem,identificador_externo));
CREATE TABLE IF NOT EXISTS public.afiliado_comissao_ledger (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), pedido_id TEXT NOT NULL, item_id TEXT, afiliado_usuario TEXT NOT NULL, tipo TEXT NOT NULL CHECK(tipo IN ('DIRETA','INDIRETA_1','INDIRETA_2','EXTRA')), nivel SMALLINT NOT NULL DEFAULT 0, valor NUMERIC(14,2) NOT NULL CHECK(valor>=0), estado TEXT NOT NULL DEFAULT 'AGUARDANDO_PAGAMENTO', origem_venda TEXT NOT NULL DEFAULT 'pedido', regra_versao TEXT NOT NULL, ciclo_chave TEXT, habilitada_em TIMESTAMPTZ, entregue_em TIMESTAMPTZ, criada_em TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE(pedido_id,item_id,afiliado_usuario,tipo));
CREATE INDEX IF NOT EXISTS afiliado_ledger_usuario_estado_idx ON public.afiliado_comissao_ledger(afiliado_usuario,estado,criada_em DESC);
CREATE TABLE IF NOT EXISTS public.afiliado_comissao_transicoes (id BIGSERIAL PRIMARY KEY, ledger_id UUID NOT NULL REFERENCES public.afiliado_comissao_ledger(id), de_estado TEXT, para_estado TEXT NOT NULL, motivo TEXT NOT NULL, evidencia JSONB NOT NULL DEFAULT '{}'::jsonb, criado_por TEXT NOT NULL, criado_em TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS public.afiliado_ciclos_financeiros (chave TEXT PRIMARY KEY, inicio DATE NOT NULL, fim DATE NOT NULL, pagamento_previsto DATE, estado TEXT NOT NULL DEFAULT 'ABERTO' CHECK(estado IN ('ABERTO','FECHADO','CANCELADO')), politica_versao TEXT NOT NULL, fechado_por TEXT, fechado_em TIMESTAMPTZ, UNIQUE(inicio,fim));
CREATE TABLE IF NOT EXISTS public.afiliado_ciclo_resultados (id BIGSERIAL PRIMARY KEY, ciclo_chave TEXT NOT NULL REFERENCES public.afiliado_ciclos_financeiros(chave), afiliado_usuario TEXT NOT NULL, diretas_qualificadas NUMERIC(14,2) NOT NULL DEFAULT 0, indiretas_validas NUMERIC(14,2) NOT NULL DEFAULT 0, meta_a_atendida BOOLEAN NOT NULL DEFAULT false, meta_b_atendida BOOLEAN NOT NULL DEFAULT false, habilitado NUMERIC(14,2) NOT NULL DEFAULT 0, acumulado NUMERIC(14,2) NOT NULL DEFAULT 0, bloqueado NUMERIC(14,2) NOT NULL DEFAULT 0, regra_versao TEXT NOT NULL, UNIQUE(ciclo_chave,afiliado_usuario));
CREATE TABLE IF NOT EXISTS public.afiliado_lotes_pagamento (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), ciclo_chave TEXT, estado TEXT NOT NULL DEFAULT 'ABERTO' CHECK(estado IN ('ABERTO','EM_PROCESSAMENTO','CONCLUIDO','CANCELADO')), criado_por TEXT NOT NULL, criado_em TIMESTAMPTZ NOT NULL DEFAULT now(), concluido_em TIMESTAMPTZ);
CREATE TABLE IF NOT EXISTS public.afiliado_pagamentos_pix (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), lote_id UUID REFERENCES public.afiliado_lotes_pagamento(id), afiliado_usuario TEXT NOT NULL, ciclo_chave TEXT, valor NUMERIC(14,2) NOT NULL CHECK(valor>0), chave_pix_snapshot TEXT NOT NULL DEFAULT '', estado TEXT NOT NULL DEFAULT 'PENDENTE' CHECK(estado IN ('PENDENTE','EM_PAGAMENTO','CONFIRMADO','FALHOU','CANCELADO')), referencia_bancaria TEXT, confirmado_por TEXT, confirmado_em TIMESTAMPTZ, motivo_falha TEXT, idempotencia TEXT NOT NULL UNIQUE, criado_em TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS public.afiliado_pagamento_lancamentos (pagamento_id UUID NOT NULL REFERENCES public.afiliado_pagamentos_pix(id), ledger_id UUID NOT NULL REFERENCES public.afiliado_comissao_ledger(id), valor NUMERIC(14,2) NOT NULL CHECK(valor>0), PRIMARY KEY(pagamento_id,ledger_id), UNIQUE(ledger_id));
CREATE INDEX IF NOT EXISTS afiliado_pagamentos_ciclo_estado_usuario_idx ON public.afiliado_pagamentos_pix(ciclo_chave,estado,afiliado_usuario);
CREATE INDEX IF NOT EXISTS afiliado_pagamento_lancamentos_ledger_idx ON public.afiliado_pagamento_lancamentos(ledger_id);
CREATE TABLE IF NOT EXISTS public.afiliado_financeiro_auditoria (id BIGSERIAL PRIMARY KEY, entidade TEXT NOT NULL, entidade_id TEXT NOT NULL, acao TEXT NOT NULL, antes JSONB NOT NULL DEFAULT '{}'::jsonb, depois JSONB NOT NULL DEFAULT '{}'::jsonb, responsavel TEXT NOT NULL, criado_em TIMESTAMPTZ NOT NULL DEFAULT now());

CREATE TABLE IF NOT EXISTS public.afiliado_auditoria (id BIGSERIAL PRIMARY KEY, afiliado_id TEXT NOT NULL, administrador_usuario TEXT NOT NULL, acao TEXT NOT NULL, status_anterior TEXT, status_novo TEXT, motivo TEXT NOT NULL DEFAULT '', criado_em TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS public.afiliado_termos_aceites (id BIGSERIAL PRIMARY KEY, afiliado_id TEXT NOT NULL, usuario TEXT NOT NULL, versao TEXT NOT NULL, aceito_em TIMESTAMPTZ NOT NULL DEFAULT now(), evidencia TEXT NOT NULL DEFAULT '');
CREATE UNIQUE INDEX IF NOT EXISTS afiliado_termos_aceite_unico_idx ON public.afiliado_termos_aceites(afiliado_id,versao);
CREATE TABLE IF NOT EXISTS public.afiliado_comissoes_controle (id BIGSERIAL PRIMARY KEY, pedido_id TEXT NOT NULL, afiliado_usuario TEXT NOT NULL, geracao TEXT NOT NULL CHECK(geracao IN ('direta','patrocinador','avo')), valor NUMERIC(14,2) NOT NULL CHECK(valor>=0), situacao TEXT NOT NULL DEFAULT 'pendente' CHECK(situacao IN ('pendente','analise','aprovada','rejeitada','estornada','paga')), motivos JSONB NOT NULL DEFAULT '[]'::jsonb, decidido_por TEXT, decidido_em TIMESTAMPTZ, criado_em TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE(pedido_id,afiliado_usuario,geracao));
CREATE INDEX IF NOT EXISTS afiliado_comissoes_controle_situacao_idx ON public.afiliado_comissoes_controle(situacao,criado_em DESC);
CREATE TABLE IF NOT EXISTS public.afiliado_risco_pedido (id BIGSERIAL PRIMARY KEY, pedido_id TEXT NOT NULL UNIQUE, motivos JSONB NOT NULL DEFAULT '[]'::jsonb, situacao TEXT NOT NULL DEFAULT 'analise' CHECK(situacao IN ('analise','aprovado','rejeitado')), decidido_por TEXT, decidido_em TIMESTAMPTZ, criado_em TIMESTAMPTZ NOT NULL DEFAULT now());

CREATE TABLE IF NOT EXISTS public.afiliado_regulamentos (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), numero_versao TEXT NOT NULL UNIQUE, titulo TEXT NOT NULL, conteudo TEXT NOT NULL DEFAULT '', conteudo_sha256 CHAR(64) NOT NULL DEFAULT '', criado_em TIMESTAMPTZ NOT NULL DEFAULT now(), publicado_em TIMESTAMPTZ, inicio_vigencia TIMESTAMPTZ, status TEXT NOT NULL DEFAULT 'rascunho' CHECK(status IN ('rascunho','publicada','revogada','substituida')), aceite_obrigatorio BOOLEAN NOT NULL DEFAULT false, criado_por TEXT NOT NULL, publicado_por TEXT, CONSTRAINT afiliado_regulamento_publicado_consistente CHECK(status='rascunho' OR (publicado_em IS NOT NULL AND conteudo_sha256<>'')));
CREATE UNIQUE INDEX IF NOT EXISTS afiliado_regulamento_vigente_idx ON public.afiliado_regulamentos(inicio_vigencia DESC) WHERE status='publicada' AND aceite_obrigatorio=true;
CREATE TABLE IF NOT EXISTS public.afiliado_regulamento_aceites (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), afiliado_id TEXT NOT NULL, regulamento_id UUID NOT NULL REFERENCES public.afiliado_regulamentos(id), numero_versao TEXT NOT NULL, conteudo_sha256 CHAR(64) NOT NULL, aceito_em TIMESTAMPTZ NOT NULL DEFAULT now(), mecanismo TEXT NOT NULL DEFAULT 'checkbox_declaracao_explicita', ip INET, user_agent TEXT NOT NULL DEFAULT '', checkbox_selecionado BOOLEAN NOT NULL DEFAULT false CHECK(checkbox_selecionado=true), situacao TEXT NOT NULL DEFAULT 'aceito' CHECK(situacao IN ('aceito','revogado')), UNIQUE(afiliado_id,regulamento_id));
CREATE TABLE IF NOT EXISTS public.afiliado_regulamento_auditoria (id BIGSERIAL PRIMARY KEY, regulamento_id UUID REFERENCES public.afiliado_regulamentos(id), afiliado_id TEXT, administrador_usuario TEXT, acao TEXT NOT NULL, detalhes JSONB NOT NULL DEFAULT '{}'::jsonb, criado_em TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS public.afiliado_notificacao_leituras (notificacao_id INTEGER NOT NULL REFERENCES public.notificacoes_afiliados(id) ON DELETE CASCADE, afiliado_id TEXT NOT NULL REFERENCES public.afiliados(id) ON DELETE CASCADE, reconhecido_em TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY(notificacao_id,afiliado_id));
CREATE INDEX IF NOT EXISTS afiliado_notificacao_leituras_afiliado_idx ON public.afiliado_notificacao_leituras(afiliado_id,reconhecido_em DESC);
CREATE INDEX IF NOT EXISTS notificacoes_afiliados_ativas_expiracao_idx ON public.notificacoes_afiliados(ativa,expira_em,data_criacao DESC);
CREATE INDEX IF NOT EXISTS notificacoes_afiliados_destinatario_idx ON public.notificacoes_afiliados(destinatario_usuario,data_criacao DESC);
ALTER TABLE public.vitrine_notificacoes ADD COLUMN IF NOT EXISTS evento_chave TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS vitrine_notificacao_evento_unico_idx ON public.vitrine_notificacoes(cliente_id,evento_chave) WHERE evento_chave IS NOT NULL;

-- Registro técnico do pacote; não representa pedido, pagamento, comissão ou catálogo.
-- CONTENT-SHA256-CANONICAL: c031851c57701402fcf8688be5c7872b7bab6f2860276ad99820cba24371dc22
-- Canonicalizacao: substituir este literal e o checksum do marcador por
-- <CONTENT_SHA256> e calcular SHA-256 dos bytes UTF-8 deste arquivo.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.uti_like_migrations WHERE id='package-20261201' AND checksum <> 'c031851c57701402fcf8688be5c7872b7bab6f2860276ad99820cba24371dc22') THEN
    RAISE EXCEPTION 'ABORTADO: package-20261201 ja foi registrado com checksum diferente';
  END IF;
END $$;
INSERT INTO public.uti_like_migrations(id,checksum,ambiente,status)
VALUES ('package-20261201','c031851c57701402fcf8688be5c7872b7bab6f2860276ad99820cba24371dc22','neon-commercial','aplicada')
ON CONFLICT (id) DO NOTHING;

COMMIT;

-- Verificações pós-execução. Executar e guardar o resultado junto do registro
-- da execução; estas consultas não inserem nem alteram dados.
SELECT current_database() AS banco,
       to_regclass('public.uti_like_migrations') AS controle_migrations,
       to_regclass('public.afiliado_comissao_ledger') AS ledger,
       to_regclass('public.afiliado_pagamentos_pix') AS pagamentos,
       to_regclass('public.uk_identidades') AS identidades,
       to_regclass('checkout_uk.uk_sacola_itens') AS sacola_checkout;
SELECT 'cj_produtos' AS tabela, count(*)::bigint AS registros FROM public.cj_produtos
UNION ALL SELECT 'contas', count(*) FROM public.contas
UNION ALL SELECT 'afiliados', count(*) FROM public.afiliados
UNION ALL SELECT 'pedidos', count(*) FROM public.pedidos;
SELECT id, checksum, ambiente, status, executada_em
FROM public.uti_like_migrations
WHERE id='package-20261201';
SELECT 'participacoes_cpf' AS verificacao, count(*)::bigint AS registros,
       count(DISTINCT cpf_normalizado)::bigint AS cpfs_distintos,
       count(*) FILTER (WHERE cpf_normalizado='')::bigint AS cpfs_vazios
FROM public.afiliado_participacoes;
SELECT 'carrinho_guardado' AS verificacao,
       to_regclass('checkout_uk.carrinhos_guardados') AS carrinhos_guardados,
       to_regclass('checkout_uk.carrinho_itens_guardados') AS carrinho_itens_guardados;
