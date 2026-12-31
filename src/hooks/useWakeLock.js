import { useEffect, useRef } from 'react';

/**
 * Lightweight, crash-safe Screen Wake Lock hook.
 * Acquires navigator.wakeLock.request('screen') while `active` is true,
 * automatically re-acquires on visibilitychange when returning to the tab,
 * and releases cleanly on deactivation or unmount.
 */
export function useWakeLock(active = false) {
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
          // Ignore browser release rejections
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
        // Silently ignore if low-power mode or browser policy denies wake lock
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

export default useWakeLock;
