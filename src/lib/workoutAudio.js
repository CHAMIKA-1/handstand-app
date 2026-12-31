/**
 * Zero-dependency Web Audio API Pro Gym Synthesizer + Guarded Haptics.
 * Uses crisp low-latency sine/triangle tones so countdowns & completions
 * feel clean, pleasant, and native on mobile devices.
 */

let sharedCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    try {
      sharedCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playTone(ctx, { freq, type = 'sine', startOffset = 0, duration = 0.14, gainPeak = 0.14 }) {
  try {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore restricted autoplay errors
  }
}

/**
 * Plays a crisp soft beep on 3, 2, 1 (`isFinalGo = false`),
 * or an uplifting dual-tone higher chime on GO! / timer finish (`isFinalGo = true`).
 */
export function playCountdownBeep(isFinalGo = false) {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (isFinalGo) {
    playTone(ctx, { freq: 880, type: 'triangle', startOffset: 0, duration: 0.14, gainPeak: 0.16 });
    playTone(ctx, { freq: 1174.66, type: 'sine', startOffset: 0.08, duration: 0.24, gainPeak: 0.18 });
  } else {
    playTone(ctx, { freq: 660, type: 'sine', startOffset: 0, duration: 0.11, gainPeak: 0.13 });
  }
}

/**
 * Warm, uplifting 3-note arpeggio for set/workout completion.
 */
export function playCompleteChime() {
  const ctx = getAudioContext();
  if (!ctx) return;

  playTone(ctx, { freq: 523.25, type: 'triangle', startOffset: 0, duration: 0.16, gainPeak: 0.14 });
  playTone(ctx, { freq: 659.25, type: 'triangle', startOffset: 0.1, duration: 0.18, gainPeak: 0.15 });
  playTone(ctx, { freq: 783.99, type: 'sine', startOffset: 0.2, duration: 0.34, gainPeak: 0.17 });
}

/**
 * Guarded subtle haptic feedback (`navigator.vibrate`) for Android / supported browsers.
 */
export function triggerHaptic(pattern = 18) {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Fail silently on unsupported platforms
  }
}
