import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  ChevronRight,
  Crosshair,
  Gauge,
  HelpCircle,
  Minus,
  Pause,
  Play,
  Plus,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useWakeLock } from '../../hooks/useWakeLock';
import { ProAthleteAnimation } from '../../features/workout/ProAthleteAnimation';
import { StrengthFormAnimation } from '../strength/StrengthFormAnimation';
import { useLanguage } from '../../features/i18n/LanguageContext';
import {
  getSoundEnabled,
  playRestChime,
  setSoundEnabled,
  unlockAudio,
} from '../../features/workout/audioCues';
import {
  playCompleteChime,
  playCountdownBeep,
  triggerHaptic,
} from '../../lib/workoutAudio';
import {
  getVoiceCoachEnabled,
  setVoiceCoachEnabled,
  warmUpVoiceCoach,
  speakCountdownNumber,
  speakHalfwayCue,
  speakRestCompleteCue,
  speakRestStartCue,
  speakStartCue,
} from '../../lib/voiceCoach';
import { triggerCelebrateHaptic, triggerSetHaptic } from '../../lib/haptics';

const FormVideoModal = lazy(() => import('../common/FormVideoModal'));

const READY_DEFAULT_SECONDS = 10;
const REST_PRESETS = [15, 30, 45, 60, 90];
const ALIGNMENT_STORAGE_KEY = 'v8_pro_alignment_overlay';

function readAlignmentPref() {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    return window.localStorage.getItem(ALIGNMENT_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function formatWeight(val) {
  const n = Number(val) || 0;
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '');
}

/**
 * V8 Play Store Reference-Grade 3-Stage Guided Workout Player (Ready To Go -> 50/50 Active -> Royal Blue Rest).
 * Works cleanly for BOTH Handstand (`mode="handstand"`) and 6-Level Strength (`mode="strength"`).
 * Portaled to document.body at z-[9999].
 */
export function GuidedWorkoutPlayerModal({
  open,
  mode = 'strength',
  slowTempo = false,
  items = [],
  onUpdateSet,
  onRequestSwap,
  onCompleteWorkout,
  onClose,
}) {
  const { t, getExerciseSubtitle } = useLanguage();

  const [exIdx, setExIdx] = useState(0);
  const [stage, setStage] = useState('ready'); // 'ready' | 'work' | 'rest'
  const [autoNext, setAutoNext] = useState(true);
  const [animSpeed, setAnimSpeed] = useState(1); // 1 | 0.5
  const [showAlignment, setShowAlignment] = useState(readAlignmentPref);
  const [isPaused, setIsPaused] = useState(false);
  const [audioOn, setAudioOn] = useState(() => getVoiceCoachEnabled() || getSoundEnabled());
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [formModalTarget, setFormModalTarget] = useState(null); // { id, name, animationType, gearBadge }
  const [editRestOpen, setEditRestOpen] = useState(false);
  const [customRestSec, setCustomRestSec] = useState(null);

  // Unified drift-free wall-clock countdown (handles Ready 10s, Active Hold Timer, and Rest Timer)
  const [timerTotal, setTimerTotal] = useState(READY_DEFAULT_SECONDS);
  const [timeLeft, setTimeLeft] = useState(READY_DEFAULT_SECONDS);
  const [timerRunning, setTimerRunning] = useState(false);

  const endAtRef = useRef(0);
  const remainingMsRef = useRef(READY_DEFAULT_SECONDS * 1000);
  const lastCueRef = useRef(-1);
  const halfwayRef = useRef(false);

  useWakeLock(open);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onVoiceChange = (e) => {
      const enabled = Boolean(e.detail?.enabled);
      setAudioOn(enabled || getSoundEnabled());
    };
    window.addEventListener('voice-coach-pref-changed', onVoiceChange);
    return () => window.removeEventListener('voice-coach-pref-changed', onVoiceChange);
  }, []);

  // Lock background page scroll while Guided Player is open
  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Initialize cleanly into Step 2 (`READY TO GO!` 10s countdown) when modal opens
  useEffect(() => {
    if (!open || !items.length) return;
    const firstIncomplete = items.findIndex((it) =>
      (it.sets || []).some((s) => !s.completed)
    );
    const startIdx = firstIncomplete >= 0 ? firstIncomplete : 0;

    setExIdx(startIdx);
    setStage('ready');
    setIsPaused(false);
    setExitConfirmOpen(false);
    setFormModalTarget(null);
    setEditRestOpen(false);
    setTimerTotal(READY_DEFAULT_SECONDS);
    setTimeLeft(READY_DEFAULT_SECONDS);
    remainingMsRef.current = READY_DEFAULT_SECONDS * 1000;
    endAtRef.current = Date.now() + READY_DEFAULT_SECONDS * 1000;
    setTimerRunning(true);
    lastCueRef.current = -1;
    halfwayRef.current = false;
  }, [open, items.length]);

  const safeIdx = Math.max(0, Math.min(Math.max(0, items.length - 1), exIdx));
  const currentItem = items[safeIdx] || items[0] || null;
  const setsList = currentItem?.sets || [];
  const totalSets = Math.max(1, currentItem?.totalSets || setsList.length || 1);
  const nextSetIdx = setsList.findIndex((s) => !s.completed);
  const activeSetIdx = nextSetIdx >= 0 ? nextSetIdx : totalSets - 1;
  const activeSet = setsList[activeSetIdx] || {
    setNumber: activeSetIdx + 1,
    reps: currentItem?.defaultReps || 10,
    weightKg: currentItem?.defaultWeightKg || 0,
    completed: false,
  };
  const allSetsDoneForCurrent = nextSetIdx === -1 && setsList.length > 0;
  const isTimedHold = Boolean(currentItem?.isTimed) || Number(currentItem?.holdSeconds) > 0;

  // Overall progress bar percentage (flush along the 50/50 seam)
  const overallProgressPct = useMemo(() => {
    if (!items.length) return 0;
    let total = 0;
    let done = 0;
    items.forEach((it) => {
      const list = it.sets || [];
      total += Math.max(1, it.totalSets || list.length || 1);
      done += list.filter((s) => s.completed).length;
    });
    if (total === 0) return 0;
    return Math.min(100, Math.max(4, Math.round((done / total) * 100)));
  }, [items]);

  // Compute exact UP NEXT item (for Rest Screen Top 45% live animation & header)
  const upNextData = useMemo(() => {
    if (!currentItem) return null;
    if (nextSetIdx >= 0) {
      return {
        item: currentItem,
        stepLabel: `NEXT ${safeIdx + 1}/${items.length}`,
        subLabel: `Set ${nextSetIdx + 1}/${totalSets}`,
        targetText:
          Number(currentItem.holdSeconds) > 0
            ? formatClock(currentItem.holdSeconds)
            : currentItem.isTimed
              ? formatClock(currentItem.defaultReps || 30)
              : `× ${setsList[nextSetIdx]?.reps ?? currentItem.defaultReps ?? 10}`,
        isNextExercise: false,
      };
    }
    const nextItem = items[safeIdx + 1];
    if (nextItem) {
      return {
        item: nextItem,
        stepLabel: `NEXT ${safeIdx + 2}/${items.length}`,
        subLabel: `Set 1/${nextItem.totalSets || 1}`,
        targetText:
          Number(nextItem.holdSeconds) > 0
            ? formatClock(nextItem.holdSeconds)
            : nextItem.isTimed
              ? formatClock(nextItem.defaultReps || 30)
              : `× ${nextItem.defaultReps ?? 10}`,
        isNextExercise: true,
      };
    }
    return {
      item: currentItem,
      stepLabel: `NEXT ${items.length}/${items.length}`,
      subLabel: t('v6.finishSession'),
      targetText: 'DONE',
      isNextExercise: false,
    };
  }, [currentItem, nextSetIdx, safeIdx, items, totalSets, setsList, t]);

  // Start Active Work Stage cleanly for a given exercise
  const enterWorkStageFor = (targetIdx, shouldAutoStartTimer = true) => {
    const nextI = Math.max(0, Math.min(items.length - 1, targetIdx));
    const item = items[nextI];
    setExIdx(nextI);
    setStage('work');
    setIsPaused(false);
    setEditRestOpen(false);
    lastCueRef.current = -1;
    halfwayRef.current = false;

    const timed = Boolean(item?.isTimed) || Number(item?.holdSeconds) > 0;
    if (timed) {
      const holdDur = Number(item?.holdSeconds) || Number(item?.defaultReps) || 30;
      setTimerTotal(holdDur);
      setTimeLeft(holdDur);
      remainingMsRef.current = holdDur * 1000;
      if (shouldAutoStartTimer) {
        endAtRef.current = Date.now() + holdDur * 1000;
        setTimerRunning(true);
      } else {
        setTimerRunning(false);
      }
    } else {
      setTimerRunning(false);
      setTimerTotal(0);
      setTimeLeft(0);
      remainingMsRef.current = 0;
    }
  };

  // Start Royal Blue Rest Stage cleanly
  const beginRestStage = (seconds) => {
    const dur = Math.max(10, Number(customRestSec ?? seconds) || (mode === 'strength' ? 60 : 45));
    unlockAudio();
    warmUpVoiceCoach();
    setStage('rest');
    setIsPaused(false);
    setEditRestOpen(false);
    setTimerTotal(dur);
    setTimeLeft(dur);
    remainingMsRef.current = dur * 1000;
    endAtRef.current = Date.now() + dur * 1000;
    setTimerRunning(true);
    lastCueRef.current = -1;
    halfwayRef.current = false;
    if (getSoundEnabled()) playRestChime();
    speakRestStartCue();
  };

  // 50ms drift-free wall-clock loop
  useEffect(() => {
    if (!open || !timerRunning || isPaused) return undefined;
    const id = window.setInterval(() => {
      const remMs = endAtRef.current - Date.now();
      if (remMs <= 0) {
        remainingMsRef.current = 0;
        setTimeLeft(0);
        return;
      }
      remainingMsRef.current = remMs;
      const nextSec = Math.ceil(remMs / 1000);
      setTimeLeft((prev) => (prev === nextSec ? prev : nextSec));
    }, 50);
    return () => window.clearInterval(id);
  }, [open, timerRunning, isPaused]);

  // Spoken halfway + final 3-2-1 / 5-4-3-2-1 cues
  useEffect(() => {
    if (!open || !timerRunning || isPaused) return;
    if (
      stage === 'work' &&
      timerTotal >= 20 &&
      timeLeft > 6 &&
      !halfwayRef.current &&
      timeLeft === Math.floor(timerTotal / 2)
    ) {
      halfwayRef.current = true;
      speakHalfwayCue();
    }
    const cueWindow = stage === 'ready' ? 3 : 5;
    if (timeLeft >= 1 && timeLeft <= cueWindow && lastCueRef.current !== timeLeft) {
      lastCueRef.current = timeLeft;
      if (timeLeft <= 3 && (audioOn || getSoundEnabled())) {
        playCountdownBeep(false);
        triggerHaptic(14);
      }
      speakCountdownNumber(timeLeft);
    }
  }, [open, timerRunning, isPaused, stage, timerTotal, timeLeft, audioOn]);

  // Auto-transition when Ready / Hold / Rest hits 0
  useEffect(() => {
    if (!open || !timerRunning || isPaused || timeLeft !== 0) return;

    if (stage === 'ready') {
      if (audioOn || getSoundEnabled()) playCountdownBeep(true);
      speakStartCue(isTimedHold);
      triggerHaptic([20, 30, 20]);
      enterWorkStageFor(safeIdx, true);
      return;
    }

    if (stage === 'work' && isTimedHold && currentItem) {
      triggerHaptic([24, 40, 32]);
      if (audioOn || getSoundEnabled()) playCompleteChime();
      const targetIdx = nextSetIdx >= 0 ? nextSetIdx : activeSetIdx;
      onUpdateSet?.(safeIdx, targetIdx, { completed: true });

      const isFinalSetOverall =
        targetIdx >= totalSets - 1 && safeIdx >= items.length - 1;
      if (isFinalSetOverall) {
        setTimerRunning(false);
        onClose?.();
        onCompleteWorkout?.();
        return;
      }

      beginRestStage(Number(currentItem.restSeconds) || (mode === 'strength' ? 60 : 45));
      return;
    }

    if (stage === 'rest') {
      if (audioOn || getSoundEnabled()) playCountdownBeep(true);
      speakRestCompleteCue();
      triggerHaptic([18, 35, 24]);

      if (autoNext) {
        if (allSetsDoneForCurrent && safeIdx < items.length - 1) {
          enterWorkStageFor(safeIdx + 1, true);
        } else {
          enterWorkStageFor(safeIdx, true);
        }
      } else {
        setTimerRunning(false);
      }
    }
  }, [
    open,
    timerRunning,
    isPaused,
    timeLeft,
    stage,
    isTimedHold,
    currentItem,
    nextSetIdx,
    activeSetIdx,
    safeIdx,
    totalSets,
    items.length,
    autoNext,
    allSetsDoneForCurrent,
    mode,
    audioOn,
    onUpdateSet,
    onClose,
    onCompleteWorkout,
  ]);

  if (!open || !currentItem) return null;

  const handleToggleAudio = () => {
    unlockAudio();
    const next = !audioOn;
    setAudioOn(next);
    setVoiceCoachEnabled(next);
    setSoundEnabled(next);
    triggerSetHaptic();
  };

  const handleTogglePausePlay = () => {
    unlockAudio();
    warmUpVoiceCoach();
    triggerSetHaptic();
    if (stage === 'work' && isTimedHold) {
      if (!timerRunning) {
        const dur = timeLeft > 0 ? timeLeft : Number(currentItem.holdSeconds) || 30;
        setTimerTotal(Math.max(timerTotal, dur));
        setTimeLeft(dur);
        remainingMsRef.current = dur * 1000;
        endAtRef.current = Date.now() + dur * 1000;
        setIsPaused(false);
        setTimerRunning(true);
        return;
      }
      if (!isPaused) {
        remainingMsRef.current = Math.max(0, endAtRef.current - Date.now());
        setIsPaused(true);
      } else {
        endAtRef.current = Date.now() + Math.max(100, remainingMsRef.current);
        setIsPaused(false);
      }
      return;
    }
    // For rep-based sets, center button toggles animation play/pause cleanly
    setIsPaused((p) => !p);
  };

  const handleAddReadySeconds = (deltaSec) => {
    unlockAudio();
    triggerSetHaptic();
    const baseMs = Math.max(0, endAtRef.current - Date.now());
    const nextMs = Math.min(90000, baseMs + deltaSec * 1000);
    const nextSec = Math.ceil(nextMs / 1000);
    remainingMsRef.current = nextMs;
    endAtRef.current = Date.now() + nextMs;
    setTimeLeft(nextSec);
    setTimerTotal((prev) => Math.max(prev, nextSec));
    setTimerRunning(true);
    setIsPaused(false);
    lastCueRef.current = -1;
  };

  const handleAddRestSeconds = (deltaSec) => {
    unlockAudio();
    triggerSetHaptic();
    const baseMs = timerRunning
      ? Math.max(0, endAtRef.current - Date.now())
      : remainingMsRef.current;
    const nextMs = Math.max(5000, baseMs + deltaSec * 1000);
    const nextSec = Math.ceil(nextMs / 1000);
    remainingMsRef.current = nextMs;
    endAtRef.current = Date.now() + nextMs;
    setTimeLeft(nextSec);
    setTimerTotal((prev) => Math.max(prev, nextSec));
    setTimerRunning(true);
    setIsPaused(false);
    lastCueRef.current = -1;
  };

  const handleSelectRestPreset = (sec) => {
    unlockAudio();
    triggerSetHaptic();
    setCustomRestSec(sec);
    setTimerTotal(sec);
    setTimeLeft(sec);
    remainingMsRef.current = sec * 1000;
    endAtRef.current = Date.now() + sec * 1000;
    setTimerRunning(true);
    setIsPaused(false);
    setEditRestOpen(false);
    lastCueRef.current = -1;
  };

  const handleSkipRest = () => {
    triggerSetHaptic();
    setTimerRunning(false);
    setEditRestOpen(false);
    if (allSetsDoneForCurrent && safeIdx < items.length - 1) {
      enterWorkStageFor(safeIdx + 1, true);
    } else {
      enterWorkStageFor(safeIdx, true);
    }
  };

  const handleCompleteSetOrAdvance = () => {
    unlockAudio();
    warmUpVoiceCoach();
    if (allSetsDoneForCurrent) {
      if (safeIdx < items.length - 1) {
        triggerSetHaptic();
        enterWorkStageFor(safeIdx + 1, true);
      } else {
        triggerCelebrateHaptic();
        setTimerRunning(false);
        onClose?.();
        onCompleteWorkout?.();
      }
      return;
    }

    const targetIdx = nextSetIdx >= 0 ? nextSetIdx : activeSetIdx;
    triggerSetHaptic();
    onUpdateSet?.(safeIdx, targetIdx, { completed: true });

    const isVeryLastSetOfWorkout =
      targetIdx >= totalSets - 1 && safeIdx >= items.length - 1;

    if (isVeryLastSetOfWorkout) {
      triggerHaptic([24, 40, 32]);
      if (audioOn || getSoundEnabled()) playCompleteChime();
      setTimerRunning(false);
      onClose?.();
      onCompleteWorkout?.();
    } else {
      triggerHaptic(18);
      beginRestStage(Number(currentItem.restSeconds) || (mode === 'strength' ? 60 : 45));
    }
  };

  const adjustActiveReps = (delta) => {
    triggerSetHaptic();
    const cur = Number(activeSet?.reps) || 0;
    const nextVal = Math.max(1, Math.min(600, cur + delta));
    onUpdateSet?.(safeIdx, activeSetIdx, { reps: nextVal });
  };

  const adjustActiveWeight = (delta) => {
    triggerSetHaptic();
    const cur = Number(activeSet?.weightKg) || 0;
    const nextVal = Math.max(0, Math.min(300, Math.round((cur + delta) * 2) / 2));
    onUpdateSet?.(safeIdx, activeSetIdx, { weightKg: nextVal });
  };

  // Ready ring geometry (112px crisp Royal Blue ring)
  const readyRingSize = 112;
  const readyStroke = 7;
  const readyRadius = (readyRingSize - readyStroke) / 2;
  const readyCirc = 2 * Math.PI * readyRadius;
  const readyPct = timerTotal > 0 ? Math.max(0, Math.min(100, (timeLeft / timerTotal) * 100)) : 0;
  const readyOffset = readyCirc - (readyPct / 100) * readyCirc;

  // Render clean studio animation for any given item (Breath Cue & Alignment Line strictly opt-in for full views)
  const renderStudioAnimation = (
    item,
    playingFlag,
    restPreview = false,
    { breathCue = false, alignment = false } = {}
  ) => {
    if (!item) return null;
    if (item.animationType === 'strength') {
      return (
        <StrengthFormAnimation
          exerciseId={item.id}
          exerciseName={item.name}
          defaultPlaying={playingFlag}
          defaultSpeed={animSpeed}
          slowTempo={slowTempo}
          showControls={false}
          minimal={true}
          showBreathCue={breathCue}
          showAlignment={alignment}
        />
      );
    }
    return (
      <ProAthleteAnimation
        exerciseId={item.id}
        exerciseName={item.name}
        isPlaying={playingFlag}
        isRest={restPreview}
        defaultSpeed={animSpeed}
        showControls={false}
        minimal={true}
        showBreathCue={breathCue}
        showAlignment={alignment}
      />
    );
  };

  const handleToggleAlignment = () => {
    triggerSetHaptic();
    setShowAlignment((prev) => {
      const next = !prev;
      try {
        window.localStorage?.setItem(ALIGNMENT_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const sinhalaSub = getExerciseSubtitle(currentItem.id);
  const coachingCueText =
    sinhalaSub ||
    currentItem.cue ||
    currentItem.notes ||
    t('v83.defaultCue');
  const compactMetaLine =
    mode === 'strength'
      ? `${t('v6.setOf', { current: activeSetIdx + 1, total: totalSets })}${
          currentItem.gearBadge ? ` • ${currentItem.gearBadge}` : ''
        }`
      : t('v6.setOf', { current: activeSetIdx + 1, total: totalSets });

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-[#F5F7FA] text-[#111827] flex justify-center select-none overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Guided Workout Player"
    >
      <div className="w-full max-w-lg h-[100dvh] bg-white sm:border-x sm:border-[#E8EDF5] flex flex-col overflow-hidden relative">
        {/* Inline Clean Exit Confirmation Bar */}
        {exitConfirmOpen && (
          <div className="absolute inset-x-4 top-[max(0.85rem,env(safe-area-inset-top,0px))] z-40 rounded-2xl bg-white border border-[#E8EDF5] shadow-lg px-4 py-3 flex items-center justify-between gap-3">
            <p className="text-sm font-bold text-[#111827]">{t('v6.exitPrompt')}</p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setExitConfirmOpen(false)}
                className="px-3.5 py-2 rounded-full bg-[#F1F4F9] text-[#111827] text-xs font-bold"
              >
                {t('v6.stayBtn')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  onClose?.();
                }}
                className="px-3.5 py-2 rounded-full bg-[#111827] text-white text-xs font-bold"
              >
                {t('v6.exitBtn')}
              </button>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* STAGE 1 (STEP 2): READY TO GO! PREP SCREEN                           */}
        {/* ==================================================================== */}
        {stage === 'ready' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            {/* TOP 50%: Pure Uncluttered Studio Animation (Light #F8FAFC / Night #162033) */}
            <div className="relative flex-1 basis-1/2 min-h-0 bg-[#F8FAFC] v8-studio-stage flex items-center justify-center overflow-hidden transition-colors duration-200">
              <div className="w-full h-full max-w-[380px] p-4 pt-14 flex items-center justify-center">
                {renderStudioAnimation(currentItem, true, false)}
              </div>

              {/* Minimal Corner Circular Icons */}
              <div className="absolute inset-x-4 top-[max(0.85rem,env(safe-area-inset-top,0px))] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setExitConfirmOpen(true)}
                  aria-label="Back"
                  className="w-10 h-10 rounded-full bg-white/90 border border-[#E8EDF5] text-[#111827] flex items-center justify-center transition-colors hover:bg-white"
                >
                  <ArrowLeft size={18} strokeWidth={2.2} />
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setFormModalTarget({
                        id: currentItem.id,
                        name: currentItem.name,
                        animationType: currentItem.animationType,
                        gearBadge: currentItem.animGearBadge || currentItem.gearBadge,
                      })
                    }
                    aria-label={t('v6.watchForm')}
                    className="w-10 h-10 rounded-full bg-white/90 border border-[#E8EDF5] text-[#111827] flex items-center justify-center transition-colors hover:bg-white"
                  >
                    <HelpCircle size={18} strokeWidth={2} />
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleAudio}
                    aria-label={audioOn ? 'Mute sound' : 'Enable sound'}
                    className="w-10 h-10 rounded-full bg-white/90 border border-[#E8EDF5] text-[#111827] flex items-center justify-center transition-colors hover:bg-white"
                  >
                    {audioOn ? <Volume2 size={18} strokeWidth={2} /> : <VolumeX size={18} strokeWidth={2} className="text-[#9CA3AF]" />}
                  </button>
                </div>
              </div>
            </div>

            {/* BOTTOM 50%: Pure White Ready Stack */}
            <div className="flex-1 basis-1/2 min-h-0 bg-white border-t border-[#E8EDF5] px-6 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom,0px))] flex flex-col items-center justify-between text-center">
              <div className="space-y-2">
                <h2 className="text-2xl font-extrabold text-[#0D5BFF] tracking-tight uppercase">
                  {t('v8.readyToGo')}
                </h2>
                <div className="flex items-center justify-center gap-1.5">
                  <p className="text-base font-bold text-[#111827] leading-snug">
                    {currentItem.name}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setFormModalTarget({
                        id: currentItem.id,
                        name: currentItem.name,
                        animationType: currentItem.animationType,
                        gearBadge: currentItem.animGearBadge || currentItem.gearBadge,
                      })
                    }
                    aria-label={t('v6.watchForm')}
                    className="w-6 h-6 rounded-full bg-[#F1F4F9] text-[#6B7280] hover:text-[#111827] flex items-center justify-center shrink-0"
                  >
                    <HelpCircle size={14} strokeWidth={2} />
                  </button>
                </div>
                {sinhalaSub && (
                  <p className="text-xs text-[#6B7280] line-clamp-1">{sinhalaSub}</p>
                )}
              </div>

              {/* Large 112px Circular Progress Ring + Flanking +15s / Skip */}
              <div className="w-full max-w-xs flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => handleAddReadySeconds(15)}
                  className="h-11 px-4 rounded-full bg-[#F1F4F9] hover:bg-[#E8EDF5] text-[#111827] text-sm font-bold tabular-nums transition-colors"
                >
                  +15s
                </button>

                <div className="relative w-[112px] h-[112px] shrink-0 flex items-center justify-center">
                  <svg width={readyRingSize} height={readyRingSize} className="-rotate-90">
                    <circle
                      cx={readyRingSize / 2}
                      cy={readyRingSize / 2}
                      r={readyRadius}
                      fill="none"
                      stroke="#E8EDF5"
                      strokeWidth={readyStroke}
                    />
                    <circle
                      cx={readyRingSize / 2}
                      cy={readyRingSize / 2}
                      r={readyRadius}
                      fill="none"
                      stroke="#0D5BFF"
                      strokeWidth={readyStroke}
                      strokeLinecap="round"
                      strokeDasharray={readyCirc}
                      strokeDashoffset={readyOffset}
                      className="svg-ring-smooth"
                    />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-4xl font-extrabold text-[#111827] tabular-nums">
                    {timeLeft}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    unlockAudio();
                    warmUpVoiceCoach();
                    triggerSetHaptic();
                    enterWorkStageFor(safeIdx, true);
                  }}
                  aria-label="Skip countdown"
                  className="h-11 px-4 rounded-full bg-[#F1F4F9] hover:bg-[#E8EDF5] text-[#0D5BFF] text-sm font-bold inline-flex items-center gap-0.5 transition-colors"
                >
                  <span>{t('v8.skipBtn')}</span>
                  <ChevronRight size={16} strokeWidth={2.5} />
                </button>
              </div>

              <p className="text-xs font-medium text-[#9CA3AF] tabular-nums">
                {t('v6.exerciseOf', { current: safeIdx + 1, total: items.length })}
              </p>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* STAGE 2 (STEP 3): 50/50 ZERO-CLUTTER ACTIVE PLAYER                   */}
        {/* ==================================================================== */}
        {stage === 'work' && (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            {/* TOP 50%: Pure Studio Animation Canvas (Light #F8FAFC / Night #162033) */}
            <div className="relative flex-1 basis-1/2 min-h-0 bg-[#F8FAFC] v8-studio-stage flex items-center justify-center overflow-hidden transition-colors duration-200">
              <div className="w-full h-full max-w-[380px] p-4 pt-14 flex items-center justify-center">
                {renderStudioAnimation(currentItem, !isPaused, false, {
                  breathCue: true,
                  alignment: showAlignment,
                })}
              </div>

              {/* Minimal Translucent Circular Corner Icons */}
              <div className="absolute inset-x-4 top-[max(0.85rem,env(safe-area-inset-top,0px))] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setExitConfirmOpen(true)}
                  aria-label="Back"
                  className="w-10 h-10 rounded-full bg-white/90 border border-[#E8EDF5] text-[#111827] flex items-center justify-center transition-colors hover:bg-white"
                >
                  <ArrowLeft size={18} strokeWidth={2.2} />
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleToggleAlignment}
                    aria-pressed={showAlignment}
                    aria-label={t('v85.alignmentToggle')}
                    title={t('v85.alignmentToggle')}
                    className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors ${
                      showAlignment
                        ? 'bg-[#0D5BFF] border-[#0D5BFF] text-white'
                        : 'bg-white/90 border-[#E8EDF5] text-[#111827] hover:bg-white'
                    }`}
                  >
                    <Crosshair size={17} strokeWidth={2.1} />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setFormModalTarget({
                        id: currentItem.id,
                        name: currentItem.name,
                        animationType: currentItem.animationType,
                        gearBadge: currentItem.animGearBadge || currentItem.gearBadge,
                      })
                    }
                    aria-label={t('v6.watchForm')}
                    className="w-10 h-10 rounded-full bg-white/90 border border-[#E8EDF5] text-[#111827] flex items-center justify-center transition-colors hover:bg-white"
                  >
                    <HelpCircle size={18} strokeWidth={2} />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      triggerSetHaptic();
                      setAnimSpeed((s) => (s === 1 ? 0.5 : 1));
                    }}
                    aria-label={animSpeed === 1 ? 'Switch to 0.5x speed' : 'Switch to 1x speed'}
                    className={`h-10 px-3 rounded-full border text-xs font-bold tabular-nums inline-flex items-center gap-1 transition-colors ${
                      animSpeed === 0.5
                        ? 'bg-[#0D5BFF] border-[#0D5BFF] text-white'
                        : 'bg-white/90 border-[#E8EDF5] text-[#111827] hover:bg-white'
                    }`}
                  >
                    <Gauge size={13} strokeWidth={2} />
                    <span>{animSpeed === 0.5 ? '0.5x' : '1x'}</span>
                  </button>

                  {mode === 'strength' && currentItem.canSwap && onRequestSwap && (
                    <button
                      type="button"
                      onClick={() => onRequestSwap(safeIdx)}
                      aria-label={t('v6.swapBtn')}
                      className="w-10 h-10 rounded-full bg-white/90 border border-[#E8EDF5] text-[#111827] flex items-center justify-center transition-colors hover:bg-white"
                    >
                      <ArrowLeftRight size={16} strokeWidth={2} />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleToggleAudio}
                    aria-label={audioOn ? 'Mute sound' : 'Enable sound'}
                    className="w-10 h-10 rounded-full bg-white/90 border border-[#E8EDF5] text-[#111827] flex items-center justify-center transition-colors hover:bg-white"
                  >
                    {audioOn ? <Volume2 size={18} strokeWidth={2} /> : <VolumeX size={18} strokeWidth={2} className="text-[#9CA3AF]" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Thin 3px Royal Blue Workout Progress Bar flush along the 50/50 seam */}
            <div className="shrink-0 h-[3px] w-full bg-[#E8EDF5]">
              <div
                className="h-full bg-[#0D5BFF] transition-all duration-300"
                style={{ width: `${overallProgressPct}%` }}
              />
            </div>

            {/* BOTTOM 50%: Pure White Zero-Clutter Focal Controls */}
            <div className="flex-1 basis-1/2 min-h-0 bg-white px-6 pt-3.5 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] flex flex-col justify-between">
              {/* 1. Live 1-Line Coaching Cue Pill + Exercise Title + Single Metadata Line */}
              <div className="text-center space-y-1">
                {coachingCueText && (
                  <div className="flex justify-center mb-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setFormModalTarget({
                          id: currentItem.id,
                          name: currentItem.name,
                          animationType: currentItem.animationType,
                          gearBadge: currentItem.animGearBadge || currentItem.gearBadge,
                        })
                      }
                      aria-label={t('v6.watchForm')}
                      className="max-w-full inline-flex items-start justify-center gap-1.5 bg-[#F0F6FF] hover:bg-[#E0EEFF] border border-[#DBEAFE] text-[#1E40AF] rounded-2xl px-3.5 py-1.5 text-xs font-semibold leading-snug text-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5BFF]/30"
                    >
                      <Sparkles size={14} strokeWidth={2.2} className="shrink-0 mt-0.5 text-[#0D5BFF]" />
                      <span className="line-clamp-2">{coachingCueText}</span>
                    </button>
                  </div>
                )}
                <div className="flex items-center justify-center gap-1.5">
                  <h2 className="text-xl font-extrabold text-[#111827] tracking-tight leading-tight">
                    {currentItem.name}
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      setFormModalTarget({
                        id: currentItem.id,
                        name: currentItem.name,
                        animationType: currentItem.animationType,
                        gearBadge: currentItem.animGearBadge || currentItem.gearBadge,
                      })
                    }
                    aria-label={t('v6.watchForm')}
                    className="w-6 h-6 rounded-full bg-[#F1F4F9] text-[#6B7280] hover:text-[#111827] flex items-center justify-center shrink-0"
                  >
                    <HelpCircle size={14} strokeWidth={2} />
                  </button>
                </div>
                <p className="text-xs font-semibold text-[#6B7280] tabular-nums">
                  {compactMetaLine}
                </p>
              </div>

              {/* 2. Central Focal Counter (Huge 00:30 OR Bold XX REPS + Royal Blue Complete Set) */}
              <div className="flex flex-col items-center justify-center space-y-3.5 my-1">
                {isTimedHold ? (
                  <div className="text-center space-y-1">
                    <div className="text-6xl font-extrabold text-[#111827] tracking-tight tabular-nums leading-none">
                      {formatClock(timeLeft)}
                    </div>
                    {allSetsDoneForCurrent && (
                      <button
                        type="button"
                        onClick={handleCompleteSetOrAdvance}
                        className="mt-2 h-11 px-6 rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white text-sm font-bold inline-flex items-center gap-1.5"
                      >
                        <span>
                          {safeIdx < items.length - 1
                            ? t('v6.nextExercise')
                            : t('v6.finishSession')}
                        </span>
                        <ChevronRight size={16} />
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="w-full space-y-3">
                    <div className="flex items-center justify-center gap-5">
                      {mode === 'strength' && (
                        <button
                          type="button"
                          onClick={() => adjustActiveReps(-1)}
                          aria-label="Decrease reps"
                          className="w-10 h-10 rounded-full bg-[#F1F4F9] hover:bg-[#E8EDF5] text-[#111827] flex items-center justify-center transition-colors"
                        >
                          <Minus size={16} strokeWidth={2.4} />
                        </button>
                      )}

                      <div className="text-center">
                        <span className="text-5xl font-extrabold text-[#111827] tracking-tight tabular-nums leading-none">
                          {mode === 'strength'
                            ? `${activeSet?.reps ?? 10}`
                            : currentItem.repsLabel || `${totalSets} sets`}
                        </span>
                        {mode === 'strength' && (
                          <span className="ml-2 text-lg font-extrabold text-[#6B7280] uppercase tracking-wide">
                            REPS
                          </span>
                        )}
                      </div>

                      {mode === 'strength' && (
                        <button
                          type="button"
                          onClick={() => adjustActiveReps(1)}
                          aria-label="Increase reps"
                          className="w-10 h-10 rounded-full bg-[#F1F4F9] hover:bg-[#E8EDF5] text-[#111827] flex items-center justify-center transition-colors"
                        >
                          <Plus size={16} strokeWidth={2.4} />
                        </button>
                      )}
                    </div>

                    {/* Subtle inline weight adjuster only when strength weight > 0 */}
                    {mode === 'strength' && Number(activeSet?.weightKg) > 0 && (
                      <div className="flex items-center justify-center gap-2 text-xs font-semibold text-[#6B7280] tabular-nums">
                        <button
                          type="button"
                          onClick={() => adjustActiveWeight(-0.5)}
                          aria-label="Decrease weight"
                          className="w-6 h-6 rounded-full bg-[#F1F4F9] text-[#111827] flex items-center justify-center"
                        >
                          <Minus size={11} />
                        </button>
                        <span>{formatWeight(activeSet.weightKg)} kg</span>
                        <button
                          type="button"
                          onClick={() => adjustActiveWeight(0.5)}
                          aria-label="Increase weight"
                          className="w-6 h-6 rounded-full bg-[#F1F4F9] text-[#111827] flex items-center justify-center"
                        >
                          <Plus size={11} />
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleCompleteSetOrAdvance}
                      className="w-full h-[52px] rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white font-bold text-base flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform"
                    >
                      <Check size={18} strokeWidth={2.8} />
                      <span>
                        {allSetsDoneForCurrent
                          ? safeIdx < items.length - 1
                            ? t('v6.nextExercise')
                            : t('v6.finishSession')
                          : t('v6.completeSetBtn', { set: activeSetIdx + 1 })}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {/* 3. Compact Auto Next Toggle + Thumb-Friendly Media Row */}
              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-[#6B7280]">
                    {t('v8.autoNext')}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoNext}
                    onClick={() => {
                      triggerSetHaptic();
                      setAutoNext((v) => !v);
                    }}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                      autoNext ? 'bg-[#0D5BFF]' : 'bg-[#E5E7EB]'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                        autoNext ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Bottom Media Row: SkipBack (64px) | Wide Pause/Play | SkipForward (64px) */}
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={safeIdx === 0}
                    onClick={() => {
                      triggerSetHaptic();
                      enterWorkStageFor(safeIdx - 1, true);
                    }}
                    aria-label={t('v6.prevExercise')}
                    className="w-16 h-16 rounded-2xl bg-[#F1F4F9] hover:bg-[#E8EDF5] text-[#111827] flex items-center justify-center disabled:opacity-35 transition-colors shrink-0"
                  >
                    <SkipBack size={22} strokeWidth={2.2} />
                  </button>

                  <button
                    type="button"
                    onClick={handleTogglePausePlay}
                    aria-label={isPaused || (isTimedHold && !timerRunning) ? 'Play' : 'Pause'}
                    className={`flex-1 h-16 rounded-2xl flex items-center justify-center gap-2 font-bold text-base transition-colors ${
                      isPaused || (isTimedHold && !timerRunning)
                        ? 'bg-[#0D5BFF] text-white'
                        : 'bg-[#F1F4F9] hover:bg-[#E8EDF5] text-[#111827]'
                    }`}
                  >
                    {isPaused || (isTimedHold && !timerRunning) ? (
                      <Play size={24} fill="currentColor" />
                    ) : (
                      <Pause size={24} fill="currentColor" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      triggerSetHaptic();
                      if (safeIdx < items.length - 1) {
                        enterWorkStageFor(safeIdx + 1, true);
                      } else {
                        setTimerRunning(false);
                        onClose?.();
                        onCompleteWorkout?.();
                      }
                    }}
                    aria-label={t('v6.nextExercise')}
                    className="w-16 h-16 rounded-2xl bg-[#F1F4F9] hover:bg-[#E8EDF5] text-[#111827] flex items-center justify-center transition-colors shrink-0"
                  >
                    <SkipForward size={22} strokeWidth={2.2} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* STAGE 3 (STEP 4): BOLD ROYAL BLUE REST SCREEN                        */}
        {/* ==================================================================== */}
        {stage === 'rest' && (
          <div className="flex-1 flex flex-col h-full bg-[#F8FAFC] overflow-hidden">
            {/* TOP 45%: Live Studio Preview of NEXT Exercise */}
            <div className="relative h-[45%] min-h-0 bg-[#F8FAFC] flex items-center justify-center overflow-hidden">
              <div className="w-full h-full max-w-[360px] p-4 pt-14 flex items-center justify-center">
                {renderStudioAnimation(upNextData?.item || currentItem, true, true)}
              </div>

              <div className="absolute inset-x-4 top-[max(0.85rem,env(safe-area-inset-top,0px))] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setExitConfirmOpen(true)}
                  aria-label="Back"
                  className="w-10 h-10 rounded-full bg-white/90 border border-[#E8EDF5] text-[#111827] flex items-center justify-center"
                >
                  <ArrowLeft size={18} strokeWidth={2.2} />
                </button>
                <button
                  type="button"
                  onClick={handleToggleAudio}
                  aria-label={audioOn ? 'Mute sound' : 'Enable sound'}
                  className="w-10 h-10 rounded-full bg-white/90 border border-[#E8EDF5] text-[#111827] flex items-center justify-center"
                >
                  {audioOn ? <Volume2 size={18} strokeWidth={2} /> : <VolumeX size={18} strokeWidth={2} className="text-[#9CA3AF]" />}
                </button>
              </div>
            </div>

            {/* BOTTOM 55%: Bold Royal Blue Sheet */}
            <div className="h-[55%] min-h-0 bg-gradient-to-b from-[#0D5BFF] to-[#0047E1] rounded-t-[28px] text-white px-6 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] flex flex-col justify-between">
              {/* Top Bar: NEXT X/Y + Next Exercise Name | Target */}
              {upNextData && (
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-white/75 tabular-nums">
                      {upNextData.stepLabel} • {upNextData.subLabel}
                    </p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <p className="text-base font-bold text-white truncate">
                        {upNextData.item?.name}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setFormModalTarget({
                            id: upNextData.item.id,
                            name: upNextData.item.name,
                            animationType: upNextData.item.animationType,
                            gearBadge: upNextData.item.animGearBadge || upNextData.item.gearBadge,
                          })
                        }
                        aria-label={t('v6.watchForm')}
                        className="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0"
                      >
                        <HelpCircle size={13} strokeWidth={2.2} />
                      </button>
                    </div>
                  </div>

                  <span className="text-base font-extrabold text-white/95 tabular-nums shrink-0 pt-3">
                    {upNextData.targetText}
                  </span>
                </div>
              )}

              {/* Center: REST + Huge White Countdown + Inline Edit Rest Time */}
              <div className="text-center space-y-2.5 my-1">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/80">
                  {t('v8.restLabel')}
                </p>
                <div className="text-6xl font-extrabold text-white tracking-tight tabular-nums leading-none">
                  {formatClock(timeLeft)}
                </div>

                {editRestOpen ? (
                  <div className="inline-flex items-center gap-1.5 bg-white/15 rounded-full p-1">
                    {REST_PRESETS.map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => handleSelectRestPreset(sec)}
                        className={`px-2.5 py-1 rounded-full text-xs font-bold tabular-nums transition-colors ${
                          (customRestSec ?? timerTotal) === sec
                            ? 'bg-white text-[#0D5BFF]'
                            : 'text-white hover:bg-white/15'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      triggerSetHaptic();
                      setEditRestOpen(true);
                    }}
                    className="inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors"
                  >
                    {t('v8.editRestTime')}
                  </button>
                )}
              </div>

              {/* Bottom Two Equal-Height Large Pills: +20s | Skip */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleAddRestSeconds(20)}
                  className="h-14 rounded-full bg-white/20 hover:bg-white/30 text-white font-bold text-base tabular-nums transition-colors"
                >
                  +20s
                </button>
                <button
                  type="button"
                  onClick={handleSkipRest}
                  className="h-14 rounded-full bg-white hover:bg-white/95 text-[#0D5BFF] font-extrabold text-base transition-colors"
                >
                  {t('v8.skipBtn')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* In-Player Watch Form Breakdown Modal */}
        {formModalTarget && (
          <Suspense fallback={null}>
            <FormVideoModal
              open={true}
              onClose={() => setFormModalTarget(null)}
              exerciseId={formModalTarget.id}
              exerciseName={formModalTarget.name}
              animationType={formModalTarget.animationType}
              gearBadgeLabel={formModalTarget.gearBadge}
              slowTempo={slowTempo}
            />
          </Suspense>
        )}
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}

export default GuidedWorkoutPlayerModal;
