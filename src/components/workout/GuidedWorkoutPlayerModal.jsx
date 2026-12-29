import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeftRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  History,
  Mic,
  MicOff,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import { useWakeLock } from '../../features/workout/useWakeLock';
import { ProAthleteAnimation } from '../../features/workout/ProAthleteAnimation';
import { StrengthFormAnimation } from '../strength/StrengthFormAnimation';
import { useLanguage } from '../../features/i18n/LanguageContext';
import {
  getSoundEnabled,
  playCompletionTone,
  playCountdownBeep,
  playGoChime,
  playRestChime,
  unlockAudio,
} from '../../features/workout/audioCues';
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

const PREP_SECONDS = 3;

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
 * Full-Screen Commercial Guided Workout Player (Nike Training Club / Hevy style).
 * Works cleanly for BOTH Handstand (`mode="handstand"`) and 6-Level Strength (`mode="strength"`).
 * Portaled to document.body at z-[9999].
 */
export function GuidedWorkoutPlayerModal({
  open,
  mode = 'strength',
  sessionTitle = 'Guided Workout',
  levelBadge = '',
  slowTempo = false,
  items = [],
  onUpdateSet,
  onRequestSwap,
  onCompleteWorkout,
  onClose,
}) {
  const { t, getExerciseSubtitle } = useLanguage();

  const [exIdx, setExIdx] = useState(0);
  const [stage, setStage] = useState('work'); // 'work' | 'rest'
  const [voiceOn, setVoiceOn] = useState(() => getVoiceCoachEnabled());
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [checkPopKey, setCheckPopKey] = useState(0);

  // Unified drift-free wall-clock timer (handles 3-2-1-Go Hold Timer AND Rest Countdown)
  const [timerTotal, setTimerTotal] = useState(60);
  const [timeLeft, setTimeLeft] = useState(60);
  const [prepLeft, setPrepLeft] = useState(0);
  const [goBanner, setGoBanner] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);

  const endAtRef = useRef(0);
  const remainingMsRef = useRef(60000);
  const lastPrepRef = useRef(-1);
  const lastCueRef = useRef(-1);
  const halfwayRef = useRef(false);

  useWakeLock(open);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onVoiceChange = (e) => setVoiceOn(Boolean(e.detail?.enabled));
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

  // Jump cleanly to first incomplete exercise when player opens
  useEffect(() => {
    if (!open || !items.length) return;
    const firstIncomplete = items.findIndex((it) =>
      (it.sets || []).some((s) => !s.completed)
    );
    const startIdx = firstIncomplete >= 0 ? firstIncomplete : 0;
    const firstItem = items[startIdx];
    const holdDur = Number(firstItem?.holdSeconds) || 0;
    const initDur = holdDur > 0 ? holdDur : Number(firstItem?.restSeconds) || 75;

    setExIdx(startIdx);
    setStage('work');
    setExitConfirmOpen(false);
    setFormModalOpen(false);
    setTimerTotal(initDur);
    setTimeLeft(initDur);
    setPrepLeft(0);
    setGoBanner(false);
    remainingMsRef.current = initDur * 1000;
    setTimerRunning(false);
    lastPrepRef.current = -1;
    lastCueRef.current = -1;
    halfwayRef.current = false;
  }, [open]);

  useEffect(() => {
    if (!goBanner) return undefined;
    const id = window.setTimeout(() => setGoBanner(false), 750);
    return () => window.clearTimeout(id);
  }, [goBanner]);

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
  const primaryColor =
    currentItem?.primaryColor || (mode === 'strength' ? '#F59E0B' : '#39FF14');
  const secondaryColor = currentItem?.secondaryColor || '#06B6D4';

  // Compute exact "Up Next" target for the Rest screen
  const upNextInfo = useMemo(() => {
    if (!currentItem) return null;
    if (nextSetIdx >= 0) {
      return {
        label: `Set ${nextSetIdx + 1} of ${totalSets}`,
        title: currentItem.name,
        gearBadge: currentItem.gearBadge || currentItem.repsLabel || '',
        isNewExercise: false,
      };
    }
    const nextItem = items[safeIdx + 1];
    if (nextItem) {
      return {
        label: `Next Exercise (${safeIdx + 2}/${items.length}) • Set 1/${nextItem.totalSets || 1}`,
        title: nextItem.name,
        gearBadge: nextItem.gearBadge || nextItem.repsLabel || '',
        isNewExercise: true,
      };
    }
    return {
      label: 'Final Step',
      title: t('v6.finishSession'),
      gearBadge: '+100 XP',
      isNewExercise: false,
    };
  }, [currentItem, nextSetIdx, totalSets, items, safeIdx, t]);

  // 50ms drift-free wall-clock loop
  useEffect(() => {
    if (!open || !timerRunning) return undefined;
    const id = window.setInterval(() => {
      const remMs = endAtRef.current - Date.now();
      if (prepLeft > 0) {
        if (remMs <= 0) {
          const holdDur = Number(currentItem?.holdSeconds) || Number(activeSet?.reps) || 30;
          setPrepLeft(0);
          setGoBanner(true);
          setTimerTotal(holdDur);
          setTimeLeft(holdDur);
          remainingMsRef.current = holdDur * 1000;
          endAtRef.current = Date.now() + holdDur * 1000;
          lastCueRef.current = -1;
          halfwayRef.current = false;
          if (getSoundEnabled()) playGoChime();
          speakStartCue(true);
          triggerSetHaptic();
          return;
        }
        remainingMsRef.current = remMs;
        const nextPrep = Math.ceil(remMs / 1000);
        setPrepLeft((prev) => (prev === nextPrep ? prev : nextPrep));
        return;
      }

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
  }, [open, timerRunning, prepLeft, currentItem?.holdSeconds, activeSet?.reps]);

  // Spoken 3-2-1 prep cues
  useEffect(() => {
    if (!open || !timerRunning || prepLeft < 1 || prepLeft > PREP_SECONDS) return;
    if (lastPrepRef.current !== prepLeft) {
      lastPrepRef.current = prepLeft;
      if (getSoundEnabled()) playCountdownBeep(prepLeft);
      speakCountdownNumber(prepLeft);
      triggerSetHaptic();
    }
  }, [open, timerRunning, prepLeft]);

  // Spoken halfway + final 5-4-3-2-1 cues
  useEffect(() => {
    if (!open || !timerRunning || prepLeft > 0) return;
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
    if (timeLeft >= 1 && timeLeft <= 5 && lastCueRef.current !== timeLeft) {
      lastCueRef.current = timeLeft;
      if (timeLeft <= 3 && getSoundEnabled()) playCountdownBeep(timeLeft);
      speakCountdownNumber(timeLeft);
    }
  }, [open, timerRunning, prepLeft, stage, timerTotal, timeLeft]);

  // Auto-transition when Hold Timer OR Rest Countdown reaches 0
  useEffect(() => {
    if (!open || !timerRunning || prepLeft > 0 || timeLeft !== 0) return;

    if (stage === 'work' && isTimedHold && currentItem) {
      triggerCelebrateHaptic();
      if (getSoundEnabled()) playCompletionTone();
      const targetIdx = nextSetIdx >= 0 ? nextSetIdx : activeSetIdx;
      onUpdateSet?.(safeIdx, targetIdx, { completed: true });
      setCheckPopKey((k) => k + 1);

      const isFinalSetOverall =
        targetIdx >= totalSets - 1 && safeIdx >= items.length - 1;
      if (isFinalSetOverall) {
        setTimerRunning(false);
        return;
      }

      const restDur = Math.max(15, Number(currentItem.restSeconds) || 60);
      setStage('rest');
      setTimerTotal(restDur);
      setTimeLeft(restDur);
      remainingMsRef.current = restDur * 1000;
      endAtRef.current = Date.now() + restDur * 1000;
      lastCueRef.current = -1;
      halfwayRef.current = false;
      speakRestStartCue();
    } else if (stage === 'rest') {
      setTimerRunning(false);
      if (getSoundEnabled()) playGoChime();
      speakRestCompleteCue();
      triggerCelebrateHaptic();
    }
  }, [
    open,
    timerRunning,
    prepLeft,
    timeLeft,
    stage,
    isTimedHold,
    currentItem,
    nextSetIdx,
    activeSetIdx,
    safeIdx,
    totalSets,
    items.length,
    onUpdateSet,
  ]);

  if (!open || !currentItem) return null;

  const switchToExercise = (targetIdx) => {
    const nextI = Math.max(0, Math.min(items.length - 1, targetIdx));
    const item = items[nextI];
    setExIdx(nextI);
    setStage('work');
    setTimerRunning(false);
    setPrepLeft(0);
    setGoBanner(false);
    const holdDur = Number(item?.holdSeconds) || 0;
    const dur = holdDur > 0 ? holdDur : Number(item?.restSeconds) || 75;
    setTimerTotal(dur);
    setTimeLeft(dur);
    remainingMsRef.current = dur * 1000;
    lastPrepRef.current = -1;
    lastCueRef.current = -1;
    halfwayRef.current = false;
  };

  const beginRest = (seconds) => {
    const dur = Math.max(15, Number(seconds) || 75);
    unlockAudio();
    warmUpVoiceCoach();
    setStage('rest');
    setPrepLeft(0);
    setGoBanner(false);
    setTimerTotal(dur);
    setTimeLeft(dur);
    remainingMsRef.current = dur * 1000;
    endAtRef.current = Date.now() + dur * 1000;
    setTimerRunning(true);
    lastPrepRef.current = -1;
    lastCueRef.current = -1;
    halfwayRef.current = false;
    if (getSoundEnabled()) playRestChime();
    speakRestStartCue();
  };

  const adjustRestTime = (deltaSec) => {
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
    lastCueRef.current = -1;
  };

  const handleToggleHoldTimer = () => {
    unlockAudio();
    warmUpVoiceCoach();
    const holdDur = Number(currentItem.holdSeconds) || Number(activeSet?.reps) || 30;
    if (timerRunning) {
      if (prepLeft > 0) {
        setPrepLeft(0);
        setTimerRunning(false);
        return;
      }
      remainingMsRef.current = Math.max(0, endAtRef.current - Date.now());
      setTimerRunning(false);
      return;
    }
    if (timeLeft === 0 || timeLeft === holdDur) {
      setTimerTotal(holdDur);
      setTimeLeft(holdDur);
      setPrepLeft(PREP_SECONDS);
      setGoBanner(false);
      lastPrepRef.current = -1;
      lastCueRef.current = -1;
      halfwayRef.current = false;
      remainingMsRef.current = PREP_SECONDS * 1000;
      endAtRef.current = Date.now() + PREP_SECONDS * 1000;
      setTimerRunning(true);
      return;
    }
    endAtRef.current = Date.now() + Math.max(100, remainingMsRef.current);
    setTimerRunning(true);
  };

  const handleSkipRest = () => {
    triggerSetHaptic();
    setTimerRunning(false);
    if (allSetsDoneForCurrent && safeIdx < items.length - 1) {
      switchToExercise(safeIdx + 1);
    } else {
      setStage('work');
      const holdDur = Number(currentItem.holdSeconds) || 0;
      if (holdDur > 0) {
        setTimerTotal(holdDur);
        setTimeLeft(holdDur);
        remainingMsRef.current = holdDur * 1000;
      }
    }
  };

  const handleCompleteSetOrFinish = () => {
    unlockAudio();
    if (allSetsDoneForCurrent) {
      if (safeIdx < items.length - 1) {
        triggerSetHaptic();
        switchToExercise(safeIdx + 1);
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
    setCheckPopKey((k) => k + 1);
    onUpdateSet?.(safeIdx, targetIdx, { completed: true });

    const isVeryLastSetOfWorkout =
      targetIdx >= totalSets - 1 && safeIdx >= items.length - 1;

    if (isVeryLastSetOfWorkout) {
      triggerCelebrateHaptic();
      if (getSoundEnabled()) playCompletionTone();
      setTimerRunning(false);
      onClose?.();
      onCompleteWorkout?.();
    } else {
      beginRest(Number(currentItem.restSeconds) || (mode === 'strength' ? 75 : 60));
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

  // Ring geometry — balanced clearance so countdown ring never clips behind sticky footer
  const ringSize = stage === 'rest' ? 176 : 116;
  const stroke = stage === 'rest' ? 8 : 6.5;
  const radius = (ringSize - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const pct =
    prepLeft > 0
      ? Math.max(0, Math.min(100, (prepLeft / PREP_SECONDS) * 100))
      : timerTotal > 0
        ? Math.max(0, Math.min(100, (timeLeft / timerTotal) * 100))
        : 0;
  const dashOffset = circ - (pct / 100) * circ;
  const isCritical = timerRunning && prepLeft === 0 && timeLeft <= 3 && timeLeft > 0;
  const sinhalaCue = getExerciseSubtitle(currentItem.id);

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-[#03050A] text-zinc-50 flex justify-center select-none overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Guided Workout Player"
    >
      <div className="w-full max-w-lg h-[100dvh] bg-[#050810] sm:border-x sm:border-white/10 shadow-[0_0_80px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden">
        {/* Top Pinned Commercial Header + Segmented Exercise Progress Bar */}
        <div className="shrink-0 px-4 pt-[max(0.85rem,env(safe-area-inset-top,0px))] pb-2.5 bg-[#070B14]/96 border-b border-white/10 space-y-2 w-full">
        {/* Segmented Workout Progress Bar */}
        <div className="flex items-center gap-1">
          {items.map((it, idx) => {
            const itSets = it.sets || [];
            const itDone = itSets.length > 0 && itSets.every((s) => s.completed);
            const isCurrent = idx === safeIdx;
            return (
              <button
                key={`${it.slotKey || it.id}-${idx}`}
                type="button"
                onClick={() => switchToExercise(idx)}
                aria-label={`Jump to exercise ${idx + 1}: ${it.name}`}
                className="flex-1 h-1.5 rounded-full overflow-hidden bg-white/12 transition-all"
              >
                <span
                  className="block h-full rounded-full transition-all duration-300"
                  style={{
                    width: itDone ? '100%' : isCurrent ? '60%' : '0%',
                    backgroundColor: itDone ? '#39FF14' : primaryColor,
                  }}
                />
              </button>
            );
          })}
        </div>

        {/* Meta Row + Action Controls */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-mono font-black text-zinc-200 tabular-nums">
                {t('v6.exerciseOf', { current: safeIdx + 1, total: items.length })}
              </span>
              <span className="text-zinc-600">•</span>
              <span
                className="text-[11px] font-mono font-black tabular-nums"
                style={{ color: primaryColor }}
              >
                {t('v6.setOf', { current: activeSetIdx + 1, total: totalSets })}
              </span>
            </div>
            {levelBadge ? (
              <p className="text-[10px] font-mono text-cyan-300 truncate mt-0.5">
                {levelBadge}
              </p>
            ) : (
              <p className="text-[10px] font-mono text-zinc-400 truncate mt-0.5">
                {sessionTitle}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setFormModalOpen(true)}
              className="min-h-[32px] px-2.5 rounded-xl bg-cyan-500/15 border border-cyan-400/45 text-cyan-200 hover:bg-cyan-500/25 text-[10px] font-bold flex items-center gap-1 btn-spring"
            >
              <Video size={12} />
              <span>{t('v6.watchForm')}</span>
            </button>

            {mode === 'strength' && currentItem.canSwap && onRequestSwap && (
              <button
                type="button"
                onClick={() => onRequestSwap(safeIdx)}
                className="min-h-[32px] px-2 rounded-xl bg-amber-500/15 border border-amber-400/45 text-amber-200 hover:bg-amber-500/25 text-[10px] font-bold flex items-center gap-1 btn-spring"
              >
                <ArrowLeftRight size={11} />
                <span>{t('v6.swapBtn')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setVoiceCoachEnabled(!voiceOn)}
              aria-label={voiceOn ? 'Mute voice coach' : 'Enable voice coach'}
              className={`w-8 h-8 rounded-xl border flex items-center justify-center btn-spring ${
                voiceOn
                  ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                  : 'bg-zinc-900 border-white/12 text-zinc-500'
              }`}
            >
              {voiceOn ? <Mic size={13} /> : <MicOff size={13} />}
            </button>

            <button
              type="button"
              onClick={() => setExitConfirmOpen(true)}
              aria-label="Exit guided workout"
              className="w-8 h-8 rounded-xl bg-zinc-900 border border-white/12 text-zinc-300 hover:text-white flex items-center justify-center btn-spring"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Inline Exit Confirmation Banner */}
      {exitConfirmOpen && (
        <div className="shrink-0 w-full px-4 pt-2.5">
          <div className="rounded-2xl bg-rose-950/60 border border-rose-500/50 p-3 flex items-center justify-between gap-2 animate-tab-enter">
            <p className="text-xs font-bold text-rose-100 leading-snug">
              {t('v6.exitPrompt')}
            </p>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setExitConfirmOpen(false)}
                className="px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-zinc-200 text-[11px] font-bold"
              >
                {t('v6.stayBtn')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  onClose?.();
                }}
                className="px-2.5 py-1.5 rounded-lg bg-rose-500 text-zinc-950 text-[11px] font-black"
              >
                {t('v6.exitBtn')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Scrollable Focused Stage (min-h-0 + generous pb-10 prevents timer clipping above CTA) */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pt-3 pb-10 w-full">
        {stage === 'rest' ? (
          /* ================= AUTO-REST & "UP NEXT" TRANSITION STAGE ================= */
          <div
            key="rest-stage"
            className="min-h-full flex flex-col items-center justify-center text-center space-y-4 py-3 pb-6 animate-tab-enter"
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/50 text-cyan-200 text-[11px] font-mono font-black uppercase tracking-widest">
              {timeLeft === 0 ? t('v6.restDone') : t('v6.restRecover')}
            </span>

            {/* Glowing Circular SVG Rest Countdown */}
            <div className="relative w-[176px] h-[176px] shrink-0 flex items-center justify-center">
              <svg width={ringSize} height={ringSize} className="-rotate-90">
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.09)"
                  strokeWidth={stroke}
                />
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  fill="none"
                  stroke={isCritical ? '#F59E0B' : timeLeft === 0 ? '#39FF14' : '#06B6D4'}
                  strokeWidth={stroke}
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={dashOffset}
                  className="svg-ring-smooth"
                  style={{
                    filter: `drop-shadow(0 0 12px ${
                      isCritical ? '#F59E0B' : timeLeft === 0 ? '#39FF14' : '#06B6D4'
                    })`,
                  }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center tabular-nums">
                <span
                  className={`font-mono font-black leading-none ${
                    timeLeft === 0
                      ? 'text-4xl text-[#39FF14]'
                      : isCritical
                        ? 'text-5xl text-amber-300'
                        : 'text-5xl text-white'
                  }`}
                >
                  {timeLeft === 0 ? 'GO!' : formatClock(timeLeft)}
                </span>
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 mt-2">
                  {timerRunning ? 'Synced Voice Coach' : timeLeft === 0 ? 'Ready!' : 'Paused'}
                </span>
              </div>
            </div>

            {/* -15s / Pause / +15s Quick Controls */}
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => adjustRestTime(-15)}
                className="min-h-[40px] px-3.5 rounded-xl bg-zinc-900 border border-white/15 text-zinc-200 font-mono font-bold text-xs flex items-center gap-1 btn-spring"
              >
                <Minus size={13} />
                <span>15s</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  unlockAudio();
                  if (timerRunning) {
                    remainingMsRef.current = Math.max(0, endAtRef.current - Date.now());
                    setTimerRunning(false);
                  } else if (remainingMsRef.current > 0) {
                    endAtRef.current = Date.now() + remainingMsRef.current;
                    setTimerRunning(true);
                  }
                }}
                className="min-h-[40px] px-4 rounded-xl bg-zinc-800 border border-white/20 text-white font-bold text-xs flex items-center gap-1.5 btn-spring"
              >
                {timerRunning ? <Pause size={13} /> : <Play size={13} fill="currentColor" />}
                <span>{timerRunning ? 'Pause' : 'Resume'}</span>
              </button>

              <button
                type="button"
                onClick={() => adjustRestTime(15)}
                className="min-h-[40px] px-3.5 rounded-xl bg-zinc-900 border border-cyan-500/40 text-cyan-200 font-mono font-bold text-xs flex items-center gap-1 btn-spring"
              >
                <Plus size={13} />
                <span>15s</span>
              </button>
            </div>

            {/* "Up Next" Preview Strip */}
            {upNextInfo && (
              <div className="w-full rounded-2xl bg-[#0A1120] border border-white/12 p-4 text-left space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono font-black uppercase tracking-wider text-amber-300">
                    {t('v6.upNext')} • {upNextInfo.label}
                  </span>
                  {upNextInfo.gearBadge && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[10px] font-mono font-bold shrink-0">
                      {upNextInfo.gearBadge}
                    </span>
                  )}
                </div>
                <p className="text-base font-black text-zinc-50 leading-snug">
                  {upNextInfo.title}
                </p>
              </div>
            )}
          </div>
        ) : (
          /* ================= SINGLE-EXERCISE ACTIVE WORK STAGE ================= */
          <div key={`work-${currentItem.id}-${safeIdx}`} className="space-y-3 pb-3 animate-tab-enter">
            {/* Large Crisp Anatomical Pro 2D Animation */}
            {currentItem.animationType === 'strength' ? (
              <StrengthFormAnimation
                exerciseId={currentItem.id}
                exerciseName={currentItem.name}
                musclesLabel={currentItem.muscles}
                gearBadgeLabel={currentItem.animGearBadge || currentItem.gearBadge}
                slowTempo={slowTempo}
                compact={true}
                primaryColor={primaryColor}
                secondaryColor={secondaryColor}
              />
            ) : (
              <div className="rounded-2xl overflow-hidden border border-white/12 h-44 sm:h-52 bg-[#060A10]">
                <ProAthleteAnimation
                  exerciseId={currentItem.id}
                  exerciseName={currentItem.name}
                  isPlaying={true}
                  showControls={true}
                />
              </div>
            )}

            {/* Exercise Headline, Badges & 1-Line Cue */}
            <div className="space-y-1.5 text-center">
              <div className="flex items-center justify-center gap-1.5 flex-wrap">
                {currentItem.gearBadge && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/45 text-amber-200 text-[10px] font-mono font-bold">
                    <Dumbbell size={10} />
                    <span>{currentItem.gearBadge}</span>
                  </span>
                )}
                {currentItem.lastHint && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-500/12 border border-cyan-400/35 text-cyan-200 text-[10px] font-mono font-bold tabular-nums">
                    <History size={10} />
                    <span>{currentItem.lastHint}</span>
                  </span>
                )}
              </div>

              <h2 className="text-xl font-black text-white leading-tight px-2">
                {currentItem.name}
              </h2>

              {currentItem.cue && (
                <p className="text-xs text-zinc-300 leading-snug px-2">
                  {currentItem.cue}
                </p>
              )}

              {sinhalaCue && (
                <p className="text-[11px] text-emerald-300/90 leading-snug px-2">
                  {sinhalaCue}
                </p>
              )}
            </div>

            {/* Set Completion Dots */}
            <div className="flex items-center justify-center gap-2 flex-wrap">
              {setsList.map((s, idx) => (
                <span
                  key={s.setNumber || idx}
                  className={`px-2.5 py-1 rounded-xl border text-[11px] font-mono font-black tabular-nums transition-all ${
                    s.completed
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 animate-check-pop'
                      : idx === activeSetIdx
                        ? 'bg-white/10 border-white/45 text-white'
                        : 'bg-zinc-950 border-white/10 text-zinc-500'
                  }`}
                >
                  {s.completed ? `✓ S${idx + 1}` : `S${idx + 1}`}
                </span>
              ))}
            </div>

            {/* TIMED HOLD TIMER OR ZERO-KEYBOARD +/- STEPPERS */}
            {isTimedHold ? (
              <div className="rounded-2xl bg-[#090F1B] border border-cyan-400/30 px-4 py-3.5 flex flex-col items-center gap-3">
                <div className="relative w-[116px] h-[116px] shrink-0 flex items-center justify-center">
                  <svg width={ringSize} height={ringSize} className="-rotate-90 overflow-visible">
                    <circle
                      cx={ringSize / 2}
                      cy={ringSize / 2}
                      r={radius}
                      fill="none"
                      stroke="rgba(255,255,255,0.09)"
                      strokeWidth={stroke}
                    />
                    <circle
                      cx={ringSize / 2}
                      cy={ringSize / 2}
                      r={radius}
                      fill="none"
                      stroke={prepLeft > 0 ? '#F59E0B' : isCritical ? '#F59E0B' : primaryColor}
                      strokeWidth={stroke}
                      strokeLinecap="round"
                      strokeDasharray={circ}
                      strokeDashoffset={dashOffset}
                      className="svg-ring-smooth"
                      style={{ filter: `drop-shadow(0 0 8px ${primaryColor})` }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center tabular-nums">
                    <span
                      className={`font-mono font-black leading-none ${
                        prepLeft > 0
                          ? 'text-3xl text-amber-300'
                          : goBanner
                            ? 'text-xl text-[#39FF14]'
                            : 'text-[26px] text-white'
                      }`}
                    >
                      {prepLeft > 0 ? prepLeft : goBanner ? 'HOLD!' : formatClock(timeLeft)}
                    </span>
                    <span className="text-[9px] font-mono uppercase text-zinc-400 mt-1">
                      {prepLeft > 0 ? 'Get Ready' : timerRunning ? 'Hold Steady' : '3-2-1-Go'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleHoldTimer}
                    className="min-h-[40px] px-4 rounded-xl bg-white text-black font-black text-xs flex items-center gap-1.5 btn-spring"
                  >
                    {timerRunning ? <Pause size={14} /> : <Play size={14} fill="currentColor" />}
                    <span>
                      {prepLeft > 0
                        ? 'Cancel Prep'
                        : timerRunning
                          ? 'Pause Hold'
                          : 'Start Hold Timer'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const d = Number(currentItem.holdSeconds) || 30;
                      setTimerRunning(false);
                      setPrepLeft(0);
                      setGoBanner(false);
                      setTimerTotal(d);
                      setTimeLeft(d);
                      remainingMsRef.current = d * 1000;
                    }}
                    aria-label="Reset hold timer"
                    className="w-10 h-10 rounded-xl bg-zinc-900 border border-white/15 text-zinc-300 flex items-center justify-center btn-spring"
                  >
                    <RotateCcw size={14} />
                  </button>
                </div>
              </div>
            ) : mode === 'strength' ? (
              /* Zero-Keyboard Tactile - / + Steppers for Strength Reps & Weight */
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-[#090F1B] border border-white/12 p-3 space-y-2 text-center">
                  <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">
                    Reps (Set {activeSetIdx + 1})
                  </p>
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => adjustActiveReps(-1)}
                      aria-label="Decrease reps"
                      className="w-10 h-10 rounded-xl bg-zinc-900 border border-white/15 text-zinc-100 flex items-center justify-center btn-spring"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="text-2xl font-mono font-black text-white tabular-nums">
                      {activeSet?.reps ?? 10}
                    </span>
                    <button
                      type="button"
                      onClick={() => adjustActiveReps(1)}
                      aria-label="Increase reps"
                      className="w-10 h-10 rounded-xl bg-zinc-900 border border-white/15 text-zinc-100 flex items-center justify-center btn-spring"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#090F1B] border border-white/12 p-3 space-y-2 text-center">
                  <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">
                    Weight (kg)
                  </p>
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => adjustActiveWeight(-0.5)}
                      aria-label="Decrease weight"
                      className="w-10 h-10 rounded-xl bg-zinc-900 border border-white/15 text-cyan-200 flex items-center justify-center btn-spring"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="text-2xl font-mono font-black text-cyan-300 tabular-nums">
                      {Number(activeSet?.weightKg) > 0 ? formatWeight(activeSet.weightKg) : 'BW'}
                    </span>
                    <button
                      type="button"
                      onClick={() => adjustActiveWeight(0.5)}
                      aria-label="Increase weight"
                      className="w-10 h-10 rounded-xl bg-zinc-900 border border-white/15 text-cyan-200 flex items-center justify-center btn-spring"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Clean Rep Target Card for Rep-based Handstand Drills */
              <div className="rounded-2xl bg-[#090F1B] border border-emerald-400/25 p-3.5 text-center">
                <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                  Target — Set {activeSetIdx + 1} of {totalSets}
                </p>
                <p className="text-lg font-mono font-black text-white mt-0.5">
                  {currentItem.repsLabel || `${totalSets} sets`}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Sticky Bottom Thumb-Zone Controls */}
      <div className="relative z-20 shrink-0 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom,0px))] bg-[#070B14]/98 border-t border-white/10 shadow-[0_-12px_28px_rgba(5,8,16,0.92)] space-y-2 w-full">
        {stage === 'rest' ? (
          <button
            type="button"
            onClick={handleSkipRest}
            className="w-full min-h-[56px] rounded-2xl bg-gradient-to-r from-[#06B6D4] to-[#39FF14] text-zinc-950 font-black text-base flex items-center justify-center gap-2 shadow-[0_0_26px_rgba(6,182,212,0.38)] btn-spring"
          >
            <SkipForward size={18} strokeWidth={2.5} />
            <span>
              {allSetsDoneForCurrent && safeIdx < items.length - 1
                ? `${t('v6.skipRest')} → ${t('v6.nextExercise')}`
                : `${t('v6.skipRest')} → Set ${activeSetIdx + 1}`}
            </span>
          </button>
        ) : (
          <button
            key={`cta-${checkPopKey}`}
            type="button"
            onClick={handleCompleteSetOrFinish}
            className="w-full min-h-[56px] rounded-2xl font-black text-base text-zinc-950 flex items-center justify-center gap-2 btn-spring animate-check-pop"
            style={{
              background: `linear-gradient(90deg, ${primaryColor}, ${secondaryColor})`,
              boxShadow: `0 0 28px ${primaryColor}55`,
            }}
          >
            {allSetsDoneForCurrent ? (
              safeIdx < items.length - 1 ? (
                <>
                  <span>{t('v6.nextExercise')}</span>
                  <ChevronRight size={18} strokeWidth={2.6} />
                </>
              ) : (
                <>
                  <Sparkles size={18} strokeWidth={2.4} />
                  <span>{t('v6.finishSession')}</span>
                </>
              )
            ) : (
              <>
                <Check size={20} strokeWidth={3} />
                <span>
                  {t('v6.completeSetBtn', { set: activeSetIdx + 1 })}
                </span>
              </>
            )}
          </button>
        )}

        {/* Quick Exercise Navigation */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={safeIdx === 0}
            onClick={() => switchToExercise(safeIdx - 1)}
            className="min-h-[38px] rounded-xl bg-zinc-900 border border-white/10 text-zinc-300 font-bold text-xs flex items-center justify-center gap-1 disabled:opacity-35 btn-spring"
          >
            <ChevronLeft size={14} />
            <span>{t('v6.prevExercise')}</span>
          </button>
          <button
            type="button"
            disabled={safeIdx >= items.length - 1}
            onClick={() => switchToExercise(safeIdx + 1)}
            className="min-h-[38px] rounded-xl bg-zinc-900 border border-white/10 text-zinc-300 font-bold text-xs flex items-center justify-center gap-1 disabled:opacity-35 btn-spring"
          >
            <span>{t('v6.nextExercise')}</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {/* In-Player Watch Form Breakdown Modal (portaled cleanly on top) */}
      {formModalOpen && (
        <Suspense fallback={null}>
          <FormVideoModal
            open={true}
            onClose={() => setFormModalOpen(false)}
            exerciseId={currentItem.id}
            exerciseName={currentItem.name}
            animationType={currentItem.animationType}
            gearBadgeLabel={currentItem.animGearBadge || currentItem.gearBadge}
            slowTempo={slowTempo}
            primaryColor={primaryColor}
            secondaryColor={secondaryColor}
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
