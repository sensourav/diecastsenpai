import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ArrowDownRight,
  Camera,
  ScanBarcode,
  UploadCloud,
  Plus,
  Target,
  Pencil,
  Trash2,
  CheckCircle2,
  Share2,
  EyeOff,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  CollectionGoal,
  CollectionGoalDraft,
  CurrencyCode,
  DiecastItem,
  GarageThemeId,
  ValuationSnapshot,
} from '../types/diecast';
import { formatCurrencyFromInr, inferBodyStyle } from '../lib/utils';
import { exportShowcaseCardPng } from '../lib/showcaseCard';
import { GARAGE_HERO_IMAGE } from '../data/starterGarage';
import { ValuationChart } from './ValuationChart';
import { DiecastThumbnail } from './DiecastThumbnail';
import { GoalFormModal } from './GoalFormModal';

interface DashboardViewProps {
  user: User | null;
  diecasts: DiecastItem[];
  valuationHistory: ValuationSnapshot[];
  goals: CollectionGoal[];
  allBrands: string[];
  currency: CurrencyCode;
  themePreset: GarageThemeId;
  showroomMode: boolean;
  onOpenGarage: (brandFilter?: string) => void;
  onOpenWishlist: () => void;
  onOpenAddModal: () => void;
  onOpenScanner: () => void;
  onSelectDiecast: (item: DiecastItem) => void;
  onSignIn: () => Promise<void>;
  onLoadStarterGarage: () => Promise<number | undefined>;
  onSaveGoal: (draft: CollectionGoalDraft, existingId?: string) => Promise<void>;
  onDeleteGoal: (goalId: string) => Promise<void>;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  diecasts,
  valuationHistory,
  goals,
  allBrands,
  currency,
  themePreset,
  showroomMode,
  onOpenGarage,
  onOpenWishlist,
  onOpenAddModal,
  onOpenScanner,
  onSelectDiecast,
  onSignIn,
  onLoadStarterGarage,
  onSaveGoal,
  onDeleteGoal,
}) => {
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<CollectionGoal | null>(null);
  const [exportingCard, setExportingCard] = useState(false);

  const ownedDiecasts = useMemo(() => diecasts.filter((d) => !d.isWishlist), [diecasts]);
  const wishlistCount = useMemo(
    () => diecasts.filter((d) => Boolean(d.isWishlist)).length,
    [diecasts]
  );

  const stats = useMemo(() => {
    const totalPurchase = ownedDiecasts.reduce(
      (sum, item) => sum + (Number(item.purchasePriceInr) || 0),
      0
    );
    const totalMarket = ownedDiecasts.reduce(
      (sum, item) => sum + (Number(item.marketValueInr) || 0),
      0
    );
    const gain = totalMarket - totalPurchase;
    const gainPct = totalPurchase > 0 ? (gain / totalPurchase) * 100 : 0;

    const brandMap = new Map<string, { count: number; market: number; purchase: number }>();
    for (const item of ownedDiecasts) {
      const current = brandMap.get(item.brand) || { count: 0, market: 0, purchase: 0 };
      current.count += 1;
      current.market += Number(item.marketValueInr) || 0;
      current.purchase += Number(item.purchasePriceInr) || 0;
      brandMap.set(item.brand, current);
    }

    const brands = Array.from(brandMap.entries())
      .map(([brand, data]) => ({ brand, ...data }))
      .sort((a, b) => b.market - a.market);

    const topMovers = [...ownedDiecasts]
      .sort(
        (a, b) =>
          b.marketValueInr - b.purchasePriceInr - (a.marketValueInr - a.purchasePriceInr)
      )
      .slice(0, 4);

    return { totalPurchase, totalMarket, gain, gainPct, brands, topMovers };
  }, [ownedDiecasts]);

  const handleExportShowcase = async () => {
    setExportingCard(true);
    try {
      await exportShowcaseCardPng({
        diecasts: ownedDiecasts,
        currency,
        themePreset,
        showroomMode,
        collectorName: user?.displayName || null,
      });
    } finally {
      setExportingCard(false);
    }
  };

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-xl border border-hairline bg-surface p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-accent">
              {user
                ? `Cloud Sync Active · ${user.email}`
                : 'Local Garage Preview · Sign in for Cross-Device Sync'}
            </p>
            <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-[#F3F4F6] text-balance">
              Precision 1:64 Collector Garage &amp; Valuation Ledger
            </h1>
            <p className="mt-2.5 text-sm text-slate-600 dark:text-[#9CA3AF] max-w-2xl leading-relaxed">
              Track Hot Wheels, Matchbox, Majorette, Tomica, CM Model, Kaido House, and Mini GT castings across iPhone and MacBook with live barcode scanning, camera photo galleries, and offline-ready sync.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <Camera className="h-4 w-4" />
              Add Diecast &amp; Photo
            </button>
            <button
              type="button"
              onClick={onOpenScanner}
              className="inline-flex items-center gap-2 rounded-lg border border-hairline bg-elevated px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-[#F3F4F6] hover:border-accent transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <ScanBarcode className="h-4 w-4 text-accent" />
              Scan Barcode
            </button>
            <button
              type="button"
              disabled={exportingCard || ownedDiecasts.length === 0}
              onClick={() => void handleExportShowcase()}
              className="inline-flex items-center gap-2 rounded-lg border border-hairline bg-elevated px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-[#F3F4F6] hover:border-accent transition-colors whitespace-nowrap shrink-0 min-h-[44px] disabled:opacity-50"
            >
              <Share2 className="h-4 w-4 text-accent" />
              {exportingCard ? 'Rendering PNG…' : 'Export Showcase Card'}
            </button>
            {!user && (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 rounded-lg border border-hairline px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6] transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <UploadCloud className="h-4 w-4 text-accent" />
                Connect Google Sync
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 relative overflow-hidden rounded-xl border border-hairline min-h-[210px] bg-surface">
          <img
            src={GARAGE_HERO_IMAGE}
            alt="Illuminated 1:64 diecast collector display cabinet"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover lg:absolute lg:inset-0"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--accent-hover)' }}>
                {showroomMode
                  ? 'Showroom Display · Owned Garage'
                  : `Active Portfolio Valuation (${currency})`}
              </p>
              <p className="mt-0.5 text-2xl font-bold text-white font-mono-tabular">
                {showroomMode
                  ? `${ownedDiecasts.length} Castings`
                  : formatCurrencyFromInr(stats.totalMarket, currency)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenGarage()}
              className="rounded-lg bg-white/15 backdrop-blur-sm border border-white/20 px-3 py-2 text-xs font-medium text-white hover:bg-white/25 transition-colors whitespace-nowrap shrink-0"
            >
              Browse Garage
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-hairline bg-surface p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-[#9CA3AF]">Owned Castings</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-[#F3F4F6] font-mono-tabular">
            {ownedDiecasts.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9CA3AF]">
            <span>{stats.brands.length} active brands</span>
            {wishlistCount > 0 && (
              <>
                <span aria-hidden="true"> · </span>
                <button
                  type="button"
                  onClick={onOpenWishlist}
                  className="font-medium text-accent hover:underline"
                >
                  {wishlistCount} wishlist
                </button>
              </>
            )}
          </p>
        </div>

        <div className="rounded-xl border border-hairline bg-surface p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-[#9CA3AF]">Purchase Cost Basis</p>
          {showroomMode ? (
            <>
              <p className="mt-2 inline-flex items-center gap-1.5 text-lg font-semibold text-slate-500 dark:text-[#9CA3AF]">
                <EyeOff className="h-4 w-4 text-accent" />
                Hidden
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-[#9CA3AF]">Showroom Mode</p>
            </>
          ) : (
            <>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-[#F3F4F6] font-mono-tabular">
                {formatCurrencyFromInr(stats.totalPurchase, currency)}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-[#9CA3AF]">Total invested ({currency})</p>
            </>
          )}
        </div>

        <div className="rounded-xl border border-hairline bg-surface p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-[#9CA3AF]">Current Market Value</p>
          {showroomMode ? (
            <>
              <p className="mt-2 inline-flex items-center gap-1.5 text-lg font-semibold text-slate-500 dark:text-[#9CA3AF]">
                <EyeOff className="h-4 w-4 text-accent" />
                Hidden
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-[#9CA3AF]">Showroom Mode</p>
            </>
          ) : (
            <>
              <p className="mt-2 text-2xl font-bold text-accent font-mono-tabular">
                {formatCurrencyFromInr(stats.totalMarket, currency)}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-[#9CA3AF]">Estimated resale total</p>
            </>
          )}
        </div>

        <div className="rounded-xl border border-hairline bg-surface p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-[#9CA3AF]">Unrealized Gain / Loss</p>
          {showroomMode ? (
            <>
              <p className="mt-2 inline-flex items-center gap-1.5 text-lg font-semibold text-slate-500 dark:text-[#9CA3AF]">
                <EyeOff className="h-4 w-4 text-accent" />
                Hidden
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-[#9CA3AF]">Showroom Mode</p>
            </>
          ) : (
            <>
              <div className="mt-2 flex items-baseline gap-2">
                <p
                  className={`text-2xl font-bold font-mono-tabular ${
                    stats.gain >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {stats.gain >= 0 ? '+' : ''}
                  {formatCurrencyFromInr(stats.gain, currency)}
                </p>
              </div>
              <p
                className={`mt-1 inline-flex items-center gap-1 text-xs font-mono-tabular ${
                  stats.gain >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {stats.gain >= 0 ? (
                  <ArrowUpRight className="h-3.5 w-3.5" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5" />
                )}
                {stats.gainPct >= 0 ? '+' : ''}
                {stats.gainPct.toFixed(1)}% vs cost
              </p>
            </>
          )}
        </div>
      </section>

      {/* Empty Cloud State Helper */}
      {user && diecasts.length === 0 && (
        <section className="rounded-xl border border-hairline bg-surface p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-[#F3F4F6]">
              Your Cloud Garage Is Ready
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-[#9CA3AF]">
              Add your first casting with the camera or load the 7-brand 1:64 starter collection to explore analytics immediately.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onLoadStarterGarage}
              className="rounded-lg border border-hairline px-4 py-2 text-xs font-semibold text-slate-800 dark:text-[#F3F4F6] hover:border-accent transition-colors whitespace-nowrap"
            >
              Load Starter 1:64 Set
            </button>
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Add First Diecast
            </button>
          </div>
        </section>
      )}

      {/* Collection Goals & Milestones */}
      <section className="rounded-xl border border-hairline bg-surface p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-[#F3F4F6]">
              Collection Goals &amp; Milestones
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9CA3AF]">
              Set Total Count or Target Value milestones and monitor progress across your owned garage.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingGoal(null);
              setShowGoalModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-elevated px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-[#F3F4F6] hover:border-accent transition-colors whitespace-nowrap shrink-0 min-h-[36px] self-start sm:self-auto"
          >
            <Plus className="h-3.5 w-3.5 text-accent" />
            Add Goal
          </button>
        </div>

        {goals.length === 0 ? (
          <div className="mt-5 pt-5 border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Target className="h-5 w-5 text-accent mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-[#F3F4F6]">
                  No collection milestones set yet
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9CA3AF]">
                  Track a target number of castings or a portfolio value goal for your whole garage or a specific brand.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingGoal(null);
                setShowGoalModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Target className="h-3.5 w-3.5" />
              Set First Goal
            </button>
          </div>
        ) : (
          <div className="mt-5 pt-5 border-t border-hairline grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
            {goals.map((goal) => {
              const scopedItems =
                goal.brandFilter && goal.brandFilter !== 'ALL'
                  ? ownedDiecasts.filter((d) => d.brand === goal.brandFilter)
                  : ownedDiecasts;

              const isCount = goal.type === 'total_count';
              const currentRaw = isCount
                ? scopedItems.length
                : scopedItems.reduce((sum, item) => sum + (Number(item.marketValueInr) || 0), 0);
              const targetRaw = Math.max(1, Number(goal.targetAmount) || 1);
              const rawPct = (currentRaw / targetRaw) * 100;
              const clampedPct = Math.max(0, Math.min(100, rawPct));
              const isReached = currentRaw >= targetRaw;
              const remainingRaw = Math.max(0, targetRaw - currentRaw);

              const scopeLabel =
                goal.brandFilter && goal.brandFilter !== 'ALL'
                  ? goal.brandFilter
                  : 'All Brands';

              const progressText = isCount
                ? `${currentRaw} / ${Math.round(targetRaw)} models`
                : showroomMode
                ? 'Valuation hidden (Showroom Mode)'
                : `${formatCurrencyFromInr(currentRaw, currency)} / ${formatCurrencyFromInr(
                    targetRaw,
                    currency
                  )}`;

              const remainingText = isReached
                ? 'Milestone Reached'
                : isCount
                ? `${Math.ceil(remainingRaw)} ${Math.ceil(remainingRaw) === 1 ? 'model' : 'models'} remaining`
                : showroomMode
                ? 'Progress tracked'
                : `${formatCurrencyFromInr(remainingRaw, currency)} remaining`;

              return (
                <div key={goal.id} className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F4F6] truncate">
                        {goal.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9CA3AF]">
                        <span>{isCount ? 'Total Count' : `Target Value (${currency})`}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{scopeLabel}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingGoal(goal);
                          setShowGoalModal(true);
                        }}
                        aria-label={`Edit goal ${goal.title}`}
                        className="rounded-lg p-1.5 text-slate-500 dark:text-[#9CA3AF] hover:text-accent hover:bg-elevated transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteGoal(goal.id)}
                        aria-label={`Delete goal ${goal.title}`}
                        className="rounded-lg p-1.5 text-slate-500 dark:text-[#9CA3AF] hover:text-red-500 hover:bg-elevated transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between gap-3 text-xs">
                    <span className="font-mono-tabular font-medium text-slate-800 dark:text-[#F3F4F6]">
                      {progressText}
                    </span>
                    <span
                      className={`font-mono-tabular font-semibold inline-flex items-center gap-1 ${
                        isReached
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-accent'
                      }`}
                    >
                      {isReached && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {Math.min(999, Math.round(rawPct))}%
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-label={goal.title}
                    aria-valuenow={Math.round(clampedPct)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-2.5 w-full rounded-full bg-canvas overflow-hidden"
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${clampedPct > 0 ? Math.max(3, clampedPct) : 0}%`,
                        backgroundColor: isReached ? '#10B981' : 'var(--accent)',
                      }}
                    />
                  </div>

                  <p
                    className={`text-xs ${
                      isReached
                        ? 'font-medium text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-[#9CA3AF]'
                    }`}
                  >
                    {remainingText}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Time-Series Valuation Chart */}
      <ValuationChart
        snapshots={valuationHistory}
        currentTotalPurchase={stats.totalPurchase}
        currentTotalMarket={stats.totalMarket}
        currentItemCount={ownedDiecasts.length}
        currency={currency}
        showroomMode={showroomMode}
      />

      {/* Brand Allocation + Top Appreciating Models */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-xl border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-[#F3F4F6]">
              Brand Valuation Breakdown
            </h2>
            <button
              type="button"
              onClick={() => onOpenGarage()}
              className="text-xs font-medium text-accent hover:underline"
            >
              View All
            </button>
          </div>

          {stats.brands.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500 dark:text-[#9CA3AF]">
              No owned brands cataloged yet.
            </p>
          ) : (
            <div className="mt-4 space-y-3.5">
              {stats.brands.map((b) => {
                const share = showroomMode
                  ? ownedDiecasts.length > 0
                    ? (b.count / ownedDiecasts.length) * 100
                    : 0
                  : stats.totalMarket > 0
                  ? (b.market / stats.totalMarket) * 100
                  : 0;
                return (
                  <button
                    key={b.brand}
                    type="button"
                    onClick={() => onOpenGarage(b.brand)}
                    className="w-full text-left group"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800 dark:text-[#F3F4F6] group-hover:text-accent transition-colors">
                        {b.brand}{' '}
                        <span className="text-slate-500 dark:text-[#9CA3AF] font-normal">
                          · {b.count} {b.count === 1 ? 'model' : 'models'}
                        </span>
                      </span>
                      <span className="font-mono-tabular text-slate-900 dark:text-[#F3F4F6]">
                        {showroomMode
                          ? `${share.toFixed(0)}% share`
                          : `${formatCurrencyFromInr(b.market, currency)} (${share.toFixed(0)}%)`}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-canvas overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.max(4, Math.min(100, share))}%`,
                          backgroundColor: 'var(--accent)',
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 rounded-xl border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-[#F3F4F6]">
              {showroomMode ? 'Featured Showcase Castings' : 'Top Appreciating Castings'}
            </h2>
            <span className="text-xs text-slate-500 dark:text-[#9CA3AF]">
              {showroomMode ? 'Showroom Mode' : `Net ${currency} Spread`}
            </span>
          </div>

          {stats.topMovers.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500 dark:text-[#9CA3AF]">
              Add owned models with purchase &amp; market prices to track appreciation.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100 dark:divide-[#262B36]">
              {stats.topMovers.map((item) => {
                const spread = item.marketValueInr - item.purchasePriceInr;
                const resolvedBody = item.bodyStyle || inferBodyStyle(item.make, item.model);
                const hasSpecialEdition = item.editionTier && item.editionTier !== 'Standard';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectDiecast(item)}
                    className="w-full py-3 first:pt-0 last:pb-0 flex items-center gap-3.5 text-left hover:opacity-90 transition-opacity"
                  >
                    <div className="h-12 w-16 rounded-lg overflow-hidden border border-hairline shrink-0">
                      <DiecastThumbnail
                        src={item.thumbnailUrl}
                        alt={`${item.make} ${item.model}`}
                        brand={item.brand}
                        scale={item.scale}
                        bodyStyle={resolvedBody}
                        make={item.make}
                        model={item.model}
                        compact
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {item.colorHex && (
                          <span
                            aria-hidden="true"
                            className="h-2.5 w-2.5 rounded-full border border-black/20 dark:border-white/25 shrink-0"
                            style={{ backgroundColor: item.colorHex }}
                          />
                        )}
                        <p className="text-sm font-medium text-slate-900 dark:text-[#F3F4F6] truncate">
                          {item.make} {item.model}
                        </p>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-[#9CA3AF] truncate">
                        {item.brand} · {item.scale} · {item.year}
                        {hasSpecialEdition && (
                          <span className="text-accent font-medium"> · {item.editionTier}</span>
                        )}
                      </p>
                    </div>
                    {!showroomMode && (
                      <div className="text-right shrink-0">
                        <p className="text-sm font-semibold font-mono-tabular text-slate-900 dark:text-[#F3F4F6]">
                          {formatCurrencyFromInr(item.marketValueInr, currency)}
                        </p>
                        <p
                          className={`text-xs font-mono-tabular ${
                            spread >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {spread >= 0 ? '+' : ''}
                          {formatCurrencyFromInr(spread, currency)}
                        </p>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {showGoalModal && (
        <GoalFormModal
          initialGoal={editingGoal}
          allBrands={allBrands}
          currency={currency}
          onSave={onSaveGoal}
          onDelete={onDeleteGoal}
          onClose={() => {
            setShowGoalModal(false);
            setEditingGoal(null);
          }}
        />
      )}
    </div>
  );
};
