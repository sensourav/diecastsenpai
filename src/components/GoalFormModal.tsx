import React, { useState } from 'react';
import { X, Target, Trash2 } from 'lucide-react';
import {
  SUPPORTED_CURRENCIES,
  type CollectionGoal,
  type CollectionGoalDraft,
  type CurrencyCode,
  type GoalType,
} from '../types/diecast';

interface GoalFormModalProps {
  initialGoal?: CollectionGoal | null;
  allBrands: string[];
  currency: CurrencyCode;
  onSave: (draft: CollectionGoalDraft, existingId?: string) => Promise<void>;
  onDelete?: (goalId: string) => Promise<void>;
  onClose: () => void;
}

export const GoalFormModal: React.FC<GoalFormModalProps> = ({
  initialGoal,
  allBrands,
  currency,
  onSave,
  onDelete,
  onClose,
}) => {
  const currencyCfg = SUPPORTED_CURRENCIES[currency];

  const [title, setTitle] = useState(initialGoal?.title || '');
  const [type, setType] = useState<GoalType>(initialGoal?.type || 'total_count');
  const [brandFilter, setBrandFilter] = useState<string>(initialGoal?.brandFilter || 'ALL');
  const [targetInput, setTargetInput] = useState<string>(() => {
    if (!initialGoal) return type === 'total_count' ? '25' : '';
    if (initialGoal.type === 'total_count') {
      return String(Math.round(initialGoal.targetAmount));
    }
    const converted = initialGoal.targetAmount * currencyCfg.perInr;
    const factor = Math.pow(10, currencyCfg.decimals);
    return String(Math.round(converted * factor) / factor);
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTypeChange = (nextType: GoalType) => {
    setType(nextType);
    setError(null);
    if (!initialGoal) {
      if (nextType === 'total_count') {
        setTargetInput('25');
      } else {
        const defaultInr = 25000;
        const factor = Math.pow(10, currencyCfg.decimals);
        setTargetInput(String(Math.round(defaultInr * currencyCfg.perInr * factor) / factor));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Please enter a goal title.');
      return;
    }

    const parsed = Number(targetInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError('Target must be a positive number greater than 0.');
      return;
    }

    const targetAmount =
      type === 'total_count'
        ? Math.max(1, Math.round(parsed))
        : Math.max(1, Math.round((parsed / currencyCfg.perInr) * 100) / 100);

    setSaving(true);
    try {
      await onSave(
        {
          title: cleanTitle,
          type,
          targetAmount,
          brandFilter: brandFilter || 'ALL',
        },
        initialGoal?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save goal.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initialGoal || !onDelete) return;
    setSaving(true);
    try {
      await onDelete(initialGoal.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete goal.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="goal-modal-title"
        className="w-full max-w-md rounded-t-2xl sm:rounded-xl border border-hairline bg-surface shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-hairline">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-accent" />
            <h2
              id="goal-modal-title"
              className="text-base font-semibold text-slate-900 dark:text-[#F3F4F6]"
            >
              {initialGoal ? 'Edit Collection Goal' : 'New Collection Goal'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close goal modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-elevated"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="goal-title-input"
              className="block text-xs font-medium text-slate-700 dark:text-[#D1D5DB] mb-1.5"
            >
              Goal Title
            </label>
            <input
              id="goal-title-input"
              type="text"
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === 'total_count'
                  ? 'e.g. 50-Car 1:64 Milestone'
                  : 'e.g. Portfolio Value Target'
              }
              className="w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent"
              required
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-[#D1D5DB] mb-1.5">
              Goal Metric
            </span>
            <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-hairline bg-canvas p-1">
              <button
                type="button"
                onClick={() => handleTypeChange('total_count')}
                className={`rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  type === 'total_count'
                    ? 'bg-accent shadow-sm'
                    : 'text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6]'
                }`}
              >
                Total Count
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('target_value')}
                className={`rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  type === 'target_value'
                    ? 'bg-accent shadow-sm'
                    : 'text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6]'
                }`}
              >
                Target Value ({currencyCfg.code})
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="goal-target-input"
                className="block text-xs font-medium text-slate-700 dark:text-[#D1D5DB] mb-1.5"
              >
                {type === 'total_count'
                  ? 'Target Models'
                  : `Target Value (${currencyCfg.symbol})`}
              </label>
              <input
                id="goal-target-input"
                type="number"
                min={type === 'total_count' ? 1 : 0.01}
                step={type === 'total_count' ? 1 : currencyCfg.decimals > 0 ? '0.01' : '1'}
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                className="w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm font-mono-tabular text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent"
                required
              />
            </div>

            <div>
              <label
                htmlFor="goal-brand-select"
                className="block text-xs font-medium text-slate-700 dark:text-[#D1D5DB] mb-1.5"
              >
                Brand Scope
              </label>
              <select
                id="goal-brand-select"
                value={brandFilter}
                onChange={(e) => setBrandFilter(e.target.value)}
                className="w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent"
              >
                <option value="ALL">All Brands</option>
                {allBrands.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between gap-3 border-t border-hairline">
            {initialGoal && onDelete ? (
              <button
                type="button"
                disabled={saving}
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-hairline px-4 py-2 text-xs font-medium text-slate-700 dark:text-[#D1D5DB] hover:bg-elevated transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-accent px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving…' : initialGoal ? 'Update Goal' : 'Save Goal'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
