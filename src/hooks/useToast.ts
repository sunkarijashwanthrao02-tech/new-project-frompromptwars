import { useCallback, useEffect, useRef, useState } from 'react';
import { TOAST_DURATION_MS } from '../config/params';

export const useToast = (): { toast: string; showToast: (message: string) => void } => {
  const [toast, setToast] = useState('');
  const timer = useRef<number | undefined>(undefined);
  const showToast = useCallback((message: string): void => {
    setToast(message);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(''), TOAST_DURATION_MS);
  }, []);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  return { toast, showToast };
};

export const useUndo = (): { canUndo: boolean; armUndo: () => void; clearUndo: () => void } => {
  const [canUndo, setCanUndo] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const armUndo = useCallback((): void => { setCanUndo(true); if (timer.current) window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setCanUndo(false), 10000); }, []);
  const clearUndo = useCallback((): void => { setCanUndo(false); if (timer.current) window.clearTimeout(timer.current); }, []);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  return { canUndo, armUndo, clearUndo };
};
