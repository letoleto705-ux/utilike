'use strict';

async function getActiveExtraCampaign(pool, at = new Date()) {
  const result = await pool.query(`SELECT id,identificador,inicio_em,termino_em,status,percentual_extra,criado_em,atualizado_em
    FROM public.afiliado_comissao_extra_campanhas
    WHERE status='ATIVA' AND inicio_em<= $1::timestamptz AND termino_em > $1::timestamptz
    ORDER BY inicio_em DESC, criado_em DESC LIMIT 1`, [at]);
  return result.rows[0] || null;
}

module.exports = { getActiveExtraCampaign };
