'use strict';

const { Router } = require('express');

function createCouponRouter({ pool, auth, soAdmin }) {
  const router = Router();
  const wrap = fn => (req, res, next) => Promise.resolve().then(() => fn(req, res, next)).catch(next);
  const clean = (value, max = 200) => String(value ?? '').trim().slice(0, max);
  const cents = value => Math.round((Number(value) + Number.EPSILON) * 100);
  const money = value => Number((Number(value || 0) / 100).toFixed(2));

  async function schemaReady() {
    const r = await pool.query(`
      SELECT to_regclass('public.uk_cupom_campanhas') AS campanhas,
             to_regclass('public.uk_cupom_clientes') AS carteira,
             to_regclass('public.uk_cupom_reservas') AS reservas,
             to_regclass('public.uk_cupom_utilizacoes') AS utilizacoes,
             to_regclass('public.uk_cupom_historico') AS historico
    `);
    return Boolean(r.rows[0]?.campanhas && r.rows[0]?.carteira && r.rows[0]?.reservas && r.rows[0]?.utilizacoes && r.rows[0]?.historico);
  }

  async function ensureReady() {
    if (!(await schemaReady())) {
      const error = new Error('Gestão de Fretes e Cupons aguardando aplicação da migration 024 no PostgreSQL local.');
      error.status = 503;
      throw error;
    }
  }

  function normalizeCampaign(body = {}) {
    const tipo = clean(body.tipoBeneficio || body.tipo, 40);
    const allowed = new Set(['frete_integral','frete_percentual','frete_valor','frete_reduzido','produto_percentual','produto_valor','primeira_compra','recompra','retorno','exclusivo']);
    if (!allowed.has(tipo)) throw Object.assign(new Error('Tipo de benefício inválido.'), { status: 400 });
    const distribuicao = clean(body.distribuicao || 'publica', 20);
    if (!['publica','automatica','individual','codigo','coletiva'].includes(distribuicao)) throw Object.assign(new Error('Forma de distribuição inválida.'), { status: 400 });
    const status = clean(body.status || 'rascunho', 20);
    if (!['rascunho','programado','ativo','desativado','esgotado','expirado','arquivado'].includes(status)) throw Object.assign(new Error('Status inválido.'), { status: 400 });
    const codigo = clean(body.codigo || '', 50).replace(/\s+/g,'').toUpperCase();
    if (!codigo && body.gerarCodigo !== true) throw Object.assign(new Error('Informe o código do cupom.'), { status: 400 });
    const nome = clean(body.nomeComercial || body.nome || '', 120);
    if (!nome) throw Object.assign(new Error('Informe o nome comercial do cupom.'), { status: 400 });
    const campanha = clean(body.nomeCampanha || body.campanha || nome, 120);
    const inicio = body.inicioEm || body.dataInicio ? new Date(body.inicioEm || `${body.dataInicio}T${body.horarioInicio || '00:00'}:00`) : null;
    const termino = body.terminoEm || body.dataTermino ? new Date(body.terminoEm || `${body.dataTermino}T${body.horarioTermino || '23:59'}:00`) : null;
    if (inicio && Number.isNaN(inicio.getTime())) throw Object.assign(new Error('Data de início inválida.'), { status: 400 });
    if (termino && Number.isNaN(termino.getTime())) throw Object.assign(new Error('Data de término inválida.'), { status: 400 });
    if (inicio && termino && termino < inicio) throw Object.assign(new Error('A vigência termina antes de começar.'), { status: 400 });

    const valor = body.valor != null ? Number(body.valor) : null;
    const percentual = body.percentual != null ? Number(body.percentual) : null;
    const compraMinima = cents(body.compraMinima ?? body.compraMinimaValor ?? 0);
    const descontoMaximo = body.descontoMaximo != null ? cents(body.descontoMaximo) : null;
    const orcamento = body.orcamentoMaximo != null ? cents(body.orcamentoMaximo) : null;
    if (tipo.includes('percentual') && (!Number.isFinite(percentual) || percentual <= 0 || percentual > 100)) throw Object.assign(new Error('Informe um percentual entre 0,01% e 100%.'), { status: 400 });
    if (!tipo.includes('percentual') && tipo !== 'primeira_compra' && tipo !== 'recompra' && tipo !== 'retorno' && tipo !== 'exclusivo' && (!Number.isFinite(valor) || valor <= 0)) throw Object.assign(new Error('Informe um valor de benefício válido.'), { status: 400 });
    if (!Number.isSafeInteger(compraMinima) || compraMinima < 0) throw Object.assign(new Error('Compra mínima inválida.'), { status: 400 });

    const quantidade = body.quantidadeTotal === '' || body.quantidadeTotal == null ? null : Number(body.quantidadeTotal);
    if (quantidade != null && (!Number.isSafeInteger(quantidade) || quantidade < 0)) throw Object.assign(new Error('Quantidade total inválida.'), { status: 400 });
    const limiteCliente = Number(body.limitePorCliente ?? 1);
    const limiteUso = Number(body.limiteUtilizacoesCliente ?? 1);
    if (!Number.isSafeInteger(limiteCliente) || limiteCliente < 0 || !Number.isSafeInteger(limiteUso) || limiteUso < 0) throw Object.assign(new Error('Limites por cliente inválidos.'), { status: 400 });

    return {
      nome_campanha: campanha, nome_comercial: nome, codigo: codigo || `UK${Math.random().toString(36).slice(2,10).toUpperCase()}`,
      descricao: clean(body.descricao || body.condicoes || '', 1000),
      tipo_beneficio: tipo,
      valor_cents: tipo.includes('percentual') || tipo === 'primeira_compra' || tipo === 'recompra' || tipo === 'retorno' || tipo === 'exclusivo' ? null : cents(valor),
      percentual: tipo.includes('percentual') ? percentual : null,
      compra_minima_cents: compraMinima,
      desconto_maximo_cents: descontoMaximo != null && Number.isSafeInteger(descontoMaximo) ? descontoMaximo : null,
      quantidade_total: quantidade,
      limite_por_cliente: limiteCliente,
      limite_utilizacoes_cliente: limiteUso,
      publico_beneficiado: clean(body.publicoBeneficiado || 'todos', 60),
      publicacao_status: status,
      distribuicao,
      acumula: body.acumula === true,
      orcamento_cents: orcamento != null && Number.isSafeInteger(orcamento) ? orcamento : null,
      inicio_em: inicio,
      termino_em: termino,
      vigencia_indeterminada: body.vigenciaIndeterminada === true,
      condicoes: clean(body.condicoes || '', 1000),
      quantidade_compras: body.quantidadeCompras == null ? null : Number(body.quantidadeCompras),
      dias_inatividade: body.diasInatividade == null ? null : Number(body.diasInatividade),
      criado_por: clean(body.criadoPor || 'admin', 80)
    };
  }

  async function insertCampaign(db, body) {
    const c = normalizeCampaign(body);
    const r = await db.query(`INSERT INTO public.uk_cupom_campanhas
      (nome_campanha,nome_comercial,codigo,descricao,tipo_beneficio,valor_cents,percentual,compra_minima_cents,
       desconto_maximo_cents,quantidade_total,limite_por_cliente,limite_utilizacoes_cliente,publico_beneficiado,
       publicacao_status,distribuicao,acumula,orcamento_cents,inicio_em,termino_em,vigencia_indeterminada,condicoes,
       quantidade_compras,dias_inatividade,criado_por)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24)
      RETURNING *`,
      [c.nome_campanha,c.nome_comercial,c.codigo,c.descricao,c.tipo_beneficio,c.valor_cents,c.percentual,c.compra_minima_cents,
       c.desconto_maximo_cents,c.quantidade_total,c.limite_por_cliente,c.limite_utilizacoes_cliente,c.publico_beneficiado,
       c.publicacao_status,c.distribuicao,c.acumula,c.orcamento_cents,c.inicio_em,c.termino_em,c.vigencia_indeterminada,c.condicoes,
       c.quantidade_compras,c.dias_inatividade,c.criado_por]);
    const id = r.rows[0].id;
    for (const pid of (Array.isArray(body.produtos) ? body.produtos : [])) {
      await db.query('INSERT INTO public.uk_cupom_produtos(campanha_id,produto_id,variacao_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',
        [id, clean(pid?.id ?? pid, 250), clean(pid?.variacaoId ?? '', 160)]);
    }
    for (const categoria of (Array.isArray(body.categorias) ? body.categorias : [])) {
      await db.query('INSERT INTO public.uk_cupom_categorias(campanha_id,categoria) VALUES($1,$2) ON CONFLICT DO NOTHING',
        [id, clean(categoria, 120)]);
    }
    await db.query(`INSERT INTO public.uk_cupom_historico(campanha_id,acao,detalhes,administrador_usuario)
      VALUES($1,'criado',$2::jsonb,$3)`, [id, JSON.stringify({ status: c.publicacao_status }), String(db._user || 'admin')]);
    return r.rows[0];
  }

  router.use('/admin', auth, soAdmin);
  router.get('/admin/campanhas', wrap(async (req, res) => {
    await ensureReady();
    const busca = clean(req.query.busca || '', 120);
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(25, Math.max(1, Number(req.query.limit) || 25));
    const params = [busca ? `%${busca}%` : null, limit, (page - 1) * limit];
    const where = busca ? `WHERE c.excluido_em IS NULL AND (c.nome_campanha ILIKE $1 OR c.nome_comercial ILIKE $1 OR c.codigo ILIKE $1)` : 'WHERE c.excluido_em IS NULL';
    const count = await pool.query(`SELECT count(*)::int AS total FROM public.uk_cupom_campanhas c ${where}`, busca ? [params[0]] : []);
    const rows = await pool.query(`
      SELECT c.*,
        COALESCE((SELECT sum(u.quantidade_disponivel+u.quantidade_reservada+u.quantidade_utilizada) FROM public.uk_cupom_clientes u WHERE u.campanha_id=c.id),0)::int AS concedido,
        COALESCE((SELECT sum(u.quantidade_utilizada) FROM public.uk_cupom_clientes u WHERE u.campanha_id=c.id),0)::int AS utilizado,
        COALESCE((SELECT sum(u.quantidade_reservada) FROM public.uk_cupom_clientes u WHERE u.campanha_id=c.id),0)::int AS reservado
      FROM public.uk_cupom_campanhas c ${where}
      ORDER BY c.criado_em DESC LIMIT $${busca ? 2 : 1} OFFSET $${busca ? 3 : 2}`,
      busca ? params : [limit, (page - 1) * limit]);
    res.set('Cache-Control','no-store').json({ itens: rows.rows, page, limit, total: count.rows[0].total });
  }));

  router.post('/admin/campanhas', wrap(async (req, res) => {
    await ensureReady();
    const db = await pool.connect();
    db._user = req.user.usuario;
    try {
      await db.query('BEGIN');
      const row = await insertCampaign(db, req.body);
      await db.query('COMMIT');
      res.status(201).json({ campanha: row });
    } catch (error) {
      await db.query('ROLLBACK').catch(()=>{});
      throw error;
    } finally { db.release(); }
  }));

  router.patch('/admin/campanhas/:id', wrap(async (req, res) => {
    await ensureReady();
    const id = clean(req.params.id, 40);
    const db = await pool.connect();
    try {
      await db.query('BEGIN');
      const old = await db.query('SELECT * FROM public.uk_cupom_campanhas WHERE id=$1 AND excluido_em IS NULL FOR UPDATE',[id]);
      if (!old.rowCount) return res.status(404).json({ erro:'Campanha não encontrada.' });
      if (old.rows[0].publicacao_status !== 'rascunho' && req.body.condicoes == null) {
        await db.query(`INSERT INTO public.uk_cupom_historico(campanha_id,acao,detalhes,administrador_usuario)
          VALUES($1,'alteracao_bloqueada',$2::jsonb,$3)`,[id,JSON.stringify({ motivo:'Campanhas publicadas preservam condições vinculadas.' }),req.user.usuario]);
        await db.query('COMMIT');
        return res.status(409).json({ erro:'Campanha publicada não pode alterar condições vinculadas a pedidos. Duplique-a para criar uma nova campanha.' });
      }
      const c = normalizeCampaign({...old.rows[0], ...req.body,
        nomeComercial:req.body.nomeComercial ?? old.rows[0].nome_comercial,
        nomeCampanha:req.body.nomeCampanha ?? old.rows[0].nome_campanha,
        codigo:req.body.codigo ?? old.rows[0].codigo,
        tipoBeneficio:req.body.tipoBeneficio ?? old.rows[0].tipo_beneficio,
        status:req.body.status ?? old.rows[0].publicacao_status,
        distribuicao:req.body.distribuicao ?? old.rows[0].distribuicao});
      await db.query(`UPDATE public.uk_cupom_campanhas SET
        nome_campanha=$2,nome_comercial=$3,codigo=$4,descricao=$5,tipo_beneficio=$6,valor_cents=$7,percentual=$8,
        compra_minima_cents=$9,desconto_maximo_cents=$10,quantidade_total=$11,limite_por_cliente=$12,
        limite_utilizacoes_cliente=$13,publico_beneficiado=$14,publicacao_status=$15,distribuicao=$16,
        acumula=$17,orcamento_cents=$18,inicio_em=$19,termino_em=$20,vigencia_indeterminada=$21,condicoes=$22,
        quantidade_compras=$23,dias_inatividade=$24,atualizado_em=now() WHERE id=$1`,
        [id,c.nome_campanha,c.nome_comercial,c.codigo,c.descricao,c.tipo_beneficio,c.valor_cents,c.percentual,
         c.compra_minima_cents,c.desconto_maximo_cents,c.quantidade_total,c.limite_por_cliente,c.limite_utilizacoes_cliente,
         c.publico_beneficiado,c.publicacao_status,c.distribuicao,c.acumula,c.orcamento_cents,c.inicio_em,c.termino_em,
         c.vigencia_indeterminada,c.condicoes,c.quantidade_compras,c.dias_inatividade]);
      await db.query(`INSERT INTO public.uk_cupom_historico(campanha_id,acao,detalhes,administrador_usuario)
        VALUES($1,'atualizado',$2::jsonb,$3)`,[id,JSON.stringify(req.body),req.user.usuario]);
      await db.query('COMMIT');
      res.json({ ok:true });
    } catch(error){ await db.query('ROLLBACK').catch(()=>{}); throw error; } finally { db.release(); }
  }));

  router.post('/admin/campanhas/:id/distribuir', wrap(async (req, res) => {
    await ensureReady();
    const id = clean(req.params.id, 40);
    const users = Array.isArray(req.body.usuarios) ? req.body.usuarios : [];
    if (!users.length) return res.status(400).json({ erro:'Selecione pelo menos um cliente.' });
    const db = await pool.connect();
    try {
      await db.query('BEGIN');
      const c = await db.query('SELECT * FROM public.uk_cupom_campanhas WHERE id=$1 AND excluido_em IS NULL FOR UPDATE',[id]);
      if (!c.rowCount) return res.status(404).json({ erro:'Campanha não encontrada.' });
      let concedidos = 0;
      for (const u of users) {
        const usuario = clean(u?.usuario ?? u, 160);
        if (!usuario) continue;
        const perfil = clean(u?.perfil || 'cliente', 20);
        const r = await db.query(`INSERT INTO public.uk_cupom_clientes(campanha_id,perfil,usuario,quantidade_disponivel)
          VALUES($1,$2,$3,$4)
          ON CONFLICT(campanha_id,perfil,usuario) DO UPDATE
          SET quantidade_disponivel=public.uk_cupom_clientes.quantidade_disponivel+$4
          WHERE public.uk_cupom_clientes.quantidade_disponivel+public.uk_cupom_clientes.quantidade_reservada+public.uk_cupom_clientes.quantidade_utilizada<$5
          RETURNING id`,
          [id,perfil,usuario,Math.max(1,c.rows[0].limite_por_cliente),c.rows[0].quantidade_total || 2147483647]);
        if (r.rowCount) concedidos++;
      }
      await db.query(`INSERT INTO public.uk_cupom_historico(campanha_id,acao,detalhes,administrador_usuario)
        VALUES($1,'distribuicao',$2::jsonb,$3)`,[id,JSON.stringify({ concedidos, usuarios:users.length }),req.user.usuario]);
      await db.query('COMMIT');
      res.json({ ok:true, concedidos });
    } catch(error){ await db.query('ROLLBACK').catch(()=>{}); throw error; } finally { db.release(); }
  }));

  router.get('/publicos', wrap(async (req, res) => {
    await ensureReady();
    const r = await pool.query(`SELECT id,nome_comercial,codigo,descricao,tipo_beneficio,valor_cents,percentual,
      compra_minima_cents,desconto_maximo_cents,quantidade_total,distribuicao,inicio_em,termino_em,vigencia_indeterminada,
      condicoes
      FROM public.uk_cupom_campanhas
      WHERE publicacao_status='ativo' AND excluido_em IS NULL
        AND distribuicao IN ('publica','codigo','coletiva')
        AND (vigencia_indeterminada OR (inicio_em IS NULL OR inicio_em<=now()) AND (termino_em IS NULL OR termino_em>=now()))
      ORDER BY criado_em DESC LIMIT 100`);
    res.set('Cache-Control','no-store').json({ itens:r.rows });
  }));

  router.use('/carteira', auth);
  router.get('/carteira', wrap(async (req, res) => {
    await ensureReady();
    const r = await pool.query(`SELECT c.id,c.quantidade_disponivel,c.quantidade_reservada,c.quantidade_utilizada,
      c.validade_individual_em,a.id AS campanha_id,a.nome_comercial,a.codigo,a.tipo_beneficio,a.valor_cents,a.percentual,
      a.compra_minima_cents,a.desconto_maximo_cents,a.termino_em,a.condicoes,a.distribuicao
      FROM public.uk_cupom_clientes c JOIN public.uk_cupom_campanhas a ON a.id=c.campanha_id
      WHERE c.usuario=$1 AND c.perfil=$2 AND c.quantidade_disponivel+c.quantidade_reservada+c.quantidade_utilizada>0
      ORDER BY c.concedido_em DESC`,[req.user.usuario,req.user.perfil]);
    res.set('Cache-Control','no-store').json({ itens:r.rows });
  }));

  router.post('/resgatar', auth, wrap(async (req, res) => {
    await ensureReady();
    const codigo = clean(req.body.codigo,50).replace(/\s+/g,'').toUpperCase();
    if (!codigo) return res.status(400).json({ erro:'Informe o código do cupom.' });
    const db = await pool.connect();
    try {
      await db.query('BEGIN');
      const c = await db.query(`SELECT * FROM public.uk_cupom_campanhas
        WHERE lower(codigo)=lower($1) AND excluido_em IS NULL
          AND publicacao_status='ativo' AND distribuicao IN ('publica','codigo','coletiva')
          AND (vigencia_indeterminada OR (inicio_em IS NULL OR inicio_em<=now()) AND (termino_em IS NULL OR termino_em>=now()))
        FOR UPDATE`,[codigo]);
      if (!c.rowCount) return res.status(404).json({ erro:'Cupom inexistente, expirado ou indisponível.' });
      const row = c.rows[0];
      const r = await db.query(`INSERT INTO public.uk_cupom_clientes(campanha_id,perfil,usuario,quantidade_disponivel)
        VALUES($1,$2,$3,1) ON CONFLICT(campanha_id,perfil,usuario) DO UPDATE
        SET quantidade_disponivel=public.uk_cupom_clientes.quantidade_disponivel+1
        WHERE public.uk_cupom_clientes.quantidade_disponivel<=$4
        RETURNING id`,[row.id,req.user.perfil,req.user.usuario,row.limite_por_cliente]);
      if (!r.rowCount) return res.status(409).json({ erro:'Você já atingiu o limite deste cupom.' });
      await db.query(`INSERT INTO public.uk_cupom_historico(campanha_id,carteira_id,perfil,usuario,acao,detalhes)
        VALUES($1,$2,$3,$4,'resgate',$5::jsonb)`,[row.id,r.rows[0].id,req.user.perfil,req.user.usuario,JSON.stringify({ codigo })]);
      await db.query('COMMIT');
      res.status(201).json({ ok:true, nomeComercial:row.nome_comercial });
    } catch(error){ await db.query('ROLLBACK').catch(()=>{}); throw error; } finally { db.release(); }
  }));

  router.post('/reservar', auth, wrap(async (req, res) => {
    await ensureReady();
    const codigo = clean(req.body.codigo,50).replace(/\s+/g,'').toUpperCase();
    const pedidoId = clean(req.body.pedidoId,40) || null;
    const chave = clean(req.body.chaveIdempotencia,40);
    if (!codigo || !/^[0-9a-f-]{36}$/i.test(chave)) return res.status(400).json({ erro:'Código e chave de idempotência válidos são obrigatórios.' });
    const db = await pool.connect();
    try {
      await db.query('BEGIN');
      const old = await db.query(`SELECT r.* FROM public.uk_cupom_reservas r
        JOIN public.uk_cupom_campanhas c ON c.id=r.campanha_id
        WHERE r.chave_idempotencia=$1 AND lower(c.codigo)=lower($2)`,[chave,codigo]);
      if (old.rowCount) { await db.query('COMMIT'); return res.json({ ok:true, reserva:old.rows[0], duplicada:true }); }
      const c = await db.query(`SELECT c.* FROM public.uk_cupom_campanhas c
        WHERE lower(c.codigo)=lower($1) AND c.publicacao_status='ativo' AND c.excluido_em IS NULL
          AND (c.vigencia_indeterminada OR (c.inicio_em IS NULL OR c.inicio_em<=now()) AND (c.termino_em IS NULL OR c.termino_em>=now()))
        FOR UPDATE`,[codigo]);
      if (!c.rowCount) return res.status(409).json({ erro:'Cupom não está vigente.' });
      const carteira = await db.query(`SELECT * FROM public.uk_cupom_clientes
        WHERE campanha_id=$1 AND perfil=$2 AND usuario=$3 FOR UPDATE`,
        [c.rows[0].id,req.user.perfil,req.user.usuario]);
      if (!carteira.rowCount || Number(carteira.rows[0].quantidade_disponivel)<1) return res.status(409).json({ erro:'Este benefício não está disponível na sua carteira.' });
      await db.query(`UPDATE public.uk_cupom_clientes SET quantidade_disponivel=quantidade_disponivel-1,
        quantidade_reservada=quantidade_reservada+1, atualizado_em=now()
        WHERE id=$1`,[carteira.rows[0].id]);
      const reserva = await db.query(`INSERT INTO public.uk_cupom_reservas
        (campanha_id,carteira_id,pedido_id,chave_idempotencia,quantidade,status,reserva_expira_em)
        VALUES($1,$2,$3,$4,1,'reservada',now()+interval '30 minutes') RETURNING *`,
        [c.rows[0].id,carteira.rows[0].id,pedidoId||null,chave]);
      await db.query(`INSERT INTO public.uk_cupom_utilizacoes
        (reserva_id,campanha_id,carteira_id,pedido_id,perfil,usuario,status)
        VALUES($1,$2,$3,$4,$5,$6,'reservada')`,
        [reserva.rows[0].id,c.rows[0].id,carteira.rows[0].id,pedidoId||null,req.user.perfil,req.user.usuario]);
      await db.query(`INSERT INTO public.uk_cupom_historico(campanha_id,carteira_id,pedido_id,perfil,usuario,acao,detalhes)
        VALUES($1,$2,$3,$4,$5,'reservado',$6::jsonb)`,
        [c.rows[0].id,carteira.rows[0].id,pedidoId||null,req.user.perfil,req.user.usuario,JSON.stringify({ chave,chavePedido:pedidoId })]);
      await db.query('COMMIT');
      res.status(201).json({ ok:true, reserva:reserva.rows[0] });
    } catch(error){ await db.query('ROLLBACK').catch(()=>{}); throw error; } finally { db.release(); }
  }));

  router.post('/validar', wrap(async (req, res) => {
    await ensureReady();
    const codigo = clean(req.body.codigo,50).replace(/\s+/g,'').toUpperCase();
    const subtotalCents = cents(req.body.subtotal || 0);
    const freteCents = cents(req.body.freteOriginal || 0);
    const r = await pool.query(`SELECT * FROM public.uk_cupom_campanhas
      WHERE lower(codigo)=lower($1) AND publicacao_status='ativo' AND excluido_em IS NULL
        AND (vigencia_indeterminada OR (inicio_em IS NULL OR inicio_em<=now()) AND (termino_em IS NULL OR termino_em>=now()))`,
      [codigo]);
    if (!r.rowCount) return res.status(404).json({ valido:false, erro:'Cupom inexistente ou expirado.' });
    const c = r.rows[0];
    if (subtotalCents < Number(c.compra_minima_cents || 0)) return res.status(409).json({ valido:false, erro:`Compra mínima de R$ ${money(c.compra_minima_cents)}.` });
    let descontoProdutoCents = 0, descontoFreteCents = 0;
    if (c.tipo_beneficio === 'frete_integral') descontoFreteCents = freteCents;
    if (c.tipo_beneficio === 'frete_percentual') descontoFreteCents = Math.min(freteCents, Math.round(freteCents * Number(c.percentual || 0) / 100));
    if (c.tipo_beneficio === 'frete_valor') descontoFreteCents = Math.min(freteCents, Number(c.valor_cents || 0));
    if (c.tipo_beneficio === 'frete_reduzido') descontoFreteCents = Math.max(0, freteCents - Number(c.valor_cents || 0));
    if (c.tipo_beneficio === 'produto_percentual') descontoProdutoCents = Math.min(subtotalCents, Math.round(subtotalCents * Number(c.percentual || 0) / 100));
    if (c.tipo_beneficio === 'produto_valor') descontoProdutoCents = Math.min(subtotalCents, Number(c.valor_cents || 0));
    if (c.desconto_maximo_cents != null) descontoProdutoCents = Math.min(descontoProdutoCents, Number(c.desconto_maximo_cents));
    const freteFinalCents = Math.max(0, freteCents - descontoFreteCents);
    const totalCents = Math.max(0, subtotalCents - descontoProdutoCents + freteFinalCents);
    res.json({ valido:true, campanha:{id:c.id,nome:c.nome_comercial,codigo:c.codigo,tipo:c.tipo_beneficio,condicoes:c.condicoes},
      produtoSubtotalCents:subtotalCents,freteOriginalCents:freteCents,descontoProdutoCents,descontoFreteCents,
      freteFinalCents,totalCents,produtoSubtotal:money(subtotalCents),freteOriginal:money(freteCents),
      descontoProduto:money(descontoProdutoCents),descontoFrete:money(descontoFreteCents),
      freteFinal:money(freteFinalCents),total:money(totalCents)});
  }));

  router.use('/fretes/configurar', auth, soAdmin);
  router.post('/fretes/configurar', wrap(async (req, res) => {
    await ensureReady();
    // Placeholder funcional seguro: exige migração e guarda os modos sem reprecificar catálogo.
    const modalidades = Array.isArray(req.body.modalidades) ? req.body.modalidades : [];
    const db = await pool.connect();
    try {
      await db.query('BEGIN');
      for (const m of modalidades) {
        const modalidade = clean(m.modalidade,40);
        if (!['fornecedor_gratis','incorporado_preco','cobrado_separadamente','calculado_cep','subsidiado_parcial','subsidiado_integral'].includes(modalidade)) throw Object.assign(new Error('Modalidade de frete inválida.'),{status:400});
        await db.query(`INSERT INTO public.uk_frete_modalidades(modalidade,nome,ativo,referencia_cents,subsidio_cents,custo_interno_cents,observacao)
          VALUES($1,$2,$3,$4,$5,$6,$7)
          ON CONFLICT DO NOTHING`,
          [modalidade,clean(m.nome || modalidade,120),m.ativo !== false, cents(m.referencia || 0),
           cents(m.subsidio || 0), m.custoInterno == null ? null : cents(m.custoInterno), clean(m.observacao || '',1000)]);
      }
      await db.query('COMMIT');
      res.json({ ok:true });
    } catch(error){ await db.query('ROLLBACK').catch(()=>{}); throw error; } finally { db.release(); }
  }));

  router.get('/fretes/configurar', wrap(async (req, res) => {
    await ensureReady();
    const r = await pool.query('SELECT * FROM public.uk_frete_modalidades ORDER BY criado_em');
    res.json({ itens:r.rows });
  }));

  return router;
}

module.exports = { createCouponRouter };
