import { STORAGE_KEY, createInitialFinanceState } from '../data/defaultData';
import type {
  DebtItem,
  ExpenseItem,
  FinanceState,
  Fortnight,
  PicPaySimulationInput,
  PicPaySimulationResult,
  ProjectionMonth,
  ThirteenthItem,
} from '../types/finance';

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatBRL(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function parseMoneyInput(raw: string): number {
  const cleaned = raw.trim().replace(/[R$\s]/g, '');
  if (!cleaned) return NaN;
  // Support both "1.234,56" (pt-BR) and "1234.56" (en-US)
  const hasComma = cleaned.includes(',');
  const hasDot = cleaned.includes('.');
  let normalized = cleaned;
  if (hasComma && hasDot) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (hasComma) {
    normalized = cleaned.replace(',', '.');
  }
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? roundMoney(parsed) : NaN;
}

export interface FortnightSummary {
  budget: number;
  planned: number;
  paid: number;
  remainingToPay: number;
  freeAfterPaid: number;
  projectedSurplus: number;
  paidCount: number;
  totalActiveCount: number;
  progressPercent: number;
}

export function computeFortnightSummary(
  budget: number,
  expenses: ExpenseItem[],
  fortnight: Fortnight
): FortnightSummary {
  const activeItems = expenses.filter(
    (item) => item.fortnight === fortnight && !item.startsInFuture
  );
  const planned = roundMoney(activeItems.reduce((sum, item) => sum + item.amount, 0));
  const paid = roundMoney(
    activeItems.filter((item) => item.paid).reduce((sum, item) => sum + item.amount, 0)
  );
  const remainingToPay = roundMoney(Math.max(0, planned - paid));
  const freeAfterPaid = roundMoney(budget - paid);
  const projectedSurplus = roundMoney(budget - planned);
  const paidCount = activeItems.filter((item) => item.paid).length;
  const totalActiveCount = activeItems.length;
  const progressPercent =
    planned > 0 ? Math.min(100, Math.round((paid / planned) * 100)) : 0;

  return {
    budget: roundMoney(budget),
    planned,
    paid,
    remainingToPay,
    freeAfterPaid,
    projectedSurplus,
    paidCount,
    totalActiveCount,
    progressPercent,
  };
}

export interface MonthlyKpis {
  totalIncome: number;
  plannedExpenses: number;
  totalPaid: number;
  projectedNetSurplus: number;
  currentBalanceAfterPaid: number;
  paidItemsCount: number;
  totalActiveItemsCount: number;
}

export function computeMonthlyKpis(state: FinanceState): MonthlyKpis {
  const q1 = computeFortnightSummary(state.incomes.q1, state.expenses, 'q1');
  const q2 = computeFortnightSummary(state.incomes.q2, state.expenses, 'q2');
  const totalIncome = roundMoney(state.incomes.q1 + state.incomes.q2);
  const plannedExpenses = roundMoney(q1.planned + q2.planned);
  const totalPaid = roundMoney(q1.paid + q2.paid);
  const projectedNetSurplus = roundMoney(totalIncome - plannedExpenses);
  const currentBalanceAfterPaid = roundMoney(totalIncome - totalPaid);

  return {
    totalIncome,
    plannedExpenses,
    totalPaid,
    projectedNetSurplus,
    currentBalanceAfterPaid,
    paidItemsCount: q1.paidCount + q2.paidCount,
    totalActiveItemsCount: q1.totalActiveCount + q2.totalActiveCount,
  };
}

export interface ThirteenthSummary {
  totalGrossIncome: number;
  totalOverdueExpenses: number;
  projectedNetSurplus: number;
  realizedNetBalance: number;
  receivedIncome: number;
  paidOverdue: number;
}

export function computeThirteenthSummary(items: ThirteenthItem[]): ThirteenthSummary {
  const totalGrossIncome = roundMoney(
    items.filter((i) => i.type === 'income').reduce((s, i) => s + i.amount, 0)
  );
  const totalOverdueExpenses = roundMoney(
    items.filter((i) => i.type === 'expense').reduce((s, i) => s + i.amount, 0)
  );
  const receivedIncome = roundMoney(
    items
      .filter((i) => i.type === 'income' && i.settled)
      .reduce((s, i) => s + i.amount, 0)
  );
  const paidOverdue = roundMoney(
    items
      .filter((i) => i.type === 'expense' && i.settled)
      .reduce((s, i) => s + i.amount, 0)
  );

  return {
    totalGrossIncome,
    totalOverdueExpenses,
    projectedNetSurplus: roundMoney(totalGrossIncome - totalOverdueExpenses),
    realizedNetBalance: roundMoney(receivedIncome - paidOverdue),
    receivedIncome,
    paidOverdue,
  };
}

export function getDebtCompletedCount(debt: DebtItem): number {
  return Math.min(
    debt.totalInstallments,
    debt.paidInstallments + debt.amortizedInstallments
  );
}

export function getDebtRemainingInstallments(debt: DebtItem): number {
  return Math.max(0, debt.totalInstallments - getDebtCompletedCount(debt));
}

export function getDebtRemainingBalance(debt: DebtItem): number {
  const remaining = getDebtRemainingInstallments(debt);
  if (remaining <= 0) return 0;
  if (debt.finalMonthAmount !== undefined) {
    if (remaining === 1) return roundMoney(debt.finalMonthAmount);
    return roundMoney((remaining - 1) * debt.monthlyAmount + debt.finalMonthAmount);
  }
  return roundMoney(remaining * debt.monthlyAmount);
}

export function simulatePicPayAmortization(
  debt: DebtItem,
  input: PicPaySimulationInput
): PicPaySimulationResult {
  const nominalInstallment = debt.monthlyAmount;
  const clampedDiscount = Math.min(45, Math.max(10, input.discountPercent));
  const discountedInstallment = roundMoney(
    nominalInstallment * (1 - clampedDiscount / 100)
  );
  const remainingInstallments = getDebtRemainingInstallments(debt);
  const safeExtra = Math.max(0, roundMoney(input.extraAmount));

  const rawEliminated =
    discountedInstallment > 0 ? Math.floor(safeExtra / discountedInstallment) : 0;
  const eliminatedInstallments = Math.min(remainingInstallments, rawEliminated);
  const actualCost = roundMoney(eliminatedInstallments * discountedInstallment);
  const totalNominalEliminated = roundMoney(eliminatedInstallments * nominalInstallment);
  const interestSaved = roundMoney(Math.max(0, totalNominalEliminated - actualCost));
  const leftoverAmount = roundMoney(Math.max(0, safeExtra - actualCost));
  const newRemainingInstallments = Math.max(
    0,
    remainingInstallments - eliminatedInstallments
  );

  return {
    nominalInstallment,
    discountedInstallment,
    remainingInstallments,
    eliminatedInstallments,
    monthsShortened: eliminatedInstallments,
    totalNominalEliminated,
    actualCost,
    interestSaved,
    leftoverAmount,
    newRemainingInstallments,
  };
}

/**
 * Computes the fixed non-debt living expenses from the active expenses list
 * so the 2027 projection reflects any edited recurring costs (Moradia, Vôlei, etc.).
 */
export function computeFixedLivingExpenses(expenses: ExpenseItem[]): number {
  const fixedNonDebt = expenses.filter(
    (e) => !e.startsInFuture && !e.isCustom && e.category !== 'Dívidas'
  );
  return roundMoney(fixedNonDebt.reduce((sum, item) => sum + item.amount, 0));
}

/**
 * Generates the 13-month snowball projection (Dez/26 through Dez/27).
 * Reflects exact debt schedule:
 * - Dez/26: ML (84.18) + Cartão Mãe 1 (250.00) + Cartão Mãe 2 (84.50) + PicPay 1 (128.19) + PicPay 2 (95.60) = 642.47
 * - Jan/27: Cartão Mãe 1 (98.10) + Cartão Mãe 2 (84.50) + Pós (143.65) + PicPay 1 (128.19) + PicPay 2 (95.60) = 550.04
 * - Fev/27 – Jun/27: Pós (143.65) + PicPay 1 (128.19) + PicPay 2 (95.60) = 367.44
 * - Jul/27 – Nov/27: PicPay 1 (128.19) + PicPay 2 (95.60) = 223.79 (sobra ~R$ 1.400,88 = 39% da renda)
 * - Dez/27: PicPay 2 (95.60) se PicPay 1 já encerrou em Nov/27 (12 parcelas a partir de Dez/26), ou ainda antes se amortizado!
 */
export function buildSnowballProjection(state: FinanceState): ProjectionMonth[] {
  const monthlyIncome = roundMoney(state.incomes.q1 + state.incomes.q2);
  const fixedLiving = computeFixedLivingExpenses(state.expenses);

  const picPay1 = state.debts.find((d) => d.id === 'picpay-1');
  const picPay2 = state.debts.find((d) => d.id === 'picpay-2');

  // How many monthly installments remain on PicPay 1 & 2 from Dez/26 onwards after any applied amortization
  const picPay1Months = picPay1
    ? Math.max(0, picPay1.totalInstallments - picPay1.amortizedInstallments)
    : 12;
  const picPay2Months = picPay2
    ? Math.max(0, picPay2.totalInstallments - picPay2.amortizedInstallments)
    : 48;

  const monthsMeta = [
    { key: '2026-12', label: 'Dezembro/2026', shortLabel: 'Dez/26' },
    { key: '2027-01', label: 'Janeiro/2027', shortLabel: 'Jan/27' },
    { key: '2027-02', label: 'Fevereiro/2027', shortLabel: 'Fev/27' },
    { key: '2027-03', label: 'Março/2027', shortLabel: 'Mar/27' },
    { key: '2027-04', label: 'Abril/2027', shortLabel: 'Abr/27' },
    { key: '2027-05', label: 'Maio/2027', shortLabel: 'Mai/27' },
    { key: '2027-06', label: 'Junho/2027', shortLabel: 'Jun/27' },
    { key: '2027-07', label: 'Julho/2027', shortLabel: 'Jul/27' },
    { key: '2027-08', label: 'Agosto/2027', shortLabel: 'Ago/27' },
    { key: '2027-09', label: 'Setembro/2027', shortLabel: 'Set/27' },
    { key: '2027-10', label: 'Outubro/2027', shortLabel: 'Out/27' },
    { key: '2027-11', label: 'Novembro/2027', shortLabel: 'Nov/27' },
    { key: '2027-12', label: 'Dezembro/2027', shortLabel: 'Dez/27' },
  ];

  return monthsMeta.map((meta, idx) => {
    const activeDebts: Array<{ name: string; amount: number }> = [];

    if (idx === 0) {
      // Dez/26
      activeDebts.push({ name: 'Mercado Livre (última)', amount: 84.18 });
      activeDebts.push({ name: 'Cartão Mãe 1 (3/4)', amount: 250.0 });
      activeDebts.push({ name: 'Cartão Mãe 2 (1/2)', amount: 84.5 });
    } else if (idx === 1) {
      // Jan/27
      activeDebts.push({ name: 'Cartão Mãe 1 (4/4)', amount: 98.1 });
      activeDebts.push({ name: 'Cartão Mãe 2 (2/2)', amount: 84.5 });
    }

    if (idx >= 1 && idx <= 6) {
      // Jan/27 a Jun/27: Pós-Graduação
      activeDebts.push({ name: `Pós-Graduação (${idx}/6)`, amount: 143.65 });
    }

    if (idx < picPay1Months) {
      activeDebts.push({
        name: `PicPay 1 (${idx + 1}/${picPay1Months})`,
        amount: 128.19,
      });
    }

    if (idx < picPay2Months) {
      activeDebts.push({
        name: `PicPay 2 (${idx + 1}/${picPay2Months})`,
        amount: 95.6,
      });
    }

    const debtTotal = roundMoney(activeDebts.reduce((s, d) => s + d.amount, 0));
    const freeCash = roundMoney(monthlyIncome - fixedLiving - debtTotal);
    const freePercent =
      monthlyIncome > 0 ? roundMoney((freeCash / monthlyIncome) * 100) : 0;

    let phase = 'Estabilização';
    let milestone = 'Fluxo regular controlado';

    if (idx === 0) {
      phase = 'Fase 1 · Quitação ML';
      milestone = 'Elimina Mercado Livre (R$ 84,18)';
    } else if (idx === 1) {
      phase = 'Fase 2 · Quitação Mãe';
      milestone = 'Elimina Cartão Mãe 1 e 2 · Inicia Pós';
    } else if (idx >= 2 && idx <= 6) {
      phase = 'Fase 3 · Estabilização';
      milestone =
        idx === 6
          ? 'Última parcela da Pós-Graduação'
          : 'Apenas Pós + PicPay 1 e 2';
    } else if (idx === 7) {
      phase = 'Fase 4 · Liberdade de Caixa';
      milestone = 'Fim da Pós · Sobra livre salta para ~39%';
    } else if (idx === picPay1Months && picPay1Months <= 12) {
      phase = 'Fase 5 · Quitação PicPay 1';
      milestone = 'PicPay 1 quitado · Nova folga de R$ 128,19/mês';
    } else if (idx > 7) {
      phase = 'Fase 4 · Liberdade de Caixa';
      milestone =
        idx >= picPay1Months
          ? 'Apenas PicPay 2 ativo · Caixa acelerado'
          : 'Alta capacidade de amortização mensal';
    }

    return {
      ...meta,
      income: monthlyIncome,
      fixedLiving,
      debtTotal,
      freeCash,
      freePercent,
      phase,
      milestone,
      activeDebts,
    };
  });
}

export function loadFinanceState(): FinanceState {
  if (typeof window === 'undefined') {
    return createInitialFinanceState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialFinanceState();
    const parsed = JSON.parse(raw) as Partial<FinanceState>;
    const fallback = createInitialFinanceState();
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !Array.isArray(parsed.expenses) ||
      !Array.isArray(parsed.debts) ||
      !Array.isArray(parsed.thirteenthItems)
    ) {
      return fallback;
    }
    return {
      version: 1,
      incomes: {
        q1:
          typeof parsed.incomes?.q1 === 'number'
            ? parsed.incomes.q1
            : fallback.incomes.q1,
        q2:
          typeof parsed.incomes?.q2 === 'number'
            ? parsed.incomes.q2
            : fallback.incomes.q2,
      },
      expenses: parsed.expenses,
      thirteenthItems: parsed.thirteenthItems,
      debts: parsed.debts,
      simulator: {
        debtId:
          parsed.simulator?.debtId === 'picpay-2' ? 'picpay-2' : 'picpay-1',
        extraAmount:
          typeof parsed.simulator?.extraAmount === 'number'
            ? parsed.simulator.extraAmount
            : fallback.simulator.extraAmount,
        discountPercent:
          typeof parsed.simulator?.discountPercent === 'number'
            ? parsed.simulator.discountPercent
            : fallback.simulator.discountPercent,
      },
    };
  } catch {
    return createInitialFinanceState();
  }
}

export function saveFinanceState(state: FinanceState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
