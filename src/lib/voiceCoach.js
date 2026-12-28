/**
 * Hands-Free Voice Coach powered by browser-native Web Speech API (speechSynthesis).
 * - Single-beat, tick-locked voice cues ("3", "2", "1", "Go!" / "Hold!") — NEVER combined countdown sentences.
 * - Mobile TTS warm-up on user tap so Android Chrome & iOS Safari do not stall on the first "3".
 * - Safe Chromium cancel() guard so rapid ticks never drop the immediately following speak() call.
 */

const VOICE_PREF_KEY = 'handstand_voice_coach_enabled';

let hasWarmedUp = false;
let pendingSpeakTimer = null;
let cachedVoice = null;

export function isVoiceCoachSupported() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  );
}

export function getVoiceCoachEnabled() {
  if (typeof window === 'undefined' || !window.localStorage) return true;
  try {
    return window.localStorage.getItem(VOICE_PREF_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function setVoiceCoachEnabled(enabled) {
  const next = Boolean(enabled);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(VOICE_PREF_KEY, next ? 'true' : 'false');
    } catch {
      // Ignore storage quota errors
    }
  }
  if (!next) {
    cancelVoiceCoach();
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('voice-coach-pref-changed', { detail: { enabled: next } })
    );
  }
}

export function cancelVoiceCoach() {
  if (pendingSpeakTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }
  if (!isVoiceCoachSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Fail silently on restricted browsers
  }
}

function pickEnglishVoice() {
  if (!isVoiceCoachSupported()) return null;
  if (cachedVoice) return cachedVoice;
  try {
    const voices = window.speechSynthesis.getVoices?.() || [];
    if (!voices.length) return null;

    const preferred =
      voices.find(
        (v) =>
          /en[-_]US/i.test(v.lang) &&
          /natural|google|samantha|aria|david/i.test(v.name)
      ) ||
      voices.find((v) => /en[-_]US/i.test(v.lang)) ||
      voices.find((v) => /en[-_]GB/i.test(v.lang)) ||
      voices.find((v) => /^en/i.test(v.lang));
    cachedVoice = preferred || voices[0];
    return cachedVoice;
  } catch {
    return null;
  }
}

// Refresh voice cache when browser finishes loading voices asynchronously
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  try {
    window.speechSynthesis.onvoiceschanged = () => {
      cachedVoice = null;
      pickEnglishVoice();
    };
  } catch {
    // Ignore on browsers without onvoiceschanged
  }
}

/**
 * Warms up window.speechSynthesis inside a direct user tap gesture (Start button)
 * so Android Chrome & iOS Safari initialize the TTS engine immediately with zero lag on "3".
 */
export function warmUpVoiceCoach() {
  if (!isVoiceCoachSupported() || !getVoiceCoachEnabled()) return;
  try {
    const synth = window.speechSynthesis;
    pickEnglishVoice();
    if (synth.paused) {
      synth.resume();
    }
    if (!hasWarmedUp && !synth.speaking && !synth.pending) {
      hasWarmedUp = true;
      const silent = new window.SpeechSynthesisUtterance(' ');
      silent.volume = 0;
      silent.rate = 2;
      synth.speak(silent);
    }
  } catch {
    // Fail silently
  }
}

export function speakVoiceCue(
  text,
  { force = false, rate = 1.06, pitch = 1.0, volume = 0.95 } = {}
) {
  if (!text || !isVoiceCoachSupported()) return false;
  if (!force && !getVoiceCoachEnabled()) return false;

  try {
    const synth = window.speechSynthesis;

    if (pendingSpeakTimer !== null) {
      window.clearTimeout(pendingSpeakTimer);
      pendingSpeakTimer = null;
    }

    const utterance = new window.SpeechSynthesisUtterance(String(text));
    const voice = pickEnglishVoice();
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang || 'en-US';
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.volume = volume;

    const dispatchSpeak = () => {
      try {
        if (synth.paused) synth.resume();
        synth.speak(utterance);
      } catch {
        // Ignore restricted playback errors
      }
    };

    // Guard Chromium's cancel()+speak() race condition:
    // only cancel if speech is actively speaking/pending, then yield 18ms before speaking.
    if (synth.speaking || synth.pending) {
      synth.cancel();
      pendingSpeakTimer = window.setTimeout(() => {
        pendingSpeakTimer = null;
        dispatchSpeak();
      }, 18);
    } else {
      dispatchSpeak();
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * Single-beat start cue fired strictly at 0ms when the 3-2-1 prep countdown hits GO.
 * Never speaks a combined "Get ready... 3, 2, 1, Go!" sentence.
 */
export function speakStartCue(isHold = false) {
  return speakVoiceCue(isHold ? 'Hold!' : 'Go!', { rate: 1.15, pitch: 1.04 });
}

export function speakGoCue(isHold = false) {
  return speakStartCue(isHold);
}

export function speakHalfwayCue() {
  return speakVoiceCue('Halfway there!', { rate: 1.08 });
}

/**
 * Crisp single countdown digit ("5", "4", "3", "2", "1") at 1.15x so each word
 * completes well under 600ms and never bleeds into the next second.
 */
export function speakCountdownNumber(secondsLeft) {
  const n = Math.floor(Number(secondsLeft));
  if (n < 1 || n > 5) return false;
  return speakVoiceCue(String(n), { rate: 1.15 });
}

export function speakRestStartCue() {
  return speakVoiceCue('Done! Rest now.', { rate: 1.06 });
}

export function speakRestCompleteCue() {
  return speakVoiceCue('Next set!', { rate: 1.12, pitch: 1.03 });
}

export function speakTestVoiceCue() {
  warmUpVoiceCoach();
  return speakVoiceCue('Voice coach ready. 3, 2, 1, Go!', {
    force: true,
    rate: 1.08,
  });
}
