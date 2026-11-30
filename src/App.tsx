import React, { useState } from 'react';
import {
  LayoutDashboard,
  Car,
  ScanBarcode,
  Settings,
  Plus,
  Moon,
  Sun,
  Cloud,
  Palette,
  Coins,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useTheme } from './hooks/useTheme';
import { useCurrency } from './hooks/useCurrency';
import { useShowroomMode } from './hooks/useShowroomMode';
import { useDiecastStore } from './hooks/useDiecastStore';
import {
  GARAGE_THEMES,
  SUPPORTED_CURRENCIES,
  type CurrencyCode,
  type DiecastItem,
  type GarageThemeId,
  type NavTab,
  type ViewMode,
} from './types/diecast';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineBanner } from './components/OfflineBanner';
import { PWAInstallButton } from './components/PWAInstallButton';
import { DashboardView } from './components/DashboardView';
import { GarageView } from './components/GarageView';
import { BarcodeScannerView } from './components/BarcodeScannerView';
import { SettingsView } from './components/SettingsView';
import { DiecastFormModal } from './components/DiecastFormModal';
import { DiecastDetailModal } from './components/DiecastDetailModal';
import { BulkEditModal } from './components/BulkEditModal';

function DiecastSenpaiWorkspace() {
  const { theme, toggleTheme, themePreset, setThemePreset } = useTheme();
  const { currency, setCurrency } = useCurrency();
  const { showroomMode, toggleShowroomMode } = useShowroomMode();
  const store = useDiecastStore();

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [listMode, setListMode] = useState<'owned' | 'wishlist'>('owned');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [brandFilter, setBrandFilter] = useState<string>('ALL');
  const [scaleFilter, setScaleFilter] = useState<string>('ALL');

  const [selectedItem, setSelectedItem] = useState<DiecastItem | null>(null);
  const [editingItem, setEditingItem] = useState<DiecastItem | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [prefillBarcode, setPrefillBarcode] = useState<string>('');
  const [prefillBrandHint, setPrefillBrandHint] = useState<string | null>(null);
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [bulkEditIds, setBulkEditIds] = useState<string[] | null>(null);

  const openAddModal = (barcode = '', brandHint: string | null = null) => {
    setEditingItem(null);
    setPrefillBarcode(barcode);
    setPrefillBrandHint(brandHint);
    setShowAddForm(true);
  };

  const openEditModal = (item: DiecastItem) => {
    setEditingItem(item);
    setPrefillBarcode('');
    setPrefillBrandHint(null);
    setShowAddForm(true);
  };

  const openGarageWithBrand = (brand?: string) => {
    setListMode('owned');
    setBrandFilter(brand || 'ALL');
    setActiveTab('garage');
  };

  const openWishlist = () => {
    setListMode('wishlist');
    setBrandFilter('ALL');
    setActiveTab('garage');
  };

  const activeSelectedItem = selectedItem
    ? store.diecasts.find((d) => d.id === selectedItem.id) || selectedItem
    : null;

  return (
    <div className="min-h-screen bg-canvas text-slate-900 dark:text-[#F3F4F6] transition-colors">
      {/* Top Navigation Bar (Strict 3-Zone Contract on Desktop) */}
      <header className="sticky top-0 z-30 border-b border-hairline bg-surface/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-[#F3F4F6] whitespace-nowrap shrink-0"
          >
            Diecast<span className="text-accent">Senpai</span>
          </button>

          {/* Zone 2: 4 Single-line Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'dashboard'
                  ? 'text-accent underline underline-offset-8 decoration-2'
                  : 'text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6]'
              }`}
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('garage')}
              className={`whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'garage'
                  ? 'text-accent underline underline-offset-8 decoration-2'
                  : 'text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6]'
              }`}
            >
              Garage
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('scanner')}
              className={`whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'scanner'
                  ? 'text-accent underline underline-offset-8 decoration-2'
                  : 'text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6]'
              }`}
            >
              Scanner
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'settings'
                  ? 'text-accent underline underline-offset-8 decoration-2'
                  : 'text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6]'
              }`}
            >
              Sync &amp; CSV
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => openAddModal()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
            >
              <Plus className="h-4 w-4" />
              Add Diecast
            </button>
          </div>
        </div>
      </header>

      {/* Secondary Utility Strip (Sync Status + Showroom Mode + Currency + Theme Dropdown + Light/Dark Toggle) */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-500 dark:text-[#9CA3AF]">
          <Cloud className={`h-3.5 w-3.5 ${store.user ? 'text-emerald-500' : 'text-slate-400'}`} />
          <span>
            {store.user
              ? `Synced as ${store.user.displayName || store.user.email}`
              : 'Local Preview Mode'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <PWAInstallButton compact />

          {/* Showroom Mode ("Hide Prices") Toggle */}
          <button
            type="button"
            onClick={toggleShowroomMode}
            aria-pressed={showroomMode}
            title="Hide purchase prices and market valuations for collector showcases"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
              showroomMode
                ? 'border-accent bg-accent-soft text-accent'
                : 'border-hairline bg-surface text-slate-700 dark:text-[#F3F4F6] hover:border-accent'
            }`}
          >
            {showroomMode ? (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                Prices Hidden
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5 text-accent" />
                Showroom
              </>
            )}
          </button>

          {/* Valuation Currency Dropdown */}
          <div className="relative inline-flex items-center">
            <Coins className="h-3.5 w-3.5 text-accent absolute left-2.5 pointer-events-none" />
            <select
              aria-label="Valuation currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="rounded-lg border border-hairline bg-surface pl-8 pr-3 py-1.5 text-xs font-medium text-slate-700 dark:text-[#F3F4F6] hover:border-accent focus:outline-none focus:ring-2 ring-accent min-h-[36px] cursor-pointer"
            >
              {Object.values(SUPPORTED_CURRENCIES).map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol})
                </option>
              ))}
            </select>
          </div>

          {/* Collector Theme Dropdown (Beside Light/Dark Toggle) */}
          <div className="relative inline-flex items-center">
            <Palette className="h-3.5 w-3.5 text-accent absolute left-2.5 pointer-events-none" />
            <select
              aria-label="Garage color theme"
              value={themePreset}
              onChange={(e) => setThemePreset(e.target.value as GarageThemeId)}
              className="rounded-lg border border-hairline bg-surface pl-8 pr-3 py-1.5 text-xs font-medium text-slate-700 dark:text-[#F3F4F6] hover:border-accent focus:outline-none focus:ring-2 ring-accent min-h-[36px] cursor-pointer"
            >
              {GARAGE_THEMES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          {/* Light / Dark Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark or light mode"
            className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-[#F3F4F6] hover:border-accent transition-colors whitespace-nowrap shrink-0 min-h-[36px]"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5 text-accent" />
                Light
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-accent" />
                Dark
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Content Viewport */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-5">
        {activeTab === 'dashboard' && (
          <DashboardView
            user={store.user}
            diecasts={store.diecasts}
            valuationHistory={store.valuationHistory}
            goals={store.goals}
            allBrands={store.allBrands}
            currency={currency}
            themePreset={themePreset}
            showroomMode={showroomMode}
            onOpenGarage={openGarageWithBrand}
            onOpenWishlist={openWishlist}
            onOpenAddModal={() => openAddModal()}
            onOpenScanner={() => setActiveTab('scanner')}
            onSelectDiecast={(item) => setSelectedItem(item)}
            onSignIn={store.signInWithGoogle}
            onLoadStarterGarage={store.loadStarterGarageToCloud}
            onSaveGoal={store.saveGoal}
            onDeleteGoal={store.deleteGoal}
          />
        )}

        {activeTab === 'garage' && (
          <GarageView
            diecasts={store.diecasts}
            allBrands={store.allBrands}
            allScales={store.allScales}
            currency={currency}
            showroomMode={showroomMode}
            listMode={listMode}
            onChangeListMode={setListMode}
            viewMode={viewMode}
            onChangeViewMode={setViewMode}
            brandFilter={brandFilter}
            onChangeBrandFilter={setBrandFilter}
            scaleFilter={scaleFilter}
            onChangeScaleFilter={setScaleFilter}
            isLoading={store.cloudLoading}
            onSelectDiecast={(item) => setSelectedItem(item)}
            onEditDiecast={openEditModal}
            onAddDiecast={() => openAddModal()}
            onOpenScanner={() => setActiveTab('scanner')}
            onBulkEdit={(ids) => setBulkEditIds(ids)}
            onBulkDelete={store.bulkDeleteDiecasts}
            onAcquireWishlist={store.acquireWishlistItem}
          />
        )}

        {activeTab === 'scanner' && (
          <BarcodeScannerView
            diecasts={store.diecasts}
            currency={currency}
            onSelectExisting={(item) => setSelectedItem(item)}
            onAddNewWithBarcode={(code, hint) => openAddModal(code, hint)}
            onAcquireWishlist={store.acquireWishlistItem}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            user={store.user}
            authError={store.authError}
            hasPendingWrites={store.hasPendingWrites}
            diecasts={store.diecasts}
            customBrands={store.customBrands}
            localItemsCount={store.localItemsCount}
            theme={theme}
            themePreset={themePreset}
            currency={currency}
            onToggleTheme={toggleTheme}
            onChangeThemePreset={setThemePreset}
            onChangeCurrency={setCurrency}
            onSignIn={store.signInWithGoogle}
            onSignOut={store.signOutUser}
            onRecordSnapshot={() =>
              store.upsertTodayValuationSnapshot(store.diecasts, 'Manual valuation snapshot')
            }
            onSyncLocalToCloud={store.syncLocalItemsToCloud}
            onLoadStarterGarage={store.loadStarterGarageToCloud}
            onAddCustomBrand={store.addCustomBrand}
            onImportCsvDrafts={(drafts) => store.importItems(drafts, false)}
          />
        )}
      </main>

      <footer className="mx-auto max-w-7xl px-4 pt-4 pb-[calc(5rem+env(safe-area-inset-bottom))] text-xs leading-relaxed text-slate-600 sm:px-6 md:pb-6 dark:text-[#9CA3AF]">
        <p>
          Third-party brand names, logos, and trademarks mentioned or shown in DiecastSenpai belong
          to their respective owners. They are used to identify the vehicles and models featured in the app.
        </p>
      </footer>

      {/* Mobile Fixed Bottom Thumb Navigation (< md, <= 15% viewport height) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-hairline bg-surface/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-4 h-14">
          {(
            [
              { id: 'dashboard', label: 'Overview', Icon: LayoutDashboard },
              { id: 'garage', label: 'Garage', Icon: Car },
              { id: 'scanner', label: 'Scan', Icon: ScanBarcode },
              { id: 'settings', label: 'Sync', Icon: Settings },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                  active ? 'text-accent' : 'text-slate-500 dark:text-[#9CA3AF]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Offline / Sync Indicator */}
      <OfflineBanner hasPendingWrites={store.hasPendingWrites} />

      {/* Modals */}
      {activeSelectedItem && (
        <DiecastDetailModal
          item={activeSelectedItem}
          currency={currency}
          showroomMode={showroomMode}
          fetchPhotosForDiecast={store.fetchPhotosForDiecast}
          onEdit={(item) => openEditModal(item)}
          onDelete={store.deleteDiecast}
          onAcquireWishlist={store.acquireWishlistItem}
          onClose={() => setSelectedItem(null)}
        />
      )}

      {showAddForm && (
        <DiecastFormModal
          initialItem={editingItem}
          initialBarcode={prefillBarcode}
          initialBrandHint={prefillBrandHint}
          allBrands={store.allBrands}
          currency={currency}
          fetchPhotosForDiecast={store.fetchPhotosForDiecast}
          onSave={store.saveDiecast}
          onOpenScannerForBarcode={() => setShowScannerModal(true)}
          onClose={() => {
            setShowAddForm(false);
            setEditingItem(null);
          }}
        />
      )}

      {showScannerModal && (
        <BarcodeScannerView
          asModal
          diecasts={store.diecasts}
          currency={currency}
          onSelectExisting={(item) => {
            setShowScannerModal(false);
            setShowAddForm(false);
            setSelectedItem(item);
          }}
          onAddNewWithBarcode={(code, hint) => {
            setShowScannerModal(false);
            setPrefillBarcode(code);
            if (hint) setPrefillBrandHint(hint);
          }}
          onAcquireWishlist={store.acquireWishlistItem}
          onClose={() => setShowScannerModal(false)}
        />
      )}

      {bulkEditIds && (
        <BulkEditModal
          selectedCount={bulkEditIds.length}
          allBrands={store.allBrands}
          currency={currency}
          onApply={async (payload) => {
            await store.bulkUpdateDiecasts(bulkEditIds, payload);
          }}
          onClose={() => setBulkEditIds(null)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DiecastSenpaiWorkspace />
    </ErrorBoundary>
  );
}
