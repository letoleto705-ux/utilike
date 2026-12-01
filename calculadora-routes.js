'use strict';
const { Router } = require('express');
const { calculateProduct, validateCommissionConfig, roundMoney } = require('./affiliate-pricing');
const { getRate } = require('./cambio-awesome');
const { getConfig } = require('./precificacao-central');

function finite(value, fallback = null) {
  if (value === '' || value === null || value === undefined) return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}
function pct(value, name) {
  const n = finite(value);
  if (n === null || n < 0) throw new Error(`${name} inválido.`);
  return n;
}
function createCalculator(pool) {
  const router = Router();
  router.get('/regras', async (req, res, next) => {
    try {
      const config = await getConfig(pool);
      res.set('Cache-Control', 'no-store').json({
        frete: config.frete, reserva: config.reserva, taxaPagamento: config.taxaPagamento,
        tributos: config.tributos, despesaFixa: config.despesaFixa, protecao: config.protecao,
        comissaoDireta: config.comissaoDireta, comissaoIndireta1: config.comissaoIndireta1,
        comissaoIndireta2: config.comissaoIndireta2, comissaoExtra: config.comissaoExtra
      });
    } catch (e) { next(e); }
  });
  router.post('/cambio', async (req, res, next) => {
    try {
      const cambio = await getRate(pool, { force: Boolean(req.body?.forcar) });
      res.set('Cache-Control', 'no-store').json({ ok: true, cambio });
    } catch (e) { res.status(422).json({ erro: e.message }); }
  });
  router.post('/simular', async (req, res) => {
    try {
      const b = req.body || {};
      const usd = finite(b.custoUSD);
      const manualBRL = finite(b.custoBRL);
      let cambio = finite(b.cambioManual);
      let cambioInfo = null;
      let custoBRL;
      if (usd !== null) {
        if (!(usd > 0)) throw new Error('Custo USD inválido.');
        if (cambio === null) { cambioInfo = await getRate(pool); cambio = cambioInfo.taxa; }
        if (!(cambio > 0)) throw new Error('Cotação USD/BRL inválida.');
        custoBRL = roundMoney(usd * cambio);
      } else {
        if (!(manualBRL > 0)) throw new Error('Informe um custo BRL positivo ou um custo USD positivo.');
        custoBRL = manualBRL;
      }
      const config = {
        frete: pct(b.frete, 'Frete'), reserva: pct(b.reserva, 'Reserva'), taxaPagamento: pct(b.taxaPagamento, 'Taxa de pagamento'),
        tributos: pct(b.tributos, 'Tributos'), despesaFixa: pct(b.despesaFixa, 'Despesa fixa'), protecao: pct(b.protecao, 'Proteção cambial'),
        comissaoDireta: pct(b.comissaoDireta, 'Comissão direta'), comissaoIndireta1: pct(b.comissaoIndireta1, 'Comissão indireta 1'),
        comissaoIndireta2: pct(b.comissaoIndireta2, 'Comissão indireta 2'), comissaoExtra: pct(b.comissaoExtra, 'Comissão extra')
      };
      const margem = pct(b.margem, 'Margem individual');
      const quantidade = finite(b.quantidade, 1);
      if (!Number.isInteger(quantidade) || quantidade < 1) throw new Error('Quantidade deve ser um inteiro positivo.');
      const extraAplicavel = Boolean(b.extraAplicavel);
      validateCommissionConfig(config, { extraAplicavel });
      const financeiro = calculateProduct({ custoFornecedor: custoBRL, ...config, margem }, config, { extraAplicavel, beneficiarioDiretoElegivel: true });
      const unit = { ...financeiro, ...config, custoFornecedor: custoBRL, custoUSD: usd, custoBRL, cambio, cambioInfo, modalidade: usd !== null ? (b.cambioManual !== '' && b.cambioManual !== undefined ? 'USD convertido com cotação manual' : 'USD convertido') : 'BRL informado manualmente' };
      const total = key => roundMoney(financeiro[key] * quantidade);
      res.set('Cache-Control', 'no-store').json({ ok: true, financeiro: unit, projecao: { quantidade, faturamento: total('precoVitrine'), custoOperacional: total('custoBrutoOperacional'), lucroComercial: total('lucroComercialAntesComissoes'), comissaoDireta: total('comissaoDireta'), comissaoIndireta1: total('comissaoIndireta1'), comissaoIndireta2: total('comissaoIndireta2'), comissaoExtra: total('comissaoExtra'), totalComissoes: total('comissaoDireta') + total('comissaoIndireta1') + total('comissaoIndireta2') + total('comissaoExtra'), lucroEmpresa: total('lucroRealPrevistoEmpresa'), rentabilidade: financeiro.precoVitrine ? roundMoney(financeiro.lucroRealPrevistoEmpresa / financeiro.precoVitrine * 100) : 0 } });
    } catch (e) { res.status(422).json({ erro: e.message }); }
  });
  return router;
}
module.exports = { createCalculator };
