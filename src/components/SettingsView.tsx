import React, { useState } from 'react';
import {
  Cloud,
  Download,
  LogIn,
  LogOut,
  Moon,
  Plus,
  RefreshCw,
  Sun,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  GARAGE_THEMES,
  SUPPORTED_CURRENCIES,
  type CurrencyCode,
  type DiecastDraft,
  type DiecastItem,
  type GarageThemeId,
} from '../types/diecast';
import { exportDiecastsToCsv, parseCsvToDrafts } from '../lib/utils';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { ThemeMode } from '../hooks/useTheme';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  user: User | null;
  authError: string | null;
  hasPendingWrites: boolean;
  diecasts: DiecastItem[];
  customBrands: string[];
  localItemsCount: number;
  theme: ThemeMode;
  themePreset: GarageThemeId;
  currency: CurrencyCode;
  onToggleTheme: () => void;
  onChangeThemePreset: (preset: GarageThemeId) => void;
  onChangeCurrency: (currency: CurrencyCode) => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onRecordSnapshot: () => Promise<void>;
  onSyncLocalToCloud: () => Promise<number>;
  onLoadStarterGarage: () => Promise<number | undefined>;
  onAddCustomBrand: (brand: string) => Promise<void>;
  onImportCsvDrafts: (drafts: DiecastDraft[]) => Promise<number>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  authError,
  hasPendingWrites,
  diecasts,
  customBrands,
  localItemsCount,
  theme,
  themePreset,
  currency,
  onToggleTheme,
  onChangeThemePreset,
  onChangeCurrency,
  onSignIn,
  onSignOut,
  onRecordSnapshot,
  onSyncLocalToCloud,
  onLoadStarterGarage,
  onAddCustomBrand,
  onImportCsvDrafts,
}) => {
  const isOnline = useOnlineStatus();
  const [newBrand, setNewBrand] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setStatusMessage(null);
    try {
      const text = await file.text();
      const drafts = parseCsvToDrafts(text, currency);
      if (drafts.length === 0) {
        setStatusMessage('No valid diecast rows found in CSV file.');
      } else {
        const count = await onImportCsvDrafts(drafts);
        setStatusMessage(`Imported ${count} models from ${file.name}.`);
      }
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to import CSV.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleAddBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBrand.trim()) return;
    await onAddCustomBrand(newBrand.trim());
    setNewBrand('');
    setStatusMessage(`Added custom brand "${newBrand.trim()}".`);
  };

  const handleMigrateLocal = async () => {
    setBusy(true);
    setStatusMessage(null);
    try {
      const count = await onSyncLocalToCloud();
      setStatusMessage(`Synced ${count} local garage entries to your Google Cloud account.`);
    } finally {
      setBusy(false);
    }
  };

  const handleSnapshot = async () => {
    setBusy(true);
    try {
      await onRecordSnapshot();
      setStatusMessage(`Recorded today’s ${currency} portfolio valuation snapshot.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 pb-20 md:pb-6 max-w-4xl">
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F3F4F6]">
          Cloud Sync, Offline PWA &amp; CSV Data Management
        </h2>
        <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
          Keep your collection synchronized across iPhone and MacBook, choose your valuation currency and collector theme, and manage CSV backups.
        </p>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="rounded-lg border border-accent bg-accent-soft px-4 py-3 text-xs font-medium text-accent"
        >
          {statusMessage}
        </div>
      )}

      {/* Google Sign-In & Cloud Sync */}
      <section className="rounded-xl border border-hairline bg-surface p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Cloud className="h-5 w-5 text-accent mt-0.5 shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F4F6]">
                Firebase Cloud Sync
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9CA3AF]">
                {user
                  ? `Signed in as ${user.displayName || user.email} (${user.email})`
                  : 'Currently browsing local preview mode. Sign in with Google to sync automatically between iPhone and MacBook.'}
              </p>
            </div>
          </div>

          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 rounded-lg border border-hairline px-4 py-2 text-xs font-medium text-slate-700 dark:text-[#F3F4F6] hover:border-red-500/50 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <LogIn className="h-4 w-4" />
              Sign in with Google
            </button>
          )}
        </div>

        {authError && <p className="text-xs text-red-600 dark:text-red-400">{authError}</p>}

        <div className="pt-3 border-t border-hairline flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-600 dark:text-[#9CA3AF]">
            {isOnline ? (
              <Wifi className="h-4 w-4 text-emerald-500" />
            ) : (
              <WifiOff className="h-4 w-4 text-accent" />
            )}
            <span>
              {isOnline
                ? hasPendingWrites
                  ? 'Online · Uploading offline edits…'
                  : 'Online · IndexedDB offline cache active'
                : 'Offline · Local cache serving inventory & queuing writes'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user && localItemsCount > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={handleMigrateLocal}
                className="inline-flex items-center gap-1.5 rounded-lg border border-hairline px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-[#F3F4F6] hover:border-accent"
              >
                <Upload className="h-3.5 w-3.5 text-accent" />
                Copy {localItemsCount} Local Preview Items to Cloud
              </button>
            )}
            {user && diecasts.length === 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={onLoadStarterGarage}
                className="inline-flex items-center gap-1.5 rounded-lg border border-hairline px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-[#F3F4F6] hover:border-accent"
              >
                Load Starter 1:64 Set
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={handleSnapshot}
              className="inline-flex items-center gap-1.5 rounded-lg border border-hairline px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-[#F3F4F6] hover:border-accent"
            >
              <RefreshCw className="h-3.5 w-3.5 text-accent" />
              Record Valuation Snapshot
            </button>
          </div>
        </div>
      </section>

      {/* CSV Data Management */}
      <section className="rounded-xl border border-hairline bg-surface p-5 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F4F6]">
            CSV Data Management
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9CA3AF]">
            Export your entire diecast collection in {currency} with purchase prices, market valuations, barcodes, and notes, or import rows from a CSV spreadsheet.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => exportDiecastsToCsv(diecasts, 'diecastsenpai_inventory', currency)}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-semibold transition-colors"
          >
            <Download className="h-4 w-4" />
            Export Full Garage CSV ({diecasts.length})
          </button>

          <label className="inline-flex items-center gap-2 rounded-lg border border-hairline bg-elevated px-4 py-2 text-xs font-medium text-slate-800 dark:text-[#F3F4F6] cursor-pointer hover:border-accent">
            <Upload className="h-4 w-4 text-accent" />
            Import CSV Spreadsheet
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvUpload}
              className="hidden"
            />
          </label>
        </div>
      </section>

      {/* Custom Brands & Appearance */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-xl border border-hairline bg-surface p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F4F6]">
              Custom Diecast Brands
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9CA3AF]">
              Hot Wheels, Matchbox, Majorette, Tomica, CM Model, Kaido House, and Mini GT are built in. Add extra makers below.
            </p>
          </div>
          <form onSubmit={handleAddBrand} className="flex items-center gap-2">
            <input
              type="text"
              value={newBrand}
              onChange={(e) => setNewBrand(e.target.value)}
              placeholder="e.g. Tarmac Works, Pop Race"
              className="flex-1 rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-slate-900 dark:text-[#F3F4F6]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>
          {customBrands.length > 0 && (
            <p className="text-xs text-slate-600 dark:text-[#9CA3AF]">
              Custom: {customBrands.join(' · ')}
            </p>
          )}
        </section>

        <section className="rounded-xl border border-hairline bg-surface p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F4F6]">
              Valuation Currency, Themes &amp; Install
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9CA3AF]">
              Choose your display currency, pick a collector colorway, toggle dark/light mode, or install DiecastSenpai.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-[#9CA3AF] mb-1">
                Valuation Currency
              </label>
              <select
                value={currency}
                onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
                className="w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-xs font-medium text-slate-900 dark:text-[#F3F4F6]"
              >
                {Object.values(SUPPORTED_CURRENCIES).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.symbol} · {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-[#9CA3AF] mb-1">
                Garage Theme
              </label>
              <select
                value={themePreset}
                onChange={(e) => onChangeThemePreset(e.target.value as GarageThemeId)}
                className="w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-xs font-medium text-slate-900 dark:text-[#F3F4F6]"
              >
                {GARAGE_THEMES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-2 rounded-lg border border-hairline bg-elevated px-4 py-2 text-xs font-medium text-slate-800 dark:text-[#F3F4F6] hover:border-accent"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4 text-accent" />
                  Switch to Light Mode
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-accent" />
                  Switch to Dark Mode
                </>
              )}
            </button>

            <PWAInstallButton />
          </div>
        </section>
      </div>
    </div>
  );
};
