import React, { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader, type IScannerControls } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';
import { Camera, CheckCircle2, Plus, RefreshCw, Search, Target, X } from 'lucide-react';
import type { CurrencyCode, DiecastItem } from '../types/diecast';
import { formatCurrencyFromInr, inferBrandFromBarcode } from '../lib/utils';
import { DiecastThumbnail } from './DiecastThumbnail';

interface BarcodeScannerViewProps {
  diecasts: DiecastItem[];
  currency: CurrencyCode;
  onSelectExisting: (item: DiecastItem) => void;
  onAddNewWithBarcode: (barcode: string, brandHint: string | null) => void;
  onAcquireWishlist?: (id: string) => Promise<void>;
  asModal?: boolean;
  onClose?: () => void;
}

export const BarcodeScannerView: React.FC<BarcodeScannerViewProps> = ({
  diecasts,
  currency,
  onSelectExisting,
  onAddNewWithBarcode,
  onAcquireWishlist,
  asModal = false,
  onClose,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);

  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [cameraActive, setCameraActive] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [scannedCode, setScannedCode] = useState<string>('');
  const [manualCode, setManualCode] = useState<string>('');
  const [acquiring, setAcquiring] = useState(false);

  const matchedItem = scannedCode
    ? diecasts.find((d) => d.barcode && d.barcode.trim() === scannedCode.trim())
    : undefined;
  const inferredBrand = scannedCode ? inferBrandFromBarcode(scannedCode) : null;

  useEffect(() => {
    let cancelled = false;

    const initScanner = async () => {
      if (!cameraActive) return;
      setCameraError(null);

      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera access is unavailable in this browser. Enter a barcode below.');
        return;
      }

      try {
        const available = await BrowserMultiFormatReader.listVideoInputDevices();
        if (cancelled) return;
        setDevices(available);

        let targetId = selectedDeviceId;
        if (!targetId && available.length > 0) {
          const backCam = available.find((d) =>
            /back|rear|environment/i.test(d.label)
          );
          targetId = (backCam || available[0]).deviceId;
        }

        const hints = new Map();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [
          BarcodeFormat.EAN_13,
          BarcodeFormat.UPC_A,
          BarcodeFormat.UPC_E,
          BarcodeFormat.CODE_128,
          BarcodeFormat.EAN_8,
          BarcodeFormat.CODE_39,
        ]);

        const reader = new BrowserMultiFormatReader(hints);
        if (!videoRef.current) return;

        const controls = await reader.decodeFromVideoDevice(
          targetId || undefined,
          videoRef.current,
          (result) => {
            if (result) {
              const text = result.getText().trim();
              if (text) {
                setScannedCode(text);
                setManualCode(text);
              }
            }
          }
        );

        if (cancelled) {
          controls.stop();
          return;
        }
        controlsRef.current = controls;
      } catch (err) {
        if (!cancelled) {
          setCameraError(
            err instanceof Error
              ? `Could not start barcode camera: ${err.message}`
              : 'Camera permission denied or unavailable.'
          );
        }
      }
    };

    void initScanner();

    return () => {
      cancelled = true;
      controlsRef.current?.stop();
      controlsRef.current = null;
    };
  }, [cameraActive, selectedDeviceId]);

  const handleManualLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = manualCode.trim();
    if (!clean) return;
    setScannedCode(clean);
  };

  const switchNextCamera = () => {
    if (devices.length < 2) return;
    const currentIdx = devices.findIndex((d) => d.deviceId === selectedDeviceId);
    const nextIdx = (currentIdx + 1) % devices.length;
    setSelectedDeviceId(devices[nextIdx].deviceId);
  };

  const content = (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F3F4F6]">
            Barcode Inventory Scanner
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
            Point your iPhone or MacBook camera at a diecast blister or box barcode (UPC / EAN / Code 128).
          </p>
        </div>
        {asModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close scanner"
            className="rounded-lg p-2 text-slate-500 hover:bg-elevated"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="rounded-xl border border-hairline bg-canvas overflow-hidden">
        <div className="relative aspect-[16/10] sm:aspect-[16/9] max-h-[360px] w-full flex items-center justify-center bg-black">
          {cameraError ? (
            <div className="p-6 text-center max-w-sm space-y-3">
              <Camera className="h-8 w-8 text-accent mx-auto" />
              <p className="text-xs text-slate-300 leading-relaxed">{cameraError}</p>
              <button
                type="button"
                onClick={() => {
                  setCameraActive(false);
                  setTimeout(() => setCameraActive(true), 50);
                }}
                className="rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold"
              >
                Retry Camera
              </button>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div
                  className="w-64 sm:w-72 h-28 rounded-xl border-2 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] flex items-center justify-center"
                  style={{ borderColor: 'var(--accent)' }}
                >
                  <div className="w-full h-0.5 opacity-75" style={{ backgroundColor: 'var(--accent)' }} />
                </div>
              </div>
            </>
          )}

          {devices.length > 1 && !cameraError && (
            <button
              type="button"
              onClick={switchNextCamera}
              className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-black/65 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md hover:bg-black/80"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Switch Camera
            </button>
          )}
        </div>

        <form
          onSubmit={handleManualLookup}
          className="p-4 bg-surface border-t border-hairline flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="Or type / paste UPC or EAN digits manually…"
              className="w-full rounded-lg border border-hairline bg-canvas pl-9 pr-3 py-2 text-sm font-mono-tabular text-slate-900 dark:text-[#F3F4F6] focus:outline-none focus:ring-2 ring-accent"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-accent px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            Check Barcode
          </button>
        </form>
      </div>

      {scannedCode && (
        <div className="rounded-xl border border-accent bg-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-accent" />
              <div>
                <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">Detected Barcode</p>
                <p className="text-base font-bold font-mono-tabular text-slate-900 dark:text-[#F3F4F6]">
                  {scannedCode}
                  {inferredBrand && (
                    <span className="ml-2 text-xs font-sans font-medium text-accent">
                      · Matched Prefix: {inferredBrand}
                    </span>
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setScannedCode('')}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white"
            >
              Clear
            </button>
          </div>

          {matchedItem ? (
            <div className="rounded-lg border border-hairline bg-canvas p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="h-14 w-20 rounded-lg overflow-hidden border border-hairline shrink-0">
                  <DiecastThumbnail
                    src={matchedItem.thumbnailUrl}
                    alt={`${matchedItem.make} ${matchedItem.model}`}
                    brand={matchedItem.brand}
                    scale={matchedItem.scale}
                    bodyStyle={matchedItem.bodyStyle}
                    make={matchedItem.make}
                    model={matchedItem.model}
                    compact
                  />
                </div>
                <div>
                  {matchedItem.isWishlist ? (
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                      <Target className="h-3.5 w-3.5" />
                      Found on Your Wishlist!
                    </p>
                  ) : (
                    <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      Already in Your Garage
                    </p>
                  )}
                  <p className="text-sm font-semibold text-slate-900 dark:text-[#F3F4F6]">
                    {matchedItem.make} {matchedItem.model}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
                    {matchedItem.brand} · {matchedItem.scale} · Market{' '}
                    {formatCurrencyFromInr(matchedItem.marketValueInr, currency)}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {matchedItem.isWishlist && onAcquireWishlist && (
                  <button
                    type="button"
                    disabled={acquiring}
                    onClick={async () => {
                      setAcquiring(true);
                      try {
                        await onAcquireWishlist(matchedItem.id);
                      } finally {
                        setAcquiring(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {acquiring ? 'Acquiring…' : 'Mark as Acquired'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSelectExisting(matchedItem)}
                  className="rounded-lg border border-hairline px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-[#F3F4F6] hover:border-accent"
                >
                  Open Model
                </button>
                <button
                  type="button"
                  onClick={() => onAddNewWithBarcode(scannedCode, inferredBrand)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Duplicate
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <p className="text-xs text-slate-600 dark:text-[#9CA3AF]">
                No existing entry uses this barcode yet. Create a new casting with this code pre-filled.
              </p>
              <button
                type="button"
                onClick={() => onAddNewWithBarcode(scannedCode, inferredBrand)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-4 py-2.5 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                Add Diecast with Barcode
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (asModal) {
    return (
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm">
        <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-xl border border-hairline bg-surface p-5 shadow-2xl">
          {content}
        </div>
      </div>
    );
  }

  return <div className="pb-20 md:pb-6">{content}</div>;
};
