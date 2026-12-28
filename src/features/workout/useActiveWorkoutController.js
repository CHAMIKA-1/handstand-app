import { useState, useEffect, useCallback, useRef } from 'react';
import { canSelectSessionStep, getRedoStepIndex } from './activeSessionEngine';
import { useWakeLock } from './useWakeLock';
import { useWorkoutAudio } from './useWorkoutAudio';
import { warmUpVoiceCoach } from '../../lib/voiceCoach';

const PREP_SECONDS = 3;

export function useActiveWorkoutController({
  steps,
  dayNum,
  dayInfo,
  progression,
  completeTrainingDay,
  pausedByModal = false,
}) {
  const firstStep = steps[0] || null;
  const firstNeedsPrep = Boolean(firstStep && firstStep.phase === 'work');

  const [stepIndex, setStepIndex] = useState(0);
  const [highestReachedIndex, setHighestReachedIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(() => firstStep?.durationSeconds || 30);
  const [prepLeft, setPrepLeft] = useState(() => (firstNeedsPrep ? PREP_SECONDS : 0));
  const [goFlash, setGoFlash] = useState(false);
  const [addedRestSeconds, setAddedRestSeconds] = useState(0);
  const [animResetKey, setAnimResetKey] = useState(0);
  const [isRunning, setIsRunning] = useState(() => !pausedByModal);
  const [isSessionDone, setIsSessionDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [finalStreak, setFinalStreak] = useState(progression?.current_streak || 1);

  const finishTriggeredRef = useRef(false);
  const endAtRef = useRef(
    Date.now() + (firstNeedsPrep ? PREP_SECONDS : firstStep?.durationSeconds || 30) * 1000
  );
  const remainingMsRef = useRef(
    (firstNeedsPrep ? PREP_SECONDS : firstStep?.durationSeconds || 30) * 1000
  );

  const currentStep = steps[stepIndex] || null;
  const effectiveRunning = isRunning && !pausedByModal && !isSessionDone && Boolean(currentStep);

  useWakeLock(effectiveRunning);

  const { soundOn, toggleSound, playTransition, playComplete, unlockAudio } = useWorkoutAudio({
    isRunning: effectiveRunning && prepLeft === 0,
    isSessionDone,
    stepIndex,
    timeLeft,
    hasStep: Boolean(currentStep),
  });

  // Pause cleanly if a safety modal opens over the workout; re-anchor deadline when closed
  const prevPausedByModalRef = useRef(pausedByModal);
  useEffect(() => {
    if (pausedByModal && !prevPausedByModalRef.current) {
      remainingMsRef.current = Math.max(0, endAtRef.current - Date.now());
    } else if (!pausedByModal && prevPausedByModalRef.current) {
      endAtRef.current = Date.now() + Math.max(100, remainingMsRef.current);
      setIsRunning(true);
    }
    prevPausedByModalRef.current = pausedByModal;
  }, [pausedByModal]);

  useEffect(() => {
    if (!goFlash) return undefined;
    const id = window.setTimeout(() => setGoFlash(false), 750);
    return () => window.clearTimeout(id);
  }, [goFlash]);

  const finishSession = useCallback(async () => {
    if (finishTriggeredRef.current) return;
    finishTriggeredRef.current = true;
    setIsRunning(false);
    setPrepLeft(0);
    setIsSessionDone(true);
    playComplete();

    try {
      setSaving(true);
      setSaveError('');
      const exerciseIds = (dayInfo?.blocks || []).map((b) => b.exerciseId);
      const saved = await completeTrainingDay(dayNum, exerciseIds);
      setFinalStreak(saved?.current_streak || 1);
    } catch (err) {
      setSaveError(err.message || 'Could not save workout completion.');
    } finally {
      setSaving(false);
    }
  }, [completeTrainingDay, dayInfo?.blocks, dayNum, playComplete]);

  const advanceStep = useCallback(() => {
    unlockAudio();
    const nextIdx = stepIndex + 1;
    if (nextIdx < steps.length) {
      const nextStep = steps[nextIdx];
      const nextDur = nextStep.durationSeconds || 30;
      const needsPrep = nextStep.phase === 'work';

      setStepIndex(nextIdx);
      setHighestReachedIndex((prev) => Math.max(prev, nextIdx));
      setTimeLeft(nextDur);
      setAddedRestSeconds(0);

      if (needsPrep) {
        setPrepLeft(PREP_SECONDS);
        remainingMsRef.current = PREP_SECONDS * 1000;
        endAtRef.current = Date.now() + PREP_SECONDS * 1000;
      } else {
        setPrepLeft(0);
        remainingMsRef.current = nextDur * 1000;
        endAtRef.current = Date.now() + nextDur * 1000;
        playTransition('rest');
      }
    } else {
      finishSession();
    }
  }, [stepIndex, steps, finishSession, playTransition, unlockAudio]);

  const selectReachedStep = useCallback(
    (targetIdx) => {
      if (!canSelectSessionStep(targetIdx, highestReachedIndex, steps.length)) return;
      unlockAudio();
      const targetStep = steps[targetIdx];
      const dur = targetStep.durationSeconds || 30;
      const needsPrep = targetStep.phase === 'work';
      setStepIndex(targetIdx);
      setTimeLeft(dur);
      setPrepLeft(needsPrep ? PREP_SECONDS : 0);
      remainingMsRef.current = (needsPrep ? PREP_SECONDS : dur) * 1000;
      endAtRef.current = Date.now() + remainingMsRef.current;
      setAddedRestSeconds(0);
      setAnimResetKey((prev) => prev + 1);
      setIsRunning(false);
    },
    [highestReachedIndex, steps, unlockAudio]
  );

  // Wall-clock tick loop (50ms resolution, zero drift for both Prep & Main phases)
  useEffect(() => {
    if (!effectiveRunning || !currentStep) return undefined;

    const timerId = window.setInterval(() => {
      const remMs = endAtRef.current - Date.now();
      if (prepLeft > 0) {
        if (remMs <= 0) {
          // Exact 0ms transition from 3-2-1 prep into main work step!
          const workDur = currentStep.durationSeconds || 30;
          setPrepLeft(0);
          setGoFlash(true);
          setTimeLeft(workDur);
          remainingMsRef.current = workDur * 1000;
          endAtRef.current = Date.now() + workDur * 1000;
          playTransition('work');
          return;
        }
        remainingMsRef.current = remMs;
        const nextPrep = Math.ceil(remMs / 1000);
        setPrepLeft((prev) => (prev === nextPrep ? prev : nextPrep));
        return;
      }

      if (remMs <= 0) {
        remainingMsRef.current = 0;
        setTimeLeft(0);
        return;
      }
      remainingMsRef.current = remMs;
      const nextSec = Math.ceil(remMs / 1000);
      setTimeLeft((prev) => (prev === nextSec ? prev : nextSec));
    }, 50);

    return () => window.clearInterval(timerId);
  }, [effectiveRunning, currentStep, prepLeft, playTransition]);

  useEffect(() => {
    if (effectiveRunning && prepLeft === 0 && currentStep && timeLeft === 0) {
      advanceStep();
    }
  }, [timeLeft, effectiveRunning, prepLeft, currentStep, advanceStep]);

  const toggleRun = () => {
    unlockAudio();
    warmUpVoiceCoach();
    if (isRunning) {
      remainingMsRef.current = Math.max(0, endAtRef.current - Date.now());
      setIsRunning(false);
      return;
    }
    if (
      currentStep &&
      currentStep.phase === 'work' &&
      prepLeft === 0 &&
      timeLeft === currentStep.durationSeconds
    ) {
      setPrepLeft(PREP_SECONDS);
      remainingMsRef.current = PREP_SECONDS * 1000;
      endAtRef.current = Date.now() + PREP_SECONDS * 1000;
    } else {
      endAtRef.current = Date.now() + Math.max(100, remainingMsRef.current);
    }
    setIsRunning(true);
  };

  const resetCurrentStep = () => {
    if (!currentStep) return;
    unlockAudio();
    const dur = currentStep.durationSeconds || 30;
    const needsPrep = currentStep.phase === 'work';
    setIsRunning(false);
    setTimeLeft(dur);
    setPrepLeft(needsPrep ? PREP_SECONDS : 0);
    remainingMsRef.current = (needsPrep ? PREP_SECONDS : dur) * 1000;
    endAtRef.current = Date.now() + remainingMsRef.current;
    setAddedRestSeconds(0);
    setAnimResetKey((prev) => prev + 1);
  };

  const addRest15Seconds = () => {
    if (!currentStep || currentStep.phase !== 'rest') return;
    unlockAudio();
    const baseMs = effectiveRunning ? Math.max(0, endAtRef.current - Date.now()) : remainingMsRef.current;
    const nextMs = baseMs + 15000;
    remainingMsRef.current = nextMs;
    endAtRef.current = Date.now() + nextMs;
    setTimeLeft(Math.ceil(nextMs / 1000));
    setAddedRestSeconds((prev) => prev + 15);
  };

  const redoCurrentOrPrevExercise = () => {
    selectReachedStep(getRedoStepIndex(steps, stepIndex));
  };

  return {
    stepIndex,
    highestReachedIndex,
    timeLeft,
    prepLeft,
    goFlash,
    addedRestSeconds,
    animResetKey,
    isRunning: effectiveRunning,
    isSessionDone,
    saving,
    saveError,
    finalStreak,
    currentStep,
    soundOn,
    toggleSound,
    advanceStep,
    selectReachedStep,
    toggleRun,
    resetCurrentStep,
    addRest15Seconds,
    redoCurrentOrPrevExercise,
  };
}
