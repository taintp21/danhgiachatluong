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

    // Every protected API request is already authenticated by the server.
    // Revalidate only when the app returns to the foreground after being idle;
    // a fixed polling interval would generate needless LAN traffic.
    let lastCheckAt = 0;
    let checkInFlight: Promise<void> | null = null;

    const checkWhenActive = () => {
      if (document.visibilityState === 'hidden') return;

      // Focus and visibilitychange can fire together for one foreground event.
      if (Date.now() - lastCheckAt < 15_000 || checkInFlight) return;

      lastCheckAt = Date.now();
      checkInFlight = apiCheckSession()
        .catch(() => {
          // Network outages should not log the user out. A 401 response
          // dispatches td:session-invalid from apiFetch and is handled above.
        })
        .finally(() => {
          checkInFlight = null;
        });
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') checkWhenActive();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', checkWhenActive);

    return () => {
      window.removeEventListener('td:session-invalid', onSessionInvalid);
      window.removeEventListener('td:version-conflict', onVersionConflict);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', checkWhenActive);
    };
  }, [enabled, onSessionInvalid, onVersionConflict]);
}
