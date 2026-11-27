import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { ExpenseItem, FinanceState, Fortnight } from '../types/finance';
import {
  computeFortnightSummary,
  computeMonthlyKpis,
  computeThirteenthSummary,
  formatBRL,
  parseMoneyInput,
} from '../utils/finance';

interface CashflowViewProps {
  state: FinanceState;
  onToggleExpensePaid: (id: string) => void;
  onUpdateExpenseAmount: (id: string, amount: number) => void;
  onDeleteExpense: (id: string) => void;
  onToggleThirteenthSettled: (id: string) => void;
  onOpenAddModal: (defaultFortnight: Fortnight) => void;
  onJumpToSimulatorWithThirteenth: (amount: number) => void;
}

interface FortnightBlockProps {
  title: string;
  subtitle: string;
  fortnight: Fortnight;
  budget: number;
  expenses: ExpenseItem[];
  onTogglePaid: (id: string) => void;
  onUpdateAmount: (id: string, amount: number) => void;
  onDeleteExpense: (id: string) => void;
  onOpenAddModal: (fortnight: Fortnight) => void;
}

function FortnightBlock({
  title,
  subtitle,
  fortnight,
  budget,
  expenses,
  onTogglePaid,
  onUpdateAmount,
  onDeleteExpense,
  onOpenAddModal,
}: FortnightBlockProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editError, setEditError] = useState('');

  const summary = computeFortnightSummary(budget, expenses, fortnight);
  const items = expenses.filter((item) => item.fortnight === fortnight);
  const activeItems = items.filter((item) => !item.startsInFuture);
  const futureItems = items.filter((item) => item.startsInFuture);

  const startEdit = (item: ExpenseItem) => {
    setEditingId(item.id);
    setEditValue(item.amount.toFixed(2).replace('.', ','));
    setEditError('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditValue('');
    setEditError('');
  };

  const commitEdit = (id: string) => {
    const parsed = parseMoneyInput(editValue);
    if (Number.isNaN(parsed) || parsed < 0) {
      setEditError('Informe um valor válido');
      return;
    }
    onUpdateAmount(id, parsed);
    setEditingId(null);
    setEditValue('');
    setEditError('');
  };

  return (
    <section
      aria-labelledby={`heading-${fortnight}`}
      className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden"
    >
      {/* Section Header */}
      <div className="p-4 sm:p-5 border-b border-slate-800">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id={`heading-${fortnight}`}
              className="text-base sm:text-lg font-semibold text-slate-50 tracking-tight"
            >
              {title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              {subtitle} · {summary.paidCount} de {summary.totalActiveCount} pagos
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenAddModal(fortnight)}
            className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Adicionar</span>
          </button>
        </div>

        {/* Live Balance Strip */}
        <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-slate-800/80">
          <div>
            <p className="text-xs text-slate-400">Disponível</p>
            <p className="font-money text-sm sm:text-base font-semibold text-slate-100 mt-0.5">
              {formatBRL(summary.budget)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Pago até agora</p>
            <p className="font-money text-sm sm:text-base font-semibold text-rose-400 mt-0.5">
              {formatBRL(summary.paid)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-400">Livre na quinzena</p>
            <p
              data-testid={`free-${fortnight}`}
              className={`font-money text-sm sm:text-base font-semibold mt-0.5 ${
                summary.freeAfterPaid >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {formatBRL(summary.freeAfterPaid)}
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
            <span>
              Previsto: <span className="font-money text-slate-300">{formatBRL(summary.planned)}</span>
            </span>
            <span>
              Sobra projetada:{' '}
              <span
                className={`font-money font-medium ${
                  summary.projectedSurplus >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {formatBRL(summary.projectedSurplus)}
              </span>
            </span>
          </div>
          <div
            className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden"
            role="progressbar"
            aria-valuenow={summary.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Progresso de pagamentos da ${title}`}
          >
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-200"
              style={{ width: `${summary.progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Checklist Rows */}
      <ul className="divide-y divide-slate-800/80">
        {activeItems.map((item) => {
          const isEditing = editingId === item.id;
          return (
            <li
              key={item.id}
              className={`px-4 sm:px-5 py-3.5 transition-colors ${
                item.paid ? 'bg-slate-900/40' : 'hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center gap-3">
                {/* Touch-friendly 44x44 checkbox target */}
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={item.paid}
                  aria-label={`${item.paid ? 'Desmarcar' : 'Marcar'} ${item.name} como pago`}
                  onClick={() => onTogglePaid(item.id)}
                  className="-ml-2 min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <span
                    className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-colors ${
                      item.paid
                        ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                        : 'border-slate-600 bg-slate-950/60 text-transparent hover:border-slate-400'
                    }`}
                  >
                    <Check className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
                  </span>
                </button>

                {/* Item Title & Clean Unboxed Metadata */}
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm sm:text-[15px] font-medium leading-snug truncate transition-colors ${
                      item.paid ? 'text-slate-500 line-through' : 'text-slate-100'
                    }`}
                  >
                    {item.name}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5 truncate">
                    <span>{item.category}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{item.dueLabel}</span>
                    {item.note ? (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>{item.note}</span>
                      </>
                    ) : null}
                  </p>
                </div>

                {/* Amount + Actions */}
                {!isEditing ? (
                  <div className="flex items-center gap-1 shrink-0">
                    <div className="text-right mr-1">
                      <p
                        className={`font-money text-sm sm:text-[15px] font-semibold ${
                          item.paid ? 'text-emerald-400/80' : 'text-slate-100'
                        }`}
                      >
                        {formatBRL(item.amount)}
                      </p>
                      <p
                        className={`text-[11px] font-medium ${
                          item.paid ? 'text-emerald-400' : 'text-slate-500'
                        }`}
                      >
                        {item.paid ? 'Pago' : 'Pendente'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      aria-label={`Editar valor de ${item.name}`}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>

                    {item.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteExpense(item.id)}
                        aria-label={`Excluir lançamento ${item.name}`}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                ) : null}
              </div>

              {/* Inline Edit Row */}
              {isEditing && (
                <div className="mt-3 pl-9 flex flex-wrap items-center gap-2">
                  <label htmlFor={`edit-${item.id}`} className="sr-only">
                    Novo valor para {item.name}
                  </label>
                  <div className="relative flex-1 min-w-[130px] max-w-[180px]">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-money">
                      R$
                    </span>
                    <input
                      id={`edit-${item.id}`}
                      type="text"
                      inputMode="decimal"
                      value={editValue}
                      onChange={(e) => {
                        setEditValue(e.target.value);
                        setEditError('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitEdit(item.id);
                        if (e.key === 'Escape') cancelEdit();
                      }}
                      autoFocus
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-950 border border-slate-700 text-sm font-money text-slate-100 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => commitEdit(item.id)}
                    aria-label={`Salvar novo valor de ${item.name}`}
                    className="h-10 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    Salvar
                  </button>
                  <button
                    type="button"
                    onClick={cancelEdit}
                    aria-label={`Cancelar edição de ${item.name}`}
                    className="h-10 w-10 flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                  {editError && (
                    <p className="w-full text-xs text-rose-400">{editError}</p>
                  )}
                </div>
              )}
            </li>
          );
        })}

        {/* Scheduled Future Items (e.g., Pós-Graduação starting Jan/2027) */}
        {futureItems.map((item) => (
          <li
            key={item.id}
            className="px-4 sm:px-5 py-3.5 bg-slate-950/35 flex items-center justify-between gap-3"
          >
            <div className="min-w-0 pl-9">
              <p className="text-sm font-medium text-slate-400 truncate">
                {item.name}
              </p>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {item.dueLabel} · {item.note}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="font-money text-sm font-semibold text-slate-400">
                {formatBRL(item.amount)}
              </p>
              <p className="text-[11px] text-amber-400/90 font-medium">
                Programado Jan/27
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CashflowView({
  state,
  onToggleExpensePaid,
  onUpdateExpenseAmount,
  onDeleteExpense,
  onToggleThirteenthSettled,
  onOpenAddModal,
  onJumpToSimulatorWithThirteenth,
}: CashflowViewProps) {
  const kpis = computeMonthlyKpis(state);
  const thirteenth = computeThirteenthSummary(state.thirteenthItems);

  return (
    <div className="space-y-6">
      {/* KPI Grid (2x2 on mobile, 4 cols on desktop) */}
      <section aria-label="Resumo financeiro do mês">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <p className="text-xs font-medium text-slate-400">Renda do Mês</p>
            <p
              data-testid="kpi-income"
              className="font-money text-lg sm:text-2xl font-bold text-emerald-400 mt-1.5"
            >
              {formatBRL(kpis.totalIncome)}
            </p>
            <p className="text-xs text-slate-400 mt-1.5 leading-snug">
              5º DU R$ {state.incomes.q1.toLocaleString('pt-BR')} · Dia 20 R${' '}
              {state.incomes.q2.toLocaleString('pt-BR')}
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <p className="text-xs font-medium text-slate-400">Despesas Previstas</p>
            <p
              data-testid="kpi-planned"
              className="font-money text-lg sm:text-2xl font-bold text-rose-400 mt-1.5"
            >
              {formatBRL(kpis.plannedExpenses)}
            </p>
            <p className="text-xs text-slate-400 mt-1.5">
              {kpis.totalActiveItemsCount} compromissos ativos
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <p className="text-xs font-medium text-slate-400">Total Real Pago</p>
            <p
              data-testid="kpi-paid"
              className="font-money text-lg sm:text-2xl font-bold text-slate-50 mt-1.5"
            >
              {formatBRL(kpis.totalPaid)}
            </p>
            <p className="text-xs text-slate-400 mt-1.5">
              {kpis.paidItemsCount} de {kpis.totalActiveItemsCount} quitados
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <p className="text-xs font-medium text-slate-400">Sobra Líquida Projetada</p>
            <p
              data-testid="kpi-surplus"
              className={`font-money text-lg sm:text-2xl font-bold mt-1.5 ${
                kpis.projectedNetSurplus >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {formatBRL(kpis.projectedNetSurplus)}
            </p>
            <p className="text-xs text-slate-400 mt-1.5">
              Saldo livre hoje:{' '}
              <span className="font-money text-slate-200">
                {formatBRL(kpis.currentBalanceAfterPaid)}
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* Two Fortnight Columns on Desktop, Stacked on Mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <FortnightBlock
          title="1ª Quinzena — 5º Dia Útil"
          subtitle="Saldo de salário"
          fortnight="q1"
          budget={state.incomes.q1}
          expenses={state.expenses}
          onTogglePaid={onToggleExpensePaid}
          onUpdateAmount={onUpdateExpenseAmount}
          onDeleteExpense={onDeleteExpense}
          onOpenAddModal={onOpenAddModal}
        />

        <FortnightBlock
          title="2ª Quinzena — Dia 20"
          subtitle="Adiantamento quinzenal"
          fortnight="q2"
          budget={state.incomes.q2}
          expenses={state.expenses}
          onTogglePaid={onToggleExpensePaid}
          onUpdateAmount={onUpdateExpenseAmount}
          onDeleteExpense={onDeleteExpense}
          onOpenAddModal={onOpenAddModal}
        />
      </div>

      {/* Special Block: 13º Salário & Pendências */}
      <section
        aria-labelledby="heading-13th"
        className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden"
      >
        <div className="p-4 sm:p-6 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2
              id="heading-13th"
              className="text-base sm:text-lg font-semibold text-slate-50 tracking-tight"
            >
              13º Salário &amp; Pendências de Final de Ano
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              Recebimento extra de {formatBRL(thirteenth.totalGrossIncome)} menos pendência de internet ({formatBRL(thirteenth.totalOverdueExpenses)})
            </p>
          </div>

          <div className="sm:text-right shrink-0">
            <p className="text-xs text-slate-400">Sobra líquida direcionável</p>
            <p
              data-testid="thirteenth-net"
              className="font-money text-xl sm:text-2xl font-bold text-emerald-400 mt-0.5"
            >
              {formatBRL(thirteenth.projectedNetSurplus)}
            </p>
          </div>
        </div>

        <ul className="divide-y divide-slate-800/80">
          {state.thirteenthItems.map((item) => {
            const isIncome = item.type === 'income';
            return (
              <li
                key={item.id}
                className="px-4 sm:px-6 py-3.5 flex items-center gap-3 hover:bg-slate-800/40 transition-colors"
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={item.settled}
                  aria-label={`${item.settled ? 'Desmarcar' : 'Confirmar'} ${item.label}`}
                  onClick={() => onToggleThirteenthSettled(item.id)}
                  className="-ml-2 min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <span
                    className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-colors ${
                      item.settled
                        ? isIncome
                          ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                          : 'bg-rose-500 border-rose-500 text-slate-950'
                        : 'border-slate-600 bg-slate-950/60 text-transparent hover:border-slate-400'
                    }`}
                  >
                    <Check className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
                  </span>
                </button>

                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm sm:text-[15px] font-medium truncate ${
                      item.settled ? 'text-slate-300' : 'text-slate-100'
                    }`}
                  >
                    {item.label}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5 truncate">
                    {item.dateLabel} · {item.note}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <p
                    className={`font-money text-sm sm:text-[15px] font-semibold ${
                      isIncome ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {isIncome ? '+' : '-'} {formatBRL(item.amount)}
                  </p>
                  <p
                    className={`text-[11px] font-medium ${
                      item.settled
                        ? isIncome
                          ? 'text-emerald-400'
                          : 'text-slate-400'
                        : 'text-amber-400'
                    }`}
                  >
                    {item.settled
                      ? isIncome
                        ? 'Recebido'
                        : 'Quitado'
                      : isIncome
                      ? 'A receber'
                      : 'Pendente'}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="px-4 sm:px-6 py-4 bg-slate-950/40 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-slate-400">
            Saldo já em caixa do 13º:{' '}
            <span className="font-money font-semibold text-slate-100">
              {formatBRL(thirteenth.realizedNetBalance)}
            </span>{' '}
            · Recomendado para reserva ou antecipação do PicPay 1.
          </p>
          <button
            type="button"
            onClick={() => onJumpToSimulatorWithThirteenth(thirteenth.projectedNetSurplus)}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            <span>Simular abatimento no PicPay</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
