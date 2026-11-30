import React, { useMemo, useState } from 'react';
import {
  Search,
  LayoutGrid,
  Rows3,
  Table2,
  CheckSquare,
  Square,
  SlidersHorizontal,
  Download,
  Pencil,
  Trash2,
  Camera,
  ScanBarcode,
  Plus,
  X,
  CheckCircle2,
  MapPin,
  EyeOff,
} from 'lucide-react';
import {
  EDITION_TIERS,
  type CurrencyCode,
  type DiecastItem,
  type SortOption,
  type ViewMode,
} from '../types/diecast';
import { exportDiecastsToCsv, formatCurrencyFromInr, inferBodyStyle } from '../lib/utils';
import { DiecastThumbnail } from './DiecastThumbnail';

interface GarageViewProps {
  diecasts: DiecastItem[];
  allBrands: string[];
  allScales: string[];
  currency: CurrencyCode;
  showroomMode: boolean;
  listMode: 'owned' | 'wishlist';
  onChangeListMode: (mode: 'owned' | 'wishlist') => void;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  brandFilter: string;
  onChangeBrandFilter: (brand: string) => void;
  scaleFilter: string;
  onChangeScaleFilter: (scale: string) => void;
  isLoading: boolean;
  onSelectDiecast: (item: DiecastItem) => void;
  onEditDiecast: (item: DiecastItem) => void;
  onAddDiecast: () => void;
  onOpenScanner: () => void;
  onBulkEdit: (selectedIds: string[]) => void;
  onBulkDelete: (selectedIds: string[]) => Promise<void>;
  onAcquireWishlist: (id: string) => Promise<void>;
}

export const GarageView: React.FC<GarageViewProps> = ({
  diecasts,
  allBrands,
  allScales,
  currency,
  showroomMode,
  listMode,
  onChangeListMode,
  viewMode,
  onChangeViewMode,
  brandFilter,
  onChangeBrandFilter,
  scaleFilter,
  onChangeScaleFilter,
  isLoading,
  onSelectDiecast,
  onEditDiecast,
  onAddDiecast,
  onOpenScanner,
  onBulkEdit,
  onBulkDelete,
  onAcquireWishlist,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [editionFilter, setEditionFilter] = useState<string>('ALL');
  const [colorFilter, setColorFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('updated-desc');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  const ownedCount = useMemo(() => diecasts.filter((d) => !d.isWishlist).length, [diecasts]);
  const wishlistCount = useMemo(() => diecasts.filter((d) => Boolean(d.isWishlist)).length, [diecasts]);

  const listScopedItems = useMemo(
    () =>
      diecasts.filter((d) => (listMode === 'wishlist' ? Boolean(d.isWishlist) : !d.isWishlist)),
    [diecasts, listMode]
  );

  const availableColors = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of listScopedItems) {
      if (item.colorName) {
        map.set(item.colorName, item.colorHex || '#94A3B8');
      }
    }
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [listScopedItems]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = listScopedItems.filter((item) => {
      if (brandFilter !== 'ALL' && item.brand !== brandFilter) return false;
      if (scaleFilter !== 'ALL' && item.scale !== scaleFilter) return false;
      if (editionFilter !== 'ALL' && (item.editionTier || 'Standard') !== editionFilter) {
        return false;
      }
      if (colorFilter !== 'ALL' && (item.colorName || '') !== colorFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.brand.toLowerCase().includes(q) ||
        item.make.toLowerCase().includes(q) ||
        item.model.toLowerCase().includes(q) ||
        String(item.year).includes(q) ||
        item.barcode.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q) ||
        (item.storageLocation || '').toLowerCase().includes(q) ||
        (item.colorName || '').toLowerCase().includes(q) ||
        (item.editionTier || '').toLowerCase().includes(q) ||
        (item.serialNumber || '').toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      switch (sortBy) {
        case 'value-desc':
          return b.marketValueInr - a.marketValueInr;
        case 'value-asc':
          return a.marketValueInr - b.marketValueInr;
        case 'gain-desc':
          return (b.marketValueInr - b.purchasePriceInr) - (a.marketValueInr - a.purchasePriceInr);
        case 'year-desc':
          return b.year - a.year;
        case 'name-asc':
          return `${a.make} ${a.model}`.localeCompare(`${b.make} ${b.model}`);
        case 'updated-desc':
        default:
          return 0;
      }
    });
    return sorted;
  }, [listScopedItems, brandFilter, scaleFilter, editionFilter, colorFilter, searchQuery, sortBy]);

  const filteredIds = useMemo(() => filtered.map((d) => d.id), [filtered]);
  const allFilteredSelected =
    filteredIds.length > 0 && filteredIds.every((id) => selectedIds.has(id));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredIds));
    }
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
    setConfirmBulkDelete(false);
  };

  const handleListSwitch = (nextMode: 'owned' | 'wishlist') => {
    clearSelection();
    setColorFilter('ALL');
    onChangeListMode(nextMode);
  };

  const handleBulkDeleteConfirm = async () => {
    await onBulkDelete(Array.from(selectedIds));
    clearSelection();
  };

  const filteredTotalMarket = useMemo(
    () => filtered.reduce((acc, item) => acc + (Number(item.marketValueInr) || 0), 0),
    [filtered]
  );

  // Group shelf items into rows of 4 for acrylic display shelf dividers
  const shelfRows = useMemo(() => {
    const rows: DiecastItem[][] = [];
    for (let i = 0; i < filtered.length; i += 4) {
      rows.push(filtered.slice(i, i + 4));
    }
    return rows;
  }, [filtered]);

  const hasActiveFilters =
    brandFilter !== 'ALL' ||
    scaleFilter !== 'ALL' ||
    editionFilter !== 'ALL' ||
    colorFilter !== 'ALL' ||
    Boolean(searchQuery);

  return (
    <div className="space-y-5 pb-20 md:pb-6">
      {/* Owned Garage vs Wishlist Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-xl border border-hairline bg-surface p-1">
          <button
            type="button"
            onClick={() => handleListSwitch('owned')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              listMode === 'owned'
                ? 'bg-accent'
                : 'text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6]'
            }`}
          >
            Owned Garage ({ownedCount})
          </button>
          <button
            type="button"
            onClick={() => handleListSwitch('wishlist')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              listMode === 'wishlist'
                ? 'bg-accent'
                : 'text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6]'
            }`}
          >
            Wishlist / Hunt List ({wishlistCount})
          </button>
        </div>

        {showroomMode && (
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-accent">
            <EyeOff className="h-3.5 w-3.5" />
            <span>Showroom Mode: Prices Hidden</span>
          </div>
        )}
      </div>

      {/* Workspace Filter & Action Toolbar */}
      <div className="rounded-xl border border-hairline bg-surface p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search make, model, color, edition, case location, or barcode…"
              className="w-full rounded-lg border border-hairline bg-canvas pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-[#F3F4F6] placeholder:text-slate-400 focus:outline-none focus:ring-2 ring-accent min-h-[44px]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by scale"
              value={scaleFilter}
              onChange={(e) => onChangeScaleFilter(e.target.value)}
              className="rounded-lg border border-hairline bg-canvas px-3 py-2 text-xs font-medium text-slate-800 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent min-h-[40px]"
            >
              <option value="ALL">All Scales</option>
              {allScales.map((scale) => (
                <option key={scale} value={scale}>
                  Scale {scale}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by edition tier"
              value={editionFilter}
              onChange={(e) => setEditionFilter(e.target.value)}
              className="rounded-lg border border-hairline bg-canvas px-3 py-2 text-xs font-medium text-slate-800 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent min-h-[40px]"
            >
              <option value="ALL">All Editions</option>
              {EDITION_TIERS.map((tier) => (
                <option key={tier} value={tier}>
                  {tier}
                </option>
              ))}
            </select>

            {availableColors.length > 0 && (
              <select
                aria-label="Filter by paint color"
                value={colorFilter}
                onChange={(e) => setColorFilter(e.target.value)}
                className="rounded-lg border border-hairline bg-canvas px-3 py-2 text-xs font-medium text-slate-800 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent min-h-[40px]"
              >
                <option value="ALL">All Paint Colors</option>
                {availableColors.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}

            <select
              aria-label="Sort inventory"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-lg border border-hairline bg-canvas px-3 py-2 text-xs font-medium text-slate-800 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent min-h-[40px]"
            >
              <option value="updated-desc">Recently Updated</option>
              <option value="value-desc">Market Value: High to Low</option>
              <option value="value-asc">Market Value: Low to High</option>
              <option value="gain-desc">Highest Appreciation</option>
              <option value="year-desc">Release Year: Newest</option>
              <option value="name-asc">Make &amp; Model (A–Z)</option>
            </select>

            <div className="inline-flex items-center rounded-lg bg-canvas p-1 border border-hairline">
              <button
                type="button"
                onClick={() => onChangeViewMode('grid')}
                aria-label="Photo Grid View"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'grid'
                    ? 'bg-elevated text-slate-900 dark:text-[#F3F4F6] shadow-xs'
                    : 'text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Grid
              </button>
              <button
                type="button"
                onClick={() => onChangeViewMode('shelf')}
                aria-label="Display Case Shelf View"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'shelf'
                    ? 'bg-elevated text-slate-900 dark:text-[#F3F4F6] shadow-xs'
                    : 'text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6]'
                }`}
              >
                <Rows3 className="h-3.5 w-3.5" />
                Shelf
              </button>
              <button
                type="button"
                onClick={() => onChangeViewMode('table')}
                aria-label="Compact Table View"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'table'
                    ? 'bg-elevated text-slate-900 dark:text-[#F3F4F6] shadow-xs'
                    : 'text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6]'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                Table
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                exportDiecastsToCsv(
                  filtered,
                  listMode === 'wishlist' ? 'diecastsenpai_wishlist' : 'diecastsenpai_inventory',
                  currency
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-elevated px-3 py-2 text-xs font-medium text-slate-700 dark:text-[#F3F4F6] hover:border-accent transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <Download className="h-3.5 w-3.5 text-accent" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Brand Filter Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => onChangeBrandFilter('ALL')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
              brandFilter === 'ALL'
                ? 'bg-accent font-semibold'
                : 'bg-canvas text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6]'
            }`}
          >
            All Brands ({listScopedItems.length})
          </button>
          {allBrands.map((brand) => {
            const count = listScopedItems.filter((d) => d.brand === brand).length;
            return (
              <button
                key={brand}
                type="button"
                onClick={() => onChangeBrandFilter(brand)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                  brandFilter === brand
                    ? 'bg-accent font-semibold'
                    : 'bg-canvas text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6]'
                }`}
              >
                {brand} ({count})
              </button>
            );
          })}
        </div>

        {/* Summary & Select All Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-hairline text-xs text-slate-500 dark:text-[#9CA3AF]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleSelectAll}
              className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-[#F3F4F6] hover:text-accent transition-colors"
            >
              {allFilteredSelected ? (
                <CheckSquare className="h-4 w-4 text-accent" />
              ) : (
                <Square className="h-4 w-4" />
              )}
              <span>{allFilteredSelected ? 'Deselect All' : 'Select All Visible'}</span>
            </button>
            <span aria-hidden="true">·</span>
            <span>
              Showing <strong className="font-mono-tabular text-slate-800 dark:text-[#F3F4F6]">{filtered.length}</strong>{' '}
              {listMode === 'wishlist' ? 'wishlist targets' : 'models'}
            </span>
          </div>
          {!showroomMode && (
            <div>
              {listMode === 'wishlist' ? 'Estimated Target Value: ' : 'Filtered Market Value: '}
              <strong className="font-mono-tabular text-slate-900 dark:text-[#F3F4F6]">
                {formatCurrencyFromInr(filteredTotalMarket, currency)}
              </strong>
            </div>
          )}
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="rounded-xl border border-hairline bg-surface overflow-hidden animate-pulse"
            >
              <div className="aspect-[4/3] bg-elevated" />
              <div className="p-4 space-y-2">
                <div className="h-4 w-3/4 rounded bg-elevated" />
                <div className="h-3 w-1/2 rounded bg-elevated" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-hairline bg-surface p-10 text-center">
          <p className="text-base font-semibold text-slate-900 dark:text-[#F3F4F6]">
            {listMode === 'wishlist'
              ? 'No matching wishlist targets found'
              : 'No matching diecast models found'}
          </p>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-[#9CA3AF]">
            {listScopedItems.length === 0
              ? listMode === 'wishlist'
                ? 'Save castings you are hunting for by toggling "Wishlist / Hunt List Target" when adding a model.'
                : 'Start building your garage by snapping a photo or scanning a package barcode.'
              : 'Try clearing your search query or switching brand, edition, paint, and scale filters.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  onChangeBrandFilter('ALL');
                  onChangeScaleFilter('ALL');
                  setEditionFilter('ALL');
                  setColorFilter('ALL');
                  setSearchQuery('');
                }}
                className="rounded-lg border border-hairline px-4 py-2 text-sm font-medium text-slate-700 dark:text-[#F3F4F6] hover:border-accent"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={onOpenScanner}
              className="inline-flex items-center gap-2 rounded-lg border border-hairline px-4 py-2 text-sm font-medium text-slate-700 dark:text-[#F3F4F6] hover:border-accent"
            >
              <ScanBarcode className="h-4 w-4 text-accent" />
              Scan Barcode
            </button>
            <button
              type="button"
              onClick={onAddDiecast}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold"
            >
              <Plus className="h-4 w-4" />
              Add Diecast
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((item) => {
            const isSelected = selectedIds.has(item.id);
            const gain = item.marketValueInr - item.purchasePriceInr;
            const hasSpecialEdition = item.editionTier && item.editionTier !== 'Standard';
            const resolvedBody = item.bodyStyle || inferBodyStyle(item.make, item.model);

            return (
              <article
                key={item.id}
                className={`group rounded-xl border transition-colors overflow-hidden bg-surface flex flex-col ${
                  isSelected
                    ? 'border-accent ring-1 ring-accent'
                    : 'border-hairline hover:border-slate-400 dark:hover:border-slate-600'
                }`}
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-canvas">
                  <button
                    type="button"
                    onClick={() => onSelectDiecast(item)}
                    className="w-full h-full block text-left"
                    aria-label={`View ${item.make} ${item.model}`}
                  >
                    <DiecastThumbnail
                      src={item.thumbnailUrl}
                      alt={`${item.brand} ${item.make} ${item.model}`}
                      brand={item.brand}
                      scale={item.scale}
                      bodyStyle={resolvedBody}
                      make={item.make}
                      model={item.model}
                      colorHex={item.colorHex}
                      className="w-full h-full transition-transform duration-200 group-hover:scale-[1.02]"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleSelect(item.id)}
                    aria-label={`Select ${item.make} ${item.model}`}
                    className={`absolute top-2.5 left-2.5 h-8 w-8 rounded-lg flex items-center justify-center backdrop-blur-md transition-colors ${
                      isSelected
                        ? 'bg-accent'
                        : 'bg-black/55 text-white/90 hover:bg-black/75'
                    }`}
                  >
                    {isSelected ? (
                      <CheckSquare className="h-4 w-4" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                  </button>

                  {item.photoCount > 0 && (
                    <span className="pointer-events-none absolute bottom-2 right-2.5 inline-flex items-center gap-1 rounded-md bg-black/65 px-2 py-0.5 text-[11px] font-mono-tabular text-white backdrop-blur-sm">
                      <Camera className="h-3 w-3" />
                      {item.photoCount}
                    </span>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <button
                      type="button"
                      onClick={() => onSelectDiecast(item)}
                      className="text-left w-full flex items-center gap-2"
                    >
                      {item.colorHex && (
                        <span
                          aria-hidden="true"
                          title={item.colorName || item.colorHex}
                          className="h-2.5 w-2.5 rounded-full border border-black/20 dark:border-white/25 shrink-0"
                          style={{ backgroundColor: item.colorHex }}
                        />
                      )}
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F3F4F6] line-clamp-1 group-hover:text-accent transition-colors">
                        {item.make} {item.model}
                      </h3>
                    </button>

                    <p className="mt-1 text-xs text-slate-500 dark:text-[#9CA3AF] truncate">
                      {item.brand} · {item.scale} · {item.year} · {item.condition}
                    </p>

                    {(hasSpecialEdition || item.storageLocation) && (
                      <div className="mt-1.5 space-y-0.5 text-[11px]">
                        {hasSpecialEdition && (
                          <p className="font-mono-tabular font-semibold text-accent truncate">
                            {item.editionTier}
                            {item.serialNumber ? ` · ${item.serialNumber}` : ''}
                          </p>
                        )}
                        {item.storageLocation && (
                          <p className="text-slate-500 dark:text-[#9CA3AF] inline-flex items-center gap-1 truncate max-w-full">
                            <MapPin className="h-3 w-3 shrink-0 opacity-75" />
                            <span className="truncate">{item.storageLocation}</span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-hairline flex items-end justify-between gap-2">
                    {showroomMode ? (
                      <>
                        <div className="text-xs text-slate-500 dark:text-[#9CA3AF]">
                          {item.colorName || resolvedBody}
                        </div>
                        {item.isWishlist ? (
                          <button
                            type="button"
                            onClick={() => void onAcquireWishlist(item.id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Acquire
                          </button>
                        ) : (
                          <span className="text-[11px] font-mono-tabular text-slate-400">
                            {item.scale}
                          </span>
                        )}
                      </>
                    ) : item.isWishlist ? (
                      <>
                        <div>
                          <p className="text-[11px] text-slate-500 dark:text-[#9CA3AF]">
                            Est. Market
                          </p>
                          <p className="text-sm font-bold font-mono-tabular text-slate-900 dark:text-[#F3F4F6]">
                            {formatCurrencyFromInr(item.marketValueInr, currency)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void onAcquireWishlist(item.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition-colors whitespace-nowrap"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Acquire
                        </button>
                      </>
                    ) : (
                      <>
                        <div>
                          <p className="text-[11px] text-slate-500 dark:text-[#9CA3AF]">Market Value</p>
                          <p className="text-sm font-bold font-mono-tabular text-slate-900 dark:text-[#F3F4F6]">
                            {formatCurrencyFromInr(item.marketValueInr, currency)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] text-slate-500 dark:text-[#9CA3AF]">
                            Paid {formatCurrencyFromInr(item.purchasePriceInr, currency)}
                          </p>
                          <p
                            className={`text-xs font-medium font-mono-tabular ${
                              gain >= 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {gain >= 0 ? '+' : ''}
                            {formatCurrencyFromInr(gain, currency)}
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : viewMode === 'shelf' ? (
        /* Illuminated Acrylic Display Case Shelf View */
        <div className="rounded-2xl border border-hairline bg-surface p-4 sm:p-6 space-y-6">
          {shelfRows.map((row, rowIdx) => (
            <div key={rowIdx} className="space-y-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                {row.map((item) => {
                  const isSelected = selectedIds.has(item.id);
                  const hasSpecialEdition = item.editionTier && item.editionTier !== 'Standard';
                  const resolvedBody = item.bodyStyle || inferBodyStyle(item.make, item.model);

                  return (
                    <article
                      key={item.id}
                      className={`group relative rounded-t-xl border-x border-t transition-colors overflow-hidden bg-canvas flex flex-col ${
                        isSelected
                          ? 'border-accent ring-1 ring-accent'
                          : 'border-hairline hover:border-accent/70'
                      }`}
                    >
                      {/* Top LED Cabinet Spotlight */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none h-2 w-full"
                        style={{
                          background:
                            'linear-gradient(180deg, var(--accent-soft) 0%, transparent 100%)',
                        }}
                      />

                      <div className="relative aspect-[16/10] overflow-hidden bg-canvas">
                        <button
                          type="button"
                          onClick={() => onSelectDiecast(item)}
                          className="w-full h-full block"
                          aria-label={`Inspect ${item.make} ${item.model}`}
                        >
                          <DiecastThumbnail
                            src={item.thumbnailUrl}
                            alt={`${item.brand} ${item.make} ${item.model}`}
                            brand={item.brand}
                            scale={item.scale}
                            bodyStyle={resolvedBody}
                            make={item.make}
                            model={item.model}
                            colorHex={item.colorHex}
                            className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleSelect(item.id)}
                          aria-label={`Select ${item.make} ${item.model}`}
                          className={`absolute top-2 left-2 h-7 w-7 rounded-md flex items-center justify-center backdrop-blur-md transition-colors ${
                            isSelected
                              ? 'bg-accent'
                              : 'bg-black/55 text-white/90 hover:bg-black/75'
                          }`}
                        >
                          {isSelected ? (
                            <CheckSquare className="h-3.5 w-3.5" />
                          ) : (
                            <Square className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>

                      {/* Engraved Collector Nameplate */}
                      <div className="px-3.5 py-3 bg-surface border-t border-hairline flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => onSelectDiecast(item)}
                          className="flex items-center gap-1.5 text-left w-full"
                        >
                          {item.colorHex && (
                            <span
                              aria-hidden="true"
                              className="h-2.5 w-2.5 rounded-full border border-black/20 dark:border-white/25 shrink-0"
                              style={{ backgroundColor: item.colorHex }}
                            />
                          )}
                          <span className="text-xs font-semibold text-slate-900 dark:text-[#F3F4F6] truncate group-hover:text-accent transition-colors">
                            {item.make} {item.model}
                          </span>
                        </button>

                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-[#9CA3AF]">
                          <span className="truncate">
                            {item.brand} · {item.scale}
                          </span>
                          {!showroomMode ? (
                            <span className="font-mono-tabular font-semibold text-slate-800 dark:text-[#F3F4F6] shrink-0">
                              {formatCurrencyFromInr(item.marketValueInr, currency)}
                            </span>
                          ) : (
                            <span className="font-mono-tabular shrink-0">{item.year}</span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[10px]">
                          <span
                            className={`truncate font-mono-tabular ${
                              hasSpecialEdition
                                ? 'font-semibold text-accent'
                                : 'text-slate-500 dark:text-[#9CA3AF]'
                            }`}
                          >
                            {hasSpecialEdition
                              ? `${item.editionTier}${item.serialNumber ? ` ${item.serialNumber}` : ''}`
                              : item.storageLocation || item.condition}
                          </span>

                          {item.isWishlist && (
                            <button
                              type="button"
                              onClick={() => void onAcquireWishlist(item.id)}
                              className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline shrink-0"
                            >
                              + Acquire
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Acrylic Shelf Plinth Divider */}
              <div
                aria-hidden="true"
                className="h-2.5 w-full rounded-b-md border-x border-b border-hairline bg-gradient-to-b from-slate-200/80 to-slate-300/60 dark:from-[#232934] dark:to-[#13171E] shadow-md"
              />
            </div>
          ))}
        </div>
      ) : (
        /* Compact Table View */
        <div className="rounded-xl border border-hairline bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-canvas text-[11px] font-semibold text-slate-500 dark:text-[#9CA3AF]">
                  <th className="py-2.5 pl-4 pr-2 w-10">
                    <button
                      type="button"
                      onClick={toggleSelectAll}
                      aria-label="Toggle select all rows"
                      className="p-1 text-slate-500 hover:text-accent"
                    >
                      {allFilteredSelected ? (
                        <CheckSquare className="h-4 w-4 text-accent" />
                      ) : (
                        <Square className="h-4 w-4" />
                      )}
                    </button>
                  </th>
                  <th className="py-2.5 px-3">Model</th>
                  <th className="py-2.5 px-3">Brand</th>
                  <th className="py-2.5 px-3">Edition</th>
                  <th className="py-2.5 px-3">Location</th>
                  <th className="py-2.5 px-3">Scale · Year</th>
                  {!showroomMode && (
                    <>
                      <th className="py-2.5 px-3 text-right">Paid ({currency})</th>
                      <th className="py-2.5 px-3 text-right">Market ({currency})</th>
                      <th className="py-2.5 px-3 text-right">Gain / Loss</th>
                    </>
                  )}
                  <th className="py-2.5 pl-2 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#262B36] text-xs">
                {filtered.map((item) => {
                  const isSelected = selectedIds.has(item.id);
                  const gain = item.marketValueInr - item.purchasePriceInr;
                  const hasSpecialEdition = item.editionTier && item.editionTier !== 'Standard';
                  const resolvedBody = item.bodyStyle || inferBodyStyle(item.make, item.model);

                  return (
                    <tr
                      key={item.id}
                      className={`h-12 transition-colors ${
                        isSelected ? 'bg-accent-soft' : 'hover:bg-elevated/60'
                      }`}
                    >
                      <td className="py-2 pl-4 pr-2">
                        <button
                          type="button"
                          onClick={() => toggleSelect(item.id)}
                          aria-label={`Select ${item.make} ${item.model}`}
                          className="p-1 text-slate-400 hover:text-accent"
                        >
                          {isSelected ? (
                            <CheckSquare className="h-4 w-4 text-accent" />
                          ) : (
                            <Square className="h-4 w-4" />
                          )}
                        </button>
                      </td>
                      <td className="py-2 px-3">
                        <button
                          type="button"
                          onClick={() => onSelectDiecast(item)}
                          className="flex items-center gap-2.5 text-left font-medium text-slate-900 dark:text-[#F3F4F6] hover:text-accent transition-colors"
                        >
                          <div className="h-8 w-10 rounded overflow-hidden border border-hairline shrink-0">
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
                          {item.colorHex && (
                            <span
                              aria-hidden="true"
                              title={item.colorName || item.colorHex}
                              className="h-2.5 w-2.5 rounded-full border border-black/20 dark:border-white/25 shrink-0"
                              style={{ backgroundColor: item.colorHex }}
                            />
                          )}
                          <span className="truncate max-w-[200px]">
                            {item.make} {item.model}
                          </span>
                        </button>
                      </td>
                      <td className="py-2 px-3 text-slate-600 dark:text-[#9CA3AF] whitespace-nowrap">
                        {item.brand}
                      </td>
                      <td
                        className={`py-2 px-3 whitespace-nowrap font-mono-tabular ${
                          hasSpecialEdition
                            ? 'font-semibold text-accent'
                            : 'text-slate-600 dark:text-[#9CA3AF]'
                        }`}
                      >
                        {item.editionTier || 'Standard'}
                        {item.serialNumber ? ` (${item.serialNumber})` : ''}
                      </td>
                      <td className="py-2 px-3 text-slate-600 dark:text-[#9CA3AF] max-w-[160px] truncate">
                        {item.storageLocation || '—'}
                      </td>
                      <td className="py-2 px-3 font-mono-tabular text-slate-600 dark:text-[#9CA3AF] whitespace-nowrap">
                        {item.scale} · {item.year}
                      </td>
                      {!showroomMode && (
                        <>
                          <td className="py-2 px-3 text-right font-mono-tabular text-slate-600 dark:text-[#9CA3AF] whitespace-nowrap">
                            {formatCurrencyFromInr(item.purchasePriceInr, currency)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono-tabular font-semibold text-slate-900 dark:text-[#F3F4F6] whitespace-nowrap">
                            {formatCurrencyFromInr(item.marketValueInr, currency)}
                          </td>
                          <td
                            className={`py-2 px-3 text-right font-mono-tabular whitespace-nowrap ${
                              gain >= 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {gain >= 0 ? '+' : ''}
                            {formatCurrencyFromInr(gain, currency)}
                          </td>
                        </>
                      )}
                      <td className="py-2 pl-2 pr-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {item.isWishlist && (
                            <button
                              type="button"
                              onClick={() => void onAcquireWishlist(item.id)}
                              title="Mark as Acquired"
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Acquire
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEditDiecast(item)}
                            aria-label={`Edit ${item.make} ${item.model}`}
                            className="inline-flex items-center justify-center rounded-md p-1.5 text-slate-500 hover:text-accent hover:bg-elevated transition-colors"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Floating Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl rounded-xl border border-accent bg-elevated/95 px-4 py-3 shadow-2xl backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs font-medium text-slate-900 dark:text-[#F3F4F6]">
              <span className="font-mono-tabular font-bold text-accent">
                {selectedIds.size}
              </span>
              <span>selected</span>
              <button
                type="button"
                onClick={clearSelection}
                className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>

            {confirmBulkDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-red-600 dark:text-red-400 font-medium">
                  Delete {selectedIds.size} items?
                </span>
                <button
                  type="button"
                  onClick={handleBulkDeleteConfirm}
                  className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500 transition-colors"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmBulkDelete(false)}
                  className="rounded-lg border border-hairline px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-[#F3F4F6]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onBulkEdit(Array.from(selectedIds))}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Bulk Edit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportDiecastsToCsv(
                      filtered.filter((d) => selectedIds.has(d.id)),
                      'diecastsenpai_selected',
                      currency
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-hairline px-3 py-2 text-xs font-medium text-slate-700 dark:text-[#F3F4F6] hover:border-accent whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmBulkDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
