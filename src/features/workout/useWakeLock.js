import { useEffect, useRef } from 'react';

/**
 * Acquires Screen Wake Lock while `active` is true, re-acquiring when tab becomes
 * visible again and releasing cleanly on pause, completion, or unmount.
 */
export function useWakeLock(active) {
  const sentinelRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const releaseLock = async () => {
      const sentinel = sentinelRef.current;
      sentinelRef.current = null;
      if (sentinel && typeof sentinel.release === 'function') {
        try {
          await sentinel.release();
        } catch {
          // Fail silently
        }
      }
    };

    const requestLock = async () => {
      if (
        cancelled ||
        typeof navigator === 'undefined' ||
        !navigator.wakeLock ||
        typeof navigator.wakeLock.request !== 'function'
      ) {
        return;
      }

      if (sentinelRef.current && !sentinelRef.current.released) {
        return;
      }

      try {
        const sentinel = await navigator.wakeLock.request('screen');
        if (cancelled) {
          await sentinel.release().catch(() => {});
          return;
        }
        sentinelRef.current = sentinel;
        sentinel.addEventListener?.('release', () => {
          if (sentinelRef.current === sentinel) {
            sentinelRef.current = null;
          }
        });
      } catch {
        // Fail silently if battery saver / browser denies wake lock
      }
    };

    if (!active) {
      releaseLock();
      return undefined;
    }

    requestLock();

    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        requestLock();
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    return () => {
      cancelled = true;
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
      releaseLock();
    };
  }, [active]);
}
