import { describe, it, expect, vi, beforeEach } from 'vitest';
import { supabase } from '../../lib/supabaseClient';
import {
  getUserProgression,
  saveUserProgression,
  recordWorkoutLog,
  recordRestDay,
  getWorkoutLogs,
  recordPhaseTestResult,
  getPhaseTestResults,
} from './progressionRepo';

vi.mock('../../lib/supabaseClient', () => {
  return {
    supabase: {
      from: vi.fn(),
    },
    isSupabaseConfigured: true,
  };
});

describe('Progression Repository - Database Integration Unit Tests', () => {
  const userId = 'user-uuid-123';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('getUserProgression fetches user progression row', async () => {
    const mockRow = {
      user_id: userId,
      current_unlocked_day: 5,
      current_phase: 1,
      current_streak: 4,
      last_completed_on: '2026-10-15',
    };

    const maybeSingleMock = vi.fn().mockResolvedValue({ data: mockRow, error: null });
    const eqMock = vi.fn().mockReturnValue({ maybeSingle: maybeSingleMock });
    const selectMock = vi.fn().mockReturnValue({ eq: eqMock });
    supabase.from.mockReturnValue({ select: selectMock });

    const result = await getUserProgression(userId);

    expect(supabase.from).toHaveBeenCalledWith('user_progression');
    expect(selectMock).toHaveBeenCalledWith('*');
    expect(eqMock).toHaveBeenCalledWith('user_id', userId);
    expect(result).toEqual(mockRow);
  });

  it('saveUserProgression upserts user progression on conflict user_id', async () => {
    const progressionData = {
      current_unlocked_day: 6,
      current_phase: 1,
      current_streak: 5,
      last_completed_on: '2026-10-16',
    };

    const singleMock = vi.fn().mockResolvedValue({ data: { user_id: userId, ...progressionData }, error: null });
    const selectMock = vi.fn().mockReturnValue({ single: singleMock });
    const upsertMock = vi.fn().mockReturnValue({ select: selectMock });
    supabase.from.mockReturnValue({ upsert: upsertMock });

    const result = await saveUserProgression(userId, progressionData);

    expect(supabase.from).toHaveBeenCalledWith('user_progression');
    expect(upsertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: userId,
        current_unlocked_day: 6,
      }),
      { onConflict: 'user_id' }
    );
    expect(result).toMatchObject({ user_id: userId, current_unlocked_day: 6 });
  });

  it('recordWorkoutLog upserts workout logs with unique conflict constraint', async () => {
    const singleMock = vi.fn().mockResolvedValue({
      data: { id: 'log-1', user_id: userId, day_number: 1, exercise_id: 'plank' },
      error: null,
    });
    const selectMock = vi.fn().mockReturnValue({ single: singleMock });
    const upsertMock = vi.fn().mockReturnValue({ select: selectMock });
    supabase.from.mockReturnValue({ upsert: upsertMock });

    await recordWorkoutLog(userId, {
      dayNumber: 1,
      exerciseId: 'plank',
      completedAt: '2026-10-16T10:00:00Z',
      completedOn: '2026-10-16',
    });

    expect(supabase.from).toHaveBeenCalledWith('workout_logs');
    expect(upsertMock).toHaveBeenCalledWith(
      {
        user_id: userId,
        day_number: 1,
        exercise_id: 'plank',
        completed_at: '2026-10-16T10:00:00Z',
        completed_on: '2026-10-16',
      },
      { onConflict: 'user_id,day_number,exercise_id' }
    );
  });

  it('recordRestDay writes one workout_logs row with exercise_id = "rest"', async () => {
    const singleMock = vi.fn().mockResolvedValue({
      data: { id: 'log-rest', user_id: userId, day_number: 6, exercise_id: 'rest' },
      error: null,
    });
    const selectMock = vi.fn().mockReturnValue({ single: singleMock });
    const upsertMock = vi.fn().mockReturnValue({ select: selectMock });
    supabase.from.mockReturnValue({ upsert: upsertMock });

    await recordRestDay(userId, 6, '2026-10-16T12:00:00Z', '2026-10-16');

    expect(supabase.from).toHaveBeenCalledWith('workout_logs');
    expect(upsertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: userId,
        day_number: 6,
        exercise_id: 'rest',
      }),
      { onConflict: 'user_id,day_number,exercise_id' }
    );
  });

  it('getWorkoutLogs queries logs by user_id and optional day_number', async () => {
    const mockLogs = [{ id: '1', day_number: 1, exercise_id: 'plank' }];
    const orderMock = vi.fn().mockReturnValue({
      eq: vi.fn().mockResolvedValue({ data: mockLogs, error: null }),
    });
    const eqMock = vi.fn().mockReturnValue({ order: orderMock });
    const selectMock = vi.fn().mockReturnValue({ eq: eqMock });
    supabase.from.mockReturnValue({ select: selectMock });

    const result = await getWorkoutLogs(userId, 1);
    expect(supabase.from).toHaveBeenCalledWith('workout_logs');
    expect(result).toEqual(mockLogs);
  });

  it('recordPhaseTestResult inserts row into phase_test_results', async () => {
    const testPayload = {
      phase: 1,
      testId: 'p1_plank',
      value: 65,
      passed: true,
      takenAt: '2026-10-16T14:00:00Z',
    };

    const singleMock = vi.fn().mockResolvedValue({
      data: { id: 'test-1', user_id: userId, ...testPayload },
      error: null,
    });
    const selectMock = vi.fn().mockReturnValue({ single: singleMock });
    const insertMock = vi.fn().mockReturnValue({ select: selectMock });
    supabase.from.mockReturnValue({ insert: insertMock });

    await recordPhaseTestResult(userId, testPayload);

    expect(supabase.from).toHaveBeenCalledWith('phase_test_results');
    expect(insertMock).toHaveBeenCalledWith({
      user_id: userId,
      phase: 1,
      test_id: 'p1_plank',
      value: 65,
      passed: true,
      taken_at: '2026-10-16T14:00:00Z',
    });
  });

  it('getPhaseTestResults queries phase tests by user_id and phase', async () => {
    const mockResults = [{ id: 'test-1', phase: 1, test_id: 'p1_plank', passed: true }];
    const orderMock = vi.fn().mockReturnValue({
      eq: vi.fn().mockResolvedValue({ data: mockResults, error: null }),
    });
    const eqMock = vi.fn().mockReturnValue({ order: orderMock });
    const selectMock = vi.fn().mockReturnValue({ eq: eqMock });
    supabase.from.mockReturnValue({ select: selectMock });

    const result = await getPhaseTestResults(userId, 1);
    expect(supabase.from).toHaveBeenCalledWith('phase_test_results');
    expect(result).toEqual(mockResults);
  });
});
