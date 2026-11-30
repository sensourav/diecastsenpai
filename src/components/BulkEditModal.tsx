import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  BODY_STYLES,
  CONDITIONS,
  DEFAULT_SCALES,
  EDITION_TIERS,
  SUPPORTED_CURRENCIES,
  type BodyStyle,
  type BulkEditPayload,
  type CurrencyCode,
  type DiecastCondition,
  type EditionTier,
} from '../types/diecast';

interface BulkEditModalProps {
  selectedCount: number;
  allBrands: string[];
  currency: CurrencyCode;
  onApply: (payload: BulkEditPayload) => Promise<void>;
  onClose: () => void;
}

export const BulkEditModal: React.FC<BulkEditModalProps> = ({
  selectedCount,
  allBrands,
  currency,
  onApply,
  onClose,
}) => {
  const cfg = SUPPORTED_CURRENCIES[currency];
  const [brand, setBrand] = useState('');
  const [scale, setScale] = useState('');
  const [year, setYear] = useState('');
  const [condition, setCondition] = useState<'' | DiecastCondition>('');
  const [editionTier, setEditionTier] = useState<'' | EditionTier>('');
  const [bodyStyle, setBodyStyle] = useState<'' | BodyStyle>('');
  const [updateStorage, setUpdateStorage] = useState(false);
  const [storageLocation, setStorageLocation] = useState('');
  const [isWishlistAction, setIsWishlistAction] = useState<'keep' | 'owned' | 'wishlist'>('keep');

  const [marketValueMode, setMarketValueMode] = useState<
    'none' | 'set' | 'adjust-percent' | 'adjust-inr'
  >('none');
  const [marketValueAmount, setMarketValueAmount] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let amountForApply = marketValueAmount ? Number(marketValueAmount) : undefined;
      if (
        amountForApply !== undefined &&
        (marketValueMode === 'set' || marketValueMode === 'adjust-inr')
      ) {
        amountForApply = Math.round((amountForApply / cfg.perInr) * 100) / 100;
      }

      await onApply({
        brand: brand || undefined,
        scale: scale || undefined,
        year: year ? Number(year) : undefined,
        condition: condition || undefined,
        editionTier: editionTier || undefined,
        bodyStyle: bodyStyle || undefined,
        storageLocation: updateStorage ? storageLocation.trim() : undefined,
        isWishlistAction,
        marketValueMode,
        marketValueAmount: amountForApply,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-t-2xl sm:rounded-xl border border-hairline bg-surface shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-hairline">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-[#F3F4F6]">
              Bulk Edit {selectedCount} Models
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
              Leave any field unchanged to preserve existing values.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bulk editor"
            className="rounded-lg p-2 text-slate-500 hover:bg-elevated"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                Update Brand
              </label>
              <select
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-slate-900 dark:text-[#F3F4F6]"
              >
                <option value="">Keep Existing</option>
                {allBrands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                Update Scale
              </label>
              <select
                value={scale}
                onChange={(e) => setScale(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm font-mono-tabular text-slate-900 dark:text-[#F3F4F6]"
              >
                <option value="">Keep Existing</option>
                {DEFAULT_SCALES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                Update Year
              </label>
              <input
                type="number"
                min={1900}
                max={2100}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="Keep Existing"
                className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm font-mono-tabular text-slate-900 dark:text-[#F3F4F6]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                Update Condition
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as '' | DiecastCondition)}
                className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-slate-900 dark:text-[#F3F4F6]"
              >
                <option value="">Keep Existing</option>
                {CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                Update Edition Tier
              </label>
              <select
                value={editionTier}
                onChange={(e) => setEditionTier(e.target.value as '' | EditionTier)}
                className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-slate-900 dark:text-[#F3F4F6]"
              >
                <option value="">Keep Existing</option>
                {EDITION_TIERS.map((tier) => (
                  <option key={tier} value={tier}>
                    {tier}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                Update Body Silhouette
              </label>
              <select
                value={bodyStyle}
                onChange={(e) => setBodyStyle(e.target.value as '' | BodyStyle)}
                className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-slate-900 dark:text-[#F3F4F6]"
              >
                <option value="">Keep Existing</option>
                {BODY_STYLES.map((bs) => (
                  <option key={bs} value={bs}>
                    {bs}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-hairline grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-[#9CA3AF] cursor-pointer">
                <input
                  type="checkbox"
                  checked={updateStorage}
                  onChange={(e) => setUpdateStorage(e.target.checked)}
                  className="rounded border-hairline accent-[var(--accent)]"
                />
                Set Storage Location
              </label>
              <input
                type="text"
                disabled={!updateStorage}
                maxLength={BLUEPRINT_LIMITS.MAX_STORAGE_LEN}
                value={storageLocation}
                onChange={(e) => setStorageLocation(e.target.value)}
                placeholder={updateStorage ? 'e.g. Display Case B · Shelf 1' : 'Keep Existing'}
                className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-slate-900 dark:text-[#F3F4F6] disabled:opacity-50"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                Collection List
              </label>
              <select
                value={isWishlistAction}
                onChange={(e) =>
                  setIsWishlistAction(e.target.value as 'keep' | 'owned' | 'wishlist')
                }
                className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-slate-900 dark:text-[#F3F4F6]"
              >
                <option value="keep">Keep Existing</option>
                <option value="owned">Move to Owned Garage</option>
                <option value="wishlist">Move to Wishlist / Hunt List</option>
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-hairline space-y-3">
            <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
              Batch Market Valuation ({cfg.symbol} {cfg.code})
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={marketValueMode}
                onChange={(e) =>
                  setMarketValueMode(
                    e.target.value as 'none' | 'set' | 'adjust-percent' | 'adjust-inr'
                  )
                }
                className="rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-slate-900 dark:text-[#F3F4F6]"
              >
                <option value="none">No Price Change</option>
                <option value="adjust-percent">Adjust by % (e.g. +10 or -5)</option>
                <option value="adjust-inr">Adjust by {cfg.symbol} (e.g. +20)</option>
                <option value="set">Set Fixed Market Value ({cfg.symbol})</option>
              </select>

              {marketValueMode !== 'none' && (
                <input
                  type="number"
                  step="any"
                  required
                  value={marketValueAmount}
                  onChange={(e) => setMarketValueAmount(e.target.value)}
                  placeholder={
                    marketValueMode === 'adjust-percent' ? 'e.g. 15' : 'Enter amount'
                  }
                  className="rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm font-mono-tabular text-slate-900 dark:text-[#F3F4F6]"
                />
              )}
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-hairline">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-hairline px-4 py-2 text-sm font-medium text-slate-700 dark:text-[#9CA3AF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2 text-sm font-semibold disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              {saving ? 'Applying…' : `Apply to ${selectedCount} Models`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
