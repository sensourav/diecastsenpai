import React, { useEffect, useState } from 'react';
import {
  Camera,
  ImagePlus,
  ScanBarcode,
  Star,
  Trash2,
  X,
  Check,
  Target,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  BODY_STYLES,
  CONDITIONS,
  DEFAULT_SCALES,
  EDITION_TIERS,
  PAINT_PRESETS,
  SUPPORTED_CURRENCIES,
  type BodyStyle,
  type CurrencyCode,
  type DiecastCondition,
  type DiecastDraft,
  type DiecastItem,
  type DiecastPhoto,
  type EditionTier,
} from '../types/diecast';
import { compressImageAsset, getTodayIsoDate, inferBodyStyle } from '../lib/utils';
import type { GalleryPhotoInput } from '../hooks/useDiecastStore';
import { CameraCaptureOverlay } from './CameraCaptureOverlay';
import { DiecastThumbnail } from './DiecastThumbnail';

interface DiecastFormModalProps {
  initialItem?: DiecastItem | null;
  initialBarcode?: string;
  initialBrandHint?: string | null;
  allBrands: string[];
  currency: CurrencyCode;
  fetchPhotosForDiecast: (id: string) => Promise<DiecastPhoto[]>;
  onSave: (
    draft: DiecastDraft,
    existingId?: string,
    photos?: GalleryPhotoInput[],
    removedPhotoIds?: string[]
  ) => Promise<string | undefined>;
  onOpenScannerForBarcode: () => void;
  onClose: () => void;
}

export const DiecastFormModal: React.FC<DiecastFormModalProps> = ({
  initialItem,
  initialBarcode,
  initialBrandHint,
  allBrands,
  currency,
  fetchPhotosForDiecast,
  onSave,
  onOpenScannerForBarcode,
  onClose,
}) => {
  const cfg = SUPPORTED_CURRENCIES[currency];
  const convertFromInr = (inr: number) => {
    const factor = Math.pow(10, cfg.decimals);
    return String(Math.round(inr * cfg.perInr * factor) / factor);
  };

  const [brand, setBrand] = useState(
    initialItem?.brand || initialBrandHint || allBrands[0] || 'Hot Wheels'
  );
  const [customBrandInput, setCustomBrandInput] = useState('');
  const [useCustomBrand, setUseCustomBrand] = useState(false);

  const [make, setMake] = useState(initialItem?.make || '');
  const [model, setModel] = useState(initialItem?.model || '');
  const [year, setYear] = useState<number>(initialItem?.year || new Date().getFullYear());
  const [scale, setScale] = useState(initialItem?.scale || '1:64');
  const [barcode, setBarcode] = useState(initialItem?.barcode || initialBarcode || '');
  const [condition, setCondition] = useState<DiecastCondition>(
    initialItem?.condition || 'Carded'
  );
  const [editionTier, setEditionTier] = useState<EditionTier>(
    initialItem?.editionTier || 'Standard'
  );
  const [serialNumber, setSerialNumber] = useState(initialItem?.serialNumber || '');
  const [colorName, setColorName] = useState(initialItem?.colorName || '');
  const [colorHex, setColorHex] = useState(initialItem?.colorHex || '');
  const [bodyStyle, setBodyStyle] = useState<BodyStyle>(
    initialItem?.bodyStyle || inferBodyStyle(initialItem?.make || '', initialItem?.model || '')
  );
  const [bodyStyleTouched, setBodyStyleTouched] = useState(Boolean(initialItem?.bodyStyle));
  const [storageLocation, setStorageLocation] = useState(initialItem?.storageLocation || '');
  const [isWishlist, setIsWishlist] = useState(Boolean(initialItem?.isWishlist));

  const [purchasePriceInput, setPurchasePriceInput] = useState<string>(
    initialItem ? convertFromInr(initialItem.purchasePriceInr) : ''
  );
  const [marketValueInput, setMarketValueInput] = useState<string>(
    initialItem ? convertFromInr(initialItem.marketValueInr) : ''
  );
  const [purchaseDate, setPurchaseDate] = useState(
    initialItem?.purchaseDate || (initialItem?.isWishlist ? '' : getTodayIsoDate())
  );
  const [notes, setNotes] = useState(initialItem?.notes || '');

  const [photos, setPhotos] = useState<GalleryPhotoInput[]>([]);
  const [removedPhotoIds, setRemovedPhotoIds] = useState<string[]>([]);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (initialBarcode && !initialItem) {
      setBarcode(initialBarcode);
    }
  }, [initialBarcode, initialItem]);

  // Auto-infer body silhouette as the user types make/model on a new entry
  useEffect(() => {
    if (!bodyStyleTouched && (make || model)) {
      setBodyStyle(inferBodyStyle(make, model));
    }
  }, [bodyStyleTouched, make, model]);

  useEffect(() => {
    let active = true;
    if (!initialItem) return;
    setLoadingPhotos(true);
    fetchPhotosForDiecast(initialItem.id)
      .then((loaded) => {
        if (!active) return;
        if (loaded.length > 0) {
          setPhotos(
            loaded.map((p) => ({
              id: p.id,
              dataUrl: p.dataUrl,
              caption: p.caption,
              isPrimary: p.isPrimary,
            }))
          );
        } else if (initialItem.thumbnailUrl) {
          setPhotos([
            {
              dataUrl: initialItem.thumbnailUrl,
              caption: `${initialItem.make} ${initialItem.model}`,
              isPrimary: true,
            },
          ]);
        }
      })
      .finally(() => {
        if (active) setLoadingPhotos(false);
      });
    return () => {
      active = false;
    };
  }, [fetchPhotosForDiecast, initialItem]);

  const handleAddPhotoBlob = async (blob: Blob) => {
    if (photos.length >= BLUEPRINT_LIMITS.MAX_PHOTOS_PER_ITEM) {
      setFormError(`Maximum ${BLUEPRINT_LIMITS.MAX_PHOTOS_PER_ITEM} photos per diecast.`);
      return;
    }
    const compressed = await compressImageAsset(
      blob,
      1024,
      BLUEPRINT_LIMITS.MAX_PHOTO_BYTES,
      0.8
    );
    setPhotos((prev) => [
      ...prev,
      {
        dataUrl: compressed,
        caption: `${make || 'Diecast'} ${model || ''}`.trim(),
        isPrimary: prev.length === 0,
      },
    ]);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      await handleAddPhotoBlob(file);
    }
    e.target.value = '';
  };

  const handleRemovePhoto = (idx: number) => {
    setPhotos((prev) => {
      const target = prev[idx];
      if (target?.id) {
        setRemovedPhotoIds((r) => [...r, target.id!]);
      }
      const next = prev.filter((_, i) => i !== idx);
      if (next.length > 0 && !next.some((p) => p.isPrimary)) {
        next[0] = { ...next[0], isPrimary: true };
      }
      return next;
    });
  };

  const handleSetPrimary = (idx: number) => {
    setPhotos((prev) =>
      prev.map((p, i) => ({
        ...p,
        isPrimary: i === idx,
      }))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const finalBrand = useCustomBrand ? customBrandInput.trim() : brand;
    if (!finalBrand || !make.trim() || !model.trim()) {
      setFormError('Brand, Make, and Model are required.');
      return;
    }

    const purchaseDisplay = isWishlist ? Number(purchasePriceInput) || 0 : Number(purchasePriceInput) || 0;
    const marketDisplay = Number(marketValueInput) || purchaseDisplay;
    const purchasePriceInr = Math.round((purchaseDisplay / cfg.perInr) * 100) / 100;
    const marketValueInr = Math.round((marketDisplay / cfg.perInr) * 100) / 100;

    setSaving(true);
    try {
      await onSave(
        {
          brand: finalBrand,
          make: make.trim(),
          model: model.trim(),
          year: Number(year) || new Date().getFullYear(),
          scale: scale.trim() || '1:64',
          barcode: barcode.trim(),
          condition,
          purchasePriceInr,
          marketValueInr,
          purchaseDate: isWishlist ? purchaseDate : purchaseDate || getTodayIsoDate(),
          notes: notes.trim(),
          colorName: colorName.trim(),
          colorHex: colorHex.trim(),
          editionTier,
          serialNumber: serialNumber.trim(),
          bodyStyle,
          storageLocation: storageLocation.trim(),
          isWishlist,
        },
        initialItem?.id,
        photos,
        removedPhotoIds
      );
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save diecast.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm">
        <div className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-t-2xl sm:rounded-xl border border-hairline bg-surface shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-hairline">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-[#F3F4F6]">
                {initialItem ? 'Edit Diecast Entry' : 'Add Diecast to Garage'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
                Valuations entered in {cfg.label}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-lg p-2 text-slate-500 hover:bg-elevated"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
            {formError && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-600 dark:text-red-400">
                {formError}
              </div>
            )}

            {/* Owned vs Wishlist Toggle */}
            <div className="flex items-center justify-between gap-3 rounded-lg border border-hairline bg-canvas px-4 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Target className="h-4 w-4 text-accent shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-[#F3F4F6]">
                    Wishlist / Hunt List Target
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-[#9CA3AF]">
                    Track wanted castings separately without counting them in owned portfolio value.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isWishlist}
                onClick={() => setIsWishlist((v) => !v)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  isWishlist ? 'bg-accent' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                    isWishlist ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Photo Gallery & Camera Section */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-[#F3F4F6]">
                  Photo Gallery ({photos.length}/{BLUEPRINT_LIMITS.MAX_PHOTOS_PER_ITEM})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCamera(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold transition-colors"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    Take Photo
                  </button>
                  <label className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-elevated px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-[#F3F4F6] cursor-pointer hover:border-accent">
                    <ImagePlus className="h-3.5 w-3.5 text-accent" />
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      multiple
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {loadingPhotos ? (
                <div className="h-24 rounded-lg bg-canvas animate-pulse" />
              ) : photos.length === 0 ? (
                <div className="rounded-lg border border-dashed border-hairline bg-canvas p-4 text-center text-xs text-slate-500 dark:text-[#9CA3AF]">
                  Snap an actual photo of your diecast or leave blank to display its {bodyStyle} blueprint silhouette.
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                  {photos.map((photo, idx) => (
                    <div
                      key={photo.id || idx}
                      className={`relative aspect-[4/3] rounded-lg overflow-hidden border ${
                        photo.isPrimary ? 'border-accent ring-1 ring-accent' : 'border-hairline'
                      }`}
                    >
                      <DiecastThumbnail
                        src={photo.dataUrl}
                        alt={photo.caption || `Diecast photo ${idx + 1}`}
                        brand={brand}
                        scale={scale}
                        bodyStyle={bodyStyle}
                        make={make}
                        model={model}
                        colorHex={colorHex}
                        className="w-full h-full"
                      />
                      <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleSetPrimary(idx)}
                          title="Set as cover photo"
                          className={`rounded p-1 backdrop-blur-md ${
                            photo.isPrimary
                              ? 'bg-accent'
                              : 'bg-black/60 text-white hover:bg-black/80'
                          }`}
                        >
                          <Star className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(idx)}
                          title="Remove photo"
                          className="rounded bg-black/60 p-1 text-red-400 hover:bg-black/85 backdrop-blur-md"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Brand & Scale */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                    Brand
                  </label>
                  <button
                    type="button"
                    onClick={() => setUseCustomBrand((v) => !v)}
                    className="text-[11px] font-medium text-accent hover:underline"
                  >
                    {useCustomBrand ? 'Choose Existing' : '+ Custom Brand'}
                  </button>
                </div>
                {useCustomBrand ? (
                  <input
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.MAX_BRAND_LEN}
                    value={customBrandInput}
                    onChange={(e) => setCustomBrandInput(e.target.value)}
                    placeholder="e.g. Tarmac Works, Inno64"
                    className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent"
                  />
                ) : (
                  <select
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent"
                  >
                    {allBrands.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                  Scale
                </label>
                <select
                  value={scale}
                  onChange={(e) => setScale(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm font-mono-tabular text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent"
                >
                  {DEFAULT_SCALES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Make, Model, Year */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-4">
                <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                  Make
                </label>
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.MAX_MAKE_LEN}
                  value={make}
                  onChange={(e) => setMake(e.target.value)}
                  placeholder="e.g. Nissan, Porsche"
                  className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent"
                />
              </div>

              <div className="sm:col-span-5">
                <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                  Model
                </label>
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.MAX_MODEL_LEN}
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="e.g. Skyline GT-R R34"
                  className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                  Year
                </label>
                <input
                  type="number"
                  required
                  min={BLUEPRINT_LIMITS.MIN_YEAR}
                  max={BLUEPRINT_LIMITS.MAX_YEAR}
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm font-mono-tabular text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent"
                />
              </div>
            </div>

            {/* Edition Tier, Serial Number & Body Silhouette */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                  Edition / Tier
                </label>
                <select
                  value={editionTier}
                  onChange={(e) => setEditionTier(e.target.value as EditionTier)}
                  className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent"
                >
                  {EDITION_TIERS.map((tier) => (
                    <option key={tier} value={tier}>
                      {tier}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                  Serial / Casting #
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.MAX_SERIAL_LEN}
                  value={serialNumber}
                  onChange={(e) => setSerialNumber(e.target.value)}
                  placeholder="e.g. #042/500 or 0/5"
                  className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm font-mono-tabular text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                  Body Silhouette
                </label>
                <select
                  value={bodyStyle}
                  onChange={(e) => {
                    setBodyStyleTouched(true);
                    setBodyStyle(e.target.value as BodyStyle);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent"
                >
                  {BODY_STYLES.map((bs) => (
                    <option key={bs} value={bs}>
                      {bs}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Paint Color Swatch & Name */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                  Paint Finish &amp; Color Swatch
                </label>
                {colorHex && (
                  <button
                    type="button"
                    onClick={() => {
                      setColorHex('');
                      setColorName('');
                    }}
                    className="text-[11px] text-slate-500 hover:text-accent"
                  >
                    Clear Color
                  </button>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {PAINT_PRESETS.map((preset) => {
                  const active = colorHex.toUpperCase() === preset.hex.toUpperCase();
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      title={preset.name}
                      aria-label={`Select ${preset.name}`}
                      onClick={() => {
                        setColorHex(preset.hex);
                        setColorName(preset.name);
                      }}
                      className={`h-7 w-7 rounded-full border transition-transform ${
                        active
                          ? 'ring-2 ring-offset-2 ring-accent scale-110 border-white dark:border-slate-900'
                          : 'border-black/20 dark:border-white/25 hover:scale-105'
                      }`}
                      style={{ backgroundColor: preset.hex }}
                    />
                  );
                })}
                <label
                  title="Pick custom paint hex"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-canvas px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-[#9CA3AF] cursor-pointer hover:border-accent"
                >
                  <input
                    type="color"
                    value={colorHex || '#F59E0B'}
                    onChange={(e) => setColorHex(e.target.value.toUpperCase())}
                    className="h-4 w-4 rounded border-0 bg-transparent p-0 cursor-pointer"
                  />
                  Custom
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.MAX_COLOR_NAME_LEN}
                  value={colorName}
                  onChange={(e) => setColorName(e.target.value)}
                  placeholder="Paint name (e.g. Bayside Blue)"
                  className="w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent"
                />
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.MAX_STORAGE_LEN}
                  value={storageLocation}
                  onChange={(e) => setStorageLocation(e.target.value)}
                  placeholder="Storage location (e.g. Case A · Shelf 2)"
                  className="w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent"
                />
              </div>
            </div>

            {/* Pricing & Condition */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                  {isWishlist ? `Target Buy (${cfg.symbol})` : `Purchase Price (${cfg.symbol} ${cfg.code})`}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={purchasePriceInput}
                  onChange={(e) => setPurchasePriceInput(e.target.value)}
                  placeholder="0"
                  className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm font-mono-tabular text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                  Market Value ({cfg.symbol} {cfg.code})
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={marketValueInput}
                  onChange={(e) => setMarketValueInput(e.target.value)}
                  placeholder="0"
                  className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm font-mono-tabular text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                  Condition
                </label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as DiecastCondition)}
                  className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent"
                >
                  {CONDITIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Barcode & Purchase Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                  UPC / EAN Barcode
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.MAX_BARCODE_LEN}
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    placeholder="Scan or enter barcode"
                    className="flex-1 rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm font-mono-tabular text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent"
                  />
                  <button
                    type="button"
                    onClick={onOpenScannerForBarcode}
                    title="Scan with camera"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-elevated px-3 py-2 text-xs font-medium text-slate-700 dark:text-[#F3F4F6] hover:border-accent"
                  >
                    <ScanBarcode className="h-4 w-4 text-accent" />
                    Scan
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                  {isWishlist ? 'Added / Target Date' : 'Purchase Date'}
                </label>
                <input
                  type="date"
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm font-mono-tabular text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent"
                />
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-[#9CA3AF]">
                Collector Notes
              </label>
              <textarea
                rows={3}
                maxLength={BLUEPRINT_LIMITS.MAX_NOTES_LEN}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Livery details, wheel swaps, case number, protector status…"
                className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3 border-t border-hairline">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-hairline px-4 py-2 text-sm font-medium text-slate-700 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2 text-sm font-semibold disabled:opacity-50 transition-colors"
              >
                <Check className="h-4 w-4" />
                {saving
                  ? 'Saving…'
                  : initialItem
                  ? 'Save Changes'
                  : isWishlist
                  ? 'Add to Wishlist'
                  : 'Add to Garage'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {showCamera && (
        <CameraCaptureOverlay
          onCapture={async (blob) => {
            await handleAddPhotoBlob(blob);
            setShowCamera(false);
          }}
          onClose={() => setShowCamera(false)}
        />
      )}
    </>
  );
};
