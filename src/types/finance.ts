export type Fortnight = 'q1' | 'q2';

export type ActiveTab = 'cashflow' | 'debts' | 'projection';

export type ExpenseCategory =
  | 'Moradia'
  | 'Esportes'
  | 'Dívidas'
  | 'Alimentação'
  | 'Contas'
  | 'Assinaturas'
  | 'Educação'
  | 'Saúde'
  | 'Transporte'
  | 'Lazer'
  | 'Outros';

export interface ExpenseItem {
  id: string;
  name: string;
  amount: number;
  fortnight: Fortnight;
  category: ExpenseCategory;
  dueLabel: string;
  note: string;
  paid: boolean;
  isCustom?: boolean;
  date?: string;
  /** Optional flag for items scheduled to start in a future month (e.g. Pós-Graduação in Jan/2027) */
  startsInFuture?: boolean;
}

export interface ThirteenthItem {
  id: string;
  label: string;
  dateLabel: string;
  amount: number;
  type: 'income' | 'expense';
  settled: boolean;
  note: string;
}

export interface DebtItem {
  id: string;
  name: string;
  monthlyAmount: number;
  /** Optional override for next/final month if installment differs (e.g., Cartão Mãe 1: 250 dez, 98.10 jan) */
  finalMonthAmount?: number;
  paidInstallments: number;
  totalInstallments: number;
  statusNote: string;
  priority: 'alta' | 'media' | 'encerrando' | 'programada';
  isPicPay?: boolean;
  /** Number of installments eliminated via early amortization */
  amortizedInstallments: number;
}

export interface PicPaySimulationInput {
  debtId: 'picpay-1' | 'picpay-2';
  extraAmount: number;
  discountPercent: number; // 25 to 35
}

export interface PicPaySimulationResult {
  nominalInstallment: number;
  discountedInstallment: number;
  remainingInstallments: number;
  eliminatedInstallments: number;
  monthsShortened: number;
  totalNominalEliminated: number;
  actualCost: number;
  interestSaved: number;
  leftoverAmount: number;
  newRemainingInstallments: number;
}

export interface ProjectionMonth {
  key: string;
  label: string;
  shortLabel: string;
  income: number;
  fixedLiving: number;
  debtTotal: number;
  freeCash: number;
  freePercent: number;
  phase: string;
  milestone: string;
  activeDebts: Array<{ name: string; amount: number }>;
}

export interface FinanceState {
  version: number;
  incomes: {
    q1: number;
    q2: number;
  };
  expenses: ExpenseItem[];
  thirteenthItems: ThirteenthItem[];
  debts: DebtItem[];
  simulator: PicPaySimulationInput;
}
