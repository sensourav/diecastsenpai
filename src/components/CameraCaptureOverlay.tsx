import React, { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, X, ImagePlus } from 'lucide-react';

interface CameraCaptureOverlayProps {
  onCapture: (blob: Blob) => Promise<void> | void;
  onClose: () => void;
}

export const CameraCaptureOverlay: React.FC<CameraCaptureOverlayProps> = ({
  onCapture,
  onClose,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [error, setError] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const stopStream = () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };

    const startCamera = async () => {
      stopStream();
      setError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Live camera preview is unavailable in this browser. Use Upload / Device Camera below.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1600 },
            height: { ideal: 1200 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? `Camera permission or hardware error: ${err.message}`
              : 'Unable to open camera.'
          );
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [facingMode]);

  const handleSnap = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    setCapturing(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.9)
      );
      if (blob) {
        await onCapture(blob);
      }
    } finally {
      setCapturing(false);
    }
  };

  const handleFileFallback = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await onCapture(file);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0B0D10] text-white">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#262B36]">
        <h3 className="text-sm font-semibold">Take Diecast Photo</h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#262B36] bg-[#14171D] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-accent"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Flip
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close camera"
            className="rounded-lg p-2 text-slate-300 hover:bg-[#1B1F27]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="relative flex-1 flex items-center justify-center overflow-hidden bg-black">
        {error ? (
          <div className="max-w-sm p-6 text-center space-y-4">
            <p className="text-sm text-slate-300">{error}</p>
            <label className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold cursor-pointer">
              <ImagePlus className="h-4 w-4" />
              Use Native Camera / Library
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileFallback}
                className="hidden"
              />
            </label>
          </div>
        ) : (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="max-h-full max-w-full object-contain"
          />
        )}
      </div>

      <div className="px-6 py-5 border-t border-[#262B36] bg-[#14171D] flex items-center justify-between gap-4 pb-safe">
        <label className="inline-flex items-center gap-2 rounded-lg border border-[#262B36] bg-[#1B1F27] px-3.5 py-2.5 text-xs font-medium text-slate-200 cursor-pointer hover:border-accent">
          <ImagePlus className="h-4 w-4 text-accent" />
          Library
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileFallback}
            className="hidden"
          />
        </label>

        <button
          type="button"
          disabled={!!error || capturing}
          onClick={handleSnap}
          className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold disabled:opacity-40 transition-colors"
        >
          <Camera className="h-4 w-4" />
          {capturing ? 'Saving…' : 'Capture Photo'}
        </button>

        <button
          type="button"
          onClick={onClose}
          className="rounded-lg px-3.5 py-2.5 text-xs font-medium text-slate-400 hover:text-white"
        >
          Done
        </button>
      </div>
    </div>
  );
};
