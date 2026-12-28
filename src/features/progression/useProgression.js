import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../auth/useAuth';
import {
  getUserProgression,
  saveUserProgression,
  recordRestDay as repoRecordRestDay,
  recordWorkoutLog,
  recordWorkoutSession,
  getWorkoutLogs,
  getPhaseTestResults,
  recordPhaseTestResult,
  getStoredCompletedDays,
  saveStoredCompletedDays,
  resetHandstandProgression,
  resetAllUserProgress,
} from './progressionRepo';
import { buildCompletedDaysList, completeDay, getPhaseForDay } from './progression';
import { evaluatePhaseTest } from './placement';

const DEFAULT_PROGRESSION = {
  current_unlocked_day: 1,
  current_phase: 1,
  current_streak: 0,
  last_completed_on: null,
};

export function useProgression() {
  const { user } = useAuth();
  const [progression, setProgression] = useState(DEFAULT_PROGRESSION);
  const [storedCompletedDays, setStoredCompletedDays] = useState([]);
  const [phaseTestResults, setPhaseTestResults] = useState([]);
  const [workoutLogs, setWorkoutLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refreshProgression = useCallback(async () => {
    if (!user?.id) {
      setProgression(DEFAULT_PROGRESSION);
      setStoredCompletedDays([]);
      setPhaseTestResults([]);
      setWorkoutLogs([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const [progData, testData, logsData] = await Promise.all([
        getUserProgression(user.id).catch(() => null),
        getPhaseTestResults(user.id).catch(() => []),
        getWorkoutLogs(user.id).catch(() => []),
      ]);

      const nextProg = progData
        ? {
            current_unlocked_day: Number(progData.current_unlocked_day) || 1,
            current_phase: Number(progData.current_phase) || 1,
            current_streak: Number(progData.current_streak) || 0,
            last_completed_on: progData.last_completed_on || null,
          }
        : DEFAULT_PROGRESSION;

      const localDays = getStoredCompletedDays(user.id);
      const derivedDays = buildCompletedDaysList(nextProg, logsData, localDays);
      saveStoredCompletedDays(user.id, derivedDays);

      setProgression(nextProg);
      setStoredCompletedDays(derivedDays);
      setPhaseTestResults(Array.isArray(testData) ? testData : []);
      setWorkoutLogs(Array.isArray(logsData) ? logsData : []);
    } catch (err) {
      setError(err.message || 'Failed to load progression data');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    refreshProgression();
  }, [refreshProgression]);

  // Listen for cross-component Handstand resets/updates (e.g. from ProfileScreen -> WorkoutScreen)
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleSync = () => {
      refreshProgression();
    };
    window.addEventListener('handstand-progression-updated', handleSync);
    return () => window.removeEventListener('handstand-progression-updated', handleSync);
  }, [refreshProgression]);

  const completedDays = useMemo(
    () => buildCompletedDaysList(progression, workoutLogs, storedCompletedDays),
    [progression, workoutLogs, storedCompletedDays]
  );

  const notifyProgressionChanged = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('handstand-progression-updated'));
    }
  };

  const finalizeDayCompletion = async (dayNumber, exerciseIds) => {
    if (!user?.id) throw new Error('User not authenticated');
    const day = Number(dayNumber);
    const currentUnlocked = Number(progression?.current_unlocked_day) || 1;
    const isReplay = day < currentUnlocked;
    const now = new Date();
    const nowIso = now.toISOString();

    const logged = await Promise.all(
      exerciseIds.map((exerciseId) =>
        recordWorkoutLog(user.id, { dayNumber: day, exerciseId, completedAt: nowIso })
      )
    );

    // Replay / Practice Mode: log practice cleanly WITHOUT modifying unlockedDay or streak!
    if (isReplay) {
      setWorkoutLogs((prev) => [...logged, ...prev]);
      return {
        ...progression,
        wasReplay: true,
        completedDay: day,
        unlockedNextDay: currentUnlocked,
      };
    }

    const nextProg = completeDay(day, progression, now, { phaseTestResults });
    const saved = await saveUserProgression(user.id, nextProg);

    await recordWorkoutSession(user.id, {
      dayNumber: day,
      phase: getPhaseForDay(day),
      exerciseIds,
      blocksCompleted: exerciseIds.length,
      streakAfter: Number(saved.current_streak) || 1,
      completedAt: nowIso,
    }).catch(() => {});

    const updatedCompleted = saveStoredCompletedDays(user.id, [...completedDays, day]);
    setStoredCompletedDays(updatedCompleted);

    const cleanProg = {
      current_unlocked_day: Number(saved.current_unlocked_day),
      current_phase: Number(saved.current_phase),
      current_streak: Number(saved.current_streak),
      last_completed_on: saved.last_completed_on,
    };
    setProgression(cleanProg);
    setWorkoutLogs((prev) => [...logged, ...prev]);
    notifyProgressionChanged();

    return {
      ...cleanProg,
      wasReplay: false,
      completedDay: day,
      unlockedNextDay: cleanProg.current_unlocked_day,
    };
  };

  const completeRestDay = async (dayNumber) => {
    if (!user?.id) throw new Error('User not authenticated');
    const day = Number(dayNumber);
    const currentUnlocked = Number(progression?.current_unlocked_day) || 1;
    const isReplay = day < currentUnlocked;
    const now = new Date();
    const nowIso = now.toISOString();

    const restLog = await repoRecordRestDay(user.id, day, nowIso);

    if (isReplay) {
      if (restLog) setWorkoutLogs((prev) => [restLog, ...prev]);
      return {
        ...progression,
        wasReplay: true,
        completedDay: day,
        unlockedNextDay: currentUnlocked,
      };
    }

    const nextProg = completeDay(day, progression, now, { phaseTestResults });
    const saved = await saveUserProgression(user.id, nextProg);

    await recordWorkoutSession(user.id, {
      dayNumber: day,
      phase: getPhaseForDay(day),
      exerciseIds: ['rest'],
      blocksCompleted: 1,
      streakAfter: Number(saved.current_streak) || 1,
      completedAt: nowIso,
    }).catch(() => {});

    const updatedCompleted = saveStoredCompletedDays(user.id, [...completedDays, day]);
    setStoredCompletedDays(updatedCompleted);

    const cleanProg = {
      current_unlocked_day: Number(saved.current_unlocked_day),
      current_phase: Number(saved.current_phase),
      current_streak: Number(saved.current_streak),
      last_completed_on: saved.last_completed_on,
    };
    setProgression(cleanProg);
    if (restLog) setWorkoutLogs((prev) => [restLog, ...prev]);
    notifyProgressionChanged();

    return {
      ...cleanProg,
      wasReplay: false,
      completedDay: day,
      unlockedNextDay: cleanProg.current_unlocked_day,
    };
  };

  const completeTestDay = (dayNumber) => finalizeDayCompletion(dayNumber, ['test']);

  const completeTrainingDay = (dayNumber, exerciseIds = []) => {
    const uniqueExercises = Array.from(new Set(exerciseIds)).filter(Boolean);
    return finalizeDayCompletion(
      dayNumber,
      uniqueExercises.length > 0 ? uniqueExercises : ['session']
    );
  };

  const recordPhaseTest = async (phaseNumber, inputs) => {
    if (!user?.id) throw new Error('User not authenticated');
    const evaluation = evaluatePhaseTest(phaseNumber, inputs);
    const takenAt = new Date().toISOString();

    const insertedRows = [];
    for (const item of evaluation.testResults) {
      const row = await recordPhaseTestResult(user.id, {
        phase: phaseNumber,
        testId: item.testId,
        value: item.value,
        passed: item.passed,
        takenAt,
      });
      insertedRows.push(row);
    }

    const updatedResults = [...insertedRows, ...phaseTestResults];
    setPhaseTestResults(updatedResults);

    return { evaluation, takenAt };
  };

  const applyPlacementResult = async (targetPhase, targetUnlockedDay, testRecords = []) => {
    if (!user?.id) throw new Error('User not authenticated');

    const inserted = [];
    for (const record of testRecords) {
      const row = await recordPhaseTestResult(user.id, record);
      inserted.push(row);
    }

    const targetDay = Number(targetUnlockedDay) || 1;
    const newProg = {
      current_phase: Number(targetPhase) || 1,
      current_unlocked_day: targetDay,
      current_streak: 0,
      last_completed_on: null,
    };

    const saved = await saveUserProgression(user.id, newProg);
    const priorDays = Array.from({ length: Math.max(0, targetDay - 1) }, (_, idx) => idx + 1);
    setStoredCompletedDays(saveStoredCompletedDays(user.id, priorDays));

    setProgression({
      current_unlocked_day: Number(saved.current_unlocked_day),
      current_phase: Number(saved.current_phase),
      current_streak: Number(saved.current_streak),
      last_completed_on: saved.last_completed_on,
    });
    setPhaseTestResults((prev) => [...inserted, ...prev]);
    notifyProgressionChanged();

    return saved;
  };

  /**
   * Safely resets ONLY Handstand progression back to Phase 1, Week 1, Day 1.
   * Strength Cycle, Daily Routine, Bulk Progress, and Admin settings remain untouched.
   */
  const resetHandstandToDayOne = async () => {
    if (!user?.id) throw new Error('User not authenticated');
    await resetHandstandProgression(user.id);
    setProgression(DEFAULT_PROGRESSION);
    setStoredCompletedDays([]);
    setPhaseTestResults([]);
    setWorkoutLogs([]);
    notifyProgressionChanged();
    return DEFAULT_PROGRESSION;
  };

  /**
   * Full Fresh Start: resets BOTH Handstand AND Strength/Routine/Bulk data to Day 1.
   */
  const resetEverythingToDayOne = async () => {
    if (!user?.id) throw new Error('User not authenticated');
    await resetAllUserProgress(user.id);
    setProgression(DEFAULT_PROGRESSION);
    setStoredCompletedDays([]);
    setPhaseTestResults([]);
    setWorkoutLogs([]);
    notifyProgressionChanged();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('strength-data-reset'));
    }
    return DEFAULT_PROGRESSION;
  };

  const progressionWithCompleted = useMemo(
    () => ({
      ...progression,
      completed_days: completedDays,
    }),
    [progression, completedDays]
  );

  return {
    progression: progressionWithCompleted,
    unlockedDay: Number(progression.current_unlocked_day) || 1,
    completedDays,
    phaseTestResults,
    workoutLogs,
    loading,
    error,
    refreshProgression,
    completeRestDay,
    completeTestDay,
    completeTrainingDay,
    recordPhaseTest,
    applyPlacementResult,
    resetHandstandToDayOne,
    resetEverythingToDayOne,
  };
}
