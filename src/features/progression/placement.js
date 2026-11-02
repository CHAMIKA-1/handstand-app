import phases from '../../data/phases.json';

export const MAX_PLACEMENT_PHASE = 3;

/**
 * Evaluates user inputs for a given phase test against phases.json criteria.
 * @param {number} phaseNumber
 * @param {Record<string, number|string>} inputs Object keyed by test.id or test.exerciseId
 * @returns {{ phase: number, passed: boolean, testResults: Array<{ testId: string, exerciseId: string, value: number, target: number, metric: string, passed: boolean }> }}
 */
export function evaluatePhaseTest(phaseNumber, inputs = {}) {
  const pNum = Number(phaseNumber);
  const phaseDef = phases.find((p) => p.phase === pNum);
  if (!phaseDef || !phaseDef.tests?.length) {
    return { phase: pNum, passed: true, testResults: [] };
  }

  const testResults = phaseDef.tests.map((test) => {
    const rawVal = inputs[test.id] !== undefined ? inputs[test.id] : inputs[test.exerciseId];
    const value = Number(rawVal) || 0;
    const passed = value >= Number(test.target);

    return {
      testId: test.id,
      exerciseId: test.exerciseId,
      value,
      target: test.target,
      metric: test.metric,
      passed,
    };
  });

  const passed = testResults.every((t) => t.passed);
  return { phase: pNum, passed, testResults };
}

/**
 * Calculates placement starting phase and unlocked day.
 * Maximum starting phase is strictly 3 (SRS 3.8: Phase 5 bail-outs must never be skipped).
 * @param {object} phase1Outcome Result of evaluatePhaseTest(1, ...)
 * @param {object} [phase2Outcome] Result of evaluatePhaseTest(2, ...)
 * @returns {{ startingPhase: number, startingUnlockedDay: number, reason: string }}
 */
export function calculatePlacement(phase1Outcome, phase2Outcome = null) {
  if (!phase1Outcome || !phase1Outcome.passed) {
    return {
      startingPhase: 1,
      startingUnlockedDay: 1,
      reason: 'Phase 1 criteria not met. Recommended to start with Phase 1 Foundation.',
    };
  }

  // Phase 1 passed
  if (!phase2Outcome || !phase2Outcome.passed) {
    const phase2Def = phases.find((p) => p.phase === 2);
    const startDay = phase2Def?.startDay || 29;
    return {
      startingPhase: 2,
      startingUnlockedDay: startDay,
      reason: 'Phase 1 passed! Qualified for Phase 2 Wall Plank.',
    };
  }

  // Phase 1 and Phase 2 passed -> Phase 3 (Cap at 3)
  const phase3Def = phases.find((p) => p.phase === 3);
  const startDay = phase3Def?.startDay || 57;
  return {
    startingPhase: Math.min(3, MAX_PLACEMENT_PHASE),
    startingUnlockedDay: startDay,
    reason: 'Phase 1 & 2 passed! Qualified for Phase 3 Wall Walk. (Maximum starting phase is Phase 3).',
  };
}
