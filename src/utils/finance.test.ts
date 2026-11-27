import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialFinanceState } from '../data/defaultData';
import {
  buildSnowballProjection,
  computeFortnightSummary,
  computeMonthlyKpis,
  computeThirteenthSummary,
  parseMoneyInput,
  simulatePicPayAmortization,
} from './finance';

test('default incomes and fortnight budgets match user specification exactly', () => {
  const state = createInitialFinanceState();
  const kpis = computeMonthlyKpis(state);
  assert.equal(state.incomes.q1, 1900);
  assert.equal(state.incomes.q2, 1700);
  assert.equal(kpis.totalIncome, 3600);
  assert.equal(kpis.totalPaid, 0);
});

test('13th salary surplus equals R$ 1.026,94 after overdue internet deduction', () => {
  const state = createInitialFinanceState();
  const summary = computeThirteenthSummary(state.thirteenthItems);
  assert.equal(summary.totalGrossIncome, 1091.94);
  assert.equal(summary.totalOverdueExpenses, 65.0);
  assert.equal(summary.projectedNetSurplus, 1026.94);
  // Initially only 2nd installment (363.98) is settled
  assert.equal(summary.realizedNetBalance, 363.98);
});

test('checking an expense updates fortnight free balance and monthly paid total', () => {
  const state = createInitialFinanceState();
  const moradia = state.expenses.find((e) => e.id === 'exp-moradia');
  assert.ok(moradia);
  moradia.paid = true;

  const q1 = computeFortnightSummary(state.incomes.q1, state.expenses, 'q1');
  const kpis = computeMonthlyKpis(state);

  assert.equal(q1.paid, 633.33);
  assert.equal(q1.freeAfterPaid, 1266.67);
  assert.equal(q1.paidCount, 1);
  assert.equal(kpis.totalPaid, 633.33);
  assert.equal(kpis.currentBalanceAfterPaid, 2966.67);
});

test('snowball projection matches exact monthly debt schedule from Dez/26 to Jul/27+', () => {
  const state = createInitialFinanceState();
  const projection = buildSnowballProjection(state);

  assert.equal(projection.length, 13);

  const dez26 = projection.find((m) => m.key === '2026-12');
  const jan27 = projection.find((m) => m.key === '2027-01');
  const fev27 = projection.find((m) => m.key === '2027-02');
  const jun27 = projection.find((m) => m.key === '2027-06');
  const jul27 = projection.find((m) => m.key === '2027-07');
  const dez27 = projection.find((m) => m.key === '2027-12');

  assert.equal(dez26?.debtTotal, 642.47);
  assert.equal(jan27?.debtTotal, 550.04);
  assert.equal(fev27?.debtTotal, 367.44);
  assert.equal(jun27?.debtTotal, 367.44);
  assert.equal(jul27?.debtTotal, 223.79);
  // Free cash in July 2027 should be ~R$ 1.400 (~39% of R$ 3.600)
  assert.ok(jul27 && jul27.freeCash >= 1395 && jul27.freeCash <= 1410);
  assert.ok(jul27 && Math.round(jul27.freePercent) === 39);
  // Dez/27 drops PicPay 1 after 12 months (Dez/26..Nov/27)
  assert.equal(dez27?.debtTotal, 95.6);
});

test('PicPay simulator calculates discounted installments, interest savings, and contract cap', () => {
  const state = createInitialFinanceState();
  const picPay1 = state.debts.find((d) => d.id === 'picpay-1');
  assert.ok(picPay1);

  const sim = simulatePicPayAmortization(picPay1, {
    debtId: 'picpay-1',
    extraAmount: 1026.94,
    discountPercent: 30,
  });

  // 128.19 * 0.70 = 89.73 -> floor(1026.94 / 89.73) = 11 installments
  assert.equal(sim.discountedInstallment, 89.73);
  assert.equal(sim.eliminatedInstallments, 11);
  assert.equal(sim.monthsShortened, 11);
  assert.equal(sim.newRemainingInstallments, 1);
  assert.ok(sim.interestSaved > 400);
  assert.ok(sim.leftoverAmount >= 0 && sim.leftoverAmount < sim.discountedInstallment);

  // Oversized amount is capped at remaining installments (12)
  const hugeSim = simulatePicPayAmortization(picPay1, {
    debtId: 'picpay-1',
    extraAmount: 5000,
    discountPercent: 30,
  });
  assert.equal(hugeSim.eliminatedInstallments, 12);
  assert.equal(hugeSim.newRemainingInstallments, 0);
});

test('parseMoneyInput handles pt-BR and dot decimal formats safely', () => {
  assert.equal(parseMoneyInput('85,50'), 85.5);
  assert.equal(parseMoneyInput('R$ 1.026,94'), 1026.94);
  assert.equal(parseMoneyInput('300.25'), 300.25);
  assert.ok(Number.isNaN(parseMoneyInput('')));
  assert.ok(Number.isNaN(parseMoneyInput('abc')));
});
