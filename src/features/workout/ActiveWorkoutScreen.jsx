import { useEffect, useMemo, useRef, useState } from 'react';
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
import {
  WristReadinessBadge,
  WristReadinessModal,
  getTodayWristReadiness,
} from '../../components/workout/WristReadinessModal';
import {
  getVoiceCoachEnabled,
  setVoiceCoachEnabled,
  speakCountdownNumber,
  speakHalfwayCue,
  speakRestStartCue,
  speakStartCue,
} from '../../lib/voiceCoach';
import { getSoundEnabled, playCountdownBeep } from './audioCues';
import { triggerSetHaptic } from '../../lib/haptics';

export function ActiveWorkoutScreen() {
  const { dayNumber } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const dayNum = Number(dayNumber);
  const dayInfo = getDayInfo(dayNum);

  const { progression, phaseTestResults, completeTrainingDay } = useProgression();
  const steps = useMemo(() => buildSessionSteps(dayInfo), [dayInfo]);

  const [voiceOn, setVoiceOn] = useState(() => getVoiceCoachEnabled());
  const [wristStatus, setWristStatus] = useState(() => getTodayWristReadiness(user?.id));
  const [wristModalOpen, setWristModalOpen] = useState(() =>
    Boolean(user?.id && !getTodayWristReadiness(user?.id))
  );

  const ctrl = useActiveWorkoutController({
    steps,
    dayNum,
    dayInfo,
    progression,
    completeTrainingDay,
    pausedByModal: wristModalOpen,
  });

  const lastSpokenStepRef = useRef(-1);
  const lastPrepKeyRef = useRef('');
  const halfwaySpokenStepRef = useRef(-1);
  const lastSpokenCountRef = useRef('');

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onVoiceChange = (e) => setVoiceOn(Boolean(e.detail?.enabled));
    window.addEventListener('voice-coach-pref-changed', onVoiceChange);
    return () => window.removeEventListener('voice-coach-pref-changed', onVoiceChange);
  }, []);

  // Tick-locked Voice Coach cues synced strictly to prepLeft (3-2-1-GO!) and timeLeft (5-4-3-2-1)
  useEffect(() => {
    if (!ctrl.isRunning || ctrl.isSessionDone || !ctrl.currentStep || wristModalOpen) return;
    const step = ctrl.currentStep;
    const totalDur = step.durationSeconds || 0;

    // 1. Prep countdown phase (3, 2, 1)
    if (ctrl.prepLeft >= 1 && ctrl.prepLeft <= 3) {
      const prepKey = `${ctrl.stepIndex}-prep-${ctrl.prepLeft}`;
      if (lastPrepKeyRef.current !== prepKey) {
        lastPrepKeyRef.current = prepKey;
        if (getSoundEnabled()) playCountdownBeep(ctrl.prepLeft);
        speakCountdownNumber(ctrl.prepLeft);
        triggerSetHaptic();
      }
      return;
    }

    // 2. Exact transition into active work (GO!/Hold!) or rest step
    if (lastSpokenStepRef.current !== ctrl.stepIndex) {
      lastSpokenStepRef.current = ctrl.stepIndex;
      if (step.phase === 'rest') {
        speakRestStartCue();
      } else {
        speakStartCue(step.exercise?.type === 'hold');
        triggerSetHaptic();
      }
    }

    // 3. Halfway cue (only >= 20s and strictly before final 5s window)
    if (
      step.phase === 'work' &&
      totalDur >= 20 &&
      ctrl.timeLeft > 6 &&
      halfwaySpokenStepRef.current !== ctrl.stepIndex &&
      ctrl.timeLeft === Math.floor(totalDur / 2)
    ) {
      halfwaySpokenStepRef.current = ctrl.stepIndex;
      speakHalfwayCue();
    }

    // 4. Final 5, 4, 3, 2, 1 spoken once per integer second
    if (ctrl.timeLeft >= 1 && ctrl.timeLeft <= 5) {
      const key = `${ctrl.stepIndex}-${ctrl.timeLeft}`;
      if (lastSpokenCountRef.current !== key) {
        lastSpokenCountRef.current = key;
        speakCountdownNumber(ctrl.timeLeft);
      }
    }
  }, [
    ctrl.isRunning,
    ctrl.isSessionDone,
    ctrl.currentStep,
    ctrl.stepIndex,
    ctrl.prepLeft,
    ctrl.timeLeft,
    wristModalOpen,
  ]);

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
        voiceOn={voiceOn}
        onToggleVoice={() => setVoiceCoachEnabled(!voiceOn)}
        onExit={() => navigate(`/day/${dayNum}`)}
      />

      <div className="flex items-center justify-end">
        <WristReadinessBadge
          status={wristStatus}
          onClick={() => setWristModalOpen(true)}
        />
      </div>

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
        prepLeft={ctrl.prepLeft}
        goFlash={ctrl.goFlash}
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

      <WristReadinessModal
        open={wristModalOpen}
        userId={user?.id}
        initialStatus={wristStatus}
        onSelectStatus={setWristStatus}
        onClose={() => setWristModalOpen(false)}
        onBackToWorkouts={() => navigate('/')}
      />
    </div>
  );
}


export default ActiveWorkoutScreen;
