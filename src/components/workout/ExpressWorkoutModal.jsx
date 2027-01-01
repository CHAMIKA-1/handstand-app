import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { ProAthleteAnimation } from '../../features/workout/ProAthleteAnimation';
import { StrengthFormAnimation } from '../strength/StrengthFormAnimation';
import { useWakeLock } from '../../hooks/useWakeLock';
import {
  getSoundEnabled,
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
  speakRestStartCue,
  speakStartCue,
} from '../../lib/voiceCoach';
import { useLanguage } from '../../features/i18n/LanguageContext';

const PREP_SECONDS = 3;

const EXPRESS_STEPS = [
  {
    id: 'wrist_prep',
    title: 'Wrist Prep',
    badge: 'Warm-up • 90s',
    kind: 'timer',
    durationSec: 90,
    animationType: 'handstand',
    exerciseId: 'wrist_prep',
    cue: 'Spread fingers wide and pulse gently over wrists in all directions.',
  },
  {
    id: 'hollow_1',
    title: 'Hollow Body Hold (Set 1/2)',
    badge: 'Core • 30s Hold',
    kind: 'timer',
    durationSec: 30,
    animationType: 'handstand',
    exerciseId: 'hollow_hold',
    cue: 'Press lower back completely flat into the mat and point toes.',
  },
  {
    id: 'hollow_2',
    title: 'Hollow Body Hold (Set 2/2)',
    badge: 'Core • 30s Hold',
    kind: 'timer',
    durationSec: 30,
    animationType: 'handstand',
    exerciseId: 'hollow_hold',
    cue: 'Keep ribs knitted down and arms reaching tall by your ears.',
  },
  {
    id: 'wall_plank_1',
    title: 'Wall Plank (Set 1/2)',
    badge: 'Inversion • 30s Hold',
    kind: 'timer',
    durationSec: 30,
    animationType: 'handstand',
    exerciseId: 'wall_plank',
    cue: 'Feet on wall at hip height, push tall through straight arms.',
  },
  {
    id: 'pike_hold_2',
    title: 'Pike Hold (Set 2/2)',
    badge: 'Shoulders • 30s Hold',
    kind: 'timer',
    durationSec: 30,
    animationType: 'handstand',
    exerciseId: 'pike_hold',
    cue: 'Stack hips over shoulders and press firmly through fingertips.',
  },
  {
    id: 'express_pushups',
    title: 'Push-ups (2 × 12 reps)',
    badge: 'Upper Body • 2×12',
    kind: 'reps',
    sets: 2,
    repsLabel: '12 reps',
    durationSec: 60,
    animationType: 'strength',
    exerciseId: 'push-ups',
    cue: 'Rigid plank line, elbows ~45° from ribs, smooth controlled reps.',
  },
  {
    id: 'express_squats',
    title: 'Bodyweight / Goblet Squats (2 × 12 reps)',
    badge: 'Lower Body • 2×12',
    kind: 'reps',
    sets: 2,
    repsLabel: '12 reps',
    durationSec: 60,
    animationType: 'strength',
    exerciseId: 'db-goblet-squats',
    cue: 'Chest tall, sit deep between heels, drive strongly back up.',
  },
  {
    id: 'shoulder_cooldown',
    title: 'Shoulder Cooldown',
    badge: 'Mobility • 60s',
    kind: 'timer',
    durationSec: 60,
    animationType: 'handstand',
    exerciseId: 'shoulder_stretch',
    cue: 'Breathe slowly and let your chest sink gently to open shoulders.',
  },
];

function formatClock(sec) {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ExpressWorkoutModal({ open, onClose, onCompleteExpress }) {
  const { t, getExerciseSubtitle } = useLanguage();

  const [stepIdx, setStepIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(EXPRESS_STEPS[0].durationSec);
  const [prepLeft, setPrepLeft] = useState(0);
  const [goBanner, setGoBanner] = useState(false);
  const [running, setRunning] = useState(false);
  const [completedSteps, setCompletedSteps] = useState({});
  const [repChecks, setRepChecks] = useState({});
  const [voiceOn, setVoiceOn] = useState(() => getVoiceCoachEnabled());
  const [saving, setSaving] = useState(false);

  const endAtRef = useRef(0);
  const remainingMsRef = useRef(EXPRESS_STEPS[0].durationSec * 1000);
  const lastPrepRef = useRef(-1);
  const lastCueRef = useRef(-1);
  const halfwayRef = useRef(false);

  useWakeLock(open && running);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const syncVoice = () => setVoiceOn(getVoiceCoachEnabled());
    window.addEventListener('voice-coach-pref-changed', syncVoice);
    return () => window.removeEventListener('voice-coach-pref-changed', syncVoice);
  }, []);

  useEffect(() => {
    if (!goBanner) return undefined;
    const id = window.setTimeout(() => setGoBanner(false), 750);
    return () => window.clearTimeout(id);
  }, [goBanner]);

  useEffect(() => {
    if (!open) return undefined;
    setStepIdx(0);
    setTimeLeft(EXPRESS_STEPS[0].durationSec);
    setPrepLeft(0);
    setGoBanner(false);
    remainingMsRef.current = EXPRESS_STEPS[0].durationSec * 1000;
    setRunning(false);
    setCompletedSteps({});
    setRepChecks({});
    lastPrepRef.current = -1;
    lastCueRef.current = -1;
    halfwayRef.current = false;

    const prev = typeof document !== 'undefined' ? document.body.style.overflow : '';
    if (typeof document !== 'undefined') document.body.style.overflow = 'hidden';
    return () => {
      if (typeof document !== 'undefined') document.body.style.overflow = prev;
    };
  }, [open]);

  const currentStep = EXPRESS_STEPS[stepIdx] || EXPRESS_STEPS[0];

  useEffect(() => {
    if (!open || !running) return undefined;
    const id = window.setInterval(() => {
      const remMs = endAtRef.current - Date.now();
      if (prepLeft > 0) {
        if (remMs <= 0) {
          setPrepLeft(0);
          setGoBanner(true);
          remainingMsRef.current = currentStep.durationSec * 1000;
          endAtRef.current = Date.now() + currentStep.durationSec * 1000;
          lastCueRef.current = -1;
          halfwayRef.current = false;
          setTimeLeft(currentStep.durationSec);
          if (getSoundEnabled()) playCountdownBeep(true);
          speakStartCue(currentStep.kind === 'timer');
          triggerHaptic([20, 30, 20]);
          return;
        }
        remainingMsRef.current = remMs;
        const nextPrep = Math.ceil(remMs / 1000);
        setPrepLeft((prev) => (prev === nextPrep ? prev : nextPrep));
        return;
      }

      if (remMs <= 0) {
        window.clearInterval(id);
        remainingMsRef.current = 0;
        setTimeLeft(0);
        setRunning(false);
        setCompletedSteps((map) => ({ ...map, [currentStep.id]: true }));
        if (getSoundEnabled()) playCompleteChime();
        triggerHaptic([24, 40, 24]);
        speakRestStartCue();
        return;
      }
      remainingMsRef.current = remMs;
      const nextSec = Math.ceil(remMs / 1000);
      setTimeLeft((prev) => (prev === nextSec ? prev : nextSec));
    }, 50);
    return () => window.clearInterval(id);
  }, [open, running, prepLeft, currentStep.id, currentStep.durationSec, currentStep.kind]);

  useEffect(() => {
    if (!open || !running || prepLeft < 1 || prepLeft > PREP_SECONDS) return;
    if (lastPrepRef.current !== prepLeft) {
      lastPrepRef.current = prepLeft;
      if (getSoundEnabled()) playCountdownBeep(false);
      speakCountdownNumber(prepLeft);
      triggerHaptic(14);
    }
  }, [open, running, prepLeft]);

  useEffect(() => {
    if (!open || !running || prepLeft > 0) return;
    const total = currentStep.durationSec;
    if (
      total >= 20 &&
      timeLeft > 6 &&
      !halfwayRef.current &&
      timeLeft === Math.floor(total / 2)
    ) {
      halfwayRef.current = true;
      speakHalfwayCue();
    }
    if (timeLeft >= 1 && timeLeft <= 5 && lastCueRef.current !== timeLeft) {
      lastCueRef.current = timeLeft;
      if (timeLeft <= 3 && getSoundEnabled()) playCountdownBeep(false);
      speakCountdownNumber(timeLeft);
    }
  }, [open, running, prepLeft, timeLeft, currentStep.durationSec]);

  if (!open) return null;

  const isLastStep = stepIdx === EXPRESS_STEPS.length - 1;
  const completedCount = Object.values(completedSteps).filter(Boolean).length;
  const pct = Math.round(((stepIdx + (completedSteps[currentStep.id] ? 1 : 0)) / EXPRESS_STEPS.length) * 100);
  const sinhalaSub = getExerciseSubtitle(currentStep.exerciseId);

  const goToStep = (nextIdx) => {
    const safeIdx = Math.max(0, Math.min(EXPRESS_STEPS.length - 1, nextIdx));
    const target = EXPRESS_STEPS[safeIdx];
    setStepIdx(safeIdx);
    setTimeLeft(target.durationSec);
    setPrepLeft(0);
    setGoBanner(false);
    remainingMsRef.current = target.durationSec * 1000;
    setRunning(false);
    lastPrepRef.current = -1;
    lastCueRef.current = -1;
    halfwayRef.current = false;
  };

  const handleToggleTimer = () => {
    unlockAudio();
    warmUpVoiceCoach();
    if (running) {
      if (prepLeft > 0) {
        setPrepLeft(0);
        setRunning(false);
        return;
      }
      remainingMsRef.current = Math.max(0, endAtRef.current - Date.now());
      setRunning(false);
      return;
    }
    if (timeLeft === 0 || timeLeft === currentStep.durationSec) {
      setTimeLeft(currentStep.durationSec);
      setPrepLeft(PREP_SECONDS);
      setGoBanner(false);
      lastPrepRef.current = -1;
      lastCueRef.current = -1;
      halfwayRef.current = false;
      remainingMsRef.current = PREP_SECONDS * 1000;
      endAtRef.current = Date.now() + PREP_SECONDS * 1000;
      setRunning(true);
      return;
    }
    endAtRef.current = Date.now() + Math.max(100, remainingMsRef.current);
    setRunning(true);
  };

  const handleToggleRepSet = (setIndex) => {
    triggerHaptic(16);
    const key = `${currentStep.id}_${setIndex}`;
    const nextMap = { ...repChecks, [key]: !repChecks[key] };
    setRepChecks(nextMap);

    const setsNeeded = currentStep.sets || 2;
    const allChecked = Array.from({ length: setsNeeded }, (_, i) =>
      Boolean(nextMap[`${currentStep.id}_${i}`])
    ).every(Boolean);

    if (allChecked) {
      setCompletedSteps((map) => ({ ...map, [currentStep.id]: true }));
    }
  };

  const handleNextOrFinish = async () => {
    triggerHaptic(16);
    setCompletedSteps((map) => ({ ...map, [currentStep.id]: true }));
    if (!isLastStep) {
      goToStep(stepIdx + 1);
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      unlockAudio();
      if (getSoundEnabled()) playCompleteChime();
      triggerHaptic([24, 40, 24]);
      await onCompleteExpress?.();
      onClose?.();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVoice = () => {
    const next = !voiceOn;
    setVoiceCoachEnabled(next);
    setVoiceOn(next);
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('express.title')}
    >
      <div className="w-full max-w-md max-h-[92dvh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-xl text-[var(--app-text,#111827)]">
        {/* Mobile Drag Handle */}
        <div className="flex justify-center pt-2.5 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-[#CBD5E1]" />
        </div>

        {/* Pinned Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-5 py-3.5 border-b border-[var(--app-border,#E8EDF5)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#EEF4FF] text-[#0D5BFF] flex items-center justify-center shrink-0">
              <Zap size={19} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold tracking-tight text-[var(--app-text,#111827)] leading-tight truncate">
                {t('express.title')}
              </h2>
              <p className="text-xs text-[var(--app-text-secondary,#6B7280)] truncate tabular-nums">
                Step {stepIdx + 1}/{EXPRESS_STEPS.length} • {t('express.subtitle')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleVoice}
              aria-label={voiceOn ? 'Mute Voice Coach' : 'Enable Voice Coach'}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                voiceOn
                  ? 'bg-[#EEF4FF] text-[#0D5BFF]'
                  : 'bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-muted,#9CA3AF)]'
              }`}
            >
              {voiceOn ? <Mic size={15} /> : <MicOff size={15} />}
            </button>

            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              aria-label="Close express workout"
              className="w-8 h-8 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)] flex items-center justify-center"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Step Progress Strip */}
        <div className="shrink-0 px-5 pt-3 pb-2.5 border-b border-[var(--app-border,#E8EDF5)] space-y-1.5">
          <div className="h-1.5 rounded-full bg-[var(--app-subtle,#F1F4F9)] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] transition-all duration-300"
              style={{ width: `${Math.max(pct, 8)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--app-text-secondary,#6B7280)] tabular-nums">
            <span>{currentStep.badge}</span>
            <span className="text-[#0D5BFF]">{completedCount}/{EXPRESS_STEPS.length} done</span>
          </div>
        </div>

        {/* Scrollable Exercise Stage */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5">
          <div>
            <h3 className="text-base font-extrabold tracking-tight text-[var(--app-text,#111827)] leading-snug">
              {currentStep.title}
            </h3>
            <p className="text-xs text-[var(--app-text-secondary,#6B7280)] mt-0.5 leading-snug">
              {currentStep.cue}
            </p>
            {sinhalaSub && (
              <p className="text-xs text-[#0D5BFF] font-medium mt-1 leading-snug">
                {sinhalaSub}
              </p>
            )}
          </div>

          {/* Live 2D Articulated Exercise Animation */}
          <div className="rounded-2xl overflow-hidden border border-[var(--app-border,#E8EDF5)] bg-[#F8FAFC]">
            {currentStep.animationType === 'strength' ? (
              <StrengthFormAnimation
                exerciseId={currentStep.exerciseId}
                exerciseName={currentStep.title}
                cues={[currentStep.cue]}
                primaryColor="#0D5BFF"
                secondaryColor="#38BDF8"
              />
            ) : (
              <ProAthleteAnimation
                exerciseId={currentStep.exerciseId}
                exerciseName={currentStep.title}
                isPlaying={true}
                showControls={true}
              />
            )}
          </div>

          {/* Interactive Timer OR Reps Checklist */}
          {currentStep.kind === 'reps' ? (
            <div className="rounded-2xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#0D5BFF]">Tap each set when completed</span>
                <span className="font-bold text-[var(--app-text,#111827)] tabular-nums">
                  {currentStep.sets} × {currentStep.repsLabel}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {Array.from({ length: currentStep.sets || 2 }, (_, idx) => {
                  const checked = Boolean(repChecks[`${currentStep.id}_${idx}`]);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleToggleRepSet(idx)}
                      className={`min-h-[44px] px-3 rounded-2xl border text-xs font-bold flex items-center justify-between transition-colors active:scale-95 ${
                        checked
                          ? 'bg-[#EEF4FF] border-[#0D5BFF] text-[#0D5BFF]'
                          : 'bg-[var(--app-surface,#FFFFFF)] border-[var(--app-border,#E8EDF5)] text-[var(--app-text,#111827)]'
                      }`}
                    >
                      <span>Set {idx + 1} • {currentStep.repsLabel}</span>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center ${
                          checked
                            ? 'bg-[#0D5BFF] text-white'
                            : 'border border-[#CBD5E1] text-transparent'
                        }`}
                      >
                        <Check size={12} strokeWidth={3} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#0D5BFF]">
                  {prepLeft > 0
                    ? `Get Ready • ${prepLeft}`
                    : goBanner
                      ? 'GO!'
                      : running
                        ? 'Active Countdown'
                        : timeLeft === 0
                          ? 'Interval Done'
                          : 'Timer Ready'}
                </p>
                <p
                  className={`text-3xl font-extrabold tabular-nums mt-0.5 ${
                    prepLeft > 0
                      ? 'text-[#D97706]'
                      : goBanner
                        ? 'text-emerald-600'
                        : 'text-[var(--app-text,#111827)]'
                  }`}
                >
                  {prepLeft > 0 ? `00:0${prepLeft}` : goBanner ? 'GO!' : formatClock(timeLeft)}
                </p>
                {timeLeft === 0 && (
                  <p className="text-xs font-semibold text-emerald-600 flex items-center gap-1 mt-0.5">
                    <CheckCircle2 size={12} /> Great work!
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleTimer}
                  className="h-10 px-4 rounded-full bg-[#0D5BFF] hover:bg-[#0B4EE0] text-white font-bold text-xs flex items-center gap-1.5 transition-colors"
                >
                  {running ? <Pause size={14} /> : <Play size={14} fill="currentColor" />}
                  <span>{running ? 'Pause' : timeLeft === 0 ? 'Replay' : 'Start'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setPrepLeft(0);
                    setGoBanner(false);
                    setTimeLeft(currentStep.durationSec);
                    remainingMsRef.current = currentStep.durationSec * 1000;
                    lastPrepRef.current = -1;
                    lastCueRef.current = -1;
                    halfwayRef.current = false;
                  }}
                  aria-label="Reset interval timer"
                  className="w-10 h-10 rounded-full bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] text-[var(--app-text-secondary,#6B7280)] flex items-center justify-center"
                >
                  <RotateCcw size={14} />
                </button>
              </div>
            </div>
          )}

          <p className="text-xs text-[var(--app-text-muted,#9CA3AF)] text-center leading-relaxed">
            {t('express.note')}
          </p>
        </div>

        {/* Pinned Sticky Footer */}
        <div className="shrink-0 border-t border-[var(--app-border,#E8EDF5)] p-4 flex items-center gap-2.5">
          {stepIdx > 0 && (
            <button
              type="button"
              onClick={() => goToStep(stepIdx - 1)}
              disabled={saving}
              className="h-12 px-4 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text,#111827)] font-bold text-xs hover:opacity-90 transition-opacity"
            >
              Prev
            </button>
          )}

          <button
            type="button"
            onClick={handleNextOrFinish}
            disabled={saving}
            className="flex-1 h-12 rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white font-bold text-sm flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-transform disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span>Saving...</span>
              </>
            ) : isLastStep ? (
              <>
                <Sparkles size={15} />
                <span>{t('express.finish')}</span>
              </>
            ) : (
              <>
                <span>Next ({stepIdx + 2}/{EXPRESS_STEPS.length})</span>
                <SkipForward size={15} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}

export default ExpressWorkoutModal;
