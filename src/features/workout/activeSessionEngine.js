import exercisesData from '../../data/exercises.json';

export function formatCountdown(totalSeconds) {
  const clamped = Math.max(0, Math.ceil(Number(totalSeconds) || 0));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getActiveDurationSeconds(block) {
  if (!block) return 30;
  if (Number(block.holdSeconds) > 0) {
    return Number(block.holdSeconds);
  }
  if (Number(block.reps) > 0) {
    return Math.max(20, Number(block.reps) * 3);
  }
  return 30;
}

export function getBlockTargetText(block) {
  if (!block) return '';
  if (Number(block.holdSeconds) > 0) return `${block.holdSeconds}s hold`;
  if (Number(block.reps) > 0) return `${block.reps} reps`;
  return 'Active set';
}

function findExercise(exerciseId, exercisesList) {
  return (
    exercisesList.find((e) => e.id === exerciseId) || {
      id: exerciseId,
      name: exerciseId,
      type: 'hold',
      media: { type: 'animation', src: '' },
      cues: [],
      safety: '',
    }
  );
}

/**
 * Expands a workout day's blocks into sequential active work & rest steps.
 */
export function buildSessionSteps(dayInfo, exercisesList = exercisesData) {
  if (!dayInfo?.blocks?.length) return [];

  const blocks = dayInfo.blocks;
  const steps = [];

  blocks.forEach((block, bIdx) => {
    const sets = Math.max(1, Number(block.sets) || 1);
    const exercise = findExercise(block.exerciseId, exercisesList);
    const activeDuration = getActiveDurationSeconds(block);
    const targetText = getBlockTargetText(block);
    const restDuration = Math.max(0, Number(block.restSeconds) || 0);

    for (let s = 1; s <= sets; s++) {
      steps.push({
        id: `b${bIdx}-s${s}-work`,
        phase: 'work',
        blockIndex: bIdx,
        totalBlocks: blocks.length,
        setNumber: s,
        totalSets: sets,
        exerciseId: block.exerciseId,
        exercise,
        section: block.section || 'training',
        isHold: Number(block.holdSeconds) > 0,
        reps: block.reps || null,
        holdSeconds: block.holdSeconds || null,
        targetText,
        durationSeconds: activeDuration,
        note: block.note || '',
      });

      const isLastStepOfSession = bIdx === blocks.length - 1 && s === sets;
      if (!isLastStepOfSession && restDuration > 0) {
        const isSameBlockNext = s < sets;
        const nextBlock = isSameBlockNext ? block : blocks[bIdx + 1];
        const nextExercise = isSameBlockNext
          ? exercise
          : findExercise(nextBlock.exerciseId, exercisesList);

        steps.push({
          id: `b${bIdx}-s${s}-rest`,
          phase: 'rest',
          blockIndex: bIdx,
          totalBlocks: blocks.length,
          setNumber: s,
          totalSets: sets,
          exerciseId: nextExercise.id,
          exercise: nextExercise,
          section: nextBlock.section || 'training',
          nextSetNumber: isSameBlockNext ? s + 1 : 1,
          nextTotalSets: Math.max(1, Number(nextBlock.sets) || 1),
          nextTargetText: getBlockTargetText(nextBlock),
          durationSeconds: restDuration,
          note: nextBlock.note || '',
        });
      }
    }
  });

  return steps;
}

export function canSelectSessionStep(targetIndex, highestReachedIndex, totalSteps) {
  if (!Number.isInteger(targetIndex)) return false;
  if (targetIndex < 0 || targetIndex >= totalSteps) return false;
  return targetIndex <= highestReachedIndex;
}

export function getRedoStepIndex(steps = [], currentIndex = 0) {
  if (!Array.isArray(steps) || steps.length === 0) return 0;
  const clampedIdx = Math.max(0, Math.min(steps.length - 1, currentIndex));
  const current = steps[clampedIdx];
  if (!current) return 0;

  let targetBlock = current.blockIndex;
  if (
    current.phase === 'work' &&
    current.setNumber === 1 &&
    current.blockIndex > 0
  ) {
    targetBlock = current.blockIndex - 1;
  }

  const found = steps.findIndex(
    (s) => s.blockIndex === targetBlock && s.phase === 'work'
  );
  return found >= 0 ? found : 0;
}

export function getCompletedExerciseGroups(steps = [], highestReachedIndex = 0) {
  if (!Array.isArray(steps) || steps.length === 0) return [];
  const groups = [];
  const blockMap = new Map();

  steps.forEach((step, idx) => {
    if (step.phase !== 'work') return;
    if (!blockMap.has(step.blockIndex)) {
      const group = {
        blockIndex: step.blockIndex,
        exerciseId: step.exerciseId,
        exerciseName: step.exercise?.name || step.exerciseId,
        items: [],
      };
      blockMap.set(step.blockIndex, group);
      groups.push(group);
    }

    blockMap.get(step.blockIndex).items.push({
      stepIndex: idx,
      step,
      setNumber: step.setNumber,
      isReached: idx <= highestReachedIndex,
      isCompleted: idx < highestReachedIndex,
    });
  });

  return groups;
}
