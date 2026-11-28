/**
 * Offline Web Audio API Synthesizer for Workout Countdown & Transition Cues.
 * Generates zero-dependency audio cues without external audio files.
 */

const SOUND_PREF_KEY = 'handstand_sound_enabled';
let sharedAudioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      sharedAudioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  return sharedAudioCtx;
}

export function getSoundEnabled() {
  if (typeof window === 'undefined' || !window.localStorage) return true;
  try {
    return window.localStorage.getItem(SOUND_PREF_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(SOUND_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage quota errors
  }
}

export function unlockAudio() {
  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (typeof ctx.createBuffer === 'function' && typeof ctx.createBufferSource === 'function') {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    }
  } catch {
    // Fail silently on audio restrictions
  }
  return true;
}

function scheduleTone(ctx, freq, durationSec, type, peakGain, delaySec) {
  try {
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // Fail silently on audio restrictions
  }
}

function playTone(freq, durationSec = 0.1, type = 'sine', peakGain = 0.22, delaySec = 0) {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    ctx
      .resume()
      .then(() => {
        if (ctx.state !== 'suspended') {
          scheduleTone(ctx, freq, durationSec, type, peakGain, delaySec);
        }
      })
      .catch(() => {});
    return;
  }

  scheduleTone(ctx, freq, durationSec, type, peakGain, delaySec);
}

export function playCountdownBeep(secondsLeft = 2) {
  const freqMap = {
    5: 659.25,
    4: 698.46,
    3: 783.99,
    2: 880,
    1: 987.77,
  };
  const freq = freqMap[secondsLeft] || 880;
  playTone(freq, secondsLeft === 1 ? 0.11 : 0.085, 'sine', 0.22, 0);
}

export function playGoChime() {
  playTone(1046.5, 0.1, 'triangle', 0.24, 0);
  playTone(1318.51, 0.18, 'triangle', 0.26, 0.09);
}

export function playRestChime() {
  playTone(659.25, 0.11, 'sine', 0.18, 0);
  playTone(523.25, 0.16, 'sine', 0.16, 0.09);
}

export function playCompletionTone() {
  const arpeggio = [523.25, 659.25, 783.99];
  arpeggio.forEach((freq, i) => {
    playTone(freq, 0.18, 'triangle', 0.18, i * 0.09);
  });

  // Resolve with a warm C-major completion chord
  const chord = [523.25, 659.25, 783.99, 1046.5];
  chord.forEach((freq) => {
    playTone(freq, 0.45, 'triangle', 0.14, 0.28);
  });
}

export function playStartCue() {
  unlockAudio();
  if (getSoundEnabled()) {
    playGoChime();
  }
}
