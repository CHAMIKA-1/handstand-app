import { describe, it, expect } from 'vitest';
import {
  getDayStatus,
  canStartDay,
  completeDay,
  getStreakAfterCompletion,
  isPhaseUnlocked,
  isPhasePassed,
  canRetestPhase,
  isRestDay,
  isTestDay,
  getPhaseForDay,
  toLocalDateString,
  calendarDaysBetween,
} from './progression';

describe('Progression Engine - Unit Tests', () => {
  const newUserProgression = {
    current_unlocked_day: 1,
    current_phase: 1,
    current_streak: 0,
    last_completed_on: null,
  };

  // 1. New user has only day 1 unlocked
  it('case 1: a new user has only day 1 unlocked', () => {
    const now = new Date('2026-10-16T10:00:00');
    expect(getDayStatus(1, newUserProgression, now)).toBe('unlocked');
  });

  // 2. New user has day 2 to 182 locked
  it('case 2: a new user has day 2 through 182 locked', () => {
    const now = new Date('2026-10-16T10:00:00');
    expect(getDayStatus(2, newUserProgression, now)).toBe('locked');
    expect(getDayStatus(28, newUserProgression, now)).toBe('locked');
    expect(getDayStatus(182, newUserProgression, now)).toBe('locked');
  });

  // 3. New user can start Day 1
  it('case 3: a new user can start day 1', () => {
    const now = new Date('2026-10-16T10:00:00');
    expect(canStartDay(1, newUserProgression, now)).toBe(true);
  });

  // 4. New user cannot start Day 2
  it('case 4: a new user cannot start day 2', () => {
    const now = new Date('2026-10-16T10:00:00');
    expect(canStartDay(2, newUserProgression, now)).toBe(false);
  });

  // 5. Out of bounds day handling
  it('case 5: days outside 1-182 are locked and cannot be started', () => {
    const now = new Date('2026-10-16T10:00:00');
    expect(getDayStatus(0, newUserProgression, now)).toBe('locked');
    expect(getDayStatus(183, newUserProgression, now)).toBe('locked');
    expect(canStartDay(0, newUserProgression, now)).toBe(false);
    expect(canStartDay(183, newUserProgression, now)).toBe(false);
  });

  // 6. Completing day N unlocks N+1 only from the next local day (Day N+1 stays locked on same day)
  it('case 6: completing day N unlocks N+1 only from the next local day (same day stays locked)', () => {
    const completionTime = new Date('2026-10-16T14:30:00');
    const updated = completeDay(1, newUserProgression, completionTime);

    expect(updated.current_unlocked_day).toBe(2);
    expect(updated.last_completed_on).toBe('2026-10-16');

    // On the same local day, Day 2 is locked and cannot be started
    const sameDayLater = new Date('2026-10-16T18:00:00');
    expect(getDayStatus(2, updated, sameDayLater)).toBe('locked');
    expect(canStartDay(2, updated, sameDayLater)).toBe(false);
  });

  // 7. Day N+1 unlocks on the next local day
  it('case 7: day N+1 becomes unlocked and startable on the next local day', () => {
    const completionTime = new Date('2026-10-16T14:30:00');
    const updated = completeDay(1, newUserProgression, completionTime);

    const nextDay = new Date('2026-10-17T09:00:00');
    expect(getDayStatus(2, updated, nextDay)).toBe('unlocked');
    expect(canStartDay(2, updated, nextDay)).toBe(true);
  });

  // 8. Completed day status and replay capability
  it('case 8: completed day shows "completed" status and can be replayed on the same day', () => {
    const completionTime = new Date('2026-10-16T14:30:00');
    const updated = completeDay(1, newUserProgression, completionTime);

    const sameDayLater = new Date('2026-10-16T18:00:00');
    expect(getDayStatus(1, updated, sameDayLater)).toBe('completed');
    expect(canStartDay(1, updated, sameDayLater)).toBe(true);
  });

  // 9. Behaviour around local midnight
  it('case 9: behaviour around local midnight unlocks day N+1 at 00:00:00', () => {
    const completionTime = new Date('2026-10-16T23:45:00');
    const updated = completeDay(1, newUserProgression, completionTime);

    // 1 minute before midnight: still Oct 16 -> locked
    const beforeMidnight = new Date('2026-10-16T23:59:00');
    expect(getDayStatus(2, updated, beforeMidnight)).toBe('locked');
    expect(canStartDay(2, updated, beforeMidnight)).toBe(false);

    // Exactly at midnight: Oct 17 00:00:00 -> unlocked
    const atMidnight = new Date('2026-10-17T00:00:00');
    expect(getDayStatus(2, updated, atMidnight)).toBe('unlocked');
    expect(canStartDay(2, updated, atMidnight)).toBe(true);
  });

  // 10. Rest day identification
  it('case 10: correctly identifies rest days from workoutPlan.json (days 6 & 7 of each week)', () => {
    expect(isRestDay(6)).toBe(true);
    expect(isRestDay(7)).toBe(true);
    expect(isRestDay(13)).toBe(true);
    expect(isRestDay(14)).toBe(true);
    expect(isRestDay(1)).toBe(false);
    expect(isRestDay(5)).toBe(false);
  });

  // 11. Rest day completion
  it('case 11: rest day completion advances progression correctly', () => {
    const day5CompletedProgression = {
      current_unlocked_day: 6,
      current_phase: 1,
      current_streak: 5,
      last_completed_on: '2026-10-15',
    };

    const completionTime = new Date('2026-10-16T10:00:00');
    const updated = completeDay(6, day5CompletedProgression, completionTime);

    expect(updated.current_unlocked_day).toBe(7);
    expect(updated.current_streak).toBe(6);
    expect(updated.last_completed_on).toBe('2026-10-16');
  });

  // 12. Streak continues across a rest day
  it('case 12: the streak continues across a rest day', () => {
    const fridayTrained = {
      current_unlocked_day: 6,
      current_streak: 5,
      last_completed_on: '2026-10-16',
    };

    // Complete rest day on Saturday (diff = 1 calendar day)
    const saturday = new Date('2026-10-17T11:00:00');
    const streakSat = getStreakAfterCompletion(fridayTrained, saturday);
    expect(streakSat).toBe(6);

    const saturdayProgression = {
      ...fridayTrained,
      current_unlocked_day: 7,
      current_streak: streakSat,
      last_completed_on: '2026-10-17',
    };

    // Complete rest day on Sunday (diff = 1 calendar day)
    const sunday = new Date('2026-10-18T11:00:00');
    const streakSun = getStreakAfterCompletion(saturdayProgression, sunday);
    expect(streakSun).toBe(7);
  });

  // 13. Streak continues with a 2-day gap
  it('case 13: the streak continues with a gap of at most 2 calendar days', () => {
    const progression = {
      current_unlocked_day: 4,
      current_streak: 3,
      last_completed_on: '2026-10-14',
    };

    // Gap of 2 days: completed Oct 14, skipped Oct 15, trained Oct 16
    const streak = getStreakAfterCompletion(progression, new Date('2026-10-16T10:00:00'));
    expect(streak).toBe(4);
  });

  // 14. Streak resets after a 3-day gap
  it('case 14: the streak resets after a 3-day gap', () => {
    const progression = {
      current_unlocked_day: 10,
      current_streak: 9,
      last_completed_on: '2026-10-13',
    };

    // 3 calendar days gap: Oct 13 to Oct 16 -> diff = 3
    const streak = getStreakAfterCompletion(progression, new Date('2026-10-16T10:00:00'));
    expect(streak).toBe(1);
  });

  // 15. Same calendar day completions do not double increment streak
  it('case 15: multiple completions or replays on the same calendar day keep streak unchanged', () => {
    const progression = {
      current_unlocked_day: 5,
      current_streak: 4,
      last_completed_on: '2026-10-16',
    };

    const streak = getStreakAfterCompletion(progression, new Date('2026-10-16T18:00:00'));
    expect(streak).toBe(4);
  });

  // 16. Replaying day 5 after reaching day 40 keeps unlocked day at 40
  it('case 16: replaying day 5 after reaching day 40 keeps the unlocked day at 40', () => {
    const advancedProgression = {
      current_unlocked_day: 40,
      current_phase: 2,
      current_streak: 20,
      last_completed_on: '2026-10-15',
    };

    const updated = completeDay(5, advancedProgression, new Date('2026-10-16T10:00:00'));
    expect(updated.current_unlocked_day).toBe(40);
    expect(updated.current_phase).toBe(2);
    expect(updated.current_streak).toBe(21);
  });

  // 17. Replaying an earlier day is always allowed
  it('case 17: replaying day 5 when reaching day 40 is startable anytime', () => {
    const advancedProgression = {
      current_unlocked_day: 40,
      current_phase: 2,
      current_streak: 20,
      last_completed_on: '2026-10-16',
    };

    // Even on the same day day 40 was completed, earlier days can be replayed
    expect(canStartDay(5, advancedProgression, new Date('2026-10-16T15:00:00'))).toBe(true);
    expect(canStartDay(20, advancedProgression, new Date('2026-10-16T15:00:00'))).toBe(true);
  });

  // 18. Phase identification for curriculum days
  it('case 18: maps day numbers to correct phases', () => {
    expect(getPhaseForDay(1)).toBe(1);
    expect(getPhaseForDay(28)).toBe(1);
    expect(getPhaseForDay(29)).toBe(2);
    expect(getPhaseForDay(56)).toBe(2);
    expect(getPhaseForDay(57)).toBe(3);
    expect(getPhaseForDay(141)).toBe(6);
  });

  // 19. Phase test verification
  it('case 19: verifies test requirements for Phase 1', () => {
    expect(isTestDay(26)).toBe(true);

    const incompleteResults = [
      { phase: 1, test_id: 'p1_plank', passed: true },
    ];
    expect(isPhasePassed(1, incompleteResults)).toBe(false);

    const failedResults = [
      { phase: 1, test_id: 'p1_plank', passed: true },
      { phase: 1, test_id: 'p1_hollow_hold', passed: false },
    ];
    expect(isPhasePassed(1, failedResults)).toBe(false);

    const passedResults = [
      { phase: 1, test_id: 'p1_plank', passed: true },
      { phase: 1, test_id: 'p1_hollow_hold', passed: true },
    ];
    expect(isPhasePassed(1, passedResults)).toBe(true);
  });

  // 20. Failing phase 1 test keeps day 29 locked
  it('case 20: failing the phase 1 test keeps day 29 locked', () => {
    const failedPhase1Results = [
      { phase: 1, test_id: 'p1_plank', passed: true },
      { phase: 1, test_id: 'p1_hollow_hold', passed: false },
    ];

    expect(isPhaseUnlocked(2, failedPhase1Results)).toBe(false);

    const progressionAtEndOfPhase1 = {
      current_unlocked_day: 28,
      current_phase: 1,
      current_streak: 28,
      last_completed_on: '2026-10-15',
    };

    // Completing day 28 with failed test
    const updated = completeDay(28, progressionAtEndOfPhase1, new Date('2026-10-16T10:00:00'), {
      phaseTestResults: failedPhase1Results,
    });

    // Does NOT advance to 29
    expect(updated.current_unlocked_day).toBe(28);
    expect(updated.current_phase).toBe(1);

    // Day 29 remains locked
    const tomorrow = new Date('2026-10-17T10:00:00');
    expect(getDayStatus(29, updated, tomorrow, { phaseTestResults: failedPhase1Results })).toBe('locked');
    expect(canStartDay(29, updated, tomorrow, { phaseTestResults: failedPhase1Results })).toBe(false);
  });

  // 21. Passing phase 1 test unlocks day 29 on next local day
  it('case 21: passing the phase 1 test unlocks day 29 on the next local day', () => {
    const passedPhase1Results = [
      { phase: 1, test_id: 'p1_plank', passed: true },
      { phase: 1, test_id: 'p1_hollow_hold', passed: true },
    ];

    expect(isPhaseUnlocked(2, passedPhase1Results)).toBe(true);

    const progressionAtEndOfPhase1 = {
      current_unlocked_day: 28,
      current_phase: 1,
      current_streak: 28,
      last_completed_on: '2026-10-15',
    };

    const updated = completeDay(28, progressionAtEndOfPhase1, new Date('2026-10-16T10:00:00'), {
      phaseTestResults: passedPhase1Results,
    });

    expect(updated.current_unlocked_day).toBe(29);
    expect(updated.current_phase).toBe(2);

    // Day 29 unlocks on next calendar day
    const nextDay = new Date('2026-10-17T09:00:00');
    expect(getDayStatus(29, updated, nextDay, { phaseTestResults: passedPhase1Results })).toBe('unlocked');
    expect(canStartDay(29, updated, nextDay, { phaseTestResults: passedPhase1Results })).toBe(true);
  });

  // 22. Retest before 48 hours is rejected
  it('case 22: retest before 48 hours is rejected', () => {
    const failureTime = '2026-10-14T10:00:00.000Z';
    const testResults = [
      { phase: 1, test_id: 'p1_plank', passed: false, taken_at: failureTime },
    ];

    // Attempt retest after 24 hours (rejected)
    const after24h = new Date('2026-10-15T10:00:00.000Z');
    expect(canRetestPhase(1, testResults, after24h)).toBe(false);

    // Attempt retest after 47 hours and 59 minutes (rejected)
    const after47h59m = new Date('2026-10-16T09:59:00.000Z');
    expect(canRetestPhase(1, testResults, after47h59m)).toBe(false);
  });

  // 23. Retest at or after 48 hours is allowed
  it('case 23: retest at or after 48 hours is permitted', () => {
    const failureTime = '2026-10-14T10:00:00.000Z';
    const testResults = [
      { phase: 1, test_id: 'p1_plank', passed: false, taken_at: failureTime },
    ];

    // Attempt retest at exactly 48 hours
    const at48h = new Date('2026-10-16T10:00:00.000Z');
    expect(canRetestPhase(1, testResults, at48h)).toBe(true);

    // Attempt retest after 72 hours
    const at72h = new Date('2026-10-17T10:00:00.000Z');
    expect(canRetestPhase(1, testResults, at72h)).toBe(true);
  });

  // 24. Retest for a phase never failed is permitted
  it('case 24: retest is immediately permitted if no prior failures exist for the phase', () => {
    expect(canRetestPhase(1, [], new Date())).toBe(true);

    const passedResults = [
      { phase: 1, test_id: 'p1_plank', passed: true, taken_at: '2026-10-16T10:00:00.000Z' },
    ];
    expect(canRetestPhase(1, passedResults, new Date())).toBe(true);
  });

  // 25. Date helpers: local date formatting and calendar days diff
  it('case 25: date helpers format local date strings and count calendar gaps', () => {
    expect(toLocalDateString(new Date(2026, 9, 16))).toBe('2026-10-16');
    expect(calendarDaysBetween('2026-10-14', '2026-10-16')).toBe(2);
    expect(calendarDaysBetween('2026-10-16', '2026-10-16')).toBe(0);
    expect(calendarDaysBetween('2026-10-16', '2026-10-13')).toBe(-3);
  });

  // 26. Configurable option: requireNextLocalDay = false allows immediate progression
  it('case 26: configurable option allows disabling next local day requirement for testing/dev', () => {
    const completionTime = new Date('2026-10-16T10:00:00');
    const updated = completeDay(1, newUserProgression, completionTime);

    // With requireNextLocalDay: false, Day 2 is unlocked immediately on same day
    expect(getDayStatus(2, updated, completionTime, { requireNextLocalDay: false })).toBe('unlocked');
    expect(canStartDay(2, updated, completionTime, { requireNextLocalDay: false })).toBe(true);
  });
});
