'use strict';

const crypto = require('crypto');
const { Router } = require('express');

const DECLARATION = 'Declaro que tive acesso ao Regulamento Geral do Programa de Afiliados Uti Like, li suas disposições e concordo com os termos e condições apresentados, identificados pela versão indicada neste documento.';

module.exports = function affiliateRegulationRoutes({ pool, auth, soAdmin, jwtSecret }) {
  const router = Router();
  const wrap = fn => (req, res, next) => Promise.resolve().then(() => fn(req, res, next)).catch(next);
  const text = (value, max = 500) => String(value ?? '').trim().slice(0, max);
  const actor = req => text(req.user?.usuario, 100).toLowerCase();
  const hash = content => crypto.createHash('sha256').update(String(content ?? ''), 'utf8').digest('hex');
  const csrf = (req, version) => crypto.createHmac('sha256', jwtSecret).update(`${actor(req)}:${version}`).digest('hex');
  const readingToken = (regulation, issuedAt = Date.now()) => {
    const payload = Buffer.from(JSON.stringify({ id: regulation.id, version: regulation.numero_versao, hash: regulation.conteudo_sha256, issuedAt }), 'utf8').toString('base64url');
    const signature = crypto.createHmac('sha256', jwtSecret).update(payload).digest('base64url');
    return `${payload}.${signature}`;
  };
  const verifyReadingToken = (token, regulation) => {
    try {
      const [payload, signature] = String(token || '').split('.');
      if (!payload || !signature || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(crypto.createHmac('sha256', jwtSecret).update(payload).digest('base64url')))) return false;
      const value = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      return value.id === regulation.id && value.version === regulation.numero_versao && value.hash === regulation.conteudo_sha256 && Date.now() - Number(value.issuedAt) <= 30 * 60 * 1000;
    } catch { return false; }
  };
  const isActive = status => ['ATIVO', 'APROVADO'].includes(String(status || '').toUpperCase());

  async function affiliate(req, client = pool) {
    if (req.user?.perfil !== 'afiliado') return null;
    return (await client.query('SELECT id,usuario,nome,status FROM public.afiliados WHERE usuario=$1 LIMIT 1', [actor(req)])).rows[0] || null;
  }

  async function current(client = pool) {
    return (await client.query(`SELECT id,numero_versao,titulo,conteudo,conteudo_sha256,criado_em,publicado_em,inicio_vigencia,status,aceite_obrigatorio
      FROM public.afiliado_regulamentos
      WHERE status='publicada' AND aceite_obrigatorio=true AND (inicio_vigencia IS NULL OR inicio_vigencia<=now())
      ORDER BY inicio_vigencia DESC NULLS LAST, publicado_em DESC LIMIT 1`)).rows[0] || null;
  }

  router.get('/regulamento/publico', wrap(async (req, res) => {
    const r = await current(pool);
    if (!r) return res.status(404).json({ erro: 'Ainda não existe regulamento publicado para o programa de afiliados.', codigo: 'REGULAMENTO_NAO_PUBLICADO' });
    res.set('Cache-Control', 'no-store').json({ regulamento: { id:r.id, numeroVersao:r.numero_versao, titulo:r.titulo, conteudo:r.conteudo, hash:r.conteudo_sha256, publicadoEm:r.publicado_em, inicioVigencia:r.inicio_vigencia }, declaracao: DECLARATION });
  }));

  router.post('/regulamento/publico/leitura', wrap(async (req, res) => {
    const r = await current(pool);
    if (!r) return res.status(404).json({ erro: 'Ainda não existe regulamento publicado para o programa de afiliados.', codigo: 'REGULAMENTO_NAO_PUBLICADO' });
    if (text(req.body?.numeroVersao, 80) !== r.numero_versao || text(req.body?.hash, 128) !== r.conteudo_sha256 || req.body?.checkboxSelecionado !== true) return res.status(409).json({ erro: 'A versão ou a confirmação de leitura não corresponde ao regulamento publicado.' });
    res.status(201).json({ ok:true, numeroVersao:r.numero_versao, hash:r.conteudo_sha256, leituraToken:readingToken(r) });
  }));

  async function acceptance(req, client = pool) {
    const a = await affiliate(req, client), r = await current(client);
    if (!a || !r) return { afiliado: a, regulamento: r, aceito: false };
    const row = (await client.query(`SELECT id,numero_versao,conteudo_sha256,aceito_em,mecanismo,checkbox_selecionado,situacao
      FROM public.afiliado_regulamento_aceites WHERE afiliado_id=$1 AND regulamento_id=$2 AND situacao='aceito'`, [a.id, r.id])).rows[0] || null;
    return { afiliado: a, regulamento: r, aceite: row, aceito: !!row && row.numero_versao === r.numero_versao && row.conteudo_sha256 === r.conteudo_sha256 && row.checkbox_selecionado === true };
  }

  router.get('/regulamento/status', auth, wrap(async (req, res) => {
    const result = await acceptance(req);
    if (req.user.perfil === 'admin') return res.json({ perfil: 'admin', aceito: true, declaracao: DECLARATION });
    if (!result.afiliado) return res.status(404).json({ erro: 'Afiliado não encontrado.' });
    if (!isActive(result.afiliado.status)) return res.status(403).json({ erro: 'O cadastro não está aprovado.', status: result.afiliado.status });
    const r = result.regulamento;
    res.set('Cache-Control', 'no-store').json({
      disponivel: !!r, aceito: result.aceito, obrigatorio: !!r?.aceite_obrigatorio,
      declaracao: DECLARATION,
      regulamento: r ? { id:r.id, numeroVersao:r.numero_versao, titulo:r.titulo, conteudo:r.conteudo, hash:r.conteudo_sha256, publicadoEm:r.publicado_em, inicioVigencia:r.inicio_vigencia } : null,
      csrfToken: r ? csrf(req, r.numero_versao) : null
    });
  }));

  router.post('/regulamento/aceite', auth, wrap(async (req, res) => {
    if (req.user.perfil !== 'afiliado') return res.status(403).json({ erro: 'Somente afiliados podem aceitar o regulamento.' });
    if (req.body?.checkboxSelecionado !== true) return res.status(400).json({ erro: 'Marque a declaração de ciência e concordância.' });
    const version = text(req.body?.numeroVersao, 80), token = text(req.get('x-uk-csrf'), 128);
    if (!version || !token || token !== csrf(req, version)) return res.status(403).json({ erro: 'Confirmação de segurança inválida. Recarregue o regulamento.' });
    const client = await pool.connect();
    try {
      const a = await affiliate(req, client), r = await current(client);
      if (!a) return res.status(404).json({ erro: 'Afiliado não encontrado.' });
      if (!isActive(a.status)) return res.status(403).json({ erro: 'O cadastro não está aprovado.' });
      if (!r || r.numero_versao !== version) return res.status(409).json({ erro: 'A versão do regulamento mudou. Recarregue a página.' });
      await client.query('BEGIN');
      const inserted = await client.query(`INSERT INTO public.afiliado_regulamento_aceites
        (afiliado_id,regulamento_id,numero_versao,conteudo_sha256,mecanismo,ip,user_agent,checkbox_selecionado)
        VALUES($1,$2,$3,$4,'checkbox_declaracao_explicita',$5,$6,true)
        ON CONFLICT(afiliado_id,regulamento_id) DO NOTHING RETURNING id,aceito_em`,
        [a.id, r.id, r.numero_versao, r.conteudo_sha256, req.ip || null, text(req.get('user-agent'), 1000)]);
      if (!inserted.rowCount) {
        await client.query('ROLLBACK');
        return res.status(409).json({ erro: 'Esta versão já possui aceite registrado.' });
      }
      await client.query(`INSERT INTO public.afiliado_regulamento_auditoria(regulamento_id,afiliado_id,acao,detalhes)
        VALUES($1,$2,'aceite_registrado',$3::jsonb)`, [r.id, a.id, JSON.stringify({ numeroVersao:r.numero_versao, hash:r.conteudo_sha256, mecanismo:'checkbox_declaracao_explicita' })]);
      await client.query('COMMIT');
      res.status(201).json({ ok:true, aceito:true, numeroVersao:r.numero_versao, aceitoEm:inserted.rows[0].aceito_em });
    } catch (error) { await client.query('ROLLBACK').catch(() => {}); throw error; } finally { client.release(); }
  }));

  router.get('/regulamento/versoes', auth, wrap(async (req, res) => {
    const rows = await pool.query(`SELECT id,numero_versao,titulo,conteudo,conteudo_sha256,criado_em,publicado_em,inicio_vigencia,status,aceite_obrigatorio
      FROM public.afiliado_regulamentos WHERE status IN ('publicada','revogada','substituida') ORDER BY criado_em DESC`);
    res.json({ versoes: rows.rows });
  }));

  router.get('/admin/regulamentos', auth, soAdmin, wrap(async (req, res) => {
    const rows = await pool.query(`SELECT r.*, (SELECT count(*)::int FROM public.afiliado_regulamento_aceites a WHERE a.regulamento_id=r.id AND a.situacao='aceito') AS aceites,
      (SELECT count(*)::int FROM public.afiliados f WHERE upper(f.status) IN ('ATIVO','APROVADO') AND r.aceite_obrigatorio AND NOT EXISTS (SELECT 1 FROM public.afiliado_regulamento_aceites a WHERE a.afiliado_id=f.id AND a.regulamento_id=r.id AND a.situacao='aceito')) AS pendentes
      FROM public.afiliado_regulamentos r ORDER BY r.criado_em DESC`);
    res.json({ regulamentos: rows.rows });
  }));

  router.post('/admin/regulamentos', auth, soAdmin, wrap(async (req, res) => {
    const version=text(req.body?.numeroVersao,80), title=text(req.body?.titulo,255), content=String(req.body?.conteudo||'');
    if (!version || !title || !content.trim()) return res.status(400).json({ erro:'Versão, título e conteúdo integral são obrigatórios.' });
    const result=await pool.query(`INSERT INTO public.afiliado_regulamentos(numero_versao,titulo,conteudo,conteudo_sha256,inicio_vigencia,aceite_obrigatorio,criado_por)
      VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *`, [version,title,content,hash(content),req.body?.inicioVigencia||null,(req.body?.aceiteObrigatorio===true||req.body?.aceiteObrigatorio==='on'),actor(req)]);
    res.status(201).json({ ok:true, regulamento:result.rows[0] });
  }));

  router.post('/admin/regulamentos/:id/publicar', auth, soAdmin, wrap(async (req, res) => {
    if (req.body?.confirmar !== true) return res.status(400).json({ erro:'A publicação exige confirmação administrativa explícita.' });
    const client=await pool.connect();
    try { await client.query('BEGIN'); const draft=(await client.query('SELECT * FROM public.afiliado_regulamentos WHERE id=$1 FOR UPDATE',[req.params.id])).rows[0];
      if(!draft){await client.query('ROLLBACK');return res.status(404).json({erro:'Regulamento não encontrado.'});} if(draft.status!=='rascunho'){await client.query('ROLLBACK');return res.status(409).json({erro:'Somente rascunhos podem ser publicados.'});}
      if(!draft.conteudo.trim()||draft.conteudo_sha256!==hash(draft.conteudo)){await client.query('ROLLBACK');return res.status(409).json({erro:'Conteúdo ausente ou hash inconsistente.'});}
      if(draft.aceite_obrigatorio) await client.query(`UPDATE public.afiliado_regulamentos SET status='substituida' WHERE status='publicada' AND aceite_obrigatorio=true`);
      const published=(await client.query(`UPDATE public.afiliado_regulamentos SET status='publicada',publicado_em=now(),publicado_por=$2,inicio_vigencia=COALESCE(inicio_vigencia,now()) WHERE id=$1 RETURNING *`,[draft.id,actor(req)])).rows[0];
      await client.query(`INSERT INTO public.afiliado_regulamento_auditoria(regulamento_id,administrador_usuario,acao,detalhes) VALUES($1,$2,'publicacao',$3::jsonb)`,[draft.id,actor(req),JSON.stringify({aceiteObrigatorio:published.aceite_obrigatorio})]); await client.query('COMMIT'); res.json({ok:true,regulamento:published});
    } catch(e){await client.query('ROLLBACK').catch(()=>{});throw e}finally{client.release()}
  }));

  router.get('/admin/regulamentos/:id/aceites', auth, soAdmin, wrap(async (req,res)=>{const rows=await pool.query(`SELECT a.id,a.afiliado_id,a.numero_versao,a.conteudo_sha256,a.aceito_em,a.mecanismo,a.ip,a.user_agent,a.checkbox_selecionado,a.situacao,f.usuario,f.nome FROM public.afiliado_regulamento_aceites a LEFT JOIN public.afiliados f ON f.id=a.afiliado_id WHERE a.regulamento_id=$1 ORDER BY a.aceito_em DESC`,[req.params.id]);res.json({aceites:rows.rows})}));

  const requireAcceptance = (req, res, next) => {
    if (req.user?.perfil === 'admin') return next();
    acceptance(req).then(result => {
      if (!result.afiliado || !isActive(result.afiliado.status)) return res.status(403).json({ erro: 'Afiliado não aprovado ou suspenso.' });
      if (!result.regulamento || !result.aceito) return res.status(428).json({ erro: 'Aceite o regulamento vigente para acessar esta funcionalidade.', codigo: 'REGULAMENTO_PENDENTE', redirecionar: '/regulamento-afiliado.html' });
      next();
    }).catch(next);
  };
  router.use((error, req, res, next) => { if (res.headersSent) return next(error); console.error('Affiliate regulation', error); res.status(error.status || 500).json({ erro: error.status ? error.message : 'Falha no regulamento de afiliados.' }); });
  return { router, currentAcceptance: acceptance, currentRegulation: current, requireAcceptance, isActive };
};

module.exports.DECLARATION = DECLARATION;
