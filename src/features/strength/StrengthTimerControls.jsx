import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Timer,
  Plus,
  SkipForward,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  X,
  Sparkles,
} from 'lucide-react';
import { useWakeLock } from '../workout/useWakeLock';
import {
  getSoundEnabled,
  setSoundEnabled,
  unlockAudio,
  playCountdownBeep,
  playGoChime,
  playRestChime,
  playCompletionTone,
} from '../workout/audioCues';
import {
  getVoiceCoachEnabled,
  setVoiceCoachEnabled,
  warmUpVoiceCoach,
  speakStartCue,
  speakHalfwayCue,
  speakCountdownNumber,
  speakRestStartCue,
  speakRestCompleteCue,
} from '../../lib/voiceCoach';
import { triggerCelebrateHaptic, triggerSetHaptic } from '../../lib/haptics';

const PREP_SECONDS = 3;

function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Reusable interactive countdown timer card (Warm-up 10m, Cool-down 15m,
 * Day 4 Stretching 10m, Meditation 5m, Face Exercise 6m).
 */
export function InlineBlockTimer({
  title,
  subtitle,
  durationSeconds,
  accent = 'amber',
  tone = 'standard',
  compact = false,
  onComplete,
}) {
  const [timeLeft, setTimeLeft] = useState(durationSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const endAtRef = useRef(0);
  const remainingMsRef = useRef(durationSeconds * 1000);
  const lastBeepRef = useRef(-1);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useWakeLock(isRunning);

  useEffect(() => {
    setTimeLeft(durationSeconds);
    remainingMsRef.current = durationSeconds * 1000;
    setIsRunning(false);
    setFinished(false);
    lastBeepRef.current = -1;
  }, [durationSeconds]);

  useEffect(() => {
    if (!isRunning) return undefined;
    const id = window.setInterval(() => {
      const remMs = endAtRef.current - Date.now();
      if (remMs <= 0) {
        window.clearInterval(id);
        remainingMsRef.current = 0;
        setTimeLeft(0);
        setIsRunning(false);
        setFinished(true);
        if (getSoundEnabled()) {
          if (tone === 'calm') {
            playRestChime();
          } else {
            playCompletionTone();
          }
        }
        triggerCelebrateHaptic();
        onCompleteRef.current?.();
        return;
      }
      remainingMsRef.current = remMs;
      const nextSec = Math.ceil(remMs / 1000);
      setTimeLeft((prev) => (prev === nextSec ? prev : nextSec));
    }, 50);
    return () => window.clearInterval(id);
  }, [isRunning, tone]);

  useEffect(() => {
    if (!isRunning || timeLeft > 5 || timeLeft < 1) return;
    if (lastBeepRef.current !== timeLeft) {
      lastBeepRef.current = timeLeft;
      if (timeLeft <= 3 && getSoundEnabled()) {
        playCountdownBeep(timeLeft);
      }
      if (tone !== 'calm') {
        speakCountdownNumber(timeLeft);
      }
    }
  }, [isRunning, timeLeft, tone]);

  const progressPct =
    durationSeconds > 0
      ? Math.min(100, Math.max(0, ((durationSeconds - timeLeft) / durationSeconds) * 100))
      : 0;

  const isAmber = accent === 'amber';
  const accentText = isAmber ? 'text-[#F59E0B]' : 'text-[#06B6D4]';
  const barFill = isAmber ? 'bg-[#F59E0B]' : 'bg-[#06B6D4]';
  const activeBorder = isRunning
    ? isAmber
      ? 'border-amber-500/60 shadow-[0_0_20px_rgba(245,158,11,0.16)]'
      : 'border-cyan-500/60 shadow-[0_0_20px_rgba(6,182,212,0.16)]'
    : 'border-white/10';

  const handleToggle = () => {
    unlockAudio();
    warmUpVoiceCoach();
    if (timeLeft === 0) {
      remainingMsRef.current = durationSeconds * 1000;
      endAtRef.current = Date.now() + durationSeconds * 1000;
      lastBeepRef.current = -1;
      setTimeLeft(durationSeconds);
      setFinished(false);
      setIsRunning(true);
      return;
    }
    if (isRunning) {
      remainingMsRef.current = Math.max(0, endAtRef.current - Date.now());
      setIsRunning(false);
    } else {
      endAtRef.current = Date.now() + Math.max(100, remainingMsRef.current);
      setIsRunning(true);
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    setFinished(false);
    setTimeLeft(durationSeconds);
    remainingMsRef.current = durationSeconds * 1000;
    lastBeepRef.current = -1;
  };

  if (compact) {
    return (
      <div
        className={`rounded-xl bg-[var(--app-subtle,#F1F4F9)] border px-3 py-2 flex items-center justify-between gap-2 transition-colors ${
          isRunning ? 'border-[#0D5BFF]' : 'border-[var(--app-border,#E8EDF5)]'
        }`}
      >
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)] truncate">
            {title}
          </p>
          <p
            className={`text-sm font-extrabold tabular-nums leading-tight ${
              finished ? 'text-emerald-600' : 'text-[var(--app-text,#111827)]'
            }`}
          >
            {formatClock(timeLeft)}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleToggle}
            aria-label={isRunning ? `Pause ${title}` : `Start ${title}`}
            className={`min-h-[32px] px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
              isRunning
                ? 'bg-[var(--app-surface,#FFFFFF)] text-[#0D5BFF] border border-[#0D5BFF]'
                : 'bg-[#0D5BFF] text-white hover:bg-[#0B4EE0]'
            }`}
          >
            {isRunning ? <Pause size={12} /> : <Play size={12} />}
            <span>{isRunning ? 'Pause' : finished ? 'Again' : 'Start'}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label={`Reset ${title}`}
            className="min-h-[32px] min-w-[32px] rounded-full bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] text-[var(--app-text-secondary,#6B7280)] hover:text-[#0D5BFF] flex items-center justify-center"
          >
            <RotateCcw size={12} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl bg-[var(--app-surface,#FFFFFF)] border p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-colors ${
        isRunning ? 'border-[#0D5BFF]' : 'border-[var(--app-border,#E8EDF5)]'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#0D5BFF]">
            <Timer size={13} />
            <span>{title}</span>
          </div>
          {subtitle && (
            <p className="text-xs text-[var(--app-text-secondary,#6B7280)] mt-0.5">{subtitle}</p>
          )}
        </div>

        <div className="text-right shrink-0">
          <p
            className={`text-2xl font-extrabold tracking-tight tabular-nums ${
              finished ? 'text-emerald-600' : 'text-[var(--app-text,#111827)]'
            }`}
          >
            {formatClock(timeLeft)}
          </p>
          {finished && (
            <span className="text-[11px] font-bold text-emerald-600">Done</span>
          )}
        </div>
      </div>

      {/* Progress Track */}
      <div className="mt-3 h-1.5 rounded-full bg-[var(--app-subtle,#F1F4F9)] overflow-hidden">
        <div
          className="h-full rounded-full bg-[#0D5BFF] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={handleToggle}
          className={`flex-1 min-h-[40px] rounded-full font-bold text-xs flex items-center justify-center gap-1.5 transition-colors ${
            isRunning
              ? 'bg-[#EEF4FF] text-[#0D5BFF] border border-[#0D5BFF]/30'
              : 'bg-[#0D5BFF] text-white hover:bg-[#0B4EE0]'
          }`}
        >
          {isRunning ? <Pause size={14} /> : <Play size={14} />}
          <span>{isRunning ? 'Pause Timer' : finished ? 'Restart' : 'Start Timer'}</span>
        </button>

        <button
          type="button"
          onClick={handleReset}
          aria-label={`Reset ${title}`}
          className="min-h-[40px] px-4 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)] text-xs font-bold flex items-center gap-1"
        >
          <RotateCcw size={13} />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
}

/**
 * Dedicated 45s / 60s Plank Hold Countdown Timer with audio beep + wake lock.
 */
export function PlankHoldTimer({
  onHoldCompleted,
  title = 'Hold Timer • Wake Lock',
  presets = [45, 60],
  defaultSeconds = 45,
}) {
  const safePresets = Array.isArray(presets) && presets.length > 0 ? presets : [45, 60];
  const initialSec = safePresets.includes(defaultSeconds) ? defaultSeconds : safePresets[0];
  const [preset, setPreset] = useState(initialSec);
  const [phase, setPhase] = useState('idle'); // 'idle' | 'prep' | 'running' | 'paused' | 'done'
  const [prepLeft, setPrepLeft] = useState(0);
  const [goBanner, setGoBanner] = useState(false);
  const [timeLeft, setTimeLeft] = useState(initialSec);
  const [voiceOn, setVoiceOn] = useState(() => getVoiceCoachEnabled());

  const endAtRef = useRef(0);
  const remainingMsRef = useRef(initialSec * 1000);
  const lastPrepRef = useRef(-1);
  const lastBeepRef = useRef(-1);
  const halfwayRef = useRef(false);
  const onHoldCompletedRef = useRef(onHoldCompleted);
  onHoldCompletedRef.current = onHoldCompleted;

  const isPrep = phase === 'prep';
  const isRunning = phase === 'running';
  const justFinished = phase === 'done';

  useWakeLock(isPrep || isRunning);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onVoiceChange = (e) => setVoiceOn(Boolean(e.detail?.enabled));
    window.addEventListener('voice-coach-pref-changed', onVoiceChange);
    return () => window.removeEventListener('voice-coach-pref-changed', onVoiceChange);
  }, []);

  useEffect(() => {
    if (!goBanner) return undefined;
    const id = window.setTimeout(() => setGoBanner(false), 750);
    return () => window.clearTimeout(id);
  }, [goBanner]);

  // Wall-clock 3 → 2 → 1 → HOLD! prep phase
  useEffect(() => {
    if (phase !== 'prep') return undefined;
    const id = window.setInterval(() => {
      const remMs = endAtRef.current - Date.now();
      if (remMs <= 0) {
        window.clearInterval(id);
        setPrepLeft(0);
        setGoBanner(true);
        remainingMsRef.current = preset * 1000;
        endAtRef.current = Date.now() + preset * 1000;
        lastBeepRef.current = -1;
        halfwayRef.current = false;
        setTimeLeft(preset);
        setPhase('running');
        if (getSoundEnabled()) playGoChime();
        speakStartCue(true);
        triggerSetHaptic();
        return;
      }
      const nextPrep = Math.ceil(remMs / 1000);
      setPrepLeft((prev) => (prev === nextPrep ? prev : nextPrep));
    }, 50);
    return () => window.clearInterval(id);
  }, [phase, preset]);

  // Tick-locked prep spoken digits (3, 2, 1)
  useEffect(() => {
    if (phase !== 'prep' || prepLeft < 1 || prepLeft > PREP_SECONDS) return;
    if (lastPrepRef.current !== prepLeft) {
      lastPrepRef.current = prepLeft;
      if (getSoundEnabled()) playCountdownBeep(prepLeft);
      speakCountdownNumber(prepLeft);
      triggerSetHaptic();
    }
  }, [phase, prepLeft]);

  // Wall-clock main plank hold timer
  useEffect(() => {
    if (phase !== 'running') return undefined;
    const id = window.setInterval(() => {
      const remMs = endAtRef.current - Date.now();
      if (remMs <= 0) {
        window.clearInterval(id);
        remainingMsRef.current = 0;
        setTimeLeft(0);
        setPhase('done');
        if (getSoundEnabled()) playCompletionTone();
        speakRestStartCue();
        triggerCelebrateHaptic();
        onHoldCompletedRef.current?.(preset);
        return;
      }
      remainingMsRef.current = remMs;
      const nextSec = Math.ceil(remMs / 1000);
      setTimeLeft((prev) => (prev === nextSec ? prev : nextSec));
    }, 50);
    return () => window.clearInterval(id);
  }, [phase, preset]);

  // Tick-locked halfway & final 5-4-3-2-1 countdown
  useEffect(() => {
    if (phase !== 'running') return;
    if (
      preset >= 20 &&
      timeLeft > 6 &&
      !halfwayRef.current &&
      timeLeft === Math.floor(preset / 2)
    ) {
      halfwayRef.current = true;
      speakHalfwayCue();
    }
    if (timeLeft >= 1 && timeLeft <= 5 && lastBeepRef.current !== timeLeft) {
      lastBeepRef.current = timeLeft;
      if (timeLeft <= 3 && getSoundEnabled()) {
        playCountdownBeep(timeLeft);
      }
      speakCountdownNumber(timeLeft);
    }
  }, [phase, timeLeft, preset]);

  const selectPreset = (sec) => {
    setPhase('idle');
    setPrepLeft(0);
    setGoBanner(false);
    setPreset(sec);
    setTimeLeft(sec);
    remainingMsRef.current = sec * 1000;
    lastPrepRef.current = -1;
    lastBeepRef.current = -1;
    halfwayRef.current = false;
  };

  const toggleRun = () => {
    unlockAudio();
    warmUpVoiceCoach();
    if (phase === 'idle' || phase === 'done') {
      lastPrepRef.current = -1;
      lastBeepRef.current = -1;
      halfwayRef.current = false;
      remainingMsRef.current = preset * 1000;
      endAtRef.current = Date.now() + PREP_SECONDS * 1000;
      setTimeLeft(preset);
      setPrepLeft(PREP_SECONDS);
      setGoBanner(false);
      setPhase('prep');
      return;
    }
    if (phase === 'prep') {
      setPrepLeft(0);
      setPhase('idle');
      return;
    }
    if (phase === 'running') {
      remainingMsRef.current = Math.max(0, endAtRef.current - Date.now());
      setPhase('paused');
      return;
    }
    if (phase === 'paused') {
      endAtRef.current = Date.now() + Math.max(100, remainingMsRef.current);
      setPhase('running');
    }
  };

  const isWarning = isRunning && timeLeft <= 3 && timeLeft > 0;

  return (
    <div
      className={`rounded-xl p-3 bg-[#070D16] border transition-all ${
        isWarning
          ? 'border-amber-400 shadow-[0_0_24px_rgba(245,158,11,0.45)]'
          : isRunning
            ? 'border-cyan-400/60 shadow-[0_0_16px_rgba(6,182,212,0.2)]'
            : 'border-cyan-500/25'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1">
            <Sparkles size={11} />
            <span>{title}</span>
          </p>
          <div className="flex items-center gap-1.5 mt-1.5">
            {safePresets.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => selectPreset(sec)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all ${
                  preset === sec
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                    : 'bg-zinc-900 border-white/10 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>

        <div className="text-right">
          <p
            className={`text-3xl font-mono font-black leading-none tabular-nums ${
              isPrep
                ? 'text-amber-300'
                : isWarning || goBanner
                  ? 'text-[#F59E0B] animate-pulse'
                  : justFinished
                    ? 'text-emerald-400'
                    : 'text-zinc-100'
            }`}
          >
            {isPrep ? `00:0${prepLeft}` : goBanner ? 'HOLD!' : formatClock(timeLeft)}
          </p>
          <p className="text-[10px] font-mono text-zinc-500 mt-1">
            {isPrep
              ? `Get ready... ${prepLeft}`
              : goBanner
                ? 'HOLD!'
                : justFinished
                  ? 'Hold Complete!'
                  : isRunning
                    ? 'Keep core braced'
                    : phase === 'paused'
                      ? 'Paused'
                      : 'Ready'}
          </p>
        </div>
      </div>

      <div className="mt-2.5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setVoiceCoachEnabled(!voiceOn)}
          aria-label={voiceOn ? 'Mute voice coach' : 'Enable voice coach'}
          className={`min-h-[36px] w-9 rounded-lg border flex items-center justify-center shrink-0 ${
            voiceOn
              ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
              : 'bg-zinc-900 border-white/10 text-zinc-500'
          }`}
        >
          {voiceOn ? <Mic size={13} /> : <MicOff size={13} />}
        </button>

        <button
          type="button"
          onClick={toggleRun}
          className={`flex-1 min-h-[36px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
            isPrep || isRunning
              ? 'bg-zinc-800 text-amber-300 border border-amber-500/40'
              : 'bg-[#06B6D4] text-zinc-950 hover:bg-cyan-400'
          }`}
        >
          {isPrep || isRunning ? <Pause size={13} /> : <Play size={13} />}
          <span>
            {isPrep
              ? 'Cancel Prep'
              : isRunning
                ? 'Pause Hold'
                : justFinished
                  ? 'Hold Again'
                  : phase === 'paused'
                    ? 'Resume Hold'
                    : `Start ${preset}s Hold`}
          </span>
        </button>

        <button
          type="button"
          onClick={() => selectPreset(preset)}
          className="min-h-[36px] px-3 rounded-lg bg-zinc-900 border border-white/10 text-zinc-300 text-xs font-semibold"
        >
          Reset
        </button>
      </div>
    </div>
  );
}

/**
 * Floating Smart Rest Timer (default 75s, presets 60s | 75s | 90s, +15s / Skip,
 * 3-2-1 peripheral flash, Web Audio beep tones, Screen Wake Lock).
 */
export function FloatingRestTimer({
  open,
  triggerKey,
  initialSeconds = 75,
  contextLabel = 'Rest Between Sets',
  primaryColor = '#F59E0B',
  secondaryColor = '#06B6D4',
  onClose,
}) {
  const [preset, setPreset] = useState(initialSeconds);
  const [totalDuration, setTotalDuration] = useState(initialSeconds);
  const [timeLeft, setTimeLeft] = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const [soundOn, setSoundOn] = useState(() => getSoundEnabled());
  const [voiceOn, setVoiceOn] = useState(() => getVoiceCoachEnabled());
  const [flashTick, setFlashTick] = useState(0);
  const endAtRef = useRef(0);
  const remainingMsRef = useRef(initialSeconds * 1000);
  const lastBeepRef = useRef(-1);

  useWakeLock(open && isRunning);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onVoiceChange = (e) => setVoiceOn(Boolean(e.detail?.enabled));
    window.addEventListener('voice-coach-pref-changed', onVoiceChange);
    return () => window.removeEventListener('voice-coach-pref-changed', onVoiceChange);
  }, []);

  // Restart automatically whenever a new set checkbox is tapped
  useEffect(() => {
    if (!open || !triggerKey) return;
    unlockAudio();
    warmUpVoiceCoach();
    setTotalDuration(preset);
    setTimeLeft(preset);
    remainingMsRef.current = preset * 1000;
    endAtRef.current = Date.now() + preset * 1000;
    setIsRunning(true);
    lastBeepRef.current = -1;
    if (getSoundEnabled()) {
      playRestChime();
    }
    speakRestStartCue();
  }, [open, triggerKey, preset]);

  useEffect(() => {
    if (!open || !isRunning) return undefined;
    const id = window.setInterval(() => {
      const remMs = endAtRef.current - Date.now();
      if (remMs <= 0) {
        window.clearInterval(id);
        remainingMsRef.current = 0;
        setTimeLeft(0);
        setIsRunning(false);
        if (getSoundEnabled()) playGoChime();
        speakRestCompleteCue();
        triggerCelebrateHaptic();
        return;
      }
      remainingMsRef.current = remMs;
      const nextSec = Math.ceil(remMs / 1000);
      setTimeLeft((prev) => (prev === nextSec ? prev : nextSec));
    }, 50);
    return () => window.clearInterval(id);
  }, [open, isRunning]);

  useEffect(() => {
    if (!open || !isRunning || timeLeft > 5 || timeLeft < 1) return;
    if (lastBeepRef.current !== timeLeft) {
      lastBeepRef.current = timeLeft;
      if (timeLeft <= 3) {
        setFlashTick((t) => t + 1);
        if (soundOn) playCountdownBeep(timeLeft);
      }
      speakCountdownNumber(timeLeft);
    }
  }, [open, isRunning, timeLeft, soundOn]);

  if (!open) return null;

  const isCritical = isRunning && timeLeft <= 3 && timeLeft > 0;
  const pct = totalDuration > 0 ? Math.max(0, Math.min(100, (timeLeft / totalDuration) * 100)) : 0;

  // Glowing SVG Circular Ring for Floating Smart Rest Timer
  const ringSize = 54;
  const ringStroke = 5;
  const ringR = (ringSize - ringStroke) / 2;
  const ringCirc = 2 * Math.PI * ringR;
  const ringDashOffset = ringCirc - (pct / 100) * ringCirc;

  const applyPreset = (sec) => {
    unlockAudio();
    warmUpVoiceCoach();
    setPreset(sec);
    setTotalDuration(sec);
    setTimeLeft(sec);
    remainingMsRef.current = sec * 1000;
    endAtRef.current = Date.now() + sec * 1000;
    setIsRunning(true);
    lastBeepRef.current = -1;
  };

  const add15 = () => {
    unlockAudio();
    const baseMs = isRunning ? Math.max(0, endAtRef.current - Date.now()) : remainingMsRef.current;
    const nextMs = baseMs + 15000;
    remainingMsRef.current = nextMs;
    endAtRef.current = Date.now() + nextMs;
    setTimeLeft(Math.ceil(nextMs / 1000));
    setTotalDuration((t) => t + 15);
    setIsRunning(true);
  };

  const togglePause = () => {
    unlockAudio();
    if (isRunning) {
      remainingMsRef.current = Math.max(0, endAtRef.current - Date.now());
      setIsRunning(false);
    } else if (remainingMsRef.current > 0) {
      endAtRef.current = Date.now() + remainingMsRef.current;
      setIsRunning(true);
    }
  };

  const toggleSound = () => {
    unlockAudio();
    setSoundOn((prev) => {
      const next = !prev;
      setSoundEnabled(next);
      return next;
    });
  };

  return (
    <>
      {/* 3-2-1 Peripheral Visual Border Flash Overlay */}
      {isCritical && (
        <div
          key={`rest-flash-${flashTick}`}
          className="pointer-events-none fixed inset-0 z-[55] border-[4px] border-[#F59E0B] timer-flash-amber"
        />
      )}

      <div className="fixed left-1/2 -translate-x-1/2 bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] w-[calc(100%-1.5rem)] max-w-[424px] z-[60]">
        <div
          className={`rounded-2xl bg-[#090F1B]/96 backdrop-blur-2xl border p-3.5 shadow-[0_14px_42px_rgba(0,0,0,0.78)] transition-all ${
            isCritical
              ? 'border-[#F59E0B] shadow-[0_0_32px_rgba(245,158,11,0.48)]'
              : timeLeft === 0
                ? 'border-emerald-400/75 shadow-[0_0_26px_rgba(16,185,129,0.32)]'
                : 'border-white/15 shadow-[0_0_26px_rgba(6,182,212,0.22)]'
          }`}
        >
          <div className="flex items-center justify-between gap-2.5">
            {/* Glowing SVG Circular Progress Ring */}
            <div className="relative w-[54px] h-[54px] shrink-0 flex items-center justify-center">
              <svg width={ringSize} height={ringSize} className="-rotate-90">
                <defs>
                  <linearGradient id="restRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={isCritical ? '#F97316' : primaryColor} />
                    <stop offset="100%" stopColor={timeLeft === 0 ? '#10B981' : secondaryColor} />
                  </linearGradient>
                </defs>
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={ringR}
                  fill="none"
                  stroke="rgba(255,255,255,0.09)"
                  strokeWidth={ringStroke}
                />
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={ringR}
                  fill="none"
                  stroke="url(#restRingGrad)"
                  strokeWidth={ringStroke}
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringDashOffset}
                  style={{
                    transition: 'stroke-dashoffset 0.35s linear',
                    filter: `drop-shadow(0 0 6px ${isCritical ? '#F59E0B' : primaryColor})`,
                  }}
                />
              </svg>
              <span
                className={`absolute text-xs font-mono font-black ${
                  isCritical
                    ? 'text-[#F59E0B]'
                    : timeLeft === 0
                      ? 'text-emerald-400'
                      : 'text-zinc-50'
                }`}
              >
                {timeLeft}s
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    timeLeft === 0
                      ? 'bg-emerald-400'
                      : isCritical
                        ? 'bg-[#F59E0B] animate-ping'
                        : 'bg-[#06B6D4] animate-pulse'
                  }`}
                />
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                  {timeLeft === 0 ? 'Rest Done — Next Set!' : 'Smart Rest Timer'}
                </span>
              </div>
              <p className="text-[11px] text-zinc-300/90 truncate mt-0.5">{contextLabel}</p>
              <p className="text-[10px] font-mono text-zinc-500 mt-0.5">
                Clock: {formatClock(timeLeft)}
              </p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setVoiceCoachEnabled(!voiceOn)}
                aria-label={voiceOn ? 'Mute voice coach' : 'Enable voice coach'}
                className={`w-7 h-7 rounded-lg border flex items-center justify-center ${
                  voiceOn
                    ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                    : 'bg-zinc-900 border-white/10 text-zinc-500 hover:text-zinc-100'
                }`}
              >
                {voiceOn ? <Mic size={12} /> : <MicOff size={12} />}
              </button>
              <button
                type="button"
                onClick={toggleSound}
                aria-label={soundOn ? 'Mute rest timer audio' : 'Unmute rest timer audio'}
                className="w-7 h-7 rounded-lg bg-zinc-900 border border-white/10 text-zinc-400 hover:text-zinc-100 flex items-center justify-center"
              >
                {soundOn ? <Volume2 size={13} /> : <VolumeX size={13} />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  onClose?.();
                }}
                aria-label="Close rest timer"
                className="w-7 h-7 rounded-lg bg-zinc-900 border border-white/10 text-zinc-400 hover:text-zinc-100 flex items-center justify-center"
              >
                <X size={13} />
              </button>
            </div>
          </div>

          {/* Preset chips & controls */}
          <div className="mt-3 flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1">
              {[60, 75, 90].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => applyPreset(sec)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all ${
                    preset === sec
                      ? 'bg-amber-500/20 border-amber-400/70 text-amber-300'
                      : 'bg-zinc-900 border-white/10 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={add15}
                className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-cyan-500/30 text-cyan-300 text-[11px] font-mono font-bold flex items-center gap-0.5 hover:bg-cyan-950/50"
              >
                <Plus size={11} />
                <span>15s</span>
              </button>

              <button
                type="button"
                onClick={togglePause}
                className="px-2.5 py-1 rounded-lg bg-zinc-800 border border-white/15 text-zinc-100 text-[11px] font-semibold flex items-center gap-1"
              >
                {isRunning ? <Pause size={11} /> : <Play size={11} />}
                <span>{isRunning ? 'Pause' : 'Resume'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  onClose?.();
                }}
                className="px-2.5 py-1 rounded-lg bg-[#F59E0B] text-zinc-950 text-[11px] font-bold flex items-center gap-0.5"
              >
                <SkipForward size={11} />
                <span>Skip</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
