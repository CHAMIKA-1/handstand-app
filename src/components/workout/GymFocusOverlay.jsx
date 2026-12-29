import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Mic,
  MicOff,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Sparkles,
  X,
} from 'lucide-react';
import { useWakeLock } from '../../features/workout/useWakeLock';
import { ProAthleteAnimation } from '../../features/workout/ProAthleteAnimation';
import { StrengthFormAnimation } from '../strength/StrengthFormAnimation';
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

const PREP_SECONDS = 3;

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

/**
 * Pure #000000 OLED "Gym Focus" Mode Overlay.
 * Works identically for BOTH Handstand (`mode="handstand"`) and Strength (`mode="strength"`).
 * Automatically keeps screen awake, syncs sets back to parent state, and integrates Voice Coach + Haptics.
 */
export function GymFocusOverlay({
  open,
  mode = 'handstand',
  sessionTitle = 'Gym Focus Mode',
  items = [],
  onToggleSet,
  onCompleteWorkout,
  onClose,
}) {
  const [exIdx, setExIdx] = useState(0);
  const [phase, setPhase] = useState('work'); // 'work' | 'rest'
  const [showAnimPeek, setShowAnimPeek] = useState(false);
  const [voiceOn, setVoiceOn] = useState(() => getVoiceCoachEnabled());

  // Timer state (shared cleanly between Hold countdown with 3s prep and Rest countdown)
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

  // Jump to first incomplete exercise whenever Focus Mode opens
  useEffect(() => {
    if (!open || !items.length) return;
    const firstIncomplete = items.findIndex((it) =>
      (it.completedSets || []).some((done) => !done)
    );
    const startIdx = firstIncomplete >= 0 ? firstIncomplete : 0;
    setExIdx(startIdx);
    setPhase('work');
    setShowAnimPeek(false);
    const firstItem = items[startIdx];
    const holdDur = Number(firstItem?.holdSeconds) || 0;
    const initDur = holdDur > 0 ? holdDur : Number(firstItem?.restSeconds) || 75;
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

  const currentItem = items[exIdx] || items[0] || null;
  const completedSets = currentItem?.completedSets || [];
  const totalSets = Math.max(1, currentItem?.totalSets || completedSets.length || 1);
  const nextSetIdx = completedSets.findIndex((done) => !done);
  const currentSetNumber = nextSetIdx >= 0 ? nextSetIdx + 1 : totalSets;
  const allSetsDoneForCurrent = nextSetIdx === -1 && completedSets.length > 0;
  const allExercisesDone = items.every((it) =>
    (it.completedSets || []).every(Boolean)
  );
  const isTimedHold = Number(currentItem?.holdSeconds) > 0;
  const primaryColor = currentItem?.primaryColor || (mode === 'strength' ? '#F59E0B' : '#39FF14');
  const secondaryColor = currentItem?.secondaryColor || '#06B6D4';

  // Wall-clock tick loop (50ms resolution, zero drift for Prep + Hold/Rest)
  useEffect(() => {
    if (!open || !timerRunning) return undefined;
    const id = window.setInterval(() => {
      const remMs = endAtRef.current - Date.now();
      if (prepLeft > 0) {
        if (remMs <= 0) {
          // Exact 0ms transition from 3-2-1 prep into main hold clock!
          const holdDur = Number(currentItem?.holdSeconds) || timerTotal || 45;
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
  }, [open, timerRunning, prepLeft, currentItem?.holdSeconds, timerTotal]);

  // Tick-locked prep spoken digits (3, 2, 1)
  useEffect(() => {
    if (!open || !timerRunning || prepLeft < 1 || prepLeft > PREP_SECONDS) return;
    if (lastPrepRef.current !== prepLeft) {
      lastPrepRef.current = prepLeft;
      if (getSoundEnabled()) playCountdownBeep(prepLeft);
      speakCountdownNumber(prepLeft);
      triggerSetHaptic();
    }
  }, [open, timerRunning, prepLeft]);

  // Clean completion & Hold -> Rest auto-transition handler
  useEffect(() => {
    if (!open || !timerRunning || prepLeft > 0 || timeLeft !== 0) return;

    triggerCelebrateHaptic();
    if (phase === 'work' && isTimedHold && currentItem) {
      if (getSoundEnabled()) playCompletionTone();
      if (nextSetIdx >= 0) {
        onToggleSet?.(exIdx, nextSetIdx, true);
      }
      const restDur = Math.max(15, Number(currentItem.restSeconds) || 60);
      setPhase('rest');
      setTimerTotal(restDur);
      setTimeLeft(restDur);
      remainingMsRef.current = restDur * 1000;
      endAtRef.current = Date.now() + restDur * 1000;
      lastCueRef.current = -1;
      halfwayRef.current = false;
      speakRestStartCue();
    } else {
      setTimerRunning(false);
      if (getSoundEnabled()) playGoChime();
      speakRestCompleteCue();
    }
  }, [open, timerRunning, prepLeft, timeLeft, phase, isTimedHold, currentItem, exIdx, nextSetIdx, onToggleSet]);

  // Voice Coach halfway & 5-4-3-2-1 spoken countdown cues
  useEffect(() => {
    if (!open || !timerRunning || prepLeft > 0) return;
    if (
      phase === 'work' &&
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
  }, [open, timerRunning, prepLeft, phase, timerTotal, timeLeft]);

  if (!open || !currentItem) return null;

  const switchToExercise = (targetIdx) => {
    const safeIdx = Math.max(0, Math.min(items.length - 1, targetIdx));
    const item = items[safeIdx];
    setExIdx(safeIdx);
    setPhase('work');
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

  const startRestCountdown = (seconds) => {
    const dur = Math.max(15, Number(seconds) || 75);
    unlockAudio();
    warmUpVoiceCoach();
    setPhase('rest');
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

  const handleToggleHoldTimer = () => {
    unlockAudio();
    warmUpVoiceCoach();
    const holdDur = Number(currentItem.holdSeconds) || 45;
    if (phase !== 'work') {
      setPhase('work');
      setTimerTotal(holdDur);
      setTimeLeft(holdDur);
      remainingMsRef.current = holdDur * 1000;
    }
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

  const handlePrimaryCta = () => {
    unlockAudio();

    // If resting: skip rest and return cleanly to next work set (or advance exercise if done)
    if (phase === 'rest') {
      setTimerRunning(false);
      if (allSetsDoneForCurrent && exIdx < items.length - 1) {
        switchToExercise(exIdx + 1);
      } else {
        setPhase('work');
        const holdDur = Number(currentItem.holdSeconds) || 0;
        if (holdDur > 0) {
          setTimerTotal(holdDur);
          setTimeLeft(holdDur);
        }
      }
      return;
    }

    // If all sets for current exercise are complete
    if (allSetsDoneForCurrent) {
      if (exIdx < items.length - 1) {
        triggerSetHaptic();
        switchToExercise(exIdx + 1);
      } else {
        triggerCelebrateHaptic();
        onClose?.();
        onCompleteWorkout?.();
      }
      return;
    }

    // Complete current set & auto-start Rest Timer
    if (nextSetIdx >= 0) {
      triggerSetHaptic();
      onToggleSet?.(exIdx, nextSetIdx, true);
      const isVeryLastSetOfWorkout =
        nextSetIdx === totalSets - 1 && exIdx === items.length - 1;
      if (isVeryLastSetOfWorkout) {
        triggerCelebrateHaptic();
        speakVoiceCueSafe();
      } else {
        startRestCountdown(Number(currentItem.restSeconds) || (mode === 'strength' ? 75 : 60));
      }
    }
  };

  const speakVoiceCueSafe = () => {
    if (getSoundEnabled()) playCompletionTone();
  };

  // Ring geometry
  const ringSize = 176;
  const stroke = 9;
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

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black text-zinc-50 flex flex-col justify-between px-5 pt-[max(1rem,env(safe-area-inset-top,0px))] pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] select-none overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="OLED Gym Focus Mode"
    >
      {/* Top Bar Controls */}
      <div className="flex items-center justify-between gap-2 max-w-md w-full mx-auto">
        <div className="min-w-0">
          <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 truncate">
            {sessionTitle}
          </p>
          <p className="text-xs font-mono font-bold text-zinc-300 tabular-nums">
            Exercise {exIdx + 1} / {items.length}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setVoiceCoachEnabled(!voiceOn)}
            aria-label={voiceOn ? 'Mute voice coach' : 'Enable voice coach'}
            className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
              voiceOn
                ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                : 'bg-zinc-950 border-white/15 text-zinc-500'
            }`}
          >
            {voiceOn ? <Mic size={16} /> : <MicOff size={16} />}
          </button>

          <button
            type="button"
            onClick={() => setShowAnimPeek((p) => !p)}
            aria-label={showAnimPeek ? 'Hide animation preview' : 'Peek exercise animation'}
            className={`h-10 px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
              showAnimPeek
                ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                : 'bg-zinc-950 border-white/15 text-zinc-300'
            }`}
          >
            {showAnimPeek ? <EyeOff size={14} /> : <Eye size={14} />}
            <span>Form</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTimerRunning(false);
              onClose?.();
            }}
            aria-label="Exit Gym Focus Mode"
            className="w-10 h-10 rounded-xl bg-zinc-950 border border-white/15 text-zinc-300 hover:text-white flex items-center justify-center"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Main High-Contrast OLED Stage */}
      <div className="flex-1 flex flex-col items-center justify-center text-center max-w-md w-full mx-auto py-4 space-y-5">
        {/* Exercise Title & Set Indicator */}
        <div className="space-y-1.5 w-full">
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-mono font-black uppercase tracking-wider tabular-nums"
            style={{
              borderColor: phase === 'rest' ? '#06B6D4' : primaryColor,
              color: phase === 'rest' ? '#22D3EE' : primaryColor,
              backgroundColor: 'rgba(255,255,255,0.04)',
            }}
          >
            {phase === 'rest'
              ? 'Rest Interval'
              : allSetsDoneForCurrent
                ? 'Exercise Complete'
                : `Set ${currentSetNumber} of ${totalSets}`}
          </span>

          <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight px-2">
            {currentItem.name}
          </h2>

          <p className="text-sm font-mono font-bold text-zinc-400 tabular-nums">
            {currentItem.targetLabel}
          </p>
        </div>

        {/* Optional Animation Peek Drawer */}
        {showAnimPeek && (
          <div className="w-full rounded-2xl overflow-hidden border border-white/15 bg-[#060A10]">
            {currentItem.animationType === 'strength' ? (
              <StrengthFormAnimation
                exerciseId={currentItem.id}
                exerciseName={currentItem.name}
                primaryColor={primaryColor}
                secondaryColor={secondaryColor}
                compact
              />
            ) : (
              <div className="h-44">
                <ProAthleteAnimation
                  exerciseId={currentItem.id}
                  exerciseName={currentItem.name}
                  isPlaying={true}
                />
              </div>
            )}
          </div>
        )}

        {/* Giant Glowing Circular Countdown Ring (Hold or Rest) OR Set Progress Dots */}
        {phase === 'rest' || isTimedHold ? (
          <div className="space-y-3 flex flex-col items-center">
            <div className="relative w-[176px] h-[176px] flex items-center justify-center">
              <svg width={ringSize} height={ringSize} className="-rotate-90">
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.1)"
                  strokeWidth={stroke}
                />
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  fill="none"
                  stroke={
                    prepLeft > 0
                      ? '#F59E0B'
                      : isCritical
                        ? '#F59E0B'
                        : phase === 'rest'
                          ? '#06B6D4'
                          : primaryColor
                  }
                  strokeWidth={stroke}
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={dashOffset}
                  style={{
                    transition: 'stroke-dashoffset 0.25s linear',
                    filter: `drop-shadow(0 0 12px ${
                      prepLeft > 0 ? '#F59E0B' : phase === 'rest' ? '#06B6D4' : primaryColor
                    })`,
                  }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center tabular-nums">
                <span
                  className={`font-mono font-black leading-none ${
                    prepLeft > 0
                      ? 'text-5xl text-amber-300'
                      : goBanner
                        ? 'text-3xl text-[#39FF14]'
                        : 'text-4xl text-white'
                  }`}
                >
                  {prepLeft > 0 ? prepLeft : goBanner ? 'HOLD!' : formatClock(timeLeft)}
                </span>
                <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 mt-1.5">
                  {prepLeft > 0
                    ? 'Get Ready'
                    : goBanner
                      ? 'Go!'
                      : phase === 'rest'
                        ? timeLeft === 0
                          ? 'Go Next Set!'
                          : 'Resting'
                        : timerRunning
                          ? 'Hold Steady'
                          : 'Hold Ready'}
                </span>
              </div>
            </div>

            {/* Timer Controls Row */}
            <div className="flex items-center justify-center gap-2 flex-wrap">
              {phase === 'work' && isTimedHold ? (
                <>
                  <button
                    type="button"
                    onClick={handleToggleHoldTimer}
                    className="min-h-[40px] px-4 rounded-xl bg-white text-black font-black text-xs flex items-center gap-1.5"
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
                      const d = Number(currentItem.holdSeconds) || 45;
                      setTimerRunning(false);
                      setPrepLeft(0);
                      setGoBanner(false);
                      setTimerTotal(d);
                      setTimeLeft(d);
                      remainingMsRef.current = d * 1000;
                      lastPrepRef.current = -1;
                      lastCueRef.current = -1;
                      halfwayRef.current = false;
                    }}
                    className="min-h-[40px] px-3 rounded-xl bg-zinc-950 border border-white/15 text-zinc-300 text-xs font-bold flex items-center gap-1"
                  >
                    <RotateCcw size={13} />
                    <span>Reset</span>
                  </button>
                </>
              ) : (
                <>
                  {[60, 75, 90].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => startRestCountdown(sec)}
                      className={`min-h-[36px] px-3 rounded-xl border text-xs font-mono font-bold ${
                        timerTotal === sec
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-zinc-950 border-white/15 text-zinc-400'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      unlockAudio();
                      const baseMs = timerRunning
                        ? Math.max(0, endAtRef.current - Date.now())
                        : remainingMsRef.current;
                      const nextMs = baseMs + 15000;
                      remainingMsRef.current = nextMs;
                      endAtRef.current = Date.now() + nextMs;
                      setTimeLeft(Math.ceil(nextMs / 1000));
                      setTimerTotal((tot) => tot + 15);
                      setTimerRunning(true);
                    }}
                    className="min-h-[36px] px-3 rounded-xl bg-zinc-950 border border-cyan-500/40 text-cyan-300 text-xs font-mono font-bold flex items-center gap-0.5"
                  >
                    <Plus size={12} /> 15s
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          /* Large Set Completion Pills for Rep-Based Exercises */
          <div className="space-y-3 w-full">
            <div className="flex items-center justify-center gap-2.5 flex-wrap">
              {completedSets.map((done, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    triggerSetHaptic();
                    onToggleSet?.(exIdx, idx, !done);
                  }}
                  className={`w-14 h-14 rounded-2xl border-2 font-mono font-black text-base flex flex-col items-center justify-center transition-all active:scale-90 tabular-nums ${
                    done
                      ? 'text-black set-check-pop'
                      : idx === nextSetIdx
                        ? 'bg-zinc-950 border-white text-white'
                        : 'bg-zinc-950 border-white/15 text-zinc-500'
                  }`}
                  style={
                    done
                      ? {
                          backgroundColor: primaryColor,
                          borderColor: primaryColor,
                          boxShadow: `0 0 18px ${primaryColor}66`,
                        }
                      : undefined
                  }
                >
                  {done ? <Check size={20} strokeWidth={3} /> : `S${idx + 1}`}
                </button>
              ))}
            </div>

            {currentItem.cue && (
              <p className="text-xs text-zinc-400 max-w-xs mx-auto leading-relaxed">
                {currentItem.cue}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Bottom Giant Sweaty-Hand Friendly Controls */}
      <div className="max-w-md w-full mx-auto space-y-2.5">
        <button
          type="button"
          onClick={handlePrimaryCta}
          className="w-full min-h-[60px] rounded-2xl font-black text-base text-black flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
          style={{
            background:
              phase === 'rest'
                ? 'linear-gradient(90deg, #06B6D4, #38BDF8)'
                : `linear-gradient(90deg, ${primaryColor}, ${secondaryColor})`,
            boxShadow: `0 0 28px ${phase === 'rest' ? 'rgba(6,182,212,0.4)' : `${primaryColor}55`}`,
          }}
        >
          {phase === 'rest' ? (
            <>
              <SkipForward size={18} strokeWidth={2.5} />
              <span>
                {allSetsDoneForCurrent && exIdx < items.length - 1
                  ? 'Skip Rest → Next Exercise'
                  : `Skip Rest → Start Set ${currentSetNumber}`}
              </span>
            </>
          ) : allSetsDoneForCurrent ? (
            exIdx < items.length - 1 ? (
              <>
                <span>Next Exercise</span>
                <ChevronRight size={18} strokeWidth={2.6} />
              </>
            ) : (
              <>
                <Sparkles size={18} strokeWidth={2.4} />
                <span>{allExercisesDone ? 'Finish Workout!' : 'Complete Workout'}</span>
              </>
            )
          ) : (
            <>
              <Check size={20} strokeWidth={3} />
              <span>Complete Set {currentSetNumber} &amp; Start Rest</span>
            </>
          )}
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={exIdx === 0}
            onClick={() => switchToExercise(exIdx - 1)}
            className="min-h-[42px] rounded-xl bg-zinc-950 border border-white/12 text-zinc-300 font-bold text-xs flex items-center justify-center gap-1 disabled:opacity-35"
          >
            <ChevronLeft size={14} />
            <span>Prev Exercise</span>
          </button>

          <button
            type="button"
            disabled={exIdx >= items.length - 1}
            onClick={() => switchToExercise(exIdx + 1)}
            className="min-h-[42px] rounded-xl bg-zinc-950 border border-white/12 text-zinc-300 font-bold text-xs flex items-center justify-center gap-1 disabled:opacity-35"
          >
            <span>Next Exercise</span>
            <ChevronRight size={14} />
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


export default GymFocusOverlay;
