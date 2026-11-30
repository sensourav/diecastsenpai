import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineBanner: React.FC<{ hasPendingWrites?: boolean }> = ({ hasPendingWrites }) => {
  const isOnline = useOnlineStatus();

  if (isOnline && !hasPendingWrites) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-4 left-4 z-40 flex items-center gap-2 rounded-lg border border-accent bg-accent px-3 py-2 text-xs font-semibold shadow-lg backdrop-blur-sm"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>
        {!isOnline
          ? 'Offline Mode — Cached garage active, edits will sync automatically.'
          : 'Syncing pending offline changes to cloud…'}
      </span>
    </div>
  );
};
