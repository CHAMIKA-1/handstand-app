import { useState, useEffect, useCallback, useRef } from 'react';
import { canSelectSessionStep, getRedoStepIndex } from './activeSessionEngine';
import { useWakeLock } from './useWakeLock';
import { useWorkoutAudio } from './useWorkoutAudio';

export function useActiveWorkoutController({
  steps,
  dayNum,
  dayInfo,
  progression,
  completeTrainingDay,
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const [highestReachedIndex, setHighestReachedIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(() => steps[0]?.durationSeconds || 30);
  const [addedRestSeconds, setAddedRestSeconds] = useState(0);
  const [animResetKey, setAnimResetKey] = useState(0);
  const [isRunning, setIsRunning] = useState(true);
  const [isSessionDone, setIsSessionDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [finalStreak, setFinalStreak] = useState(progression?.current_streak || 1);
  const finishTriggeredRef = useRef(false);

  const currentStep = steps[stepIndex] || null;
  useWakeLock(isRunning && !isSessionDone && Boolean(currentStep));

  const { soundOn, toggleSound, playTransition, playComplete, unlockAudio } = useWorkoutAudio({
    isRunning,
    isSessionDone,
    stepIndex,
    timeLeft,
    hasStep: Boolean(currentStep),
  });

  const finishSession = useCallback(async () => {
    if (finishTriggeredRef.current) return;
    finishTriggeredRef.current = true;
    setIsRunning(false);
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
      setStepIndex(nextIdx);
      setHighestReachedIndex((prev) => Math.max(prev, nextIdx));
      setTimeLeft(nextStep.durationSeconds);
      setAddedRestSeconds(0);
      playTransition(nextStep.phase);
    } else {
      finishSession();
    }
  }, [stepIndex, steps, finishSession, playTransition, unlockAudio]);

  const selectReachedStep = useCallback(
    (targetIdx) => {
      if (!canSelectSessionStep(targetIdx, highestReachedIndex, steps.length)) return;
      unlockAudio();
      setStepIndex(targetIdx);
      setTimeLeft(steps[targetIdx].durationSeconds);
      setAddedRestSeconds(0);
      setAnimResetKey((prev) => prev + 1);
      setIsRunning(false);
    },
    [highestReachedIndex, steps, unlockAudio]
  );

  useEffect(() => {
    if (!isRunning || isSessionDone || !currentStep) return;
    const timerId = setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timerId);
  }, [isRunning, isSessionDone, currentStep]);

  useEffect(() => {
    if (isRunning && !isSessionDone && currentStep && timeLeft === 0) {
      advanceStep();
    }
  }, [timeLeft, isRunning, isSessionDone, currentStep, advanceStep]);

  const toggleRun = () => {
    unlockAudio();
    if (!isRunning && currentStep && timeLeft === currentStep.durationSeconds && currentStep.phase === 'work') {
      playTransition('work');
    }
    setIsRunning((prev) => !prev);
  };

  const resetCurrentStep = () => {
    if (!currentStep) return;
    unlockAudio();
    setIsRunning(false);
    setTimeLeft(currentStep.durationSeconds);
    setAddedRestSeconds(0);
    setAnimResetKey((prev) => prev + 1);
  };

  const addRest15Seconds = () => {
    if (!currentStep || currentStep.phase !== 'rest') return;
    unlockAudio();
    setTimeLeft((prev) => prev + 15);
    setAddedRestSeconds((prev) => prev + 15);
  };

  const redoCurrentOrPrevExercise = () => {
    selectReachedStep(getRedoStepIndex(steps, stepIndex));
  };

  return {
    stepIndex,
    highestReachedIndex,
    timeLeft,
    addedRestSeconds,
    animResetKey,
    isRunning,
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
