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
import { useWakeLock } from '../../features/workout/useWakeLock';
import {
  getSoundEnabled,
  playCompletionTone,
  playCountdownBeep,
  playGoChime,
  unlockAudio,
} from '../../features/workout/audioCues';
import {
  getVoiceCoachEnabled,
  setVoiceCoachEnabled,
  warmUpVoiceCoach,
  speakCountdownNumber,
  speakHalfwayCue,
  speakRestStartCue,
  speakStartCue,
} from '../../lib/voiceCoach';
import { triggerCelebrateHaptic, triggerSetHaptic } from '../../lib/haptics';

const PREP_SECONDS = 3;
import { useLanguage } from '../../features/i18n/LanguageContext';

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

  // Sync voice coach state across app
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

  // Reset cleanly whenever opened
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

  // Wall-clock tick loop (50ms resolution, zero drift for 3s Prep + Main interval)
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
          if (getSoundEnabled()) playGoChime();
          speakStartCue(currentStep.kind === 'timer');
          triggerSetHaptic();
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
        if (getSoundEnabled()) playCompletionTone();
        triggerCelebrateHaptic();
        speakRestStartCue();
        return;
      }
      remainingMsRef.current = remMs;
      const nextSec = Math.ceil(remMs / 1000);
      setTimeLeft((prev) => (prev === nextSec ? prev : nextSec));
    }, 50);
    return () => window.clearInterval(id);
  }, [open, running, prepLeft, currentStep.id, currentStep.durationSec, currentStep.kind]);

  // Tick-locked prep spoken digits (3, 2, 1)
  useEffect(() => {
    if (!open || !running || prepLeft < 1 || prepLeft > PREP_SECONDS) return;
    if (lastPrepRef.current !== prepLeft) {
      lastPrepRef.current = prepLeft;
      if (getSoundEnabled()) playCountdownBeep(prepLeft);
      speakCountdownNumber(prepLeft);
      triggerSetHaptic();
    }
  }, [open, running, prepLeft]);

  // Tick-locked halfway & final 5-4-3-2-1 countdown cues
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
      if (timeLeft <= 3 && getSoundEnabled()) playCountdownBeep(timeLeft);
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
    triggerSetHaptic();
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
    triggerSetHaptic();
    setCompletedSteps((map) => ({ ...map, [currentStep.id]: true }));
    if (!isLastStep) {
      goToStep(stepIdx + 1);
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      unlockAudio();
      if (getSoundEnabled()) playCompletionTone();
      triggerCelebrateHaptic();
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
      className="fixed inset-0 z-[9999] bg-black/88 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('express.title')}
    >
      <div className="w-full max-w-md max-h-[92dvh] flex flex-col overflow-hidden rounded-2xl bg-[#090F1B] border border-cyan-400/40 shadow-[0_24px_64px_rgba(0,0,0,0.9)] celebration-modal-in">
        {/* Pinned Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-3 border-b border-white/10 bg-slate-950/95">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-emerald-400 text-zinc-950 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(6,182,212,0.45)]">
              <Zap size={18} strokeWidth={2.4} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black text-zinc-50 leading-tight truncate">
                {t('express.title')}
              </h2>
              <p className="text-[10px] font-mono text-cyan-300 truncate">
                Step {stepIdx + 1}/{EXPRESS_STEPS.length} • {t('express.subtitle')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleVoice}
              aria-label={voiceOn ? 'Mute Voice Coach' : 'Enable Voice Coach'}
              className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-colors ${
                voiceOn
                  ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                  : 'bg-zinc-900 border-white/10 text-zinc-500'
              }`}
            >
              {voiceOn ? <Mic size={14} /> : <MicOff size={14} />}
            </button>

            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              aria-label="Close express workout"
              className="w-8 h-8 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Step Progress Strip */}
        <div className="shrink-0 px-4 pt-2.5 pb-2 bg-[#070C15] border-b border-white/[0.06] space-y-1.5">
          <div className="h-1.5 rounded-full bg-zinc-900 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#06B6D4] via-[#22C55E] to-[#39FF14] transition-all duration-300"
              style={{ width: `${Math.max(pct, 8)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400 tabular-nums">
            <span>{currentStep.badge}</span>
            <span>{completedCount}/{EXPRESS_STEPS.length} done</span>
          </div>
        </div>

        {/* Scrollable Exercise Stage */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          <div>
            <h3 className="text-base font-black text-zinc-50 leading-snug">
              {currentStep.title}
            </h3>
            <p className="text-[11px] text-cyan-200/90 mt-0.5 leading-snug">
              {currentStep.cue}
            </p>
            {sinhalaSub && (
              <p className="text-[11px] text-emerald-300/90 mt-1 leading-snug">
                {sinhalaSub}
              </p>
            )}
          </div>

          {/* Live 2D Articulated Exercise Animation */}
          <div className="rounded-2xl overflow-hidden border border-white/10 bg-[#050911]">
            {currentStep.animationType === 'strength' ? (
              <StrengthFormAnimation
                exerciseId={currentStep.exerciseId}
                exerciseName={currentStep.title}
                cues={[currentStep.cue]}
                primaryColor="#06B6D4"
                secondaryColor="#39FF14"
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
            <div className="rounded-2xl bg-[#070C15] border border-white/12 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold uppercase text-cyan-300 text-[10px]">
                  Tap each set when completed
                </span>
                <span className="font-mono font-bold text-zinc-200 text-xs">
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
                      className={`min-h-[44px] px-3 rounded-xl border font-mono text-xs font-bold flex items-center justify-between transition-all active:scale-95 ${
                        checked
                          ? 'bg-emerald-500/20 border-[#39FF14] text-[#39FF14] shadow-[0_0_12px_rgba(57,255,20,0.2)]'
                          : 'bg-zinc-900/90 border-white/12 text-zinc-200 hover:border-white/30'
                      }`}
                    >
                      <span>Set {idx + 1} • {currentStep.repsLabel}</span>
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center ${
                          checked
                            ? 'bg-[#39FF14] text-zinc-950'
                            : 'bg-zinc-950 border border-white/15 text-transparent'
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
            <div className="rounded-2xl bg-[#070C15] border border-white/12 p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-cyan-300 font-bold">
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
                  className={`text-3xl font-mono font-black tabular-nums mt-0.5 ${
                    prepLeft > 0 ? 'text-amber-300' : goBanner ? 'text-[#39FF14]' : 'text-zinc-50'
                  }`}
                >
                  {prepLeft > 0 ? `00:0${prepLeft}` : goBanner ? 'GO!' : formatClock(timeLeft)}
                </p>
                {timeLeft === 0 && (
                  <p className="text-[10px] font-mono text-emerald-400 flex items-center gap-1 mt-0.5">
                    <CheckCircle2 size={11} /> Great work!
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleTimer}
                  className="min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#39FF14] text-zinc-950 font-black text-xs flex items-center gap-1.5 shadow-[0_0_16px_rgba(6,182,212,0.3)]"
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
                  className="w-10 h-10 rounded-xl bg-zinc-900 border border-white/10 text-zinc-300 flex items-center justify-center"
                >
                  <RotateCcw size={14} />
                </button>
              </div>
            </div>
          )}

          <p className="text-[10px] text-zinc-400 text-center leading-relaxed">
            {t('express.note')}
          </p>
        </div>

        {/* Pinned Sticky Footer */}
        <div className="shrink-0 border-t border-white/10 p-3.5 bg-slate-950/95 flex items-center gap-2">
          {stepIdx > 0 && (
            <button
              type="button"
              onClick={() => goToStep(stepIdx - 1)}
              disabled={saving}
              className="min-h-[44px] px-3 rounded-xl bg-zinc-900 border border-white/12 text-zinc-300 font-bold text-xs hover:bg-zinc-800 transition-colors"
            >
              Prev
            </button>
          )}

          <button
            type="button"
            onClick={handleNextOrFinish}
            disabled={saving}
            className="flex-1 min-h-[44px] rounded-xl bg-gradient-to-r from-[#22C55E] via-[#39FF14] to-[#06B6D4] text-zinc-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-[0_0_20px_rgba(57,255,20,0.3)] hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Saving...</span>
              </>
            ) : isLastStep ? (
              <>
                <Sparkles size={14} />
                <span>{t('express.finish')}</span>
              </>
            ) : (
              <>
                <span>Next Exercise ({stepIdx + 2}/{EXPRESS_STEPS.length})</span>
                <SkipForward size={14} />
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
