'use strict';

// Motor compartilhado de precificação comercial. Não acessa banco, não publica
// produtos e não cria pedidos; os módulos consumidores fornecem os dados reais.
const CENT = 100;
const roundMoney = value => Math.round((Number(value) + 1e-9) * CENT) / CENT;
const finite = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;

const PERCENT_FIELDS = ['comissaoDireta', 'comissaoIndireta1', 'comissaoIndireta2', 'comissaoExtra'];

function validateCommissionConfig(config = {}, { extraAplicavel = false } = {}) {
  const result = {};
  for (const field of PERCENT_FIELDS) {
    const value = Number(config[field] ?? 0);
    if (!Number.isFinite(value) || value < 0 || value > 100) throw new Error(`Percentual inválido: ${field}`);
    result[field] = value;
  }
  const normal = result.comissaoDireta + result.comissaoIndireta1 + result.comissaoIndireta2;
  if (normal > 100) throw new Error('A soma das comissões normais não pode ultrapassar 100%.');
  if (extraAplicavel && normal + result.comissaoExtra > 100) {
    throw new Error('A soma das comissões normais e da Comissão Extra não pode ultrapassar 100%.');
  }
  return { ...config, ...result, centralPercentual: 100 - normal - (extraAplicavel ? result.comissaoExtra : 0) };
}

function calculateOperational({ custoFornecedor, frete = 0, despesaFixa = 0, reserva = 0, protecao = 0,
  taxaPagamento = 0, tributos = 0, margem = 0, outrosCustos = 0 } = {}) {
  const supplier = finite(custoFornecedor);
  if (!(supplier > 0)) throw new Error('Custo do fornecedor inválido.');
  const pct = ['frete', 'despesaFixa', 'reserva', 'protecao', 'taxaPagamento', 'tributos', 'margem']
    .map(key => [key, finite({ frete, despesaFixa, reserva, protecao, taxaPagamento, tributos, margem }[key])]);
  if (pct.some(([, value]) => value < 0)) throw new Error('Custos e percentuais não podem ser negativos.');
  if (!Number.isFinite(Number(margem)) || Number(margem) > 99999.99) throw new Error('Margem comercial invalida.');
  const fatorMargem = 1 + finite(margem) / 100;
  const taxaVenda = (finite(taxaPagamento) + finite(tributos)) / 100;
  const denominador = 1 - taxaVenda * fatorMargem;
  if (!(denominador > 0)) throw new Error('Configuração inválida: taxas sobre a venda e margem não permitem um preço finito.');
  const baseSemVenda = supplier + finite(frete) + finite(despesaFixa) + finite(outrosCustos);
  const reservas = baseSemVenda * (finite(reserva) + finite(protecao)) / 100;
  const custoAntesVenda = baseSemVenda + reservas;
  const precoVitrine = roundMoney(custoAntesVenda * fatorMargem / denominador);
  const encargosVenda = roundMoney(precoVitrine * taxaVenda);
  const custoBrutoOperacional = roundMoney(custoAntesVenda + encargosVenda);
  const lucroComercial = roundMoney(precoVitrine - custoBrutoOperacional);
  return { custoBrutoOperacional, lucroComercialAntesComissoes: lucroComercial, precoVitrine,
    custoAntesVenda: roundMoney(custoAntesVenda), encargosVenda, reservas: roundMoney(reservas) };
}

function calculateCommissions(lucroComercial, config = {}, options = {}) {
  const extraAplicavel = Boolean(options.extraAplicavel && options.beneficiarioDiretoElegivel !== false);
  const cfg = validateCommissionConfig(config, { extraAplicavel });
  const base = roundMoney(lucroComercial);
  if (base < 0) throw new Error('Lucro comercial não pode ser negativo.');
  const direct = options.beneficiarioDiretoElegivel === false ? 0 : roundMoney(base * cfg.comissaoDireta / 100);
  const indirect1 = options.beneficiarioIndireto1Elegivel === false ? 0 : roundMoney(base * cfg.comissaoIndireta1 / 100);
  const indirect2 = options.beneficiarioIndireto2Elegivel === false ? 0 : roundMoney(base * cfg.comissaoIndireta2 / 100);
  const extra = extraAplicavel ? roundMoney(base * cfg.comissaoExtra / 100) : 0;
  const central = roundMoney(base - direct - indirect1 - indirect2 - extra);
  return { base, comissaoDireta: direct, comissaoIndireta1: indirect1, comissaoIndireta2: indirect2,
    comissaoExtra: extra, lucroRealPrevistoEmpresa: central, central, totalDistribuido: roundMoney(direct + indirect1 + indirect2 + extra + central),
    extraAplicavel, centralPercentual: cfg.centralPercentual };
}

function calculateProduct(input, config = {}, options = {}) {
  const operational = calculateOperational({ ...input, margem: input.margem ?? input.margemMarkup ?? 0 });
  const commissions = calculateCommissions(operational.lucroComercialAntesComissoes, config, options);
  return { ...operational, ...commissions, margemIndividual: finite(input.margem ?? input.margemMarkup) };
}

module.exports = { roundMoney, validateCommissionConfig, calculateOperational, calculateCommissions, calculateProduct };
