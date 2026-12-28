/**
 * Lightweight Haptic Feedback utility with per-device preference persistence.
 * Safe no-op on browsers/devices without navigator.vibrate.
 */

const HAPTICS_PREF_KEY = 'handstand_haptics_enabled';

export function getHapticsEnabled() {
  if (typeof window === 'undefined' || !window.localStorage) return true;
  try {
    return window.localStorage.getItem(HAPTICS_PREF_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function setHapticsEnabled(enabled) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(HAPTICS_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage quota errors
  }
}

export function vibrate(pattern) {
  if (!getHapticsEnabled()) return;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore unsupported vibration errors
  }
}

/** Gentle 15ms tap feedback for set checkboxes & toggles */
export function triggerSetHaptic() {
  vibrate(15);
}

/** Celebratory triple-pulse feedback for timer finish, day unlock & badge unlock */
export function triggerCelebrateHaptic() {
  vibrate([25, 40, 25]);
}
