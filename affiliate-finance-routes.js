'use strict';
const { Router } = require('express');
const { assertTransition, cycleForDate, evaluateGoals, fifthBusinessDay, money } = require('./affiliate-finance');

module.exports = function affiliateFinanceRoutes({ pool, auth, soAdmin, requireAffiliateRegulation = (req, res, next) => next() }) {
  const router = Router();
  const wrap = fn => (req, res, next) => Promise.resolve().then(() => fn(req, res, next)).catch(next);
  const text = (v, max = 180) => String(v ?? '').trim().slice(0, max);
  const actor = req => text(req.user?.usuario || 'sistema', 100);
  const status = (value, fallback = 'AGUARDANDO_PAGAMENTO') => text(value || fallback, 40).toUpperCase();
  const eligibleStates = "('HABILITADA','ACUMULADA')";
  async function transaction(fn) {
    const client = await pool.connect();
    try { await client.query('BEGIN'); const result = await fn(client); await client.query('COMMIT'); return result; }
    catch (error) { await client.query('ROLLBACK').catch(() => {}); throw error; }
    finally { client.release(); }
  }
  async function cycleAndPolicy(client, chave) {
    const cycle = (await client.query('SELECT * FROM public.afiliado_ciclos_financeiros WHERE chave=$1 FOR SHARE', [chave])).rows[0];
    if (!cycle) throw Object.assign(new Error('Ciclo não encontrado.'), { status: 404 });
    const policy = (await client.query('SELECT * FROM public.afiliado_politicas_financeiras WHERE versao=$1', [cycle.politica_versao])).rows[0];
    if (!policy) throw Object.assign(new Error('Política financeira do ciclo não encontrada.'), { status: 409 });
    return { cycle, policy };
  }

  router.get('/me', auth, wrap(async (req, res) => {
    const user = actor(req), period = text(req.query.periodo, 30);
    const params = [user]; const where = period ? ' AND l.ciclo_chave=$2' : '';
    if (period) params.push(period);
    const [summary, conversions, payments] = await Promise.all([
      pool.query(`SELECT COALESCE(sum(CASE WHEN l.tipo='DIRETA' AND l.estado IN ('HABILITADA','ACUMULADA') THEN l.valor ELSE 0 END),0) AS diretas_habilitadas, COALESCE(sum(CASE WHEN l.tipo LIKE 'INDIRETA%' AND l.estado='ACUMULADA' THEN l.valor ELSE 0 END),0) AS indiretas_acumuladas, COALESCE(sum(CASE WHEN l.estado='PAGA' THEN l.valor ELSE 0 END),0) AS pagas, COALESCE(sum(CASE WHEN l.estado='BLOQUEADA_ANALISE' THEN l.valor ELSE 0 END),0) AS bloqueadas FROM public.afiliado_comissao_ledger l WHERE l.afiliado_usuario=$1${where}`, params),
      pool.query(`SELECT l.id,l.pedido_id,l.item_id,l.tipo,l.nivel,l.valor,l.estado,l.criada_em,l.entregue_em,l.habilitada_em,l.ciclo_chave FROM public.afiliado_comissao_ledger l WHERE l.afiliado_usuario=$1${where} ORDER BY l.criada_em DESC LIMIT 200`, params),
      pool.query('SELECT id,ciclo_chave,valor,estado,referencia_bancaria,confirmado_em,criado_em FROM public.afiliado_pagamentos_pix WHERE afiliado_usuario=$1 ORDER BY criado_em DESC LIMIT 100', [user])
    ]);
    res.set('Cache-Control', 'no-store').json({ usuario: user, resumo: summary.rows[0], conversoes: conversions.rows, pagamentos: payments.rows });
  }));

  router.get('/desempenho', auth, requireAffiliateRegulation, wrap(async (req, res) => {
    if (!['afiliado', 'admin'].includes(req.user?.perfil)) return res.status(403).json({ erro: 'Meu Desempenho exige uma identidade de afiliado autenticada.' });
    const user = req.user.perfil === 'admin' ? 'admin' : actor(req);
    let cycleKey = text(req.query.periodo, 60);
    let cycle = cycleKey ? (await pool.query('SELECT * FROM public.afiliado_ciclos_financeiros WHERE chave=$1', [cycleKey])).rows[0] : null;
    if (!cycle) {
      const atual = cycleForDate(new Date());
      cycleKey = atual.chave;
      cycle = (await pool.query('SELECT * FROM public.afiliado_ciclos_financeiros WHERE chave=$1', [cycleKey])).rows[0];
      if (!cycle) cycle = { chave: cycleKey, inicio: atual.inicio, fim: atual.fim, estado: 'ABERTO', politica_versao: null };
    }
    const policy = cycle.politica_versao ? (await pool.query('SELECT * FROM public.afiliado_politicas_financeiras WHERE versao=$1', [cycle.politica_versao])).rows[0] : (await pool.query('SELECT * FROM public.afiliado_politicas_financeiras WHERE inicio_vigencia<=CURRENT_DATE AND (fim_vigencia IS NULL OR fim_vigencia>=CURRENT_DATE) ORDER BY inicio_vigencia DESC LIMIT 1')).rows[0];
    const metaA = money(policy?.meta_a ?? 10), metaB = money(policy?.meta_b ?? 50), minimo = money(policy?.minimo_pagamento ?? 10);

    const ledger = (await pool.query(`SELECT
      count(DISTINCT l.pedido_id) FILTER (WHERE l.tipo='DIRETA' AND l.estado<>'CANCELADA')::int AS vendas_diretas,
      COALESCE(sum(l.valor) FILTER (WHERE l.tipo='DIRETA' AND l.estado IN ('HABILITADA','ACUMULADA')),0) AS direta_apurada,
      COALESCE(sum(l.valor) FILTER (WHERE l.tipo='DIRETA' AND l.estado IN ('AGUARDANDO_PAGAMENTO','EM_PROCESSAMENTO','ENTREGA_CONFIRMADA','BLOQUEADA_ANALISE')),0) AS direta_pendente,
      COALESCE(sum(l.valor) FILTER (WHERE l.tipo='DIRETA' AND l.estado='CANCELADA'),0) AS direta_cancelada,
      COALESCE(sum(l.valor) FILTER (WHERE l.tipo LIKE 'INDIRETA%' AND l.estado IN ('HABILITADA','ACUMULADA')),0) AS rede_apurada,
      COALESCE(sum(l.valor) FILTER (WHERE l.tipo LIKE 'INDIRETA%' AND l.estado='ACUMULADA'),0) AS rede_acumulada,
      COALESCE(sum(l.valor) FILTER (WHERE l.tipo LIKE 'INDIRETA%' AND l.estado IN ('AGUARDANDO_PAGAMENTO','EM_PROCESSAMENTO','ENTREGA_CONFIRMADA','BLOQUEADA_ANALISE')),0) AS rede_pendente,
      COALESCE(sum(l.valor) FILTER (WHERE l.tipo LIKE 'INDIRETA%' AND l.estado='CANCELADA'),0) AS rede_cancelada
      FROM public.afiliado_comissao_ledger l WHERE l.afiliado_usuario=$1 AND l.ciclo_chave=$2`, [user, cycleKey])).rows[0];
    const hasLedger = Number(await pool.query('SELECT count(*)::int AS total FROM public.afiliado_comissao_ledger WHERE afiliado_usuario=$1 AND ciclo_chave=$2', [user, cycleKey]).then(r => r.rows[0].total));

    let result = {
      vendasDiretas: Number(ledger.vendas_diretas || 0),
      comissoesDiretasApuradas: money(ledger.direta_apurada),
      comissoesDiretasPendentes: money(ledger.direta_pendente),
      comissoesDiretasCanceladas: money(ledger.direta_cancelada),
      comissoesRedeApuradas: money(ledger.rede_apurada),
      comissoesRedeAcumuladas: money(ledger.rede_acumulada),
      comissoesRedePendentes: money(ledger.rede_pendente),
      comissoesRedeCanceladas: money(ledger.rede_cancelada)
    };

    if (!hasLedger) {
      const legacy = (await pool.query(`SELECT
        count(*) FILTER (WHERE status='pago')::int AS vendas_diretas,
        COALESCE(sum(comissao) FILTER (WHERE status='pago' AND status_comissao_direta='PAGO'),0) AS direta_apurada,
        COALESCE(sum(comissao) FILTER (WHERE status='pago' AND status_comissao_direta='PENDENTE'),0) AS direta_pendente,
        COALESCE(sum(comissao) FILTER (WHERE status='cancelado' OR status_comissao_direta='CANCELADA'),0) AS direta_cancelada,
        COALESCE(sum(comissao_patrocinador) FILTER (WHERE status='pago' AND patrocinador_usuario=$1 AND status_comissao_patrocinador='PAGO'),0) AS rede1_apurada,
        COALESCE(sum(comissao_patrocinador) FILTER (WHERE status='pago' AND patrocinador_usuario=$1 AND status_comissao_patrocinador='PENDENTE'),0) AS rede1_pendente,
        COALESCE(sum(comissao_avo) FILTER (WHERE status='pago' AND avo_usuario=$1 AND status_comissao_avo='PAGO'),0) AS rede2_apurada,
        COALESCE(sum(comissao_avo) FILTER (WHERE status='pago' AND avo_usuario=$1 AND status_comissao_avo='PENDENTE'),0) AS rede2_pendente
        FROM public.pedidos WHERE COALESCE(pago_em,criado_em)>= $2::date AND COALESCE(pago_em,criado_em) < ($3::date + INTERVAL '1 day')
        AND (afiliado_usuario=$1 OR patrocinador_usuario=$1 OR avo_usuario=$1)`, [user, cycle.inicio, cycle.fim])).rows[0];
      result = {
        vendasDiretas: Number(legacy.vendas_diretas || 0),
        comissoesDiretasApuradas: money(legacy.direta_apurada),
        comissoesDiretasPendentes: money(legacy.direta_pendente),
        comissoesDiretasCanceladas: money(legacy.direta_cancelada),
        comissoesRedeApuradas: money(Number(legacy.rede1_apurada || 0) + Number(legacy.rede2_apurada || 0)),
        comissoesRedeAcumuladas: 0,
        comissoesRedePendentes: money(Number(legacy.rede1_pendente || 0) + Number(legacy.rede2_pendente || 0)),
        comissoesRedeCanceladas: 0
      };
    }

    const diretaMetaApta = money(result.comissoesDiretasApuradas);
    const diretaApta = diretaMetaApta >= metaA && diretaMetaApta >= minimo ? diretaMetaApta : 0;
    const diretaBloqueada = diretaMetaApta > diretaApta ? diretaMetaApta - diretaApta : 0;
    const redeMetaApta = money(result.comissoesRedeApuradas);
    const redeApta = diretaMetaApta >= metaB ? redeMetaApta : 0;
    const redeBloqueada = redeMetaApta > redeApta ? redeMetaApta - redeApta : 0;
    res.set('Cache-Control', 'no-store').json({
      usuario: user,
      ciclo: { chave: cycleKey, inicio: cycle.inicio, fim: cycle.fim, estado: cycle.estado },
      metas: { metaA, metaB, minimoPagamento: minimo },
      vendasDiretas: result.vendasDiretas,
      comissoesApuradas: { direta: money(result.comissoesDiretasApuradas), bloqueadaMeta: money(diretaBloqueada) },
      comissoesRede: { valor: money(redeApta), acumuladaMetaB: money(redeBloqueada), apurada: money(redeMetaApta) },
      pendentes: { direta: money(result.comissoesDiretasPendentes), rede: money(result.comissoesRedePendentes) },
      canceladas: { direta: money(result.comissoesDiretasCanceladas), rede: money(result.comissoesRedeCanceladas) },
      totalAReceber: money(diretaApta + redeApta),
      diretamenteApto: money(diretaApta)
    });
  }));

  router.get('/diretas', auth, requireAffiliateRegulation, wrap(async (req, res) => {
    if (!['afiliado', 'admin'].includes(req.user?.perfil)) return res.status(403).json({ erro: 'O detalhamento exige uma identidade de afiliado autenticada.' });
    const user = req.user.perfil === 'admin' ? 'admin' : actor(req);
    const situacao = text(req.query.situacao, 30).toLowerCase() || 'concluidas';
    const page = Math.max(1, Number(req.query.page || 1) || 1), limit = 25, q = text(req.query.q, 100);
    let cycleKey = text(req.query.periodo, 60);
    let cycle = cycleKey ? (await pool.query('SELECT * FROM public.afiliado_ciclos_financeiros WHERE chave=$1', [cycleKey])).rows[0] : (await pool.query('SELECT * FROM public.afiliado_ciclos_financeiros ORDER BY inicio DESC LIMIT 1')).rows[0];
    if (!cycle) cycle = cycleForDate(new Date());
    cycleKey = cycle.chave;
    const states = situacao === 'pendentes'
      ? "('AGUARDANDO_PAGAMENTO','EM_PROCESSAMENTO','ENTREGA_CONFIRMADA','BLOQUEADA_ANALISE')"
      : situacao === 'canceladas' ? "('CANCELADA')" : "('HABILITADA','ACUMULADA')";
    const whereExtra = q ? ` AND (lower(l.pedido_id) LIKE lower($3) OR lower(COALESCE(pi.titulo_snapshot,p.produto_nome,'')) LIKE lower($3))` : '';
    const hasItems = Boolean((await pool.query("SELECT to_regclass('checkout_uk.pedido_itens') AS rel")).rows[0].rel);
    const itemJoin = hasItems ? `LEFT JOIN LATERAL (SELECT pi.titulo_snapshot,pi.imagem_snapshot,pi.quantidade,pi.produto_id,
      SUM(pi.quantidade) OVER ()::int AS quantidade_total
      FROM checkout_uk.pedido_itens pi
      WHERE pi.pedido_id::text=l.pedido_id
      ORDER BY CASE WHEN l.item_id IS NOT NULL AND pi.id::text=l.item_id THEN 0 ELSE 1 END,pi.id
      LIMIT 1) pi ON true` : `LEFT JOIN LATERAL (SELECT ''::text titulo_snapshot,''::text imagem_snapshot,1::int quantidade,''::text produto_id,1::int quantidade_total) pi ON true`;
    const params = [user, cycleKey, `%${q}%`, limit, (page - 1) * limit];
    const rows = await pool.query(`SELECT l.id,l.pedido_id,l.item_id,l.tipo,l.valor,l.estado,l.criada_em,l.entregue_em,l.habilitada_em,
      COALESCE(pi.titulo_snapshot,p.produto_nome,'') AS produto_nome,
      COALESCE(pi.imagem_snapshot,'') AS imagem,
      COALESCE(pi.quantidade,1) AS quantidade,
      COALESCE(pi.quantidade_total,1) AS quantidade_total,
      COALESCE(pi.produto_id,'') AS produto_id
      FROM public.afiliado_comissao_ledger l
      LEFT JOIN public.pedidos p ON p.id=l.pedido_id
      ${itemJoin}
      WHERE l.afiliado_usuario=$1 AND l.ciclo_chave=$2 AND l.tipo='DIRETA' AND l.estado IN ${states}${whereExtra}
      ORDER BY l.criada_em DESC,l.id DESC LIMIT $4 OFFSET $5`, params);
    const count = await pool.query(`SELECT count(*) ${q ? '' : ''} FROM public.afiliado_comissao_ledger l LEFT JOIN public.pedidos p ON p.id=l.pedido_id ${hasItems ? 'LEFT JOIN LATERAL (SELECT pi.titulo_snapshot FROM checkout_uk.pedido_itens pi WHERE pi.pedido_id::text=l.pedido_id ORDER BY pi.id LIMIT 1) pi ON true' : 'LEFT JOIN LATERAL (SELECT \'\'::text titulo_snapshot) pi ON true'} WHERE l.afiliado_usuario=$1 AND l.ciclo_chave=$2 AND l.tipo='DIRETA' AND l.estado IN ${states}${whereExtra}`, q ? params.slice(0, 3) : params.slice(0, 2));

    let registros = rows.rows;
    let total = Number(count.rows[0].count);
    if (!total) {
      const legacyState = situacao === 'pendentes' ? "status_comissao_direta='PENDENTE'" : situacao === 'canceladas' ? "(status='cancelado' OR status_comissao_direta='CANCELADA')" : "status_comissao_direta='PAGO'";
      const searchWhere = q ? ` AND (lower(id) LIKE lower($6) OR lower(COALESCE(produto_nome,'')) LIKE lower($6))` : '';
      const legacyParams = q ? [user, cycle.inicio, cycle.fim, limit, (page - 1) * limit, `%${q}%`] : [user, cycle.inicio, cycle.fim, limit, (page - 1) * limit];
      const legacy = await pool.query(`SELECT id AS pedido_id,id AS produto_id,COALESCE(produto_nome,'') AS produto_nome,''::text AS imagem,1 AS quantidade,comissao AS valor,
        CASE WHEN ${legacyState} THEN status_comissao_direta ELSE 'PAGO' END AS estado,COALESCE(pago_em,criado_em) AS criada_em
        FROM public.pedidos WHERE afiliado_usuario=$1 AND COALESCE(pago_em,criado_em)>= $2::date AND COALESCE(pago_em,criado_em)<($3::date+INTERVAL '1 day') AND ${legacyState}
        ${searchWhere} ORDER BY criada_em DESC,id DESC LIMIT $4 OFFSET $5`, legacyParams);
      const searchCountWhere = q ? ` AND (lower(id) LIKE lower($4) OR lower(COALESCE(produto_nome,'')) LIKE lower($4))` : '';
      const legacyCount = await pool.query(`SELECT count(*) FROM public.pedidos WHERE afiliado_usuario=$1 AND COALESCE(pago_em,criado_em)>= $2::date AND COALESCE(pago_em,criado_em)<($3::date+INTERVAL '1 day') AND ${legacyState}${searchCountWhere}`, q ? [user, cycle.inicio, cycle.fim, `%${q}%`] : [user, cycle.inicio, cycle.fim]);
      registros = legacy.rows;
      total = Number(legacyCount.rows[0].count);
    }
    res.set('Cache-Control', 'no-store').json({ pagina: page, limite: limit, total, situacao, ciclo: { chave: cycleKey || cycle.chave, inicio: cycle.inicio, fim: cycle.fim }, registros: registros.map(r => ({
      pedidoId: r.pedido_id, itemId: r.item_id || null, produtoId: r.produto_id || '', produtoNome: r.produto_nome || '', imagem: r.imagem || '', quantidade: Number(r.quantidade || 1), quantidadeTotalPedido: Number(r.quantidade_total || 1),
      valorComissao: money(r.valor), situacao: r.estado, dataPedido: r.criada_em
    })) });
  }));

  router.get('/rede', auth, requireAffiliateRegulation, wrap(async (req, res) => {
    if (!['afiliado', 'admin'].includes(req.user?.perfil)) return res.status(403).json({ erro: 'A Minha Rede exige uma identidade de afiliado autenticada.' });
    const user = req.user.perfil === 'admin' ? 'admin' : actor(req), level = Math.min(2, Math.max(1, Number(req.query.nivel || 1) || 1));
    const page = Math.max(1, Number(req.query.page || 1) || 1), limit = 25, q = text(req.query.q, 100);
    const params = [user, `%${q}%`, level, limit, (page - 1) * limit];
    const cte = `WITH me AS (SELECT id,usuario FROM public.afiliados WHERE lower(usuario)=lower($1) UNION ALL SELECT 'admin','admin' WHERE lower($1)='admin'), filhos AS (SELECT a.id,a.usuario,a.nome,a.status,a.patrocinador_id,1 AS nivel FROM public.afiliados a JOIN me ON lower(a.patrocinador_id)=lower(me.id) OR lower(a.patrocinador_id)=lower(me.usuario)), rede AS (SELECT * FROM filhos WHERE $3=1 UNION ALL SELECT n.id,n.usuario,n.nome,n.status,n.patrocinador_id,2 FROM public.afiliados n JOIN filhos f ON lower(n.patrocinador_id)=lower(f.id) OR lower(n.patrocinador_id)=lower(f.usuario) WHERE $3=2)`;
    const where = `WHERE ($2='' OR lower(r.usuario) LIKE lower($2) OR lower(COALESCE(r.nome,'')) LIKE lower($2))`;
    const from = `FROM rede r LEFT JOIN public.afiliados p ON lower(p.id)=lower(r.patrocinador_id) OR lower(p.usuario)=lower(r.patrocinador_id)`;
    const rows = await pool.query(`${cte} SELECT r.id,r.usuario,r.nome,r.status,r.nivel,r.patrocinador_id,p.usuario AS patrocinador_usuario,p.nome AS patrocinador_nome ${from} ${where} ORDER BY r.usuario LIMIT $4 OFFSET $5`, params);
    const total = await pool.query(`${cte} SELECT count(*) ${from} ${where}`, params.slice(0, 3));
    const cycleKey = text(req.query.periodo, 60);
    let cycle = cycleKey ? (await pool.query('SELECT * FROM public.afiliado_ciclos_financeiros WHERE chave=$1', [cycleKey])).rows[0] : (await pool.query('SELECT * FROM public.afiliado_ciclos_financeiros ORDER BY inicio DESC LIMIT 1')).rows[0];
    if (!cycle) cycle = cycleForDate(new Date());
    const users = rows.rows.map(r => r.usuario).filter(Boolean);
    let comissoes = [];
    if (users.length) {
      const commissionColumn = level === 1 ? 'comissao_patrocinador' : 'comissao_avo';
      const sponsorColumn = level === 1 ? 'patrocinador_usuario' : 'avo_usuario';
      const commissionQuery = `SELECT p.afiliado_usuario AS origem,
        COALESCE(sum(l.valor) FILTER (WHERE l.estado IN ('HABILITADA','ACUMULADA','PAGA')),0) AS gerada,
        COALESCE(sum(l.valor) FILTER (WHERE l.estado='HABILITADA'),0) AS apta,
        COALESCE(sum(l.valor) FILTER (WHERE l.estado='ACUMULADA'),0) AS acumulada,
        COALESCE(sum(l.valor) FILTER (WHERE l.estado='PAGA'),0) AS paga,
        COALESCE(sum(l.valor) FILTER (WHERE l.estado='CANCELADA'),0) AS cancelada
        FROM public.afiliado_comissao_ledger l
        JOIN public.pedidos p ON p.id=l.pedido_id
        WHERE l.afiliado_usuario=$1 AND l.ciclo_chave=$2 AND l.tipo=$3 AND p.afiliado_usuario=ANY($4::text[])
        GROUP BY p.afiliado_usuario`;
      try {
        comissoes = (await pool.query(commissionQuery, [user, cycle.chave, level === 1 ? 'INDIRETA_1' : 'INDIRETA_2', users])).rows;
      } catch (_) {
        const legacyQuery = `SELECT afiliado_usuario AS origem,
          COALESCE(sum(${commissionColumn}) FILTER (WHERE status='pago' AND ${sponsorColumn}=$1 AND status_comissao_${level === 1 ? 'patrocinador' : 'avo'}='PAGO'),0) AS gerada,
          0::numeric AS apta,
          COALESCE(sum(${commissionColumn}) FILTER (WHERE status='pago' AND ${sponsorColumn}=$1 AND status_comissao_${level === 1 ? 'patrocinador' : 'avo'}='PENDENTE'),0) AS acumulada,
          0::numeric AS paga,
          COALESCE(sum(${commissionColumn}) FILTER (WHERE status='cancelado'),0) AS cancelada
          FROM public.pedidos
          WHERE status IN ('pago','cancelado') AND COALESCE(pago_em,criado_em)>= $2::date AND COALESCE(pago_em,criado_em)<($3::date+INTERVAL '1 day')
          AND ${sponsorColumn}=$1 AND afiliado_usuario=ANY($4::text[]) GROUP BY afiliado_usuario`;
        try { comissoes = (await pool.query(legacyQuery, [user, cycle.inicio, cycle.fim, users])).rows; } catch (_) { comissoes = []; }
      }
    }
    const byUser = new Map(comissoes.map(r => [r.origem, r]));
    const afiliados = rows.rows.map(r => {
      const c = byUser.get(r.usuario) || {};
      return { nome: r.nome, usuario: r.usuario, nivel: r.nivel, comissaoGerada: money(c.gerada), comissaoAcumulada: money(c.acumulada), comissaoApta: money(c.apta), comissaoPaga: money(c.paga), comissaoCancelada: money(c.cancelada) };
    });
    let subtotalApta = 0, subtotalAcumulada = 0;
    try {
      const ledgerTotals = (await pool.query(`SELECT
        COALESCE(sum(valor) FILTER (WHERE tipo=$2 AND estado='HABILITADA'),0) AS apta,
        COALESCE(sum(valor) FILTER (WHERE tipo=$2 AND estado='ACUMULADA'),0) AS acumulada
        FROM public.afiliado_comissao_ledger WHERE afiliado_usuario=$1 AND ciclo_chave=$3`, [user, level === 1 ? 'INDIRETA_1' : 'INDIRETA_2', cycle.chave])).rows[0];
      subtotalApta = Number(ledgerTotals.apta || 0);
      subtotalAcumulada = Number(ledgerTotals.acumulada || 0);
    } catch (_) {}
    res.set('Cache-Control', 'no-store').json({
      pagina: page, limite: limit, total: Number(total.rows[0].count), nivel: level, ciclo: { chave: cycle.chave, inicio: cycle.inicio, fim: cycle.fim },
      afiliados, subtotais: { aptas: money(subtotalApta), acumuladas: money(subtotalAcumulada) }
    });
  }));

  router.get('/admin/politica', auth, soAdmin, wrap(async (req, res) => {
    const r = await pool.query('SELECT * FROM public.afiliado_politicas_financeiras ORDER BY inicio_vigencia DESC LIMIT 20'); res.json({ politicas: r.rows });
  }));
  router.put('/admin/politica', auth, soAdmin, wrap(async (req, res) => {
    const a = Number(req.body?.metaA ?? 10), b = Number(req.body?.metaB ?? 50), min = Number(req.body?.minimoPagamento ?? 10);
    if (![a, b, min].every(Number.isFinite) || a < 0 || b < a || min < 0) return res.status(400).json({ erro: 'Metas e mínimo financeiro inválidos.' });
    const inicio = text(req.body?.inicioVigencia || new Date().toISOString().slice(0, 10), 10), versao = text(req.body?.versao || `politica-${Date.now()}`, 80);
    const r = await transaction(async client => {
      const previous = (await client.query(`SELECT * FROM public.afiliado_politicas_financeiras WHERE fim_vigencia IS NULL ORDER BY inicio_vigencia DESC FOR UPDATE`)).rows;
      if (previous.some(row => String(row.inicio_vigencia).slice(0, 10) === inicio)) throw Object.assign(new Error('Já existe uma política vigente com esta data de início. Informe outra versão/data.'), { status: 409 });
      await client.query(`UPDATE public.afiliado_politicas_financeiras SET fim_vigencia=($1::date - INTERVAL '1 day') WHERE fim_vigencia IS NULL AND inicio_vigencia < $1::date`, [inicio]);
      const inserted = (await client.query(`INSERT INTO public.afiliado_politicas_financeiras(versao,meta_a,meta_b,minimo_pagamento,inicio_vigencia,criado_por) VALUES($1,$2,$3,$4,$5,$6) RETURNING *`, [versao, a, b, min, inicio, actor(req)])).rows[0];
      await client.query(`INSERT INTO public.afiliado_financeiro_auditoria(entidade,entidade_id,acao,depois,responsavel) VALUES('politica',$1,'criar',$2::jsonb,$3)`, [inserted.id, JSON.stringify(inserted), actor(req)]);
      return inserted;
    });
    res.status(201).json({ ok: true, politica: r });
  }));

  router.post('/admin/entregas', auth, soAdmin, wrap(async (req, res) => {
    const pedido = text(req.body?.pedidoId, 100), origem = text(req.body?.origem, 80), entregue = new Date(req.body?.entregueEm);
    if (!pedido || !origem || !Number.isFinite(entregue.getTime())) return res.status(400).json({ erro: 'Pedido, origem e data de entrega são obrigatórios.' });
    const event = await pool.query(`INSERT INTO public.afiliado_eventos_entrega(pedido_id,item_id,entregue_em,origem,identificador_externo,justificativa,criado_por) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(pedido_id,item_id,origem,identificador_externo) DO NOTHING RETURNING *`, [pedido, text(req.body?.itemId, 100) || null, entregue, origem, text(req.body?.identificadorExterno, 150) || null, text(req.body?.justificativa, 500), actor(req)]);
    if (!event.rowCount) return res.status(409).json({ erro: 'Evento de entrega duplicado.' });
    const updated = await pool.query(`UPDATE public.afiliado_comissao_ledger SET estado='ENTREGA_CONFIRMADA',entregue_em=$3 WHERE pedido_id=$1 AND COALESCE(item_id,'')=COALESCE($2,'') AND estado='EM_PROCESSAMENTO' RETURNING id,estado`, [pedido, text(req.body?.itemId, 100) || null, entregue]);
    for (const row of updated.rows) await pool.query(`INSERT INTO public.afiliado_comissao_transicoes(ledger_id,de_estado,para_estado,motivo,evidencia,criado_por) VALUES($1,'EM_PROCESSAMENTO','ENTREGA_CONFIRMADA',$2,$3::jsonb,$4)`, [row.id, 'evento de entrega verificado', JSON.stringify({ eventoId: event.rows[0].id, origem }), actor(req)]);
    res.status(201).json({ ok: true, evento: event.rows[0], lancamentosAtualizados: updated.rowCount, homologacao: /^homolog/i.test(origem) });
  }));

  router.get('/admin/ciclos', auth, soAdmin, wrap(async (req, res) => {
    const r = await pool.query('SELECT * FROM public.afiliado_ciclos_financeiros ORDER BY inicio DESC LIMIT 60'); res.json({ ciclos: r.rows });
  }));
  router.post('/admin/ciclos/abrir', auth, soAdmin, wrap(async (req, res) => {
    const c = cycleForDate(req.body?.data || new Date());
    const policy = (await pool.query('SELECT versao FROM public.afiliado_politicas_financeiras WHERE inicio_vigencia<=CURRENT_DATE AND (fim_vigencia IS NULL OR fim_vigencia>=CURRENT_DATE) ORDER BY inicio_vigencia DESC LIMIT 1')).rows[0];
    if (!policy) return res.status(409).json({ erro: 'Cadastre uma política financeira vigente antes de abrir o ciclo.' });
    const fim = new Date(`${c.fim}T00:00:00Z`), next = new Date(Date.UTC(fim.getUTCFullYear(), fim.getUTCMonth() + 1, 1));
    const pagamento = fifthBusinessDay(next.getUTCFullYear(), next.getUTCMonth() + 1);
    const r = await pool.query(`INSERT INTO public.afiliado_ciclos_financeiros(chave,inicio,fim,pagamento_previsto,politica_versao) VALUES($1,$2,$3,$4,$5) ON CONFLICT(chave) DO UPDATE SET politica_versao=EXCLUDED.politica_versao RETURNING *`, [c.chave, c.inicio, c.fim, pagamento, policy.versao]);
    res.status(201).json({ ok: true, ciclo: r.rows[0] });
  }));
  router.post('/admin/ciclos/:chave/fechar', auth, soAdmin, wrap(async (req, res) => {
    const client = await pool.connect();
    try { await client.query('BEGIN'); const cycle = (await client.query('SELECT * FROM public.afiliado_ciclos_financeiros WHERE chave=$1 FOR UPDATE', [req.params.chave])).rows[0]; if (!cycle) throw Object.assign(new Error('Ciclo não encontrado.'), { status: 404 }); if (cycle.estado === 'FECHADO') throw Object.assign(new Error('Ciclo já fechado.'), { status: 409 });
      const policy = (await client.query('SELECT * FROM public.afiliado_politicas_financeiras WHERE versao=$1', [cycle.politica_versao])).rows[0]; const sums = await client.query(`SELECT afiliado_usuario,COALESCE(sum(CASE WHEN tipo='DIRETA' AND estado IN ${eligibleStates} THEN valor ELSE 0 END),0) diretas,COALESCE(sum(CASE WHEN tipo LIKE 'INDIRETA%' AND estado IN ${eligibleStates} THEN valor ELSE 0 END),0) indiretas,COALESCE(sum(CASE WHEN tipo='EXTRA' AND estado IN ${eligibleStates} THEN valor ELSE 0 END),0) extra FROM public.afiliado_comissao_ledger WHERE ciclo_chave=$1 GROUP BY afiliado_usuario`, [cycle.chave]);
      for (const row of sums.rows) { const goals=evaluateGoals({directQualified:row.diretas,indirectValid:row.indiretas,metaA:policy.meta_a,metaB:policy.meta_b}); const direct=Number(row.diretas)>=Number(policy.meta_a)?Number(row.diretas):0; const indirect=goals.metaBAtendida?Number(row.indiretas):0; const extra=direct>0?Number(row.extra):0; await client.query(`INSERT INTO public.afiliado_ciclo_resultados(ciclo_chave,afiliado_usuario,diretas_qualificadas,indiretas_validas,meta_a_atendida,meta_b_atendida,habilitado,acumulado,bloqueado,regra_versao) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT(ciclo_chave,afiliado_usuario) DO UPDATE SET diretas_qualificadas=EXCLUDED.diretas_qualificadas,indiretas_validas=EXCLUDED.indiretas_validas,meta_a_atendida=EXCLUDED.meta_a_atendida,meta_b_atendida=EXCLUDED.meta_b_atendida,habilitado=EXCLUDED.habilitado,acumulado=EXCLUDED.acumulado,bloqueado=EXCLUDED.bloqueado`, [cycle.chave,row.afiliado_usuario,row.diretas,row.indiretas,goals.metaAtingida,goals.metaBAtendida,money(direct+indirect+extra),money(Number(row.diretas)-direct+Number(row.indiretas)-indirect),goals.metaBAtendida?0:Number(row.indiretas),policy.versao]); }
      const closed=(await client.query(`UPDATE public.afiliado_ciclos_financeiros SET estado='FECHADO',fechado_por=$2,fechado_em=now() WHERE chave=$1 RETURNING *`,[cycle.chave,actor(req)])).rows[0]; await client.query('COMMIT'); res.json({ok:true,ciclo:closed,quantidade:sums.rowCount});
    } catch(e){await client.query('ROLLBACK').catch(()=>{});throw e} finally{client.release()}
  }));

  router.get('/admin/central', auth, soAdmin, wrap(async (req, res) => {
    const page = Math.max(1, Number(req.query.page || 1) || 1), limit = [25, 50, 100].includes(Number(req.query.limit)) ? Number(req.query.limit) : 25;
    const q = text(req.query.q, 100), state = text(req.query.situacao, 30).toUpperCase(), requested = text(req.query.ciclo, 60);
    const cycle = requested ? (await pool.query('SELECT * FROM public.afiliado_ciclos_financeiros WHERE chave=$1', [requested])).rows[0] : (await pool.query('SELECT * FROM public.afiliado_ciclos_financeiros ORDER BY inicio DESC LIMIT 1')).rows[0];
    if (!cycle) return res.json({ ciclo: null, resumo: {}, pagina: page, limite: limit, total: 0, pagamentos: [] });
    const base = `WITH policy AS (SELECT meta_a,meta_b FROM public.afiliado_politicas_financeiras WHERE versao=$2), pending AS (SELECT l.afiliado_usuario,l.ciclo_chave,SUM(l.valor) FILTER (WHERE l.tipo='DIRETA' AND l.estado IN ('HABILITADA','ACUMULADA') AND NOT EXISTS (SELECT 1 FROM public.afiliado_pagamento_lancamentos pl WHERE pl.ledger_id=l.id)) direta,SUM(l.valor) FILTER (WHERE l.tipo LIKE 'INDIRETA%' AND l.estado IN ('HABILITADA','ACUMULADA') AND NOT EXISTS (SELECT 1 FROM public.afiliado_pagamento_lancamentos pl WHERE pl.ledger_id=l.id)) indireta,SUM(l.valor) FILTER (WHERE l.tipo='EXTRA' AND l.estado IN ('HABILITADA','ACUMULADA') AND NOT EXISTS (SELECT 1 FROM public.afiliado_pagamento_lancamentos pl WHERE pl.ledger_id=l.id)) extra FROM public.afiliado_comissao_ledger l WHERE l.ciclo_chave=$1 GROUP BY l.afiliado_usuario,l.ciclo_chave), prospective AS (SELECT p.afiliado_usuario,p.ciclo_chave,COALESCE(p.direta,0) direta,CASE WHEN COALESCE(p.direta,0)>=(SELECT meta_b FROM policy) THEN COALESCE(p.indireta,0) ELSE 0 END indireta,COALESCE(p.extra,0) extra,NULL::uuid pagamento_id,'AGUARDANDO_PAGAMENTO'::text situacao,NULL::timestamptz confirmado_em FROM pending p WHERE COALESCE(p.direta,0)>=(SELECT meta_a FROM policy)), paid AS (SELECT pay.afiliado_usuario,pay.ciclo_chave,SUM(pl.valor) FILTER (WHERE l.tipo='DIRETA') direta,SUM(pl.valor) FILTER (WHERE l.tipo LIKE 'INDIRETA%') indireta,SUM(pl.valor) FILTER (WHERE l.tipo='EXTRA') extra,pay.id pagamento_id,CASE WHEN pay.estado='CONFIRMADO' THEN 'PAGO' ELSE 'AGUARDANDO_PAGAMENTO' END situacao,pay.confirmado_em FROM public.afiliado_pagamentos_pix pay JOIN public.afiliado_pagamento_lancamentos pl ON pl.pagamento_id=pay.id JOIN public.afiliado_comissao_ledger l ON l.id=pl.ledger_id WHERE pay.ciclo_chave=$1 GROUP BY pay.id), rows AS (SELECT * FROM prospective WHERE NOT EXISTS (SELECT 1 FROM paid x WHERE x.afiliado_usuario=prospective.afiliado_usuario AND x.ciclo_chave=prospective.ciclo_chave) UNION ALL SELECT * FROM paid), enriched AS (SELECT r.*,a.id afiliado_id,a.nome,a.usuario,a.pix,COUNT(*) OVER() total,CASE WHEN r.situacao='PAGO' THEN 1 ELSE 0 END pago_ordem FROM rows r LEFT JOIN public.afiliados a ON a.usuario=r.afiliado_usuario WHERE ($3='' OR lower(a.usuario) LIKE lower($3) OR lower(COALESCE(a.nome,'')) LIKE lower($3) OR lower(a.id) LIKE lower($3)) AND ($4='' OR r.situacao=$4))`;
    const params = [cycle.chave, cycle.politica_versao, `%${q}%`, state, limit, (page - 1) * limit];
    const rows = await pool.query(`${base} SELECT *,direta+indireta+extra total_valor FROM enriched ORDER BY pago_ordem,afiliado_usuario,pagamento_id LIMIT $5 OFFSET $6`, params);
    const summary = await pool.query(`${base} SELECT COUNT(*) quantidade,COUNT(*) FILTER (WHERE situacao='AGUARDANDO_PAGAMENTO') aguardando,COUNT(*) FILTER (WHERE situacao='PAGO') confirmados,COALESCE(SUM(direta+indireta+extra) FILTER (WHERE situacao='AGUARDANDO_PAGAMENTO'),0) valor_aguardando,COALESCE(SUM(direta+indireta+extra) FILTER (WHERE situacao='PAGO'),0) valor_pago FROM enriched`, params.slice(0, 4));
    res.set('Cache-Control', 'no-store').json({ ciclo: { chave: cycle.chave, inicio: cycle.inicio, fim: cycle.fim, estado: cycle.estado, pagamentoPrevisto: cycle.pagamento_previsto }, resumo: summary.rows[0] || {}, pagina: page, limite: limit, total: Number(rows.rows[0]?.total || 0), pagamentos: rows.rows.map(row => ({ afiliadoId: row.afiliado_id, nome: row.nome || row.usuario, usuario: row.usuario, cicloChave: row.ciclo_chave, direta: row.direta || 0, indireta: row.indireta || 0, extra: row.extra || 0, total: row.total_valor || 0, situacao: row.situacao, pagamentoId: row.pagamento_id, pix: row.pix || '', confirmadoEm: row.confirmado_em, prazoPagamento: cycle.pagamento_previsto })) });
  }));

  router.post('/admin/ledger/:id/transicao', auth, soAdmin, wrap(async (req, res) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const current = (await client.query('SELECT * FROM public.afiliado_comissao_ledger WHERE id=$1 FOR UPDATE', [req.params.id])).rows[0];
      if (!current) return res.status(404).json({ erro: 'Lançamento não encontrado.' });
      const next = status(req.body?.estado); assertTransition(current.estado, next);
      const updated = (await client.query('UPDATE public.afiliado_comissao_ledger SET estado=$2,habilitada_em=CASE WHEN $2=\'HABILITADA\' THEN COALESCE(habilitada_em,now()) ELSE habilitada_em END WHERE id=$1 RETURNING *', [current.id, next])).rows[0];
      await client.query('INSERT INTO public.afiliado_comissao_transicoes(ledger_id,de_estado,para_estado,motivo,evidencia,criado_por) VALUES($1,$2,$3,$4,$5::jsonb,$6)', [current.id, current.estado, next, text(req.body?.motivo, 500) || 'transição administrativa de homologação', JSON.stringify({ origem: 'admin' }), actor(req)]);
      await client.query('COMMIT'); res.json({ ok: true, lancamento: updated });
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }));

  router.post('/admin/pagamentos', auth, soAdmin, wrap(async (req, res) => {
    const user = text(req.body?.afiliadoUsuario, 80), cycleKey = text(req.body?.cicloChave, 50);
    if (!user || !cycleKey) return res.status(400).json({ erro: 'Afiliado e ciclo são obrigatórios.' });
    try {
      const payment = await transaction(async client => {
        const { cycle, policy } = await cycleAndPolicy(client, cycleKey);
        if (cycle.estado !== 'FECHADO') throw Object.assign(new Error('Somente ciclos fechados podem gerar pagamentos.'), { status: 409 });
        const affiliate = (await client.query('SELECT usuario,pix FROM public.afiliados WHERE usuario=$1 FOR SHARE', [user])).rows[0];
        if (!affiliate) throw Object.assign(new Error('Afiliado beneficiário não encontrado.'), { status: 404 });
        if (!String(affiliate.pix || '').trim()) throw Object.assign(new Error('Afiliado sem chave Pix cadastrada.'), { status: 409 });
        const ledger = (await client.query(`SELECT l.* FROM public.afiliado_comissao_ledger l WHERE l.afiliado_usuario=$1 AND l.ciclo_chave=$2 AND l.estado IN ${eligibleStates} AND NOT EXISTS (SELECT 1 FROM public.afiliado_pagamento_lancamentos pl WHERE pl.ledger_id=l.id) ORDER BY l.id FOR UPDATE`, [user, cycleKey])).rows;
        const direct = ledger.filter(l => l.tipo === 'DIRETA').reduce((n, l) => n + Number(l.valor), 0);
        if (direct < Number(policy.meta_a)) throw Object.assign(new Error('Afiliado abaixo da Meta A; nenhum pagamento foi criado.'), { status: 409 });
        const payable = ledger.filter(l => l.tipo === 'DIRETA' || l.tipo === 'EXTRA' || (l.tipo.startsWith('INDIRETA') && direct >= Number(policy.meta_b)));
        const value = money(payable.reduce((n, l) => n + Number(l.valor), 0));
        if (!payable.length || value <= 0) throw Object.assign(new Error('Não existe saldo habilitado para este ciclo.'), { status: 409 });
        const idempotencia = `central-${cycleKey}-${user}`;
        const inserted = (await client.query("INSERT INTO public.afiliado_pagamentos_pix(afiliado_usuario,ciclo_chave,valor,chave_pix_snapshot,idempotencia) VALUES($1,$2,$3,$4,$5) ON CONFLICT(idempotencia) DO NOTHING RETURNING *", [user, cycleKey, value, String(affiliate.pix).trim(), idempotencia])).rows[0];
        if (!inserted) throw Object.assign(new Error('Pagamento deste afiliado e ciclo já foi preparado.'), { status: 409 });
        for (const row of payable) await client.query('INSERT INTO public.afiliado_pagamento_lancamentos(pagamento_id,ledger_id,valor) VALUES($1,$2,$3)', [inserted.id, row.id, row.valor]);
        await client.query("INSERT INTO public.afiliado_financeiro_auditoria(entidade,entidade_id,acao,depois,responsavel) VALUES('pagamento',$1,'preparar',$2::jsonb,$3)", [inserted.id, JSON.stringify({ afiliado: user, ciclo: cycleKey, valor: value }), actor(req)]);
        return inserted;
      });
      res.status(201).json({ ok: true, pagamento: payment, transferenciaReal: false });
    } catch (error) { if (error.code === '23505') return res.status(409).json({ erro: 'Um lançamento já está vinculado a outro pagamento.' }); throw error; }
  }));
  router.post('/admin/pagamentos/:id/confirmar', auth, soAdmin, wrap(async (req, res) => {
    const payment = await transaction(async client => {
      const current = (await client.query('SELECT * FROM public.afiliado_pagamentos_pix WHERE id=$1 FOR UPDATE', [req.params.id])).rows[0];
      if (!current) throw Object.assign(new Error('Pagamento não encontrado.'), { status: 404 });
      if (current.estado === 'CONFIRMADO') throw Object.assign(new Error('Pagamento já confirmado.'), { status: 409 });
      if (current.estado !== 'PENDENTE') throw Object.assign(new Error('Pagamento não está aguardando confirmação.'), { status: 409 });
      const links = (await client.query('SELECT pl.*,l.estado,l.afiliado_usuario,l.ciclo_chave FROM public.afiliado_pagamento_lancamentos pl JOIN public.afiliado_comissao_ledger l ON l.id=pl.ledger_id WHERE pl.pagamento_id=$1 FOR UPDATE', [current.id])).rows;
      if (!links.length || links.some(l => !['HABILITADA','ACUMULADA'].includes(l.estado))) throw Object.assign(new Error('Pagamento sem lançamentos válidos para baixa.'), { status: 409 });
      const ids = links.map(l => l.ledger_id), paid = (await client.query("UPDATE public.afiliado_comissao_ledger SET estado='PAGA' WHERE id=ANY($1::uuid[]) AND estado IN ('HABILITADA','ACUMULADA') RETURNING id", [ids])).rows;
      if (paid.length !== links.length) throw Object.assign(new Error('Os lançamentos mudaram; a baixa foi cancelada.'), { status: 409 });
      for (const link of links) await client.query("INSERT INTO public.afiliado_comissao_transicoes(ledger_id,de_estado,para_estado,motivo,evidencia,criado_por) VALUES($1,$2,'PAGA',$3,$4::jsonb,$5)", [link.ledger_id, link.estado, 'pagamento Pix confirmado manualmente pela Central', JSON.stringify({ pagamentoId: current.id, metodo: 'CONFIRMACAO_MANUAL_ADMIN' }), actor(req)]);
      const updated = (await client.query("UPDATE public.afiliado_pagamentos_pix SET estado='CONFIRMADO',referencia_bancaria=NULL,confirmado_por=$2,confirmado_em=now() WHERE id=$1 AND estado='PENDENTE' RETURNING *", [current.id, actor(req)])).rows[0];
      await client.query("INSERT INTO public.afiliado_financeiro_auditoria(entidade,entidade_id,acao,depois,responsavel) VALUES('pagamento',$1,'confirmar_baixa',$2::jsonb,$3)", [current.id, JSON.stringify({ pagamentoId: current.id, ciclo: current.ciclo_chave, valor: current.valor, lancamentos: ids }), actor(req)]);
      return updated;
    });
    res.json({ ok: true, pagamento: payment, transferenciaReal: false });
  }));
  router.use((err, req, res, next) => { if (res.headersSent) return next(err); res.status(err.status || 400).json({ erro: err.message || 'Falha no motor financeiro.' }); });
  return router;
};
