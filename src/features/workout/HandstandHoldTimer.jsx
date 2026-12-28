import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Plus,
  SkipForward,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  X,
  Timer,
} from 'lucide-react';
import { useWakeLock } from './useWakeLock';
import {
  getSoundEnabled,
  setSoundEnabled,
  unlockAudio,
  playCountdownBeep,
  playGoChime,
  playRestChime,
  playCompletionTone,
} from './audioCues';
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

function formatSec(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Inline glowing SVG ring Hold Timer for timed Handstand exercises.
 * Uses drift-free wall-clock deadlines with a tick-locked 3 → 2 → 1 → GO! prep phase.
 */
export function HandstandHoldTimer({ durationSeconds = 30, label = 'Hold Timer', onComplete }) {
  const safeDur = Math.max(5, Number(durationSeconds) || 30);
  const [phase, setPhase] = useState('idle'); // 'idle' | 'prep' | 'running' | 'paused' | 'done'
  const [prepLeft, setPrepLeft] = useState(0);
  const [goBanner, setGoBanner] = useState(false);
  const [timeLeft, setTimeLeft] = useState(safeDur);
  const [voiceOn, setVoiceOn] = useState(() => getVoiceCoachEnabled());

  const endAtRef = useRef(0);
  const remainingMsRef = useRef(safeDur * 1000);
  const lastPrepSpokenRef = useRef(-1);
  const lastSecSpokenRef = useRef(-1);
  const halfwaySpokenRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const isActive = phase === 'prep' || phase === 'running';
  const finished = phase === 'done';

  useWakeLock(isActive);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onVoiceChange = (e) => setVoiceOn(Boolean(e.detail?.enabled));
    window.addEventListener('voice-coach-pref-changed', onVoiceChange);
    return () => window.removeEventListener('voice-coach-pref-changed', onVoiceChange);
  }, []);

  useEffect(() => {
    setPhase('idle');
    setPrepLeft(0);
    setGoBanner(false);
    setTimeLeft(safeDur);
    remainingMsRef.current = safeDur * 1000;
    lastPrepSpokenRef.current = -1;
    lastSecSpokenRef.current = -1;
    halfwaySpokenRef.current = false;
  }, [safeDur]);

  // Brief GO! badge clear
  useEffect(() => {
    if (!goBanner) return undefined;
    const id = window.setTimeout(() => setGoBanner(false), 750);
    return () => window.clearTimeout(id);
  }, [goBanner]);

  // Wall-clock 3 → 2 → 1 → GO! prep phase
  useEffect(() => {
    if (phase !== 'prep') return undefined;
    const id = window.setInterval(() => {
      const remMs = endAtRef.current - Date.now();
      if (remMs <= 0) {
        window.clearInterval(id);
        setPrepLeft(0);
        setGoBanner(true);
        // Launch main hold clock at exact 0ms offset
        remainingMsRef.current = safeDur * 1000;
        endAtRef.current = Date.now() + safeDur * 1000;
        lastSecSpokenRef.current = -1;
        halfwaySpokenRef.current = false;
        setTimeLeft(safeDur);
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
  }, [phase, safeDur]);

  // Tick-locked spoken prep digits (3, 2, 1)
  useEffect(() => {
    if (phase !== 'prep' || prepLeft < 1 || prepLeft > PREP_SECONDS) return;
    if (lastPrepSpokenRef.current !== prepLeft) {
      lastPrepSpokenRef.current = prepLeft;
      if (getSoundEnabled()) playCountdownBeep(prepLeft);
      speakCountdownNumber(prepLeft);
      triggerSetHaptic();
    }
  }, [phase, prepLeft]);

  // Wall-clock main hold phase (zero drift)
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
        onCompleteRef.current?.();
        return;
      }
      remainingMsRef.current = remMs;
      const nextSec = Math.ceil(remMs / 1000);
      setTimeLeft((prev) => (prev === nextSec ? prev : nextSec));
    }, 50);
    return () => window.clearInterval(id);
  }, [phase]);

  // Tick-locked halfway & final 5-4-3-2-1 countdown cues
  useEffect(() => {
    if (phase !== 'running') return;
    if (
      safeDur >= 20 &&
      timeLeft > 6 &&
      !halfwaySpokenRef.current &&
      timeLeft === Math.floor(safeDur / 2)
    ) {
      halfwaySpokenRef.current = true;
      speakHalfwayCue();
    }
    if (timeLeft >= 1 && timeLeft <= 5 && lastSecSpokenRef.current !== timeLeft) {
      lastSecSpokenRef.current = timeLeft;
      if (timeLeft <= 3 && getSoundEnabled()) {
        playCountdownBeep(timeLeft);
      }
      speakCountdownNumber(timeLeft);
    }
  }, [phase, timeLeft, safeDur]);

  const pct =
    phase === 'prep'
      ? Math.max(0, Math.min(100, (prepLeft / PREP_SECONDS) * 100))
      : safeDur > 0
        ? Math.max(0, Math.min(100, (timeLeft / safeDur) * 100))
        : 0;
  const size = 50;
  const stroke = 4.5;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  const isWarning = phase === 'running' && timeLeft <= 3 && timeLeft > 0;
  const isPrep = phase === 'prep';

  const startFreshWithPrep = () => {
    unlockAudio();
    warmUpVoiceCoach();
    lastPrepSpokenRef.current = -1;
    lastSecSpokenRef.current = -1;
    halfwaySpokenRef.current = false;
    remainingMsRef.current = safeDur * 1000;
    endAtRef.current = Date.now() + PREP_SECONDS * 1000;
    setTimeLeft(safeDur);
    setPrepLeft(PREP_SECONDS);
    setGoBanner(false);
    setPhase('prep');
  };

  const toggleRun = () => {
    unlockAudio();
    warmUpVoiceCoach();
    if (phase === 'idle' || phase === 'done') {
      startFreshWithPrep();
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

  const reset = () => {
    setPhase('idle');
    setPrepLeft(0);
    setGoBanner(false);
    setTimeLeft(safeDur);
    remainingMsRef.current = safeDur * 1000;
    lastPrepSpokenRef.current = -1;
    lastSecSpokenRef.current = -1;
    halfwaySpokenRef.current = false;
  };

  const toggleVoice = () => {
    setVoiceCoachEnabled(!voiceOn);
  };

  return (
    <div
      className={`rounded-xl p-2.5 bg-[#070C15] border flex items-center justify-between gap-2.5 transition-all ${
        isPrep
          ? 'border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.38)]'
          : isWarning
            ? 'border-neon shadow-[0_0_20px_rgba(57,255,20,0.4)]'
            : phase === 'running'
              ? 'border-cyan-400/60 shadow-[0_0_16px_rgba(6,182,212,0.2)]'
              : 'border-white/10'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {/* Glowing SVG Ring */}
        <div className="relative w-[50px] h-[50px] shrink-0 flex items-center justify-center">
          <svg width={size} height={size} className="-rotate-90">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth={stroke}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={
                isPrep
                  ? '#F59E0B'
                  : finished
                    ? '#22C55E'
                    : isWarning
                      ? '#39FF14'
                      : '#06B6D4'
              }
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={offset}
              style={{
                transition: 'stroke-dashoffset 0.25s linear',
                filter: `drop-shadow(0 0 6px ${isPrep ? '#F59E0B' : isWarning ? '#39FF14' : '#06B6D4'})`,
              }}
            />
          </svg>
          <span
            className={`absolute text-[11px] font-mono font-black tabular-nums ${
              isPrep
                ? 'text-amber-300 text-sm'
                : isWarning || goBanner
                  ? 'text-neon'
                  : finished
                    ? 'text-emerald-400'
                    : 'text-zinc-100'
            }`}
          >
            {isPrep ? prepLeft : goBanner ? 'GO!' : `${timeLeft}s`}
          </span>
        </div>

        <div className="min-w-0">
          <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1">
            <Timer size={10} />
            <span>{label}</span>
          </p>
          <p className="text-xs font-mono font-bold text-zinc-200 mt-0.5">
            {isPrep
              ? `Get ready... ${prepLeft}`
              : goBanner
                ? 'HOLD!'
                : finished
                  ? 'Hold Complete ✓'
                  : phase === 'running'
                    ? 'Hold steady...'
                    : phase === 'paused'
                      ? 'Paused'
                      : `${safeDur}s target`}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={toggleVoice}
          aria-label={voiceOn ? 'Mute voice coach' : 'Enable voice coach'}
          className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors ${
            voiceOn
              ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
              : 'bg-zinc-900 border-white/10 text-zinc-500 hover:text-zinc-200'
          }`}
        >
          {voiceOn ? <Mic size={13} /> : <MicOff size={13} />}
        </button>

        <button
          type="button"
          onClick={toggleRun}
          className={`min-h-[34px] px-3 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
            isActive
              ? 'bg-zinc-800 border border-amber-400/50 text-amber-300'
              : 'bg-gradient-to-r from-[#22C55E] to-[#06B6D4] text-zinc-950'
          }`}
        >
          {isActive ? <Pause size={12} /> : <Play size={12} fill="currentColor" />}
          <span>
            {isPrep ? 'Cancel' : phase === 'running' ? 'Pause' : finished ? 'Again' : phase === 'paused' ? 'Resume' : 'Start'}
          </span>
        </button>

        <button
          type="button"
          onClick={reset}
          aria-label="Reset hold timer"
          className="w-8 h-8 rounded-lg bg-zinc-900 border border-white/10 text-zinc-400 hover:text-zinc-100 flex items-center justify-center"
        >
          <RotateCcw size={13} />
        </button>
      </div>
    </div>
  );
}

/**
 * Floating Handstand Rest Timer with drift-free wall-clock countdown, glowing SVG circular ring, audio beep, and Wake Lock.
 */
export function HandstandRestTimer({
  open,
  triggerKey,
  initialSeconds = 60,
  contextLabel = 'Rest Between Sets',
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
  const lastSpokenSecRef = useRef(-1);

  useWakeLock(open && isRunning);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onVoiceChange = (e) => setVoiceOn(Boolean(e.detail?.enabled));
    window.addEventListener('voice-coach-pref-changed', onVoiceChange);
    return () => window.removeEventListener('voice-coach-pref-changed', onVoiceChange);
  }, []);

  useEffect(() => {
    if (!open || !triggerKey) return;
    const dur = Math.max(15, Number(initialSeconds) || 60);
    unlockAudio();
    warmUpVoiceCoach();
    setPreset(dur);
    setTotalDuration(dur);
    setTimeLeft(dur);
    remainingMsRef.current = dur * 1000;
    endAtRef.current = Date.now() + dur * 1000;
    setIsRunning(true);
    lastSpokenSecRef.current = -1;
    if (getSoundEnabled()) playRestChime();
    speakRestStartCue();
  }, [open, triggerKey, initialSeconds]);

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
    if (lastSpokenSecRef.current !== timeLeft) {
      lastSpokenSecRef.current = timeLeft;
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
  const ringSize = 52;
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
    lastSpokenSecRef.current = -1;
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
      {isCritical && (
        <div
          key={`hs-rest-flash-${flashTick}`}
          className="pointer-events-none fixed inset-0 z-[55] border-[4px] border-cyan-400 timer-flash-rest"
        />
      )}

      <div className="fixed left-1/2 -translate-x-1/2 bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] w-[calc(100%-1.5rem)] max-w-[424px] z-[60]">
        <div
          className={`rounded-2xl bg-[#080F1B]/96 backdrop-blur-2xl border p-3.5 shadow-[0_14px_40px_rgba(0,0,0,0.75)] transition-all ${
            isCritical
              ? 'border-cyan-400 shadow-[0_0_28px_rgba(6,182,212,0.45)]'
              : timeLeft === 0
                ? 'border-neon/75 shadow-[0_0_24px_rgba(57,255,20,0.3)]'
                : 'border-cyan-500/40 shadow-[0_0_22px_rgba(6,182,212,0.18)]'
          }`}
        >
          <div className="flex items-center justify-between gap-2.5">
            <div className="relative w-[52px] h-[52px] shrink-0 flex items-center justify-center">
              <svg width={ringSize} height={ringSize} className="-rotate-90">
                <defs>
                  <linearGradient id="hsRestRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#06B6D4" />
                    <stop offset="100%" stopColor="#39FF14" />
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
                  stroke="url(#hsRestRingGrad)"
                  strokeWidth={ringStroke}
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringDashOffset}
                  style={{
                    transition: 'stroke-dashoffset 0.25s linear',
                    filter: 'drop-shadow(0 0 6px #06B6D4)',
                  }}
                />
              </svg>
              <span
                className={`absolute text-xs font-mono font-black tabular-nums ${
                  timeLeft === 0 ? 'text-neon' : isCritical ? 'text-cyan-300' : 'text-zinc-50'
                }`}
              >
                {timeLeft}s
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                {timeLeft === 0 ? 'Rest Done — Next Set!' : 'Rest Timer'}
              </p>
              <p className="text-[11px] text-zinc-300 truncate mt-0.5">{contextLabel}</p>
              <p className="text-[10px] font-mono text-zinc-500 mt-0.5 tabular-nums">
                {formatSec(timeLeft)}
              </p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setVoiceCoachEnabled(!voiceOn)}
                aria-label={voiceOn ? 'Mute voice coach' : 'Unmute voice coach'}
                className={`w-7 h-7 rounded-lg border flex items-center justify-center ${
                  voiceOn
                    ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                    : 'bg-zinc-900 border-white/10 text-zinc-500 hover:text-white'
                }`}
              >
                {voiceOn ? <Mic size={12} /> : <MicOff size={12} />}
              </button>
              <button
                type="button"
                onClick={toggleSound}
                aria-label={soundOn ? 'Mute timer' : 'Unmute timer'}
                className="w-7 h-7 rounded-lg bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center"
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
                className="w-7 h-7 rounded-lg bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center"
              >
                <X size={13} />
              </button>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1">
              {[30, 45, 60, 90].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => applyPreset(sec)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold border transition-all ${
                    preset === sec
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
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
                className="px-2 py-1 rounded-lg bg-zinc-900 border border-cyan-500/30 text-cyan-300 text-[10px] font-mono font-bold flex items-center gap-0.5"
              >
                <Plus size={10} />
                <span>15s</span>
              </button>
              <button
                type="button"
                onClick={togglePause}
                className="px-2.5 py-1 rounded-lg bg-zinc-800 border border-white/15 text-zinc-100 text-[10px] font-bold flex items-center gap-1"
              >
                {isRunning ? <Pause size={10} /> : <Play size={10} />}
                <span>{isRunning ? 'Pause' : 'Resume'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  onClose?.();
                }}
                className="px-2.5 py-1 rounded-lg bg-neon text-zinc-950 text-[10px] font-black flex items-center gap-0.5"
              >
                <SkipForward size={10} />
                <span>Skip</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
