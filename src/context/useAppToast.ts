import { useCallback, useEffect, useRef, useState } from 'react';
import type { ToastAction, ToastState } from './appDataTypes';

export function useAppToast() {
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const scheduleToastDismiss = useCallback((id: number) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
      toastTimerRef.current = null;
    }, 5000);
  }, []);

  const showToast = useCallback(
    (message: string, tone: 'info' | 'success' | 'error' = 'success', action?: ToastAction) => {
      const id = Date.now();
      setToast({ message, tone, id, action });
      scheduleToastDismiss(id);
    },
    [scheduleToastDismiss]
  );

  const pauseToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  const resumeToast = useCallback(() => {
    if (toast) scheduleToastDismiss(toast.id);
  }, [toast, scheduleToastDismiss]);

  useEffect(
    () => () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    },
    []
  );

  return { toast, showToast, pauseToast, resumeToast, dismissToast };
}
