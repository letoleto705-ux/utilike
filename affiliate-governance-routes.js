'use strict';

const { Router } = require('express');
const { getConfig } = require('./precificacao-central');
const { getActiveExtraCampaign } = require('./affiliate-extra');

module.exports = function affiliateGovernanceRoutes({ pool, auth, soAdmin }) {
  const router = Router();
  const wrap = fn => (req, res, next) => Promise.resolve().then(() => fn(req, res, next)).catch(next);
  const text = (value, max = 240) => String(value ?? '').trim().slice(0, max);
  const user = value => text(value, 80).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '-');
  const status = value => {
    const raw = String(value || '').toUpperCase();
    if (raw === 'APROVADO' || raw === 'ATIVO') return 'ativo';
    if (raw === 'PENDENTE' || raw === 'EM_ANALISE') return 'em_analise';
    if (raw === 'SUSPENSO') return 'suspenso';
    if (raw === 'DESATIVADO') return 'desativado';
    if (raw === 'EXCLUIDO' || raw === 'REMOVIDO') return 'excluido';
    return raw.toLowerCase() || 'em_analise';
  };
  const dbStatus = value => ({ ativo: 'ATIVO', em_analise: 'EM_ANALISE', negado: 'NEGADO', suspenso: 'SUSPENSO', desativado: 'DESATIVADO', excluido: 'EXCLUIDO' }[value] || null);
  const notify = async (usuario, next) => {
    const conta = await pool.query('SELECT 1 FROM public.contas WHERE usuario=$1', [usuario]);
    if (!conta.rowCount) return;
    const client = await pool.query('INSERT INTO public.vitrine_clientes(usuario) VALUES($1) ON CONFLICT(usuario) DO UPDATE SET usuario=EXCLUDED.usuario RETURNING id', [usuario]);
    const labels = { ativo: 'aprovada', negado: 'negada', suspenso: 'suspensa', desativado: 'desativada' };
    await pool.query(`INSERT INTO public.vitrine_notificacoes(cliente_id,tipo,titulo,corpo,evento_chave) VALUES($1,'aviso',$2,$3,$4) ON CONFLICT(cliente_id,evento_chave) DO NOTHING`, [client.rows[0].id, 'Atualização da afiliação', `Sua solicitação de afiliação foi ${labels[next] || next}.`, `afiliacao:${usuario}:${next}`]);
  };
  const eligible = value => status(value) === 'ativo';
  const reason = value => text(value, 500);

  router.get('/admin/comissao-extra', auth, soAdmin, wrap(async (req, res) => {
    const cfg = await getConfig(pool);
    const campanhas = await pool.query(`SELECT id,identificador,inicio_em,termino_em,status,percentual_extra,criado_em,atualizado_em,criado_por,atualizado_por
      FROM public.afiliado_comissao_extra_campanhas ORDER BY inicio_em DESC, criado_em DESC LIMIT 100`);
    res.set('Cache-Control', 'no-store').json({ percentualConfigurado: cfg.comissaoExtra, campanhas: campanhas.rows, ativa: await getActiveExtraCampaign(pool) });
  }));

  router.post('/admin/comissao-extra', auth, soAdmin, wrap(async (req, res) => {
    const cfg = await getConfig(pool);
    const identificador = text(req.body?.identificador, 100);
    const inicio = new Date(req.body?.inicioEm), termino = new Date(req.body?.terminoEm);
    const statusNovo = String(req.body?.status || 'DESATIVADA').toUpperCase();
    if (!identificador || !Number.isFinite(+inicio) || !Number.isFinite(+termino) || termino <= inicio || !['ATIVA', 'DESATIVADA'].includes(statusNovo)) return res.status(400).json({ erro: 'Identificador, período ou status inválido.' });
    const percentual = Number(cfg.comissaoExtra);
    if (!Number.isFinite(percentual) || percentual < 0 || percentual > 100) return res.status(400).json({ erro: 'Configure um percentual de Comissão Extra válido na Precificação Central.' });
    const normal = Number(cfg.comissaoDireta) + Number(cfg.comissaoIndireta1) + Number(cfg.comissaoIndireta2);
    if (statusNovo === 'ATIVA' && normal + percentual > 100) return res.status(400).json({ erro: 'A Comissão Extra não pode ser ativada: a soma dos percentuais ultrapassa 100%.' });
    const overlap = await pool.query(`SELECT 1 FROM public.afiliado_comissao_extra_campanhas WHERE status='ATIVA' AND inicio_em < $2 AND termino_em > $1 LIMIT 1`, [inicio, termino]);
    if (statusNovo === 'ATIVA' && overlap.rowCount) return res.status(409).json({ erro: 'Já existe uma Comissão Extra ativa no período informado.' });
    const admin = user(req.user.usuario);
    const result = await pool.query(`INSERT INTO public.afiliado_comissao_extra_campanhas(identificador,inicio_em,termino_em,status,percentual_extra,criado_por,atualizado_por)
      VALUES($1,$2,$3,$4,$5,$6,$6) RETURNING *`, [identificador, inicio, termino, statusNovo, percentual, admin]);
    res.status(201).json({ ok: true, campanha: result.rows[0] });
  }));

  router.patch('/admin/comissao-extra/:id/desativar', auth, soAdmin, wrap(async (req, res) => {
    const id=String(req.params.id);
    if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id))return res.status(400).json({ erro:'Identificador inválido.' });
    const result=await pool.query(`UPDATE public.afiliado_comissao_extra_campanhas
      SET status='DESATIVADA',atualizado_por=$2,atualizado_em=now()
      WHERE id=$1 AND status='ATIVA' RETURNING id,status`,[id,user(req.user.usuario)]);
    if(!result.rowCount)return res.status(409).json({ erro:'Campanha já desativada ou indisponível.' });
    res.set('Cache-Control','no-store').json({ok:true,campanha:result.rows[0]});
  }));

  router.get('/status', auth, wrap(async (req, res) => {
    if (req.user.perfil === 'admin') return res.json({ perfil: 'admin', status: 'central', nome: 'Administrador (Central)' });
    const row = (await pool.query(`SELECT a.id,a.usuario,a.nome,a.status,a.status_motivo,a.solicitacao_em,a.aprovado_em,
        a.termos_versao,a.termos_aceitos_em,a.patrocinador_id,a.patrocinador_origem,a.patrocinador_registrado_em,
        p.usuario AS patrocinador_usuario,p.nome AS patrocinador_nome
      FROM public.afiliados a LEFT JOIN public.afiliados p ON lower(p.id)=lower(a.patrocinador_id) OR p.usuario=a.patrocinador_id
      WHERE a.usuario=$1 LIMIT 1`, [user(req.user.usuario)])).rows[0];
    if (!row) return res.json({ perfil: 'cliente', status: 'nao_solicitada' });
    res.set('Cache-Control', 'no-store').json({ ...row, status: status(row.status), patrocinadorNome: row.patrocinador_nome || 'Central (Administrador)', patrocinadorUsuario: row.patrocinador_usuario || 'admin' });
  }));

  router.post('/termos', auth, wrap(async (req, res) => {
    if (req.user.perfil === 'admin') return res.status(400).json({ erro: 'A Central não participa como afiliada.' });
    const versao = text(req.body?.versao || 'afiliados-v1', 50);
    const row = (await pool.query('SELECT id,usuario FROM public.afiliados WHERE usuario=$1', [user(req.user.usuario)])).rows[0];
    if (!row) return res.status(404).json({ erro: 'Solicitação de afiliação não encontrada.' });
    await pool.query(`INSERT INTO public.afiliado_termos_aceites(afiliado_id,usuario,versao,evidencia)
      VALUES($1,$2,$3,$4) ON CONFLICT(afiliado_id,versao) DO NOTHING`, [row.id, row.usuario, versao, text(req.body?.evidencia, 200)]);
    await pool.query('UPDATE public.afiliados SET termos_versao=$2,termos_aceitos_em=COALESCE(termos_aceitos_em,now()) WHERE id=$1', [row.id, versao]);
    res.json({ ok: true, versao });
  }));

  router.get('/admin/afiliados', auth, soAdmin, wrap(async (req, res) => {
    const page = Math.max(1, Number(req.query.page || 1) || 1), limit = Math.min(100, Math.max(1, Number(req.query.limit || 50) || 50));
    const q = text(req.query.q, 120).replace(/^@/, ''), wanted = req.query.status ? status(req.query.status) : '';
    const params = [], conditions = [];
    if (q) { params.push(`%${q}%`); conditions.push(`(a.usuario ILIKE $${params.length} OR a.id ILIKE $${params.length} OR a.nome ILIKE $${params.length} OR a.email ILIKE $${params.length} OR a.cpf ILIKE $${params.length})`); }
    if (wanted) { params.push(dbStatus(wanted) || wanted.toUpperCase()); conditions.push(`a.status=$${params.length}`); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const count = await pool.query(`SELECT count(*)::int AS total FROM public.afiliados a ${where}`, params);
    params.push(limit, (page - 1) * limit);
    const rows = await pool.query(`SELECT a.id,a.usuario,a.nome,a.email,a.cpf,a.telefone,a.pix,a.criado_em,a.solicitacao_em,a.status,a.status_motivo,a.aprovado_em,a.aprovado_por,a.desativado_em,a.desativado_por,a.patrocinador_id,a.patrocinador_origem,p.usuario AS patrocinador_usuario,p.nome AS patrocinador_nome
      FROM public.afiliados a LEFT JOIN public.afiliados p ON lower(p.id)=lower(a.patrocinador_id) OR p.usuario=a.patrocinador_id ${where} ORDER BY a.criado_em DESC,a.id LIMIT $${params.length - 1} OFFSET $${params.length}`, params);
    const counts = await pool.query(`SELECT lower(CASE WHEN status IN ('APROVADO','ATIVO') THEN 'ativo' WHEN status IN ('PENDENTE','EM_ANALISE') THEN 'em_analise' ELSE status END) AS status,count(*)::int AS total FROM public.afiliados GROUP BY 1`);
    res.set('Cache-Control', 'no-store').json({ page, limit, total: count.rows[0].total, counts: counts.rows, afiliados: rows.rows.map(row => ({ ...row, status: status(row.status), patrocinadorUsuario: row.patrocinador_usuario || 'admin', patrocinadorNome: row.patrocinador_nome || 'Central (Administrador)' })) });
  }));

  router.get('/admin/rede', auth, soAdmin, wrap(async (req, res) => {
    const q = text(req.query.q, 100).replace(/^@/, ''), params = [];
    const filter = q ? 'WHERE usuario ILIKE $1 OR id ILIKE $1 OR nome ILIKE $1' : '';
    if (q) params.push(`%${q}%`);
    const rows = await pool.query(`WITH RECURSIVE arvore AS (
      SELECT a.id,a.usuario,a.nome,a.patrocinador_id,1 AS profundidade FROM public.afiliados a WHERE lower(a.patrocinador_id)='admin'
      UNION ALL SELECT f.id,f.usuario,f.nome,f.patrocinador_id,arvore.profundidade+1 FROM public.afiliados f JOIN arvore ON lower(f.patrocinador_id)=lower(arvore.id) WHERE arvore.profundidade<1000
    ) SELECT * FROM arvore ${filter} ORDER BY profundidade,nome,usuario`, params);
    res.json({ afiliados: rows.rows });
  }));

  router.get('/admin/afiliados/:id/impacto', auth, soAdmin, wrap(async (req, res) => {
    const id = text(req.params.id, 100);
    const a = (await pool.query(`SELECT a.id,a.usuario,a.nome,a.status,a.patrocinador_id,p.usuario AS patrocinador_usuario,p.nome AS patrocinador_nome FROM public.afiliados a LEFT JOIN public.afiliados p ON lower(p.id)=lower(a.patrocinador_id) OR p.usuario=a.patrocinador_id WHERE a.id=$1`, [id])).rows[0];
    if (!a) return res.status(404).json({ erro: 'Afiliado não encontrado.' });
    const descendants = await pool.query(`WITH RECURSIVE arvore AS (SELECT id FROM public.afiliados WHERE lower(patrocinador_id)=lower($1) UNION ALL SELECT f.id FROM public.afiliados f JOIN arvore x ON lower(f.patrocinador_id)=lower(x.id)) SELECT count(*)::int AS total FROM arvore`, [a.id]);
    const pending = await pool.query(`SELECT COALESCE(sum(valor),0) AS total FROM public.afiliado_comissoes_controle WHERE afiliado_usuario=$1 AND situacao IN ('pendente','analise')`, [a.usuario]);
    res.set('Cache-Control', 'no-store').json({ afiliado:{id:a.id,usuario:a.usuario,nome:a.nome,status:status(a.status),patrocinadorUsuario:a.patrocinador_usuario||'admin',patrocinadorNome:a.patrocinador_nome||'Central (Administrador)'}, descendentesDiretosEIndiretos:descendants.rows[0]?.total||0, pendenciasFinanceiras:Number(pending.rows[0]?.total||0), consequencias:['novas atribuições remuneradas serão bloqueadas','histórico, patrocinador e descendentes serão preservados','a posição financeira inelegível será substituída pela Central'] });
  }));

  router.patch('/admin/afiliados/:id/status', auth, soAdmin, wrap(async (req, res) => {
    const next = status(req.body?.status), value = dbStatus(next), why = reason(req.body?.motivo);
    if (!value || !['ativo', 'negado', 'suspenso', 'desativado'].includes(next)) return res.status(400).json({ erro: 'Status administrativo inválido.' });
    if ((next === 'suspenso' || next === 'desativado') && why.length < 3) return res.status(400).json({ erro: 'Informe o motivo administrativo.' });
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const before = (await client.query('SELECT id,usuario,status FROM public.afiliados WHERE id=$1 FOR UPDATE', [text(req.params.id, 100)])).rows[0];
      if (!before) { await client.query('ROLLBACK'); return res.status(404).json({ erro: 'Afiliado não encontrado.' }); }
      if (status(before.status) === 'excluido') { await client.query('ROLLBACK'); return res.status(409).json({ erro: 'Participação excluída permanentemente não pode ser reativada por esta rota.' }); }
      const updated = await client.query(`UPDATE public.afiliados SET status=$2,status_motivo=$3,aprovado_em=CASE WHEN $2='ATIVO' THEN COALESCE(aprovado_em,now()) ELSE aprovado_em END,aprovado_por=CASE WHEN $2='ATIVO' THEN $4 ELSE aprovado_por END,desativado_em=CASE WHEN $2='DESATIVADO' THEN now() ELSE desativado_em END,desativado_por=CASE WHEN $2='DESATIVADO' THEN $4 ELSE desativado_por END WHERE id=$1 RETURNING id,usuario,status,status_motivo,aprovado_em,desativado_em`, [before.id, value, why, user(req.user.usuario)]);
      await client.query('INSERT INTO public.afiliado_auditoria(afiliado_id,administrador_usuario,acao,status_anterior,status_novo,motivo) VALUES($1,$2,$3,$4,$5,$6)', [before.id, user(req.user.usuario), next === 'ativo' ? 'aprovar_ou_reativar' : next, status(before.status), next, why]);
      await client.query('COMMIT');
      await notify(before.usuario, next).catch(() => {});
      res.json({ ok: true, afiliado: { ...updated.rows[0], status: next } });
    } catch (error) { await client.query('ROLLBACK').catch(() => {}); throw error; } finally { client.release(); }
  }));

  router.post('/admin/afiliados/:id/excluir', auth, soAdmin, wrap(async (req, res) => {
    const why = reason(req.body?.motivo);
    if (why.length < 3 || req.body?.confirmar !== true) return res.status(400).json({ erro: 'Confirme a exclusão permanente e informe o motivo.' });
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const before = (await client.query('SELECT id,usuario,status FROM public.afiliados WHERE id=$1 FOR UPDATE', [text(req.params.id, 100)])).rows[0];
      if (!before) { await client.query('ROLLBACK'); return res.status(404).json({ erro: 'Afiliado não encontrado.' }); }
      if (status(before.status) === 'excluido') { await client.query('ROLLBACK'); return res.status(409).json({ erro: 'Afiliado já excluído.' }); }
      const updated = await client.query(`UPDATE public.afiliados SET status='EXCLUIDO',status_motivo=$2,desativado_em=COALESCE(desativado_em,now()),desativado_por=$3 WHERE id=$1 RETURNING id,usuario,status,status_motivo,desativado_em`, [before.id, why, user(req.user.usuario)]);
      await client.query('INSERT INTO public.afiliado_auditoria(afiliado_id,administrador_usuario,acao,status_anterior,status_novo,motivo) VALUES($1,$2,$3,$4,$5,$6)', [before.id, user(req.user.usuario), 'excluir_permanente', status(before.status), 'excluido', why]);
      await client.query('COMMIT');
      res.json({ ok:true, afiliado:{...updated.rows[0],status:'excluido'} });
    } catch (error) { await client.query('ROLLBACK').catch(() => {}); throw error; } finally { client.release(); }
  }));

  router.get('/admin/comissoes/analise', auth, soAdmin, wrap(async (req, res) => {
    const rows = await pool.query(`SELECT * FROM public.afiliado_comissoes_controle WHERE situacao='analise' ORDER BY criado_em DESC LIMIT 200`);
    res.json({ comissoes: rows.rows });
  }));
  router.patch('/admin/comissoes/analise/:id', auth, soAdmin, wrap(async (req, res) => {
    const next = text(req.body?.situacao, 30).toLowerCase();
    if (!['analise', 'aprovada', 'rejeitada'].includes(next)) return res.status(400).json({ erro: 'Decisão de comissão inválida.' });
    const result = await pool.query(`UPDATE public.afiliado_comissoes_controle SET situacao=$2,decidido_por=$3,decidido_em=now() WHERE id=$1 AND situacao='analise' RETURNING *`, [req.params.id, next, user(req.user.usuario)]);
    if (!result.rowCount) return res.status(409).json({ erro: 'Comissão inexistente ou já decidida.' });
    res.json({ ok: true, comissao: result.rows[0] });
  }));

  router.use((error, req, res, next) => { if (res.headersSent) return next(error); console.error('Affiliate governance', error); res.status(error.status || 500).json({ erro: error.status ? error.message : 'Falha na gestão de afiliados.' }); });
  return router;
};
