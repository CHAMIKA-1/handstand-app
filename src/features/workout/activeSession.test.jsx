import { describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import workoutPlan from '../../data/workoutPlan.json';
import exercises from '../../data/exercises.json';
import exerciseAnimations from '../../data/exerciseAnimations.json';
import {
  buildSessionSteps,
  formatCountdown,
  getActiveDurationSeconds,
  canSelectSessionStep,
  getRedoStepIndex,
  getCompletedExerciseGroups,
} from './activeSessionEngine';
import { ExerciseMedia } from './ExerciseMedia';
import { ProAthleteAnimation } from './ProAthleteAnimation';
import { ProAthleteStage } from './ProAthleteStage';
import { ActiveWorkoutHeader } from './ActiveWorkoutHeader';
import { CompletedStepsDrawer } from './CompletedStepsDrawer';
import { WorkoutCuesPanel } from './WorkoutCuesPanel';
import { PostWorkoutCheckinForm } from './PostWorkoutCheckinForm';
import { CheckinHistoryCard } from '../health/CheckinHistoryCard';
import {
  formatHoldTenths,
  computeHoldStats,
  isNewPersonalBest,
  buildProgressChartData,
} from './freestandingEngine';
import { FreestandingProgressChart } from './FreestandingProgressChart';
import { FreestandingStopwatchCard } from './FreestandingStopwatchCard';
import { useWakeLock } from './useWakeLock';
import {
  getSoundEnabled,
  setSoundEnabled,
  unlockAudio,
  playCountdownBeep,
  playGoChime,
  playRestChime,
  playCompletionTone,
  playStartCue,
} from './audioCues';
import {
  buildTaperedLimbPath,
  buildTorsoPath,
  getMuscleTargets,
  getAlignmentGuide,
} from './silhouetteGeometry';
import { ActiveWorkoutTimer } from './ActiveWorkoutTimer';
import { ActiveWorkoutScreen } from './ActiveWorkoutScreen';

describe('Active Workout Session Engine', () => {
  it('formats countdown seconds into MM:SS', () => {
    expect(formatCountdown(0)).toBe('00:00');
    expect(formatCountdown(5)).toBe('00:05');
    expect(formatCountdown(30)).toBe('00:30');
    expect(formatCountdown(60)).toBe('01:00');
    expect(formatCountdown(95)).toBe('01:35');
  });

  it('computes active duration accurately for hold and rep blocks', () => {
    expect(getActiveDurationSeconds({ holdSeconds: 45 })).toBe(45);
    expect(getActiveDurationSeconds({ reps: 10 })).toBe(30);
    expect(getActiveDurationSeconds({ reps: 5 })).toBe(20);
  });

  it('expands Day 1 blocks into sequential work and rest intervals', () => {
    const day1 = workoutPlan.find((d) => d.day === 1);
    expect(day1).toBeDefined();

    const steps = buildSessionSteps(day1);
    // Day 1 has: wrist_prep (1 set + 1 rest), plank (3 sets + 3 rests), hollow_hold (3 sets + 3 rests),
    // glute_bridge (3 sets + 3 rests), scapular_pushups (3 sets + 3 rests),
    // shoulder_stretch (1 set + 1 rest), wrist_stretch (1 set, rest=0 -> no trailing rest)
    expect(steps.length).toBe(29);

    // First step: Wrist Preparation work
    expect(steps[0].phase).toBe('work');
    expect(steps[0].exercise.id).toBe('wrist_prep');
    expect(steps[0].exercise.name).toBe('Wrist Preparation');
    expect(steps[0].durationSeconds).toBe(30);

    // Second step: 30s rest previewing Plank
    expect(steps[1].phase).toBe('rest');
    expect(steps[1].durationSeconds).toBe(30);
    expect(steps[1].exercise.id).toBe('plank');

    // Third step: Plank set 1 of 3 (30s hold)
    expect(steps[2].phase).toBe('work');
    expect(steps[2].exercise.id).toBe('plank');
    expect(steps[2].isHold).toBe(true);
    expect(steps[2].durationSeconds).toBe(30);
    expect(steps[2].setNumber).toBe(1);
    expect(steps[2].totalSets).toBe(3);

    // Final step: Wrist Stretch (work, no trailing rest)
    const lastStep = steps[steps.length - 1];
    expect(lastStep.phase).toBe('work');
    expect(lastStep.exercise.id).toBe('wrist_stretch');
  });

  it('provides animation keyframes for every exercise in exercises.json', () => {
    for (const ex of exercises) {
      const anim = exerciseAnimations[ex.id];
      expect(anim, `Missing animation keyframes for ${ex.id}`).toBeDefined();
      expect(Array.isArray(anim.frames)).toBe(true);
      expect(anim.frames.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('Active workout components are defined functional components', () => {
    expect(typeof ActiveWorkoutScreen).toBe('function');
    expect(typeof ActiveWorkoutTimer).toBe('function');
    expect(typeof ExerciseMedia).toBe('function');
    expect(typeof ProAthleteAnimation).toBe('function');
    expect(typeof ProAthleteStage).toBe('function');
  });

  it('silhouetteGeometry generates organic anatomical paths, muscle targets, and alignment guides', () => {
    const limb = buildTaperedLimbPath([100, 60], [100, 100], 5, 3, 0.8);
    expect(limb).toContain('M ');
    expect(limb).toContain('Q ');
    expect(limb.endsWith('Z')).toBe(true);

    const torso = buildTorsoPath([150, 74], [110, 86]);
    expect(torso).toContain('M ');
    expect(torso).toContain('Q ');

    const mockPose = {
      shoulder: [150, 74],
      hand: [150, 126],
      hip: [110, 86],
      knee: [80, 106],
      foot: [50, 126],
    };
    const muscles = getMuscleTargets(mockPose, ['core', 'shoulders', 'wrists']);
    expect(muscles).toHaveLength(3);
    expect(muscles[0].key).toBe('core');
    expect(muscles[1].x).toBe(150);

    const bodyLine = getAlignmentGuide(mockPose, 'bodyLine');
    expect(bodyLine.kind).toBe('line');
    expect(bodyLine.x1).toBe(150);

    const lowBack = getAlignmentGuide(mockPose, 'lowBackFloor', 126);
    expect(lowBack.kind).toBe('floorContact');
  });

  it('ProAthleteAnimation synchronizes active work, paused freeze, and slow-mo rest cadence preview', () => {
    const activeHtml = renderToString(
      <ProAthleteAnimation exerciseId="plank" exerciseName="Plank" isPlaying={true} isRest={false} />
    );
    expect(activeHtml).toContain('PRO FORM GUIDE');
    expect(activeHtml).toContain('athlete-muscle-glow');
    expect(activeHtml).toContain('animation-play-state:running');
    expect(activeHtml).toContain('<polygon'); // perspective mat

    const pausedHtml = renderToString(
      <ProAthleteAnimation exerciseId="plank" exerciseName="Plank" isPlaying={false} isRest={false} />
    );
    expect(pausedHtml).toContain('PAUSED');
    expect(pausedHtml).toContain('animation-play-state:paused');

    const restHtml = renderToString(
      <ProAthleteAnimation exerciseId="wall_plank" exerciseName="Wall Plank" isPlaying={true} isRest={true} />
    );
    expect(restHtml).toContain('SLOW-MO PREVIEW');
    expect(restHtml).toContain('athlete-cadence-ring');
    expect(restHtml).toContain('url(#wallLeftGrad)'); // crisp wall plane
  });

  it('ExerciseMedia renders animated SVG form guide for animation exercises and HTML5 video attributes for video exercises', () => {
    const wristPrep = exercises.find((e) => e.id === 'wrist_prep');
    const animHtml = renderToString(<ExerciseMedia exercise={wristPrep} isPlaying={true} />);
    expect(animHtml).toContain('<svg');
    expect(animHtml).toContain('Wrist Preparation');

    const videoExercise = {
      id: 'plank',
      name: 'Plank',
      media: { type: 'video', src: 'https://example.com/plank.mp4' },
    };
    const videoHtml = renderToString(<ExerciseMedia exercise={videoExercise} isPlaying={true} />);
    expect(videoHtml).toContain('<video');
    expect(videoHtml).toContain('autoplay');
    expect(videoHtml).toContain('loop');
    expect(videoHtml).toContain('muted');
    expect(videoHtml).toContain('playsinline');
  });

  it('ActiveWorkoutTimer renders live countdown, controls, and rest interval labels', () => {
    const workStep = {
      phase: 'work',
      setNumber: 1,
      totalSets: 3,
      targetText: '30s hold',
      durationSeconds: 30,
      isHold: true,
    };
    const workHtml = renderToString(
      <ActiveWorkoutTimer
        step={workStep}
        timeLeft={25}
        isRunning={true}
        onToggleRun={() => {}}
        onReset={() => {}}
        onSkipNext={() => {}}
      />
    );
    expect(workHtml).toContain('00:25');
    expect(workHtml).toContain('Active Set');
    expect(workHtml).toContain('Pause');
    expect(workHtml).toContain('Reset');
    expect(workHtml).toContain('Next');

    const restStep = {
      phase: 'rest',
      nextSetNumber: 2,
      nextTotalSets: 3,
      nextTargetText: '30s hold',
      durationSeconds: 60,
      exercise: { name: 'Plank' },
    };
    const restHtml = renderToString(
      <ActiveWorkoutTimer
        step={restStep}
        timeLeft={60}
        isRunning={false}
        onToggleRun={() => {}}
        onReset={() => {}}
        onSkipNext={() => {}}
      />
    );
    expect(restHtml).toContain('01:00');
    expect(restHtml).toContain('Rest Interval');
    expect(restHtml).toContain('Start');
    expect(restHtml).toContain('Skip Rest');
  });

  it('audioCues and useWakeLock fail silently in non-browser/unsupported environments', () => {
    expect(typeof useWakeLock).toBe('function');
    expect(getSoundEnabled()).toBe(true);
    expect(() => setSoundEnabled(false)).not.toThrow();
    expect(unlockAudio()).toBe(false);
    expect(() => playCountdownBeep()).not.toThrow();
    expect(() => playCountdownBeep(3)).not.toThrow();
    expect(() => playCountdownBeep(1)).not.toThrow();
    expect(() => playGoChime()).not.toThrow();
    expect(() => playRestChime()).not.toThrow();
    expect(() => playCompletionTone()).not.toThrow();
    expect(() => playStartCue()).not.toThrow();
  });

  it('ActiveWorkoutHeader renders sound toggle, exit button, and step progress', () => {
    const headerOn = renderToString(
      <ActiveWorkoutHeader
        dayNumber={1}
        blockIndex={0}
        totalBlocks={7}
        stepNumber={1}
        totalSteps={29}
        overallPct={3}
        soundOn={true}
        onToggleSound={() => {}}
        onExit={() => {}}
      />
    );
    expect(headerOn).toContain('Sound On');
    expect(headerOn).toContain('Day 1');
    expect(headerOn).toContain('Step 1/29');

    const headerOff = renderToString(
      <ActiveWorkoutHeader
        dayNumber={1}
        blockIndex={1}
        totalBlocks={7}
        stepNumber={3}
        totalSteps={29}
        overallPct={10}
        soundOn={false}
        onToggleSound={() => {}}
        onExit={() => {}}
      />
    );
    expect(headerOff).toContain('Sound Off');
  });

  it('Rest +15s button adjusts progress total smoothly and hides on active work sets', () => {
    const workStep = {
      id: 'w1',
      phase: 'work',
      setNumber: 1,
      totalSets: 3,
      targetText: '30s hold',
      durationSeconds: 30,
      isHold: true,
    };
    const workHtml = renderToString(
      <ActiveWorkoutTimer
        step={workStep}
        timeLeft={20}
        totalDuration={30}
        isRunning={true}
        onToggleRun={() => {}}
        onReset={() => {}}
        onSkipNext={() => {}}
        onAddRest={null}
      />
    );
    expect(workHtml).not.toContain('Add 15 seconds to rest');

    const restStep = {
      id: 'r1',
      phase: 'rest',
      nextSetNumber: 2,
      nextTotalSets: 3,
      nextTargetText: '30s hold',
      durationSeconds: 60,
      exercise: { name: 'Plank' },
    };
    const restHtml = renderToString(
      <ActiveWorkoutTimer
        step={restStep}
        timeLeft={45}
        totalDuration={75}
        isRunning={true}
        onToggleRun={() => {}}
        onReset={() => {}}
        onSkipNext={() => {}}
        onAddRest={() => {}}
      />
    );
    expect(restHtml).toContain('Add 15 seconds to rest');
    expect(restHtml).toContain('15s');
    expect(restHtml).toContain('width:40%');
  });

  it('triggers peripheral 3-2-1 flash overlay during final 3 seconds on active & rest phases', () => {
    const workStep = {
      id: 'w-flash',
      phase: 'work',
      setNumber: 1,
      totalSets: 2,
      targetText: '20s hold',
      durationSeconds: 20,
      isHold: true,
    };
    const workFlashHtml = renderToString(
      <ActiveWorkoutTimer
        step={workStep}
        timeLeft={2}
        totalDuration={20}
        isRunning={true}
        onToggleRun={() => {}}
        onReset={() => {}}
        onSkipNext={() => {}}
      />
    );
    expect(workFlashHtml).toContain('timer-flash-work');
    expect(workFlashHtml).toContain('Hold • 2');

    const restStep = {
      id: 'r-flash',
      phase: 'rest',
      nextSetNumber: 2,
      nextTotalSets: 2,
      nextTargetText: '20s hold',
      durationSeconds: 30,
      exercise: { name: 'Plank' },
    };
    const restFlashHtml = renderToString(
      <ActiveWorkoutTimer
        step={restStep}
        timeLeft={1}
        totalDuration={30}
        isRunning={true}
        onToggleRun={() => {}}
        onReset={() => {}}
        onSkipNext={() => {}}
      />
    );
    expect(restFlashHtml).toContain('timer-flash-rest');
    expect(restFlashHtml).toContain('Rest • 1');

    const quietHtml = renderToString(
      <ActiveWorkoutTimer
        step={workStep}
        timeLeft={5}
        totalDuration={20}
        isRunning={true}
        onToggleRun={() => {}}
        onReset={() => {}}
        onSkipNext={() => {}}
      />
    );
    expect(quietHtml).not.toContain('timer-flash-work');
  });

  it('enforces strict forward lock and backtrack/redo completed exercise helpers', () => {
    const day1 = workoutPlan.find((d) => d.day === 1);
    const steps = buildSessionSteps(day1);

    expect(canSelectSessionStep(0, 0, steps.length)).toBe(true);
    expect(canSelectSessionStep(1, 0, steps.length)).toBe(false);
    expect(canSelectSessionStep(2, 4, steps.length)).toBe(true);
    expect(canSelectSessionStep(4, 4, steps.length)).toBe(true);
    expect(canSelectSessionStep(5, 4, steps.length)).toBe(false);
    expect(canSelectSessionStep(-1, 4, steps.length)).toBe(false);

    const firstSecondBlockWorkIdx = steps.findIndex(
      (s) => s.blockIndex === 1 && s.phase === 'work' && s.setNumber === 1
    );
    expect(getRedoStepIndex(steps, firstSecondBlockWorkIdx)).toBe(0);

    const groups = getCompletedExerciseGroups(steps, 2);
    const flatItems = groups.flatMap((g) => g.items);
    expect(flatItems.some((item) => item.isReached)).toBe(true);
    expect(flatItems.some((item) => !item.isReached)).toBe(true);

    const drawerHtml = renderToString(
      <CompletedStepsDrawer
        steps={steps}
        stepIndex={0}
        highestReachedIndex={3}
        onSelectStep={() => {}}
        onReturnToFurthest={() => {}}
      />
    );
    expect(drawerHtml).toContain('Completed Exercises');
    expect(drawerHtml).toContain('Resume Step 4');

    const cuesHtml = renderToString(
      <WorkoutCuesPanel
        exercise={steps[0].exercise}
        note=""
        isRest={false}
        canGoPrev={true}
        onPreviousStep={() => {}}
        canRedo={true}
        onRedoExercise={() => {}}
      />
    );
    expect(cuesHtml).toContain('Redo Exercise');
    expect(cuesHtml).toContain('Prev Step');
  });

  it('renders PostWorkoutCheckinForm and CheckinHistoryCard cleanly', () => {
    const formHtml = renderToString(
      <PostWorkoutCheckinForm
        dayNumber={3}
        parentSaving={false}
        onSaveCheckin={async () => {}}
        onSkipReturn={() => {}}
      />
    );
    expect(formHtml).toContain('Post-Workout Check-in');
    expect(formHtml).toContain('Easy');
    expect(formHtml).toContain('Just Right');
    expect(formHtml).toContain('Hard');
    expect(formHtml).toContain('No Pain');
    expect(formHtml).toContain('Mild Tightness');
    expect(formHtml).toContain('Sore');

    const historyHtml = renderToString(
      <CheckinHistoryCard
        checkins={[
          {
            id: 'c1',
            day_number: 3,
            session_date: '2026-11-28',
            difficulty: 'Just Right',
            wrist_comfort: 'No Pain',
            note: 'Strong wall balance today',
          },
        ]}
      />
    );
    expect(historyHtml).toContain('Day 3');
    expect(historyHtml).toContain('Just Right');
    expect(historyHtml).toContain('No Pain');
    expect(historyHtml).toContain('Strong wall balance today');
  });

  it('freestanding hold engine formats tenths, detects PBs, and builds SVG chart data', () => {
    expect(formatHoldTenths(0)).toBe('00.0s');
    expect(formatHoldTenths(3450)).toBe('03.4s');
    expect(formatHoldTenths(14820)).toBe('14.8s');
    expect(formatHoldTenths(61290)).toBe('61.2s');

    const sampleHolds = [
      { id: 'h1', duration_sec: 4.5, logged_date: '2026-11-20', created_at: '2026-11-20T10:00:00Z' },
      { id: 'h2', duration_sec: 12.0, logged_date: '2026-11-22', created_at: '2026-11-22T10:00:00Z' },
      { id: 'h3', duration_sec: 8.5, logged_date: '2026-11-24', created_at: '2026-11-24T10:00:00Z' },
    ];
    const stats = computeHoldStats(sampleHolds);
    expect(stats).toEqual({
      allTimePbSec: 12,
      recentAvgSec: 8.3,
      totalLogged: 3,
    });

    expect(isNewPersonalBest(15.2, sampleHolds)).toBe(true);
    expect(isNewPersonalBest(12.0, sampleHolds)).toBe(false);
    expect(isNewPersonalBest(3.0, [])).toBe(true);

    const chart = buildProgressChartData(sampleHolds);
    expect(chart.points).toHaveLength(3);
    expect(chart.linePath).toContain('M ');
    expect(chart.areaPath).toContain('Z');

    const chartHtml = renderToString(<FreestandingProgressChart holds={sampleHolds} />);
    expect(chartHtml).toContain('All-Time PB');
    expect(chartHtml).toContain('12.0s');
    expect(chartHtml).toContain('Recent Avg');
    expect(chartHtml).toContain('Total Holds');
    expect(chartHtml).toContain('Freestanding handstand hold progression graph');

    const stopwatchReviewHtml = renderToString(
      <FreestandingStopwatchCard
        mode="review"
        prepLeft={5}
        elapsedMs={0}
        capturedMs={18500}
        isNewPb={true}
        isLivePbPace={false}
        previousPbSec={12}
        saving={false}
        soundOn={true}
        onToggleSound={() => {}}
        onStartPrep={() => {}}
        onCancelPrep={() => {}}
        onStopHold={() => {}}
        onDiscard={() => {}}
        onSaveHold={() => {}}
      />
    );
    expect(stopwatchReviewHtml).toContain('New Personal Best (PB)!');
    expect(stopwatchReviewHtml).toContain('18.5s');
    expect(stopwatchReviewHtml).toContain('Save Hold');
  });
});
