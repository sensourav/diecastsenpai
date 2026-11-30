import { useCallback, useEffect, useState } from 'react';

const SHOWROOM_KEY = 'diecastsenpai_showroom_v1';

export function useShowroomMode() {
  const [showroomMode, setShowroomMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(SHOWROOM_KEY) === 'true';
  });

  useEffect(() => {
    window.localStorage.setItem(SHOWROOM_KEY, showroomMode ? 'true' : 'false');
  }, [showroomMode]);

  const toggleShowroomMode = useCallback(() => {
    setShowroomMode((prev) => !prev);
  }, []);

  return { showroomMode, setShowroomMode, toggleShowroomMode };
}
