import { useCallback, useEffect, useRef, useState } from 'react';

export function useCrudLoading() {
  const [isCrudLoading, setIsCrudLoading] = useState(false);
  const [crudLoadingLabel, setCrudLoadingLabel] = useState('Đang lưu dữ liệu...');
  const crudLoadingTimerRef = useRef<number | null>(null);

  const triggerCrudLoading = useCallback((label = 'Đang lưu dữ liệu...') => {
    setCrudLoadingLabel(label);
    setIsCrudLoading(true);

    if (crudLoadingTimerRef.current !== null) {
      window.clearTimeout(crudLoadingTimerRef.current);
    }

    crudLoadingTimerRef.current = window.setTimeout(() => {
      setIsCrudLoading(false);
      crudLoadingTimerRef.current = null;
    }, 360);
  }, []);

  useEffect(
    () => () => {
      if (crudLoadingTimerRef.current !== null) {
        window.clearTimeout(crudLoadingTimerRef.current);
      }
    },
    []
  );

  return { isCrudLoading, crudLoadingLabel, triggerCrudLoading };
}
