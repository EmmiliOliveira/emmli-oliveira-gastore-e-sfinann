import { useState } from 'react';
import type { FinanceState } from '../types/finance';
import { buildSnowballProjection, formatBRL } from '../utils/finance';

interface ProjectionViewProps {
  state: FinanceState;
}

export function ProjectionView({ state }: ProjectionViewProps) {
  const months = buildSnowballProjection(state);
  const [selectedKey, setSelectedKey] = useState<string>('2027-07');

  const selectedMonth =
    months.find((m) => m.key === selectedKey) ?? months[0];

  const maxDebt = Math.max(...months.map((m) => m.debtTotal), 700);
  const maxFree = Math.max(...months.map((m) => m.freeCash), 1600);

  const dez26 = months.find((m) => m.key === '2026-12')!;
  const jan27 = months.find((m) => m.key === '2027-01')!;
  const fev27 = months.find((m) => m.key === '2027-02')!;
  const jul27 = months.find((m) => m.key === '2027-07')!;

  const totalAmortized = state.debts.reduce(
    (sum, d) => sum + d.amortizedInstallments,
    0
  );

  const phases = [
    {
      key: '2026-12',
      period: 'Dezembro/2026',
      debt: dez26.debtTotal,
      free: dez26.freeCash,
      percent: dez26.freePercent,
      summary: 'Elimina Mercado Livre (última parcela de R$ 84,18)',
    },
    {
      key: '2027-01',
      period: 'Janeiro/2027',
      debt: jan27.debtTotal,
      free: jan27.freeCash,
      percent: jan27.freePercent,
      summary: 'Elimina compras no cartão da mãe · Inicia Pós-Graduação',
    },
    {
      key: '2027-02',
      period: 'Fevereiro a Junho/2027',
      debt: fev27.debtTotal,
      free: fev27.freeCash,
      percent: fev27.freePercent,
      summary:
        totalAmortized > 0
          ? 'Dívidas reduzidas com amortização do PicPay'
          : 'Dívidas estabilizadas (Pós + PicPay 1 e 2)',
    },
    {
      key: '2027-07',
      period: 'Julho/2027 em diante',
      debt: jul27.debtTotal,
      free: jul27.freeCash,
      percent: jul27.freePercent,
      summary:
        totalAmortized > 0
          ? 'Fim da Pós + PicPay acelerado (base sem aporte: 39%)'
          : 'Fim da Pós · Apenas PicPay 1 e 2 ativos',
    },
  ];

  const totalSaved2027 = months
    .slice(1)
    .reduce((sum, m) => sum + Math.max(0, m.freeCash), 0);

  return (
    <div className="space-y-6">
      {/* 4 Phase Milestone Strip */}
      <section aria-label="Marcos do efeito bola de neve">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {phases.map((phase) => {
            const isSelected = selectedKey === phase.key;
            return (
              <button
                key={phase.key}
                type="button"
                onClick={() => setSelectedKey(phase.key)}
                className={`text-left bg-slate-900 border rounded-2xl p-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  isSelected
                    ? 'border-emerald-500/70 bg-slate-900'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <p className="text-xs font-medium text-slate-400">{phase.period}</p>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <div>
                    <p className="text-[11px] text-slate-500">Dívidas</p>
                    <p className="font-money text-base sm:text-lg font-bold text-rose-400">
                      {formatBRL(phase.debt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-500">Sobra livre</p>
                    <p className="font-money text-base sm:text-lg font-bold text-emerald-400">
                      {formatBRL(phase.free)}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-slate-400 mt-2.5 leading-relaxed">
                  {phase.summary} ·{' '}
                  <span className="font-money text-emerald-400 font-medium">
                    {phase.percent.toFixed(0)}% livre
                  </span>
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Chart + Selected Month Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Interactive Timeline Chart */}
        <section
          aria-labelledby="heading-snowball-chart"
          className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
            <div>
              <h2
                id="heading-snowball-chart"
                className="text-base sm:text-lg font-semibold text-slate-50 tracking-tight"
              >
                Efeito Bola de Neve (Dez/26 a Dez/27)
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                Toque em qualquer mês para inspecionar dívidas ativas e liberdade de caixa
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-400 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" aria-hidden="true" />
                Dívidas
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" aria-hidden="true" />
                Sobra Livre
              </span>
            </div>
          </div>

          {/* Responsive Bar Timeline (Horizontal scroll safe on narrow phones) */}
          <div className="overflow-x-auto pb-2 -mx-2 px-2">
            <div className="min-w-[540px] grid grid-cols-13 gap-1.5 items-end h-56 pt-4">
              {months.map((m) => {
                const isSelected = m.key === selectedMonth.key;
                const debtHeight = Math.max(4, Math.round((m.debtTotal / maxDebt) * 76));
                const freeHeight = Math.max(
                  12,
                  Math.round((Math.max(0, m.freeCash) / maxFree) * 145)
                );

                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setSelectedKey(m.key)}
                    aria-label={`Ver projeção de ${m.label}: dívidas ${formatBRL(m.debtTotal)}, sobra ${formatBRL(m.freeCash)}`}
                    aria-pressed={isSelected}
                    className={`group flex flex-col items-center justify-end h-full rounded-xl px-1 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                      isSelected ? 'bg-slate-800/90' : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="w-full flex items-end justify-center gap-1 flex-1 pb-2">
                      <div
                        className={`w-2.5 sm:w-3 rounded-t-sm transition-all duration-200 ${
                          isSelected ? 'bg-rose-400' : 'bg-rose-500/75 group-hover:bg-rose-400'
                        }`}
                        style={{ height: `${debtHeight}px` }}
                      />
                      <div
                        className={`w-2.5 sm:w-3 rounded-t-sm transition-all duration-200 ${
                          isSelected
                            ? 'bg-emerald-400'
                            : 'bg-emerald-500/75 group-hover:bg-emerald-400'
                        }`}
                        style={{ height: `${freeHeight}px` }}
                      />
                    </div>
                    <span
                      className={`font-money text-[10px] whitespace-nowrap ${
                        isSelected ? 'text-slate-50 font-semibold' : 'text-slate-400'
                      }`}
                    >
                      {m.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2027 Cumulative Free Cash Callout */}
          <div className="mt-4 pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm">
            <span className="text-slate-400">
              Potencial acumulado de sobra livre ao longo de 2027 (Jan–Dez)
            </span>
            <span className="font-money text-base sm:text-lg font-bold text-emerald-400">
              {formatBRL(totalSaved2027)}
            </span>
          </div>
        </section>

        {/* Selected Month Detail Panel */}
        <section
          aria-labelledby="heading-month-detail"
          className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4"
        >
          <div className="pb-3.5 border-b border-slate-800">
            <p className="text-xs text-emerald-400 font-medium">{selectedMonth.phase}</p>
            <h3
              id="heading-month-detail"
              className="text-lg font-semibold text-slate-50 mt-0.5"
            >
              {selectedMonth.label}
            </h3>
            <p className="text-xs text-slate-400 mt-1">{selectedMonth.milestone}</p>
          </div>

          <dl className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-slate-400">Renda base</dt>
              <dd className="font-money font-semibold text-slate-100">
                {formatBRL(selectedMonth.income)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-400">Custos fixos de vida</dt>
              <dd className="font-money text-slate-300">
                - {formatBRL(selectedMonth.fixedLiving)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-400">Dívidas do mês</dt>
              <dd
                data-testid="selected-month-debt"
                className="font-money font-semibold text-rose-400"
              >
                - {formatBRL(selectedMonth.debtTotal)}
              </dd>
            </div>
            <div className="pt-2.5 border-t border-slate-800 flex items-center justify-between">
              <dt className="font-medium text-slate-200">Liberdade de caixa</dt>
              <dd className="text-right">
                <span
                  data-testid="selected-month-free"
                  className="font-money text-base font-bold text-emerald-400 block"
                >
                  {formatBRL(selectedMonth.freeCash)}
                </span>
                <span className="font-money text-xs text-slate-400">
                  {selectedMonth.freePercent.toFixed(1)}% da renda líquida
                </span>
              </dd>
            </div>
          </dl>

          {/* Active Debts List for Selected Month */}
          <div className="pt-3.5 border-t border-slate-800">
            <p className="text-xs font-medium text-slate-400 mb-2">
              Parcelas ativas em {selectedMonth.shortLabel}
            </p>
            {selectedMonth.activeDebts.length === 0 ? (
              <p className="text-xs text-emerald-400">
                Nenhuma dívida ativa neste mês.
              </p>
            ) : (
              <ul className="divide-y divide-slate-800/70">
                {selectedMonth.activeDebts.map((debt) => (
                  <li
                    key={debt.name}
                    className="py-2 flex items-center justify-between text-xs sm:text-sm"
                  >
                    <span className="text-slate-300 truncate pr-2">{debt.name}</span>
                    <span className="font-money text-rose-400 shrink-0">
                      {formatBRL(debt.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
