import { useState, useEffect, useCallback } from 'react';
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
} from './progressionRepo';
import { completeDay, getPhaseForDay } from './progression';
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
  const [phaseTestResults, setPhaseTestResults] = useState([]);
  const [workoutLogs, setWorkoutLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refreshProgression = useCallback(async () => {
    if (!user?.id) {
      setProgression(DEFAULT_PROGRESSION);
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

      if (progData) {
        setProgression({
          current_unlocked_day: Number(progData.current_unlocked_day) || 1,
          current_phase: Number(progData.current_phase) || 1,
          current_streak: Number(progData.current_streak) || 0,
          last_completed_on: progData.last_completed_on || null,
        });
      } else {
        setProgression(DEFAULT_PROGRESSION);
      }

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

  const finalizeDayCompletion = async (dayNumber, exerciseIds) => {
    if (!user?.id) throw new Error('User not authenticated');
    const day = Number(dayNumber);
    const now = new Date();
    const nowIso = now.toISOString();

    const logged = await Promise.all(
      exerciseIds.map((exerciseId) =>
        recordWorkoutLog(user.id, { dayNumber: day, exerciseId, completedAt: nowIso })
      )
    );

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

    setProgression({
      current_unlocked_day: Number(saved.current_unlocked_day),
      current_phase: Number(saved.current_phase),
      current_streak: Number(saved.current_streak),
      last_completed_on: saved.last_completed_on,
    });
    setWorkoutLogs((prev) => [...logged, ...prev]);
    return saved;
  };

  const completeRestDay = async (dayNumber) => {
    if (!user?.id) throw new Error('User not authenticated');
    const day = Number(dayNumber);
    const now = new Date();
    const nowIso = now.toISOString();

    const restLog = await repoRecordRestDay(user.id, day, nowIso);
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

    setProgression({
      current_unlocked_day: Number(saved.current_unlocked_day),
      current_phase: Number(saved.current_phase),
      current_streak: Number(saved.current_streak),
      last_completed_on: saved.last_completed_on,
    });
    if (restLog) setWorkoutLogs((prev) => [restLog, ...prev]);
    return saved;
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

    const newProg = {
      current_phase: Number(targetPhase),
      current_unlocked_day: Number(targetUnlockedDay),
      current_streak: 0,
      last_completed_on: null,
    };

    const saved = await saveUserProgression(user.id, newProg);
    setProgression({
      current_unlocked_day: Number(saved.current_unlocked_day),
      current_phase: Number(saved.current_phase),
      current_streak: Number(saved.current_streak),
      last_completed_on: saved.last_completed_on,
    });
    setPhaseTestResults((prev) => [...inserted, ...prev]);

    return saved;
  };

  return {
    progression,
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
  };
}
