/**
 * Hands-Free Voice Coach powered by browser-native Web Speech API (speechSynthesis).
 * Safe no-op if unsupported or restricted on mobile browsers; cancels queued speech
 * before every cue so announcements never pile up.
 */

const VOICE_PREF_KEY = 'handstand_voice_coach_enabled';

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
    window.dispatchEvent(new CustomEvent('voice-coach-pref-changed', { detail: { enabled: next } }));
  }
}

export function cancelVoiceCoach() {
  if (!isVoiceCoachSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Fail silently on restricted browsers
  }
}

function pickEnglishVoice() {
  if (!isVoiceCoachSupported()) return null;
  try {
    const voices = window.speechSynthesis.getVoices?.() || [];
    if (!voices.length) return null;

    const preferred =
      voices.find((v) => /en[-_]US/i.test(v.lang) && /natural|google|samantha|aria|david/i.test(v.name)) ||
      voices.find((v) => /en[-_]US/i.test(v.lang)) ||
      voices.find((v) => /en[-_]GB/i.test(v.lang)) ||
      voices.find((v) => /^en/i.test(v.lang));
    return preferred || voices[0];
  } catch {
    return null;
  }
}

export function speakVoiceCue(text, { force = false, rate = 1.03, pitch = 1.0, volume = 0.95 } = {}) {
  if (!text || !isVoiceCoachSupported()) return false;
  if (!force && !getVoiceCoachEnabled()) return false;

  try {
    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(String(text));
    const voice = pickEnglishVoice();
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang || 'en-US';
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.volume = volume;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function speakStartCue(isHold = false) {
  return speakVoiceCue(isHold ? 'Hold!' : 'Get ready... 3, 2, 1, Go!', { rate: 1.05 });
}

export function speakHalfwayCue() {
  return speakVoiceCue('Halfway there, stay strong!', { rate: 1.04 });
}

export function speakCountdownNumber(secondsLeft) {
  const n = Number(secondsLeft);
  if (n < 1 || n > 5) return false;
  return speakVoiceCue(String(n), { rate: 1.15 });
}

export function speakRestStartCue() {
  return speakVoiceCue('Great job! Rest now.', { rate: 1.02 });
}

export function speakRestCompleteCue() {
  return speakVoiceCue('Rest complete, next set!', { rate: 1.05 });
}

export function speakTestVoiceCue() {
  return speakVoiceCue('Voice coach ready. Stay tall, brace your core, and let us train!', {
    force: true,
    rate: 1.02,
  });
}
