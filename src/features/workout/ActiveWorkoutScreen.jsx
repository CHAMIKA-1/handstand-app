import { useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getDayInfo, getDayStatus } from '../progression/progression';
import { useProgression } from '../progression/useProgression';
import { useAuth } from '../auth/useAuth';
import { saveWorkoutCheckin } from '../health/trackingRepo';
import { buildSessionSteps } from './activeSessionEngine';
import { useActiveWorkoutController } from './useActiveWorkoutController';
import { ExerciseMedia } from './ExerciseMedia';
import { ActiveWorkoutHeader } from './ActiveWorkoutHeader';
import { ActiveWorkoutTimer } from './ActiveWorkoutTimer';
import { CompletedStepsDrawer } from './CompletedStepsDrawer';
import { SessionCompleteCard } from './SessionCompleteCard';
import { WorkoutCuesPanel } from './WorkoutCuesPanel';

export function ActiveWorkoutScreen() {
  const { dayNumber } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const dayNum = Number(dayNumber);
  const dayInfo = getDayInfo(dayNum);

  const { progression, phaseTestResults, completeTrainingDay } = useProgression();
  const steps = useMemo(() => buildSessionSteps(dayInfo), [dayInfo]);

  const ctrl = useActiveWorkoutController({
    steps,
    dayNum,
    dayInfo,
    progression,
    completeTrainingDay,
  });

  if (!dayInfo || steps.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-4">
        <p className="text-sm text-zinc-400">No active exercises found for Day {dayNumber}.</p>
        <button type="button" onClick={() => navigate(`/day/${dayNum}`)} className="min-h-[44px] px-4 py-2 bg-zinc-800 text-zinc-200 rounded-xl text-xs font-semibold">
          Back to Day Overview
        </button>
      </div>
    );
  }

  const dayStatus = getDayStatus(dayNum, progression, new Date(), { phaseTestResults });
  const initialReplayRef = useRef(null);
  if (initialReplayRef.current === null) {
    initialReplayRef.current = dayStatus === 'completed';
  }
  const isReplayMode = Boolean(initialReplayRef.current);

  if (ctrl.isSessionDone) {
    return (
      <SessionCompleteCard
        dayInfo={dayInfo}
        exerciseCount={dayInfo.blocks?.length || 0}
        streak={ctrl.finalStreak}
        isReplay={isReplayMode}
        unlockedDay={progression?.current_unlocked_day || dayNum + 1}
        saving={ctrl.saving}
        saveError={ctrl.saveError}
        onSaveCheckin={async (checkin) => {
          if (user?.id) await saveWorkoutCheckin(user.id, checkin);
          navigate('/');
        }}
        onReturnHome={() => navigate('/')}
      />
    );
  }

  if (dayStatus === 'locked') {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-4">
        <p className="text-sm text-rose-300">Day {dayNum} is currently locked.</p>
        <button type="button" onClick={() => navigate('/')} className="min-h-[44px] px-4 py-2 bg-zinc-800 text-zinc-200 rounded-xl text-xs font-semibold">
          Return to Workout Plan
        </button>
      </div>
    );
  }

  const { currentStep } = ctrl;
  const overallPct = Math.round(((ctrl.stepIndex + 1) / steps.length) * 100);
  const currentExercise = currentStep.exercise;
  const isRest = currentStep.phase === 'rest';
  const totalDuration = (currentStep.durationSeconds || 0) + (isRest ? ctrl.addedRestSeconds : 0);

  return (
    <div className="flex-1 flex flex-col space-y-3.5 pb-4">
      <ActiveWorkoutHeader
        dayNumber={dayNum}
        blockIndex={currentStep.blockIndex}
        totalBlocks={currentStep.totalBlocks}
        stepNumber={ctrl.stepIndex + 1}
        totalSteps={steps.length}
        overallPct={overallPct}
        soundOn={ctrl.soundOn}
        onToggleSound={ctrl.toggleSound}
        onExit={() => navigate(`/day/${dayNum}`)}
      />

      <ExerciseMedia
        key={`${currentExercise.id}-${ctrl.animResetKey}`}
        exercise={currentExercise}
        isPlaying={ctrl.isRunning}
        isRest={isRest}
        nextLabel={isRest ? `${currentExercise.name} • ${currentStep.nextTargetText}` : ''}
      />

      <ActiveWorkoutTimer
        step={currentStep}
        timeLeft={ctrl.timeLeft}
        totalDuration={totalDuration}
        isRunning={ctrl.isRunning}
        onToggleRun={ctrl.toggleRun}
        onReset={ctrl.resetCurrentStep}
        onSkipNext={ctrl.advanceStep}
        onAddRest={isRest ? ctrl.addRest15Seconds : null}
      />

      <CompletedStepsDrawer
        steps={steps}
        stepIndex={ctrl.stepIndex}
        highestReachedIndex={ctrl.highestReachedIndex}
        onSelectStep={ctrl.selectReachedStep}
        onReturnToFurthest={() => ctrl.selectReachedStep(ctrl.highestReachedIndex)}
      />

      <WorkoutCuesPanel
        exercise={currentExercise}
        note={currentStep.note}
        isRest={isRest}
        canGoPrev={ctrl.stepIndex > 0}
        onPreviousStep={() => ctrl.selectReachedStep(ctrl.stepIndex - 1)}
        canRedo={ctrl.highestReachedIndex > 0 || ctrl.timeLeft < currentStep.durationSeconds}
        onRedoExercise={ctrl.redoCurrentOrPrevExercise}
      />
    </div>
  );
}
