import { useState, useEffect, useRef, useCallback } from 'react';
import {
  getSoundEnabled,
  setSoundEnabled,
  unlockAudio,
  playCountdownBeep,
  playGoChime,
  playRestChime,
  playCompletionTone,
} from './audioCues';

export function useWorkoutAudio({ isRunning, isSessionDone, stepIndex, timeLeft, hasStep }) {
  const [soundOn, setSoundOn] = useState(() => getSoundEnabled());
  const lastBeepRef = useRef('');

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    window.addEventListener('keydown', unlock, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    if (!isRunning || isSessionDone || !hasStep || timeLeft > 3) {
      lastBeepRef.current = '';
      return;
    }
    if (!soundOn) return;
    if (timeLeft >= 1 && timeLeft <= 3) {
      const key = `${stepIndex}-${timeLeft}`;
      if (lastBeepRef.current !== key) {
        lastBeepRef.current = key;
        playCountdownBeep(timeLeft);
      }
    }
  }, [timeLeft, isRunning, isSessionDone, soundOn, stepIndex, hasStep]);

  const toggleSound = useCallback(() => {
    unlockAudio();
    setSoundOn((prev) => {
      const next = !prev;
      setSoundEnabled(next);
      if (next) playGoChime();
      return next;
    });
  }, []);

  const playTransition = useCallback(
    (phase) => {
      if (!soundOn) return;
      if (phase === 'work') playGoChime();
      else playRestChime();
    },
    [soundOn]
  );

  const playComplete = useCallback(() => {
    if (soundOn) playCompletionTone();
  }, [soundOn]);

  return { soundOn, toggleSound, playTransition, playComplete, unlockAudio };
}
