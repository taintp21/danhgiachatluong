import { useEffect } from 'react';
import { apiCheckSession } from '../utils/apiClient';

export function useSessionMonitor(
  enabled: boolean,
  onSessionInvalid: (event: Event) => void,
  onVersionConflict: (event: Event) => void,
) {
  useEffect(() => {
    if (!enabled) return;

    window.addEventListener('td:session-invalid', onSessionInvalid);
    window.addEventListener('td:version-conflict', onVersionConflict);

    const timer = window.setInterval(() => {
      apiCheckSession().catch(() => {});
    }, 8000);

    return () => {
      window.removeEventListener('td:session-invalid', onSessionInvalid);
      window.removeEventListener('td:version-conflict', onVersionConflict);
      window.clearInterval(timer);
    };
  }, [enabled, onSessionInvalid, onVersionConflict]);
}
