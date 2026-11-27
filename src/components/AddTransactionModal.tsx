import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { EXPENSE_CATEGORIES } from '../data/defaultData';
import type { ExpenseCategory, Fortnight } from '../types/finance';
import { parseMoneyInput } from '../utils/finance';

interface AddTransactionModalProps {
  isOpen: boolean;
  defaultFortnight: Fortnight;
  onClose: () => void;
  onAdd: (payload: {
    name: string;
    amount: number;
    category: ExpenseCategory;
    fortnight: Fortnight;
    date: string;
    paid: boolean;
  }) => void;
}

export function AddTransactionModal({
  isOpen,
  defaultFortnight,
  onClose,
  onAdd,
}: AddTransactionModalProps) {
  const todayISO = new Date().toISOString().slice(0, 10);

  const [name, setName] = useState('');
  const [amountText, setAmountText] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Alimentação');
  const [fortnight, setFortnight] = useState<Fortnight>(defaultFortnight);
  const [date, setDate] = useState(todayISO);
  const [paid, setPaid] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setFortnight(defaultFortnight);
      setError('');
    }
  }, [isOpen, defaultFortnight]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const parsedAmount = parseMoneyInput(amountText);

    if (!trimmedName) {
      setError('Informe uma descrição para o lançamento.');
      return;
    }
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Informe um valor maior que R$ 0,00.');
      return;
    }

    onAdd({
      name: trimmedName,
      amount: parsedAmount,
      category,
      fortnight,
      date: date || todayISO,
      paid,
    });

    setName('');
    setAmountText('');
    setCategory('Alimentação');
    setPaid(false);
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/80 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-modal-title"
        className="w-full sm:max-w-md bg-slate-900 border-t sm:border border-slate-800 rounded-t-3xl sm:rounded-2xl p-5 pb-safe shadow-2xl"
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden w-10 h-1.5 bg-slate-700 rounded-full mx-auto mb-4" />

        <div className="flex items-center justify-between gap-3 mb-5">
          <div>
            <h2
              id="add-modal-title"
              className="text-lg font-semibold text-slate-50 tracking-tight"
            >
              Adicionar Lançamento
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Recalcula o saldo da quinzena e do mês na hora
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal de lançamento"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="tx-name"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Descrição
            </label>
            <input
              id="tx-name"
              type="text"
              placeholder="Ex.: Farmácia, Uber, Lanche"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              autoFocus
              className="w-full h-11 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="tx-amount"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Valor (R$)
              </label>
              <input
                id="tx-amount"
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={amountText}
                onChange={(e) => {
                  setAmountText(e.target.value);
                  setError('');
                }}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-sm font-money text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label
                htmlFor="tx-date"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Data
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tx-category"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Categoria
            </label>
            <select
              id="tx-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="w-full h-11 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-300 mb-1.5">
              Quinzena
            </span>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-950 border border-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => setFortnight('q1')}
                className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  fortnight === 'q1'
                    ? 'bg-slate-800 text-slate-50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                1ª Quinzena (5º DU)
              </button>
              <button
                type="button"
                onClick={() => setFortnight('q2')}
                className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  fortnight === 'q2'
                    ? 'bg-slate-800 text-slate-50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                2ª Quinzena (Dia 20)
              </button>
            </div>
          </div>

          <label className="flex items-center gap-3 min-h-[44px] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={paid}
              onChange={(e) => setPaid(e.target.checked)}
              className="w-5 h-5 rounded accent-emerald-500"
            />
            <span className="text-sm text-slate-300">Marcar lançamento como já pago</span>
          </label>

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center gap-2.5 pt-2 pb-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[46px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-semibold transition-colors"
            >
              Salvar lançamento
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
