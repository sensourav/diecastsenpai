import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Maximize2,
  Pencil,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { CurrencyCode, DiecastItem, DiecastPhoto } from '../types/diecast';
import { formatCurrencyFromInr, inferBodyStyle, isSafeImageSrc } from '../lib/utils';
import { DiecastThumbnail } from './DiecastThumbnail';

interface DiecastDetailModalProps {
  item: DiecastItem;
  currency: CurrencyCode;
  showroomMode: boolean;
  fetchPhotosForDiecast: (id: string) => Promise<DiecastPhoto[]>;
  onEdit: (item: DiecastItem) => void;
  onDelete: (id: string) => Promise<void>;
  onAcquireWishlist?: (id: string) => Promise<void>;
  onClose: () => void;
}

export const DiecastDetailModal: React.FC<DiecastDetailModalProps> = ({
  item,
  currency,
  showroomMode,
  fetchPhotosForDiecast,
  onEdit,
  onDelete,
  onAcquireWishlist,
  onClose,
}) => {
  const [photos, setPhotos] = useState<DiecastPhoto[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [acquiring, setAcquiring] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPhotosForDiecast(item.id)
      .then((res) => {
        if (!active) return;
        if (res.length > 0) {
          setPhotos(res);
        } else if (item.thumbnailUrl) {
          setPhotos([
            {
              id: 'cover',
              ownerId: item.ownerId,
              diecastId: item.id,
              dataUrl: item.thumbnailUrl,
              caption: `${item.make} ${item.model}`,
              isPrimary: true,
              order: 0,
            },
          ]);
        } else {
          setPhotos([]);
        }
        setActiveIdx(0);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchPhotosForDiecast, item]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
        setZoomed(false);
      } else if (e.key === 'ArrowLeft' && photos.length > 1) {
        setActiveIdx((i) => (i - 1 + photos.length) % photos.length);
      } else if (e.key === 'ArrowRight' && photos.length > 1) {
        setActiveIdx((i) => (i + 1) % photos.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, photos.length]);

  const gain = item.marketValueInr - item.purchasePriceInr;
  const gainPct = item.purchasePriceInr > 0 ? (gain / item.purchasePriceInr) * 100 : 0;

  const activePhoto = photos[activeIdx];
  const heroSrc = activePhoto?.dataUrl || item.thumbnailUrl;
  const hasRealPhoto = isSafeImageSrc(heroSrc);
  const resolvedBody = item.bodyStyle || inferBodyStyle(item.make, item.model);
  const hasSpecialEdition = item.editionTier && item.editionTier !== 'Standard';

  return (
    <>
      <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm">
        <div className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-t-2xl sm:rounded-xl border border-hairline bg-surface shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-hairline">
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                {item.colorHex && (
                  <span
                    aria-hidden="true"
                    title={item.colorName || item.colorHex}
                    className="h-3 w-3 rounded-full border border-black/20 dark:border-white/25 shrink-0"
                    style={{ backgroundColor: item.colorHex }}
                  />
                )}
                <h2 className="text-base font-semibold text-slate-900 dark:text-[#F3F4F6] truncate">
                  {item.make} {item.model}
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9CA3AF] truncate">
                {item.brand} · {item.scale} · {item.year} · {item.condition}
                {item.isWishlist && (
                  <span className="text-accent font-medium"> · Wishlist Target</span>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close detail view"
              className="rounded-lg p-2 text-slate-500 hover:bg-elevated"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            <div className="space-y-3">
              <div className="relative aspect-[16/10] rounded-xl overflow-hidden border border-hairline bg-canvas group">
                {loading ? (
                  <div className="w-full h-full animate-pulse bg-elevated" />
                ) : hasRealPhoto ? (
                  <button
                    type="button"
                    onClick={() => {
                      setZoomed(false);
                      setLightboxOpen(true);
                    }}
                    className="w-full h-full block cursor-zoom-in"
                    aria-label="Open fullscreen photo lightbox"
                  >
                    <DiecastThumbnail
                      src={heroSrc}
                      alt={`${item.make} ${item.model}`}
                      brand={item.brand}
                      scale={item.scale}
                      bodyStyle={resolvedBody}
                      make={item.make}
                      model={item.model}
                      colorHex={item.colorHex}
                      className="w-full h-full"
                    />
                  </button>
                ) : (
                  <DiecastThumbnail
                    src=""
                    alt={`${item.make} ${item.model}`}
                    brand={item.brand}
                    scale={item.scale}
                    bodyStyle={resolvedBody}
                    make={item.make}
                    model={item.model}
                    colorHex={item.colorHex}
                    className="w-full h-full"
                  />
                )}

                {hasRealPhoto && (
                  <button
                    type="button"
                    onClick={() => {
                      setZoomed(false);
                      setLightboxOpen(true);
                    }}
                    aria-label="Expand photo"
                    className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-black/65 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-black/85 backdrop-blur-sm transition-colors"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    Lightbox
                  </button>
                )}

                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveIdx((i) => (i - 1 + photos.length) % photos.length)}
                      aria-label="Previous photo"
                      className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white hover:bg-black/80 backdrop-blur-sm"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveIdx((i) => (i + 1) % photos.length)}
                      aria-label="Next photo"
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white hover:bg-black/80 backdrop-blur-sm"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <span className="absolute bottom-3 right-3 rounded-md bg-black/70 px-2.5 py-1 text-xs font-mono-tabular text-white backdrop-blur-sm">
                      {activeIdx + 1} / {photos.length}
                    </span>
                  </>
                )}
              </div>

              {photos.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {photos.map((p, idx) => (
                    <button
                      key={p.id || idx}
                      type="button"
                      onClick={() => setActiveIdx(idx)}
                      className={`h-14 w-20 rounded-lg overflow-hidden border shrink-0 transition-opacity ${
                        idx === activeIdx
                          ? 'border-accent ring-1 ring-accent opacity-100'
                          : 'border-hairline opacity-65 hover:opacity-100'
                      }`}
                    >
                      <DiecastThumbnail
                        src={p.dataUrl}
                        alt={p.caption || `Thumbnail ${idx + 1}`}
                        brand={item.brand}
                        scale={item.scale}
                        compact
                        className="w-full h-full"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Valuation Strip (Respects Showroom Mode) */}
            {showroomMode ? (
              <div className="rounded-lg border border-hairline bg-canvas px-4 py-3 flex items-center justify-between text-xs text-slate-500 dark:text-[#9CA3AF]">
                <span className="inline-flex items-center gap-2 font-medium text-slate-700 dark:text-[#F3F4F6]">
                  <EyeOff className="h-4 w-4 text-accent" />
                  Showroom Mode Active — Valuation &amp; Cost Basis Hidden
                </span>
                <span className="font-mono-tabular">{item.scale} · {item.year}</span>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-lg border border-hairline bg-canvas p-3.5">
                  <p className="text-[11px] text-slate-500 dark:text-[#9CA3AF]">
                    {item.isWishlist ? 'Target Buy' : 'Purchase Price'}
                  </p>
                  <p className="mt-1 text-base font-bold font-mono-tabular text-slate-900 dark:text-[#F3F4F6]">
                    {formatCurrencyFromInr(item.purchasePriceInr, currency)}
                  </p>
                </div>
                <div className="rounded-lg border border-hairline bg-canvas p-3.5">
                  <p className="text-[11px] text-slate-500 dark:text-[#9CA3AF]">Market Value</p>
                  <p className="mt-1 text-base font-bold font-mono-tabular text-accent">
                    {formatCurrencyFromInr(item.marketValueInr, currency)}
                  </p>
                </div>
                <div className="rounded-lg border border-hairline bg-canvas p-3.5">
                  <p className="text-[11px] text-slate-500 dark:text-[#9CA3AF]">Net Spread</p>
                  <p
                    className={`mt-1 text-base font-bold font-mono-tabular ${
                      gain >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {gain >= 0 ? '+' : ''}
                    {formatCurrencyFromInr(gain, currency)}{' '}
                    <span className="text-xs font-normal">
                      ({gainPct >= 0 ? '+' : ''}
                      {gainPct.toFixed(0)}%)
                    </span>
                  </p>
                </div>
              </div>
            )}

            {/* Collector Spec Sheet */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs border-t border-hairline pt-4">
              <div>
                <p className="text-slate-500 dark:text-[#9CA3AF]">Brand &amp; Body</p>
                <p className="mt-0.5 font-medium text-slate-900 dark:text-[#F3F4F6]">
                  {item.brand} · {resolvedBody}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-[#9CA3AF]">Edition &amp; Serial</p>
                <p
                  className={`mt-0.5 font-mono-tabular font-medium ${
                    hasSpecialEdition
                      ? 'text-accent'
                      : 'text-slate-900 dark:text-[#F3F4F6]'
                  }`}
                >
                  {item.editionTier || 'Standard'}
                  {item.serialNumber ? ` · ${item.serialNumber}` : ''}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-[#9CA3AF]">Paint Finish</p>
                <p className="mt-0.5 font-medium text-slate-900 dark:text-[#F3F4F6] inline-flex items-center gap-1.5">
                  {item.colorHex && (
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full border border-black/20 dark:border-white/25 shrink-0"
                      style={{ backgroundColor: item.colorHex }}
                    />
                  )}
                  <span>{item.colorName || item.colorHex || '—'}</span>
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-[#9CA3AF]">Storage Location</p>
                <p className="mt-0.5 font-medium text-slate-900 dark:text-[#F3F4F6] truncate">
                  {item.storageLocation || '—'}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-[#9CA3AF]">Scale &amp; Year</p>
                <p className="mt-0.5 font-mono-tabular font-medium text-slate-900 dark:text-[#F3F4F6]">
                  {item.scale} · {item.year}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-[#9CA3AF]">Condition</p>
                <p className="mt-0.5 font-medium text-slate-900 dark:text-[#F3F4F6]">
                  {item.condition}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-[#9CA3AF]">Purchase Date</p>
                <p className="mt-0.5 font-mono-tabular font-medium text-slate-900 dark:text-[#F3F4F6]">
                  {item.purchaseDate || '—'}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-[#9CA3AF]">Barcode</p>
                <p className="mt-0.5 font-mono-tabular font-medium text-slate-900 dark:text-[#F3F4F6] truncate">
                  {item.barcode || '—'}
                </p>
              </div>
            </div>

            {item.notes && (
              <div className="border-t border-hairline pt-4">
                <p className="text-xs font-medium text-slate-500 dark:text-[#9CA3AF]">Collector Notes</p>
                <p className="mt-1 text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                  {item.notes}
                </p>
              </div>
            )}
          </div>

          <div className="px-5 py-4 border-t border-hairline flex flex-wrap items-center justify-between gap-3">
            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-red-600 dark:text-red-400 font-medium">
                  Remove permanently?
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await onDelete(item.id);
                    onClose();
                  }}
                  className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500"
                >
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-lg border border-hairline px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-[#F3F4F6]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            )}

            <div className="flex items-center gap-2.5">
              {item.isWishlist && onAcquireWishlist && (
                <button
                  type="button"
                  disabled={acquiring}
                  onClick={async () => {
                    setAcquiring(true);
                    try {
                      await onAcquireWishlist(item.id);
                      onClose();
                    } finally {
                      setAcquiring(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {acquiring ? 'Moving…' : 'Mark Acquired'}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(item);
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-semibold transition-colors"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit &amp; Manage Photos
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox */}
      {lightboxOpen && hasRealPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Fullscreen photo lightbox"
          className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-4 sm:p-6 backdrop-blur-md"
        >
          <div className="flex items-center justify-between gap-4 text-white">
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">
                {item.make} {item.model}
              </p>
              <p className="text-xs text-slate-400 font-mono-tabular">
                {item.brand} · {item.scale} · {activeIdx + 1} / {Math.max(1, photos.length)}
                {activePhoto?.caption ? ` · ${activePhoto.caption}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
              >
                {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
                {zoomed ? '1x Fit' : '1.75x Zoom'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLightboxOpen(false);
                  setZoomed(false);
                }}
                aria-label="Close lightbox"
                className="rounded-lg border border-white/20 bg-white/10 p-2 text-white hover:bg-white/20"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div
            className="relative flex-1 flex items-center justify-center overflow-auto my-4"
            onClick={() => setZoomed((z) => !z)}
          >
            <img
              src={heroSrc}
              alt={`${item.make} ${item.model}`}
              referrerPolicy="no-referrer"
              className={`max-h-full max-w-full rounded-lg object-contain transition-transform duration-200 select-none ${
                zoomed ? 'scale-150 sm:scale-175 cursor-zoom-out' : 'cursor-zoom-in'
              }`}
            />

            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIdx((i) => (i - 1 + photos.length) % photos.length);
                  }}
                  aria-label="Previous photo"
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 rounded-full bg-black/70 border border-white/20 p-3 text-white hover:bg-black"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIdx((i) => (i + 1) % photos.length);
                  }}
                  aria-label="Next photo"
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 rounded-full bg-black/70 border border-white/20 p-3 text-white hover:bg-black"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
};
