import { useEffect, useState } from 'react';
import {
  CreditCard,
  Plus,
  RotateCcw,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { AddTransactionModal } from './components/AddTransactionModal';
import { CashflowView } from './components/CashflowView';
import { DebtsView } from './components/DebtsView';
import { ProjectionView } from './components/ProjectionView';
import { createInitialFinanceState } from './data/defaultData';
import type {
  ActiveTab,
  ExpenseCategory,
  FinanceState,
  Fortnight,
  PicPaySimulationInput,
} from './types/finance';
import {
  getDebtRemainingInstallments,
  loadFinanceState,
  roundMoney,
  saveFinanceState,
} from './utils/finance';

const TAB_ITEMS: Array<{ id: ActiveTab; label: string; shortLabel: string }> = [
  { id: 'cashflow', label: 'Fluxo Quinzenal', shortLabel: 'Fluxo' },
  { id: 'debts', label: 'Dívidas & PicPay', shortLabel: 'Dívidas' },
  { id: 'projection', label: 'Projeção 2027', shortLabel: 'Projeção' },
];

export default function App() {
  const [state, setState] = useState<FinanceState>(() => loadFinanceState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('cashflow');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [modalFortnight, setModalFortnight] = useState<Fortnight>('q1');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    saveFinanceState(state);
  }, [state]);

  const handleToggleExpensePaid = (id: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.map((item) =>
        item.id === id ? { ...item, paid: !item.paid } : item
      ),
    }));
  };

  const handleUpdateExpenseAmount = (id: string, amount: number) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.map((item) =>
        item.id === id ? { ...item, amount: roundMoney(amount) } : item
      ),
    }));
  };

  const handleDeleteExpense = (id: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((item) => item.id !== id),
    }));
  };

  const handleAddExpense = (payload: {
    name: string;
    amount: number;
    category: ExpenseCategory;
    fortnight: Fortnight;
    date: string;
    paid: boolean;
  }) => {
    const [, month, day] = payload.date.split('-');
    const dueLabel = day && month ? `${day}/${month}` : 'Extra';
    setState((prev) => ({
      ...prev,
      expenses: [
        ...prev.expenses,
        {
          id: `custom-${Date.now()}`,
          name: payload.name,
          amount: roundMoney(payload.amount),
          fortnight: payload.fortnight,
          category: payload.category,
          dueLabel,
          note: 'Lançamento variável',
          paid: payload.paid,
          isCustom: true,
          date: payload.date,
        },
      ],
    }));
  };

  const handleToggleThirteenthSettled = (id: string) => {
    setState((prev) => ({
      ...prev,
      thirteenthItems: prev.thirteenthItems.map((item) =>
        item.id === id ? { ...item, settled: !item.settled } : item
      ),
    }));
  };

  const handleAdjustDebtPaid = (debtId: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      debts: prev.debts.map((debt) => {
        if (debt.id !== debtId) return debt;
        const maxPaid = debt.totalInstallments - debt.amortizedInstallments;
        const nextPaid = Math.max(0, Math.min(maxPaid, debt.paidInstallments + delta));
        return { ...debt, paidInstallments: nextPaid };
      }),
    }));
  };

  const handleUpdateSimulator = (patch: Partial<PicPaySimulationInput>) => {
    setState((prev) => ({
      ...prev,
      simulator: { ...prev.simulator, ...patch },
    }));
  };

  const handleApplyAmortization = (
    debtId: 'picpay-1' | 'picpay-2',
    eliminatedCount: number
  ) => {
    if (eliminatedCount <= 0) return;
    setState((prev) => ({
      ...prev,
      debts: prev.debts.map((debt) => {
        if (debt.id !== debtId) return debt;
        const remaining = getDebtRemainingInstallments(debt);
        const applied = Math.min(remaining, eliminatedCount);
        return {
          ...debt,
          amortizedInstallments: debt.amortizedInstallments + applied,
        };
      }),
    }));
  };

  const handleResetAmortization = (debtId: 'picpay-1' | 'picpay-2') => {
    setState((prev) => ({
      ...prev,
      debts: prev.debts.map((debt) =>
        debt.id === debtId ? { ...debt, amortizedInstallments: 0 } : debt
      ),
    }));
  };

  const handleJumpToSimulatorWithThirteenth = (amount: number) => {
    setState((prev) => ({
      ...prev,
      simulator: {
        ...prev.simulator,
        debtId: 'picpay-1',
        extraAmount: roundMoney(amount),
      },
    }));
    setActiveTab('debts');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAddModal = (fortnight: Fortnight) => {
    setModalFortnight(fortnight);
    setIsAddModalOpen(true);
  };

  const handleResetAllData = () => {
    setState(createInitialFinanceState());
    setConfirmReset(false);
  };

  const pageMeta: Record<ActiveTab, { title: string; subtitle: string }> = {
    cashflow: {
      title: 'Fluxo Quinzenal',
      subtitle: 'Dezembro/2026 · Controle por 5º Dia Útil e Dia 20',
    },
    debts: {
      title: 'Dívidas & Amortização',
      subtitle: 'Acompanhamento de parcelas e simulador de desconto PicPay',
    },
    projection: {
      title: 'Projeção 2027 & Liberdade de Caixa',
      subtitle: 'Evolução mensal das quitações e sobra líquida projetada',
    },
  };

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Navigation Bar — 3-zone contract on desktop, compact non-sticky bar on mobile */}
      <header className="md:sticky md:top-0 z-30 bg-slate-950/90 md:backdrop-blur-md border-b border-slate-800/90 pt-safe">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('cashflow');
            }}
            className="text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0"
          >
            FluxoFin
          </a>

          {/* Zone 2: Desktop Navigation Tabs */}
          <nav
            aria-label="Seções principais"
            className="hidden md:flex items-center gap-6"
          >
            {TAB_ITEMS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative py-2 text-sm transition-colors duration-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-md ${
                    isActive
                      ? 'text-slate-50 font-semibold'
                      : 'text-slate-400 font-medium hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-[17px] h-0.5 bg-emerald-400 rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => handleOpenAddModal('q1')}
              className="min-h-[40px] px-3.5 sm:px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
              <span>Novo lançamento</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main
        id="top"
        className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-28 md:pb-12"
      >
        {/* Screen Heading Row */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50">
              {pageMeta[activeTab].title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              {pageMeta[activeTab].subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-900 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Restaurar padrão</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-300">Restaurar dados iniciais?</span>
                <button
                  type="button"
                  onClick={handleResetAllData}
                  className="px-2.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-slate-950 font-semibold transition-colors"
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Active Tab View */}
        {activeTab === 'cashflow' && (
          <CashflowView
            state={state}
            onToggleExpensePaid={handleToggleExpensePaid}
            onUpdateExpenseAmount={handleUpdateExpenseAmount}
            onDeleteExpense={handleDeleteExpense}
            onToggleThirteenthSettled={handleToggleThirteenthSettled}
            onOpenAddModal={handleOpenAddModal}
            onJumpToSimulatorWithThirteenth={handleJumpToSimulatorWithThirteenth}
          />
        )}

        {activeTab === 'debts' && (
          <DebtsView
            state={state}
            onAdjustDebtPaid={handleAdjustDebtPaid}
            onUpdateSimulator={handleUpdateSimulator}
            onApplyAmortization={handleApplyAmortization}
            onResetAmortization={handleResetAmortization}
          />
        )}

        {activeTab === 'projection' && <ProjectionView state={state} />}
      </main>

      {/* Mobile Fixed Bottom Tab Bar (Thumb-Zone Ergonomics, <= 8% of viewport height) */}
      <nav
        aria-label="Navegação inferior"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-md border-t border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          <button
            type="button"
            onClick={() => setActiveTab('cashflow')}
            aria-current={activeTab === 'cashflow' ? 'page' : undefined}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'cashflow' ? 'text-emerald-400' : 'text-slate-400'
            }`}
          >
            <Wallet className="w-5 h-5" aria-hidden="true" />
            <span className="text-[11px] font-medium whitespace-nowrap">Fluxo</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('debts')}
            aria-current={activeTab === 'debts' ? 'page' : undefined}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'debts' ? 'text-emerald-400' : 'text-slate-400'
            }`}
          >
            <CreditCard className="w-5 h-5" aria-hidden="true" />
            <span className="text-[11px] font-medium whitespace-nowrap">Dívidas</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('projection')}
            aria-current={activeTab === 'projection' ? 'page' : undefined}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'projection' ? 'text-emerald-400' : 'text-slate-400'
            }`}
          >
            <TrendingUp className="w-5 h-5" aria-hidden="true" />
            <span className="text-[11px] font-medium whitespace-nowrap">2027</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenAddModal('q1')}
            className="min-h-[48px] flex flex-col items-center justify-center gap-1 text-emerald-400"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
            <span className="text-[11px] font-semibold whitespace-nowrap">Lançar</span>
          </button>
        </div>
      </nav>

      {/* Add Transaction Modal / Mobile Bottom Sheet */}
      <AddTransactionModal
        isOpen={isAddModalOpen}
        defaultFortnight={modalFortnight}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddExpense}
      />
    </div>
  );
}
