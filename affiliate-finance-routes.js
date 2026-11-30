'use strict';
const { Router } = require('express');
const { assertTransition, cycleForDate, evaluateCommission, evaluateGoals, fifthBusinessDay, money } = require('./affiliate-finance');

module.exports = function affiliateFinanceRoutes({ pool, auth, soAdmin, requireAffiliateRegulation = (req, res, next) => next() }) {
  const router = Router();
  const wrap = fn => (req, res, next) => Promise.resolve().then(() => fn(req, res, next)).catch(next);
  const text = (v, max = 180) => String(v ?? '').trim().slice(0, max);
  const actor = req => text(req.user?.usuario || 'sistema', 100);
  const status = (value, fallback = 'AGUARDANDO_PAGAMENTO') => text(value || fallback, 40).toUpperCase();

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

  router.get('/rede', auth, requireAffiliateRegulation, wrap(async (req, res) => {
    const user = actor(req), page = Math.max(1, Number(req.query.page || 1) || 1), limit = Math.min(100, Math.max(1, Number(req.query.limit || 25) || 25)), q = text(req.query.q, 100);
    const params = [user, `%${q}%`, limit, (page - 1) * limit];
    const rows = await pool.query(`WITH RECURSIVE arvore AS (SELECT a.id,a.usuario,a.nome,a.patrocinador_id,1 AS nivel FROM public.afiliados a WHERE a.usuario=$1 UNION ALL SELECT f.id,f.usuario,f.nome,f.patrocinador_id,ar.nivel+1 FROM public.afiliados f JOIN arvore ar ON lower(f.patrocinador_id)=lower(ar.id) OR lower(f.patrocinador_id)=lower(ar.usuario) WHERE ar.nivel<3) SELECT * FROM arvore WHERE nivel>1 AND ($2='' OR lower(usuario) LIKE lower($2) OR lower(COALESCE(nome,'')) LIKE lower($2)) ORDER BY nivel,usuario LIMIT $3 OFFSET $4`, params);
    res.json({ pagina: page, limite: limit, afiliados: rows.rows });
  }));

  router.get('/admin/politica', auth, soAdmin, wrap(async (req, res) => {
    const r = await pool.query('SELECT * FROM public.afiliado_politicas_financeiras ORDER BY inicio_vigencia DESC LIMIT 20'); res.json({ politicas: r.rows });
  }));
  router.put('/admin/politica', auth, soAdmin, wrap(async (req, res) => {
    const a = Number(req.body?.metaA ?? 10), b = Number(req.body?.metaB ?? 50), min = Number(req.body?.minimoPagamento ?? 10);
    if (![a, b, min].every(Number.isFinite) || a < 0 || b < a || min < 0) return res.status(400).json({ erro: 'Metas e mínimo financeiro inválidos.' });
    const inicio = text(req.body?.inicioVigencia || new Date().toISOString().slice(0, 10), 10), versao = text(req.body?.versao || `politica-${Date.now()}`, 80);
    const r = await pool.query(`INSERT INTO public.afiliado_politicas_financeiras(versao,meta_a,meta_b,minimo_pagamento,inicio_vigencia,criado_por) VALUES($1,$2,$3,$4,$5,$6) RETURNING *`, [versao, a, b, min, inicio, actor(req)]);
    await pool.query(`INSERT INTO public.afiliado_financeiro_auditoria(entidade,entidade_id,acao,depois,responsavel) VALUES('politica',$1,'criar',$2::jsonb,$3)`, [r.rows[0].id, JSON.stringify(r.rows[0]), actor(req)]);
    res.status(201).json({ ok: true, politica: r.rows[0] });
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
    try { await client.query('BEGIN'); const cycle = (await client.query('SELECT * FROM public.afiliado_ciclos_financeiros WHERE chave=$1 FOR UPDATE', [req.params.chave])).rows[0]; if (!cycle) return res.status(404).json({ erro: 'Ciclo não encontrado.' }); if (cycle.estado === 'FECHADO') return res.status(409).json({ erro: 'Ciclo já fechado.' });
      const policy = (await client.query('SELECT * FROM public.afiliado_politicas_financeiras WHERE versao=$1', [cycle.politica_versao])).rows[0]; const sums = await client.query(`SELECT afiliado_usuario,COALESCE(sum(CASE WHEN tipo='DIRETA' AND estado IN ('HABILITADA','ACUMULADA') THEN valor ELSE 0 END),0) diretas,COALESCE(sum(CASE WHEN tipo LIKE 'INDIRETA%' AND estado IN ('HABILITADA','ACUMULADA') THEN valor ELSE 0 END),0) indiretas FROM public.afiliado_comissao_ledger WHERE ciclo_chave=$1 GROUP BY afiliado_usuario`, [cycle.chave]);
      for (const row of sums.rows) { const goals=evaluateGoals({directQualified:row.diretas,indirectValid:row.indiretas,metaA:policy.meta_a,metaB:policy.meta_b}); const settlementValue=require('./affiliate-finance').settlement({direct:row.diretas,indirect:row.indiretas,min:policy.minimo_pagamento,metaBAtendida:goals.metaBAtendida}); await client.query(`INSERT INTO public.afiliado_ciclo_resultados(ciclo_chave,afiliado_usuario,diretas_qualificadas,indiretas_validas,meta_a_atendida,meta_b_atendida,habilitado,acumulado,bloqueado,regra_versao) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT(ciclo_chave,afiliado_usuario) DO UPDATE SET diretas_qualificadas=EXCLUDED.diretas_qualificadas,indiretas_validas=EXCLUDED.indiretas_validas,meta_a_atendida=EXCLUDED.meta_a_atendida,meta_b_atendida=EXCLUDED.meta_b_atendida,habilitado=EXCLUDED.habilitado,acumulado=EXCLUDED.acumulado,bloqueado=EXCLUDED.bloqueado`, [cycle.chave,row.afiliado_usuario,row.diretas,row.indiretas,goals.metaAtingida,goals.metaBAtendida,settlementValue.directPayable+settlementValue.indirectPayable,settlementValue.accumulated,goals.metaBAtendida?0:settlementValue.indirectPayable,policy.versao]); }
      const closed=(await client.query(`UPDATE public.afiliado_ciclos_financeiros SET estado='FECHADO',fechado_por=$2,fechado_em=now() WHERE chave=$1 RETURNING *`,[cycle.chave,actor(req)])).rows[0]; await client.query('COMMIT'); res.json({ok:true,ciclo:closed,quantidade:sums.rowCount});
    } catch(e){await client.query('ROLLBACK').catch(()=>{});throw e} finally{client.release()}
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
    const user = text(req.body?.afiliadoUsuario, 80), value = money(req.body?.valor), idempotencia = text(req.body?.idempotencia || `pix-${user}-${Date.now()}`, 160);
    if (!user || value <= 0) return res.status(400).json({ erro: 'Afiliado e valor positivo são obrigatórios.' });
    const policy = (await pool.query('SELECT minimo_pagamento FROM public.afiliado_politicas_financeiras WHERE fim_vigencia IS NULL ORDER BY inicio_vigencia DESC LIMIT 1')).rows[0];
    if (policy && value < Number(policy.minimo_pagamento)) return res.status(409).json({ erro: 'Pagamento abaixo do mínimo configurado.' });
    const r = await pool.query(`INSERT INTO public.afiliado_pagamentos_pix(afiliado_usuario,ciclo_chave,valor,chave_pix_snapshot,idempotencia) VALUES($1,$2,$3,$4,$5) ON CONFLICT(idempotencia) DO NOTHING RETURNING *`, [user, text(req.body?.cicloChave, 40) || null, value, text(req.body?.chavePix, 180), idempotencia]);
    if (!r.rowCount) return res.status(409).json({ erro: 'Operação idempotente já registrada.' });
    res.status(201).json({ ok: true, pagamento: r.rows[0], transferenciaReal: false });
  }));
  router.post('/admin/pagamentos/:id/confirmar', auth, soAdmin, wrap(async (req, res) => {
    const referencia = text(req.body?.referenciaBancaria, 180); if (referencia.length < 3) return res.status(400).json({ erro: 'Informe a referência bancária verificável.' });
    const r = await pool.query(`UPDATE public.afiliado_pagamentos_pix SET estado='CONFIRMADO',referencia_bancaria=$2,confirmado_por=$3,confirmado_em=now() WHERE id=$1 AND estado IN ('PENDENTE','EM_PAGAMENTO') RETURNING *`, [req.params.id, referencia, actor(req)]);
    if (!r.rowCount) return res.status(409).json({ erro: 'Pagamento inexistente, já confirmado ou não disponível.' });
    res.json({ ok: true, pagamento: r.rows[0], transferenciaReal: false });
  }));
  router.use((err, req, res, next) => { if (res.headersSent) return next(err); res.status(err.status || 400).json({ erro: err.message || 'Falha no motor financeiro.' }); });
  return router;
};
