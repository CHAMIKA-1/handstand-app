import { describe, it, expect } from 'vitest';
import { evaluatePhaseTest, calculatePlacement, MAX_PLACEMENT_PHASE } from './placement';

describe('evaluatePhaseTest', () => {
  it('correctly passes Phase 1 when targets are met or exceeded', () => {
    // Phase 1: plank >= 60s, hollow_hold >= 30s
    const result = evaluatePhaseTest(1, {
      p1_plank: 60,
      p1_hollow_hold: 35,
    });

    expect(result.phase).toBe(1);
    expect(result.passed).toBe(true);
    expect(result.testResults).toHaveLength(2);
    expect(result.testResults.every((t) => t.passed)).toBe(true);
  });

  it('fails Phase 1 when one target is below criteria', () => {
    const result = evaluatePhaseTest(1, {
      p1_plank: 59, // target 60
      p1_hollow_hold: 30, // target 30
    });

    expect(result.passed).toBe(false);
    expect(result.testResults.find((t) => t.testId === 'p1_plank').passed).toBe(false);
    expect(result.testResults.find((t) => t.testId === 'p1_hollow_hold').passed).toBe(true);
  });

  it('resolves inputs by exerciseId as well as testId', () => {
    const result = evaluatePhaseTest(1, {
      plank: 70,
      hollow_hold: 40,
    });

    expect(result.passed).toBe(true);
  });

  it('correctly evaluates Phase 2 tests (wall plank and pike pushups)', () => {
    // Phase 2: wall_plank >= 40s, pike_pushups >= 8 reps
    const failResult = evaluatePhaseTest(2, {
      p2_wall_plank: 40,
      p2_pike_pushups: 7, // needs 8
    });
    expect(failResult.passed).toBe(false);

    const passResult = evaluatePhaseTest(2, {
      p2_wall_plank: 45,
      p2_pike_pushups: 10,
    });
    expect(passResult.passed).toBe(true);
  });
});

describe('calculatePlacement', () => {
  it('places at Phase 1, Day 1 when Phase 1 fails or is null', () => {
    const failedPhase1 = evaluatePhaseTest(1, { p1_plank: 30, p1_hollow_hold: 20 });
    const placement = calculatePlacement(failedPhase1);

    expect(placement.startingPhase).toBe(1);
    expect(placement.startingUnlockedDay).toBe(1);
  });

  it('places at Phase 2, Day 29 when Phase 1 passes and Phase 2 is not taken', () => {
    const passedPhase1 = evaluatePhaseTest(1, { p1_plank: 60, p1_hollow_hold: 30 });
    const placement = calculatePlacement(passedPhase1, null);

    expect(placement.startingPhase).toBe(2);
    expect(placement.startingUnlockedDay).toBe(29);
  });

  it('places at Phase 2, Day 29 when Phase 1 passes and Phase 2 fails', () => {
    const passedPhase1 = evaluatePhaseTest(1, { p1_plank: 65, p1_hollow_hold: 35 });
    const failedPhase2 = evaluatePhaseTest(2, { p2_wall_plank: 30, p2_pike_pushups: 5 });
    const placement = calculatePlacement(passedPhase1, failedPhase2);

    expect(placement.startingPhase).toBe(2);
    expect(placement.startingUnlockedDay).toBe(29);
  });

  it('places at Phase 3, Day 57 when Phase 1 and Phase 2 both pass', () => {
    const passedPhase1 = evaluatePhaseTest(1, { p1_plank: 60, p1_hollow_hold: 30 });
    const passedPhase2 = evaluatePhaseTest(2, { p2_wall_plank: 40, p2_pike_pushups: 8 });
    const placement = calculatePlacement(passedPhase1, passedPhase2);

    expect(placement.startingPhase).toBe(3);
    expect(placement.startingUnlockedDay).toBe(57);
  });

  it('strictly caps maximum starting phase at 3 (SRS 3.8 / bail-out requirement)', () => {
    expect(MAX_PLACEMENT_PHASE).toBe(3);

    const passedPhase1 = evaluatePhaseTest(1, { p1_plank: 90, p1_hollow_hold: 60 });
    const passedPhase2 = evaluatePhaseTest(2, { p2_wall_plank: 60, p2_pike_pushups: 15 });
    const placement = calculatePlacement(passedPhase1, passedPhase2);

    expect(placement.startingPhase).toBeLessThanOrEqual(3);
  });
});
