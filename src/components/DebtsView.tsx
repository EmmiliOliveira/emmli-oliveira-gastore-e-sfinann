import { Minus, Plus, RotateCcw } from 'lucide-react';
import type { FinanceState, PicPaySimulationInput } from '../types/finance';
import {
  computeThirteenthSummary,
  formatBRL,
  getDebtCompletedCount,
  getDebtRemainingBalance,
  getDebtRemainingInstallments,
  simulatePicPayAmortization,
} from '../utils/finance';

interface DebtsViewProps {
  state: FinanceState;
  onAdjustDebtPaid: (debtId: string, delta: number) => void;
  onUpdateSimulator: (patch: Partial<PicPaySimulationInput>) => void;
  onApplyAmortization: (debtId: 'picpay-1' | 'picpay-2', eliminatedCount: number) => void;
  onResetAmortization: (debtId: 'picpay-1' | 'picpay-2') => void;
}

const PRIORITY_LABELS: Record<string, { text: string; tone: string }> = {
  alta: { text: 'Prioridade alta', tone: 'text-rose-400' },
  encerrando: { text: 'Encerra em breve', tone: 'text-emerald-400' },
  media: { text: 'Amortizar com sobra', tone: 'text-amber-400' },
  programada: { text: 'Inicia em Jan/2027', tone: 'text-slate-400' },
};

export function DebtsView({
  state,
  onAdjustDebtPaid,
  onUpdateSimulator,
  onApplyAmortization,
  onResetAmortization,
}: DebtsViewProps) {
  const thirteenth = computeThirteenthSummary(state.thirteenthItems);
  const selectedDebt =
    state.debts.find((d) => d.id === state.simulator.debtId) ??
    state.debts.find((d) => d.isPicPay)!;

  const sim = simulatePicPayAmortization(selectedDebt, state.simulator);

  const totalRemainingDebt = state.debts.reduce(
    (sum, d) => sum + getDebtRemainingBalance(d),
    0
  );
  const totalAmortizedInstallments = state.debts.reduce(
    (sum, d) => sum + d.amortizedInstallments,
    0
  );

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-400">Saldo Nominal Restante</p>
          <p className="font-money text-xl sm:text-2xl font-bold text-rose-400 mt-1.5">
            {formatBRL(totalRemainingDebt)}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Soma das parcelas futuras dos 6 contratos
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-400">Parcelas Eliminadas</p>
          <p
            data-testid="total-amortized-count"
            className="font-money text-xl sm:text-2xl font-bold text-emerald-400 mt-1.5"
          >
            {totalAmortizedInstallments}{' '}
            <span className="text-sm font-sans font-normal text-slate-400">
              {totalAmortizedInstallments === 1 ? 'parcela' : 'parcelas'}
            </span>
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Antecipadas via amortização do final
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-400">Sobra do 13º Disponível</p>
          <p className="font-money text-xl sm:text-2xl font-bold text-slate-50 mt-1.5">
            {formatBRL(thirteenth.projectedNetSurplus)}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Pronta para abater o PicPay 1 com desconto
          </p>
        </div>
      </section>

      {/* Main 2-Column Split on Desktop: Debt Progress List + Interactive PicPay Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Debt Progress Cards */}
        <section
          aria-labelledby="heading-debts-list"
          className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden"
        >
          <div className="p-4 sm:p-5 border-b border-slate-800">
            <h2
              id="heading-debts-list"
              className="text-base sm:text-lg font-semibold text-slate-50 tracking-tight"
            >
              Compromissos &amp; Progresso de Quitação
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              Atualize as parcelas pagas conforme quitar cada mês
            </p>
          </div>

          <ul className="divide-y divide-slate-800/80">
            {state.debts.map((debt) => {
              const completed = getDebtCompletedCount(debt);
              const remaining = getDebtRemainingInstallments(debt);
              const remainingBalance = getDebtRemainingBalance(debt);
              const percent = Math.round((completed / debt.totalInstallments) * 100);
              const isSettled = remaining === 0;
              const priority = PRIORITY_LABELS[debt.priority];

              return (
                <li key={debt.id} className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-[15px] font-semibold text-slate-100">
                        {debt.name}
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        <span className={isSettled ? 'text-emerald-400 font-medium' : priority.tone}>
                          {isSettled ? 'Quitado' : priority.text}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{debt.statusNote}</span>
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="font-money text-sm sm:text-base font-semibold text-slate-100">
                        {formatBRL(debt.monthlyAmount)}
                        <span className="text-xs font-sans font-normal text-slate-400">/mês</span>
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Restam{' '}
                        <span className="font-money text-slate-200">
                          {formatBRL(remainingBalance)}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Progress Bar + Installment Stepper */}
                  <div className="mt-3.5 flex items-center gap-3">
                    <div className="flex-1">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span
                          data-testid={`debt-progress-${debt.id}`}
                          className="font-money font-medium text-slate-200"
                        >
                          {completed}/{debt.totalInstallments} pagas
                          {debt.amortizedInstallments > 0
                            ? ` (${debt.amortizedInstallments} antecip.)`
                            : ''}
                        </span>
                        <span className="font-money text-slate-400">{percent}%</span>
                      </div>
                      <div
                        className="h-2 w-full bg-slate-800 rounded-full overflow-hidden"
                        role="progressbar"
                        aria-valuenow={percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`Quitação de ${debt.name}`}
                      >
                        <div
                          className={`h-full rounded-full transition-all duration-200 ${
                            isSettled ? 'bg-emerald-400' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onAdjustDebtPaid(debt.id, -1)}
                        disabled={debt.paidInstallments <= 0}
                        aria-label={`Diminuir parcela paga de ${debt.name}`}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 disabled:cursor-not-allowed text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                      >
                        <Minus className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onAdjustDebtPaid(debt.id, 1)}
                        disabled={completed >= debt.totalInstallments}
                        aria-label={`Registrar parcela paga em ${debt.name}`}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 disabled:cursor-not-allowed text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Interactive PicPay Amortization Simulator */}
        <section
          aria-labelledby="heading-simulator"
          className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-5"
        >
          <div>
            <h2
              id="heading-simulator"
              className="text-base sm:text-lg font-semibold text-slate-50 tracking-tight"
            >
              Simulador de Amortização PicPay
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              Calcule o desconto por antecipação das últimas parcelas (25% a 35%)
            </p>
          </div>

          {/* Contract Segmented Selector */}
          <div
            role="group"
            aria-label="Selecionar contrato PicPay"
            className="grid grid-cols-2 gap-1.5 p-1 bg-slate-950 border border-slate-800 rounded-xl"
          >
            {(['picpay-1', 'picpay-2'] as const).map((id) => {
              const debt = state.debts.find((d) => d.id === id);
              const active = state.simulator.debtId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onUpdateSimulator({ debtId: id })}
                  className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-slate-800 text-slate-50'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {id === 'picpay-1' ? 'PicPay 1 (12x)' : 'PicPay 2 (48x)'}
                  {debt ? (
                    <span className="block font-money text-[11px] font-normal text-slate-400 mt-0.5">
                      {formatBRL(debt.monthlyAmount)}/mês
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Quick Preset Shortcuts */}
          <div>
            <p className="text-xs font-medium text-slate-400 mb-2">Atalhos de aporte</p>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateSimulator({ extraAmount: thirteenth.projectedNetSurplus })
                }
                className={`w-full min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap ${
                  Math.abs(state.simulator.extraAmount - thirteenth.projectedNetSurplus) < 0.01
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                Usar Sobra do 13º: {formatBRL(thirteenth.projectedNetSurplus)}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateSimulator({ extraAmount: 300 })}
                  className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap ${
                    state.simulator.extraAmount === 300
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  Aportar R$ 300
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSimulator({ extraAmount: 500 })}
                  className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap ${
                    state.simulator.extraAmount === 500
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  Aportar R$ 500
                </button>
              </div>
            </div>
          </div>

          {/* Amount Slider */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="sim-amount-slider"
                className="text-xs font-medium text-slate-300"
              >
                Valor do aporte extra
              </label>
              <span className="font-money text-base font-bold text-emerald-400">
                {formatBRL(state.simulator.extraAmount)}
              </span>
            </div>
            <input
              id="sim-amount-slider"
              type="range"
              min={50}
              max={2000}
              step={10}
              value={Math.min(2000, state.simulator.extraAmount)}
              onChange={(e) =>
                onUpdateSimulator({ extraAmount: Number(e.target.value) })
              }
              className="fintech-slider"
            />
            <div className="flex justify-between text-[11px] font-money text-slate-500 mt-1.5">
              <span>R$ 50</span>
              <span>R$ 1.000</span>
              <span>R$ 2.000</span>
            </div>
          </div>

          {/* Discount Rate Slider (25% - 35%) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="sim-discount-slider"
                className="text-xs font-medium text-slate-300"
              >
                Desconto estimado nas últimas parcelas
              </label>
              <span className="font-money text-sm font-semibold text-slate-100">
                {state.simulator.discountPercent}%
              </span>
            </div>
            <input
              id="sim-discount-slider"
              type="range"
              min={25}
              max={35}
              step={1}
              value={state.simulator.discountPercent}
              onChange={(e) =>
                onUpdateSimulator({ discountPercent: Number(e.target.value) })
              }
              className="fintech-slider"
            />
            <div className="flex justify-between text-[11px] font-money text-slate-500 mt-1.5">
              <span>25% (conservador)</span>
              <span>30% (médio)</span>
              <span>35% (otimista)</span>
            </div>
          </div>

          {/* Simulation Results Divider Table */}
          <div className="pt-4 border-t border-slate-800 space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-slate-400">Parcelas eliminadas do final</span>
              <span
                data-testid="sim-eliminated"
                className="font-money text-2xl font-bold text-emerald-400"
              >
                {sim.eliminatedInstallments}{' '}
                <span className="text-xs font-sans font-medium text-slate-400">
                  {sim.eliminatedInstallments === 1 ? 'parcela' : 'parcelas'}
                </span>
              </span>
            </div>

            <dl className="divide-y divide-slate-800/70 text-xs sm:text-sm">
              <div className="py-2 flex items-center justify-between">
                <dt className="text-slate-400">Prazo encurtado</dt>
                <dd className="font-money font-semibold text-slate-100">
                  {sim.monthsShortened} {sim.monthsShortened === 1 ? 'mês' : 'meses'}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between">
                <dt className="text-slate-400">Valor da parcela com desconto</dt>
                <dd className="font-money text-slate-100">
                  {formatBRL(sim.discountedInstallment)}{' '}
                  <span className="text-xs text-slate-500 line-through">
                    {formatBRL(sim.nominalInstallment)}
                  </span>
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between">
                <dt className="text-slate-400">Economia estimada em juros</dt>
                <dd
                  data-testid="sim-savings"
                  className="font-money font-semibold text-emerald-400"
                >
                  {formatBRL(sim.interestSaved)}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between">
                <dt className="text-slate-400">Custo real / Troco livre</dt>
                <dd className="font-money text-slate-200">
                  {formatBRL(sim.actualCost)} /{' '}
                  <span className="text-emerald-400">{formatBRL(sim.leftoverAmount)}</span>
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between">
                <dt className="text-slate-400">Parcelas restantes após aporte</dt>
                <dd className="font-money font-semibold text-slate-100">
                  {sim.newRemainingInstallments} de {selectedDebt.totalInstallments}
                </dd>
              </div>
            </dl>
          </div>

          {/* Apply / Reset Simulation Actions */}
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={sim.eliminatedInstallments <= 0}
              onClick={() =>
                onApplyAmortization(selectedDebt.id as 'picpay-1' | 'picpay-2', sim.eliminatedInstallments)
              }
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              Aplicar amortização ({sim.eliminatedInstallments}x)
            </button>

            {selectedDebt.amortizedInstallments > 0 && (
              <button
                type="button"
                onClick={() =>
                  onResetAmortization(selectedDebt.id as 'picpay-1' | 'picpay-2')
                }
                aria-label={`Desfazer amortizações de ${selectedDebt.name}`}
                className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Desfazer</span>
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
