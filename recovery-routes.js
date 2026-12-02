'use strict';

const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');

const REFERENCE = 'uk_recuperacao_ref';
const GRANT = 'uk_recuperacao_permissao';
const DAY = 86400;
const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const failure = (status, message) => Object.assign(new Error(message), { status });
const random = () => crypto.randomBytes(32).toString('base64url');
const digest = input => crypto.createHash('sha256').update(input).digest('hex');
function state(row) {
  if (!row) return 'inicial';
  if (!['aguardando','autorizada','validada'].includes(row.estado)) return row.estado;
  const now = Date.now();
  const expired = now >= new Date(row.criado_em).getTime() + DAY * 1000 ||
    (row.estado === 'autorizada' && new Date(row.expira_em).getTime() <= now) ||
    (row.estado === 'validada' && new Date(row.autorizacao_expira_em).getTime() <= now);
  return expired ? 'expirada' : row.estado;
}

module.exports = function recovery(r, { pool, auth, soAdmin, jwtSecret, limitarTentativas, adminUsuario, wrap, ck, cookie, text, nick }) {
  const recoveryCookie = (req,res,name,value,maxAge) => cookie(req,res,name,value,maxAge,'/api/uk/recuperacao');
  const codeHash = (id, code) => crypto.createHmac('sha256', jwtSecret).update('uk-recovery:'+id+':'+code).digest('hex');
  const generic = 'Caso os dados informados correspondam a uma conta válida, sua solicitação será encaminhada à Administração da Uti Like. Aguarde a análise.';
  const read = (req, name) => {
    const value = ck(req)[name] || '';
    return TOKEN.test(value) ? digest(value) : null;
  };
  const byReference = async (db, reference, lock = false) => reference &&
    (await db.query('SELECT * FROM public.uk_recuperacoes WHERE referencia_hash=$1'+(lock?' FOR UPDATE':''), [reference])).rows[0];
  const lockAccount = (db, user) => db.query("SELECT pg_advisory_xact_lock(hashtextextended('uk-recovery:'||$1,0))", [user]);
  const event = (action, actor = null) => JSON.stringify([{ acao: action, em: new Date().toISOString(), administrador: actor }]);
  async function transaction(run) {
    const db = await pool.connect();
    try {
      await db.query('BEGIN');
      const result = await run(db);
      await db.query('COMMIT');
      return result;
    } catch (error) {
      await db.query('ROLLBACK');
      if (error.code === '42P01' || error.code === '42703') throw failure(503,'A recuperação em etapas aguarda a atualização do ambiente.');
      throw error;
    } finally {
      db.release();
    }
  }
  function safe(handler) {
    return wrap(async (req,res) => {
      res.set('Cache-Control','no-store');
      try { await handler(req,res); }
      catch (error) {
        if (error.code === '42P01' || error.code === '42703') throw failure(503,'A recuperação em etapas aguarda a atualização do ambiente.');
        throw error;
      }
    });
  }
  function publicState(req, row) {
    let estado = state(row);
    // Uma decisão negativa não confirma publicamente a existência da conta.
    if (estado === 'rejeitada') {
      estado = Date.now() < new Date(row.criado_em).getTime() + DAY * 1000 ? 'aguardando' : 'expirada';
    }
    if (estado === 'validada' && read(req,GRANT) !== row.autorizacao_hash) return { estado: 'expirada' };
    return { estado, ...(['autorizada','validada'].includes(estado) ? { usuario: row.usuario } : {}) };
  }
  r.get('/recuperacao/estado', safe(async(req,res)=>{
    res.json(publicState(req,await byReference(pool,read(req,REFERENCE))));
  }));

  r.post('/recuperacao/solicitar', limitarTentativas, safe(async(req,res)=>{
    const raw = text(req.body?.identificador,190);
    if (raw.length < 3) throw failure(400,'Informe o identificador da conta.');
    const reference = read(req,REFERENCE);
    const current = await byReference(pool,reference);
    if (['aguardando','autorizada','validada'].includes(state(current))) {
      return res.status(202).json({ ...publicState(req,current), mensagem:generic });
    }

    const secret = random();
    await transaction(async db=>{
      const digits = /^\+?[\d.()\s-]+$/.test(raw) ? raw.replace(/\D/g,'') : '';
      const matches = await db.query(`SELECT usuario, CASE WHEN bool_or(afiliado) THEN 'afiliado' ELSE 'cliente' END AS perfil
        FROM (
          SELECT usuario,email,cpf,telefone,false AS afiliado FROM contas
          UNION ALL SELECT usuario,email,cpf,telefone,true AS afiliado FROM afiliados
        ) pessoas
        WHERE usuario<>$4 AND (usuario=$1 OR lower(email)=lower($2) OR
          (length($3)>=10 AND ($3=regexp_replace(COALESCE(cpf,''),'[^0-9]','','g')
                           OR $3=regexp_replace(COALESCE(telefone,''),'[^0-9]','','g'))))
        GROUP BY usuario LIMIT 2`, [nick(raw),raw,digits,adminUsuario]);
      let account = matches.rows.length===1 ? matches.rows[0] : null;
      if (account) {
        await lockAccount(db,account.usuario);
        const prior = await db.query(`SELECT count(*)::int AS total FROM public.uk_recuperacoes
          WHERE usuario=$1 AND estado IS NOT NULL AND criado_em>now()-interval '24 hours'`, [account.usuario]);
        if (prior.rows[0].total >= 3) account=null;
      }
      const inserted = await db.query(`INSERT INTO public.uk_recuperacoes
        (usuario,perfil,referencia_hash,estado,historico) VALUES($1,$2,$3,'aguardando',$4::jsonb) RETURNING id`,
      [account?.usuario??null,account?.perfil??null,digest(secret),event('registrada')]);
      if (account) await db.query(`INSERT INTO public.notificacoes_afiliados(titulo,mensagem,destinatario_usuario)
        VALUES('Solicitação de recuperação de acesso',$1,$2)`,
      [`Solicitação ${inserted.rows[0].id} aguarda análise na aba Solicitações de Recuperação.`,adminUsuario]);
    });
    recoveryCookie(req,res,REFERENCE,secret,DAY);
    recoveryCookie(req,res,GRANT,'',0);
    res.status(202).json({ estado:'aguardando', mensagem:generic });
  }));

  r.get('/recuperacao/solicitacoes', auth, soAdmin, safe(async(req,res)=>{
    const { rows } = await pool.query(`SELECT r.id,r.usuario,r.perfil,r.estado,r.criado_em,r.expira_em,
      r.autorizacao_expira_em,r.historico,COALESCE(a.email,c.email) AS email, COALESCE(a.telefone,c.telefone) AS telefone
      FROM public.uk_recuperacoes r LEFT JOIN contas c ON c.usuario=r.usuario
      LEFT JOIN afiliados a ON a.usuario=r.usuario
      WHERE r.estado IS NOT NULL AND r.usuario IS NOT NULL ORDER BY r.criado_em DESC LIMIT 100`);
    const mask = value => value ? String(value).slice(0,2)+'***'+String(value).slice(-2) : 'Não informado';
    res.json({solicitacoes:rows.map(row=>({
      id:row.id,usuario:row.usuario,perfil:row.perfil,estado:state(row),data:row.criado_em,
      email:mask(row.email),telefone:mask(row.telefone),historico:row.historico
    }))});
  }));

  r.post('/recuperacao/decidir',auth,soAdmin,limitarTentativas,safe(async(req,res)=>{
    const { id, acao, identidadeConfirmada } = req.body || {};
    if (!UUID.test(id||'') || !['analisar','autorizar','rejeitar'].includes(acao)) throw failure(400,'Selecione uma solicitação e uma ação.');
    if (acao==='autorizar' && identidadeConfirmada!==true) throw failure(400,'Verifique a identidade antes de autorizar.');
    const result = await transaction(async db=>{
      const row = (await db.query('SELECT * FROM public.uk_recuperacoes WHERE id=$1 AND usuario IS NOT NULL FOR UPDATE',[id])).rows[0];
      const current = state(row);
      if (!row || row.usuario===adminUsuario || !['aguardando','autorizada'].includes(current)) throw failure(409,'Solicitação indisponível para análise.');
      if (acao==='analisar') {
        await db.query('UPDATE public.uk_recuperacoes SET historico=historico||$2::jsonb WHERE id=$1',[id,event('analisada',req.user.usuario)]);
        return {estado:current};
      }
      if (acao==='rejeitar') {
        await db.query(`UPDATE public.uk_recuperacoes SET estado='rejeitada',token_hash=NULL,expira_em=NULL,
          historico=historico||$2::jsonb WHERE id=$1`,[id,event('rejeitada',req.user.usuario)]);
        return {estado:'rejeitada'};
      }
      const history = row.historico || [];
      if (!history.some(item=>item.acao==='analisada' && item.administrador===req.user.usuario)) {
        throw failure(409,'Analise a solicitação antes de emitir o código.');
      }
      if (history.filter(item=>item.acao==='autorizada').length>=3) throw failure(409,'Limite de emissões atingido.');
      const code = crypto.randomBytes(16).toString('base64url');
      await db.query(`UPDATE public.uk_recuperacoes SET estado='autorizada', token_hash=$2, gerado_em=now(),
        expira_em=now()+interval '15 minutes', tentativas=0, historico=historico||$3::jsonb WHERE id=$1`,
      [id,codeHash(id,code),event('autorizada',req.user.usuario)]);
      return {estado:'autorizada',codigo:code,validadeMinutos:15};
    });
    res.json(result);
  }));

  r.post('/recuperacao/verificar',limitarTentativas,safe(async(req,res)=>{
    const code = text(req.body?.codigo,120);
    const grant = random();
    const result = await transaction(async db=>{
      const row = await byReference(db,read(req,REFERENCE),true);
      const current=state(row);
      if (current==='expirada') throw failure(409,'A solicitação expirou. Solicite outra recuperação.');
      if (current!=='autorizada' || !row.usuario || row.tentativas>=5) throw failure(409,'A verificação não está disponível. Consulte a etapa atual.');
      const expected=Buffer.from(row.token_hash||'','hex');
      if (expected.length!==32 || !crypto.timingSafeEqual(Buffer.from(codeHash(row.id,code),'hex'),expected)) {
        const exhausted=row.tentativas>=4;
        await db.query(`UPDATE public.uk_recuperacoes SET tentativas=tentativas+1,estado=$2,
          historico=historico||$3::jsonb WHERE id=$1`,[row.id,exhausted?'expirada':'autorizada',event(exhausted?'tentativas_esgotadas':'codigo_incorreto')]);
        return { estado:exhausted?'expirada':'autorizada', erro:exhausted?'Limite de tentativas atingido. Solicite outra recuperação.':'Código inválido.' };
      }
      await db.query(`UPDATE public.uk_recuperacoes SET estado='validada',token_hash=NULL,expira_em=NULL,
        autorizacao_hash=$2,autorizacao_expira_em=now()+interval '10 minutes',
        historico=historico||$3::jsonb WHERE id=$1`,[row.id,digest(grant),event('codigo_validado')]);
      return {estado:'validada'};
    });
    if (result.erro) return res.status(409).json(result);
    recoveryCookie(req,res,GRANT,grant,600);
    res.json(result);
  }));

  r.post('/recuperacao/trocar',limitarTentativas,safe(async(req,res)=>{
    const {novaSenha,confirmacaoSenha}=req.body||{};
    const reference=read(req,REFERENCE), grant=read(req,GRANT);
    if (!reference || !grant) throw failure(403,'Valide o código antes de redefinir a senha.');
    if (typeof novaSenha!=='string' || novaSenha.length<10 || Buffer.byteLength(novaSenha)>72 || novaSenha!==confirmacaoSenha) {
      throw failure(400,'Use duas senhas iguais, com ao menos 10 caracteres e até 72 bytes.');
    }
    await transaction(async db=>{
      const request=await byReference(db,reference);
      if (!request?.usuario) throw failure(403,'Autorização de recuperação inválida.');
      await lockAccount(db,request.usuario);
      const row=await byReference(db,reference,true);
      if (state(row)!=='validada' || row.autorizacao_hash!==grant || row.usuario===adminUsuario) {
        throw failure(403,'Autorização de recuperação inválida ou expirada.');
      }
      const password=await bcrypt.hash(novaSenha,12);
      const client=await db.query('UPDATE contas SET senha_hash=$2,trocar_senha=false,temp_expira=NULL WHERE usuario=$1',[row.usuario,password]);
      const affiliate=await db.query('UPDATE afiliados SET senha_hash=$2 WHERE usuario=$1',[row.usuario,password]);
      if (!client.rowCount && !affiliate.rowCount) throw failure(409,'Conta indisponível para recuperação.');
      await db.query(`INSERT INTO config(chave,valor) VALUES($1,to_jsonb(floor(extract(epoch FROM clock_timestamp())*1000)::bigint))
        ON CONFLICT(chave) DO UPDATE SET valor=EXCLUDED.valor`,['uk_sessoes_redefinidas:'+row.usuario]);
      await db.query(`UPDATE public.uk_recuperacoes SET estado='concluida',utilizado_em=now(),
        autorizacao_hash=NULL,autorizacao_expira_em=NULL,historico=historico||$2::jsonb WHERE id=$1`,[row.id,event('senha_redefinida')]);
      await db.query(`UPDATE public.uk_recuperacoes SET estado='cancelada',token_hash=NULL,expira_em=NULL,
        autorizacao_hash=NULL,autorizacao_expira_em=NULL,historico=historico||$3::jsonb
        WHERE usuario=$1 AND id<>$2 AND estado IN ('aguardando','autorizada','validada')`,[row.usuario,row.id,event('cancelada_por_redefinicao')]);
      await db.query(`INSERT INTO public.uk_notificacoes(identidade_id,tipo,titulo,corpo)
        SELECT id,'seguranca','Senha redefinida','A senha da sua conta Uti Like foi redefinida.'
        FROM public.uk_identidades WHERE usuario=$1`,[row.usuario]);
    });
    recoveryCookie(req,res,GRANT,'',0);
    res.json({estado:'concluida'});
  }));

  r.post('/recuperacao/cancelar',limitarTentativas,safe(async(req,res)=>{
    await transaction(async db=>{
      const row=await byReference(db,read(req,REFERENCE),true);
      if (!row || !['aguardando','autorizada','validada'].includes(state(row))) return;
      await db.query(`UPDATE public.uk_recuperacoes SET estado='cancelada',token_hash=NULL,expira_em=NULL,
        autorizacao_hash=NULL,autorizacao_expira_em=NULL,historico=historico||$2::jsonb WHERE id=$1`,[row.id,event('cancelada')]);
    });
    recoveryCookie(req,res,REFERENCE,'',0);
    recoveryCookie(req,res,GRANT,'',0);
    res.json({estado:'inicial'});
  }));
};
