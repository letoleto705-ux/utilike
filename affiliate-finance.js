'use strict';

const FINANCE_STATES = Object.freeze(['AGUARDANDO_PAGAMENTO', 'EM_PROCESSAMENTO', 'ENTREGA_CONFIRMADA', 'HABILITADA', 'ACUMULADA', 'EM_PAGAMENTO', 'PAGA', 'CANCELADA', 'BLOQUEADA_ANALISE']);
const TERMINAL = new Set(['PAGA', 'CANCELADA']);
const TRANSITIONS = {
  AGUARDANDO_PAGAMENTO: new Set(['EM_PROCESSAMENTO', 'CANCELADA', 'BLOQUEADA_ANALISE']),
  EM_PROCESSAMENTO: new Set(['ENTREGA_CONFIRMADA', 'CANCELADA', 'BLOQUEADA_ANALISE']),
  ENTREGA_CONFIRMADA: new Set(['HABILITADA', 'BLOQUEADA_ANALISE', 'CANCELADA']),
  HABILITADA: new Set(['ACUMULADA', 'EM_PAGAMENTO', 'BLOQUEADA_ANALISE', 'CANCELADA']),
  ACUMULADA: new Set(['EM_PAGAMENTO', 'HABILITADA', 'BLOQUEADA_ANALISE', 'CANCELADA']),
  EM_PAGAMENTO: new Set(['PAGA', 'HABILITADA', 'BLOQUEADA_ANALISE']),
  BLOQUEADA_ANALISE: new Set(['AGUARDANDO_PAGAMENTO', 'EM_PROCESSAMENTO', 'ENTREGA_CONFIRMADA', 'HABILITADA', 'ACUMULADA', 'CANCELADA'])
};

const money = value => Math.round((Number(value) || 0) * 100) / 100;
function canTransition(from, to) { return from === to || Boolean(TRANSITIONS[from]?.has(to)); }
function assertTransition(from, to) {
  if (!FINANCE_STATES.includes(to) || !canTransition(from, to)) throw new Error(`Transição financeira inválida: ${from} -> ${to}`);
}
function cycleForDate(input, timeZone = 'America/Sao_Paulo') {
  const date = input instanceof Date ? input : new Date(input);
  if (!Number.isFinite(date.getTime())) throw new Error('Data inválida.');
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const p = Object.fromEntries(parts.filter(x => x.type !== 'literal').map(x => [x.type, Number(x.value)]));
  const endYear = p.month >= 1 && p.day >= 22 ? p.year + (p.month === 12 ? 1 : 0) : p.year;
  const endMonth = p.day >= 22 ? (p.month === 12 ? 1 : p.month + 1) : p.month;
  const startYear = p.day >= 22 ? p.year : (p.month === 1 ? p.year - 1 : p.year);
  const startMonth = p.day >= 22 ? p.month : (p.month === 1 ? 12 : p.month - 1);
  const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return { inicio: iso(startYear, startMonth, 22), fim: iso(endYear, endMonth, 21), chave: `${iso(startYear, startMonth, 22)}_${iso(endYear, endMonth, 21)}` };
}
function isBusinessDay(date, holidays = []) {
  const d = date instanceof Date ? date : new Date(date);
  const iso = d.toISOString().slice(0, 10);
  return ![0, 6].includes(d.getUTCDay()) && !new Set(holidays).has(iso);
}
function fifthBusinessDay(year, month, holidays = []) {
  let count = 0; const d = new Date(Date.UTC(year, month - 1, 1));
  while (d.getUTCMonth() === month - 1 || d.getUTCDate() <= 7) {
    if (isBusinessDay(d, holidays) && ++count === 5) return d.toISOString().slice(0, 10);
    d.setUTCDate(d.getUTCDate() + 1);
  }
  throw new Error('Não foi possível calcular o quinto dia útil.');
}
function evaluateCommission({ paymentConfirmed, deliveredAt, now = new Date(), protectionDays = 7, cancelled = false, blocked = false }) {
  if (cancelled) return 'CANCELADA';
  if (blocked) return 'BLOQUEADA_ANALISE';
  if (!paymentConfirmed) return 'AGUARDANDO_PAGAMENTO';
  if (!deliveredAt) return 'EM_PROCESSAMENTO';
  const elapsed = new Date(now).getTime() - new Date(deliveredAt).getTime();
  if (elapsed < protectionDays * 86400000) return 'ENTREGA_CONFIRMADA';
  return 'HABILITADA';
}
function evaluateGoals({ directQualified = 0, indirectValid = 0, metaA = 10, metaB = 50 }) {
  metaA = money(metaA); metaB = money(metaB); directQualified = money(directQualified); indirectValid = money(indirectValid);
  if (metaB < metaA) throw new Error('Meta B deve ser maior ou igual à Meta A.');
  return { directQualified, indirectValid, metaA, metaB, metaAtingida: directQualified >= metaA, metaBAtendida: directQualified >= metaB, diretaLiberada: directQualified >= metaA, indiretaLiberada: directQualified >= metaB };
}
function settlement({ direct = 0, indirect = 0, min = 10, metaBAtendida = false }) {
  direct = money(direct); indirect = money(indirect); min = money(min);
  const directPayable = direct >= min ? direct : 0;
  const indirectPayable = metaBAtendida && directPayable > 0 ? indirect : 0;
  return { directPayable, indirectPayable, accumulated: money(direct - directPayable + indirect - indirectPayable), belowMinimum: direct > 0 && direct < min };
}
module.exports = { FINANCE_STATES, TERMINAL, TRANSITIONS, money, canTransition, assertTransition, cycleForDate, fifthBusinessDay, evaluateCommission, evaluateGoals, settlement };
