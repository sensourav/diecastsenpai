import React, { useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-2 rounded-lg border border-hairline bg-elevated px-3 py-2 text-xs font-medium text-slate-800 dark:text-[#F3F4F6] hover:border-accent transition-colors whitespace-nowrap shrink-0 min-h-[36px]"
      >
        <Download className="h-3.5 w-3.5 text-accent" />
        <span>{compact ? 'Install' : 'Install App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-hairline bg-elevated px-3 py-2 text-xs font-medium text-slate-800 dark:text-[#F3F4F6] hover:border-accent transition-colors whitespace-nowrap shrink-0 min-h-[36px]"
        >
          <Download className="h-3.5 w-3.5 text-accent" />
          <span>{compact ? 'Install iOS' : 'Add to iPhone'}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-t-2xl sm:rounded-xl border border-hairline bg-surface p-6 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900 dark:text-[#F3F4F6]">
                  Install DiecastSenpai on iPhone
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install guide"
                  className="rounded-lg p-2 text-slate-500 hover:bg-elevated"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-3 text-sm text-slate-600 dark:text-[#9CA3AF]">
                <li className="flex items-start gap-2.5">
                  <Share className="h-4 w-4 mt-0.5 text-accent shrink-0" />
                  <span>
                    Tap the <strong className="text-slate-900 dark:text-[#F3F4F6]">Share</strong> button in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <PlusSquare className="h-4 w-4 mt-0.5 text-accent shrink-0" />
                  <span>
                    Scroll down and select <strong className="text-slate-900 dark:text-[#F3F4F6]">Add to Home Screen</strong> for full offline access.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full rounded-lg bg-accent py-2.5 text-sm font-semibold transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
