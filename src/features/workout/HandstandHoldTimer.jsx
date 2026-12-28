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
  speakStartCue,
  speakHalfwayCue,
  speakCountdownNumber,
  speakRestStartCue,
  speakRestCompleteCue,
} from '../../lib/voiceCoach';
import { triggerCelebrateHaptic } from '../../lib/haptics';

function formatSec(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Inline glowing SVG ring Hold Timer for timed Handstand exercises.
 */
export function HandstandHoldTimer({ durationSeconds = 30, label = 'Hold Timer', onComplete }) {
  const safeDur = Math.max(5, Number(durationSeconds) || 30);
  const [timeLeft, setTimeLeft] = useState(safeDur);
  const [isRunning, setIsRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [voiceOn, setVoiceOn] = useState(() => getVoiceCoachEnabled());
  const lastBeepRef = useRef(-1);
  const halfwaySpokenRef = useRef(false);

  useWakeLock(isRunning);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onVoiceChange = (e) => setVoiceOn(Boolean(e.detail?.enabled));
    window.addEventListener('voice-coach-pref-changed', onVoiceChange);
    return () => window.removeEventListener('voice-coach-pref-changed', onVoiceChange);
  }, []);

  useEffect(() => {
    setTimeLeft(safeDur);
    setIsRunning(false);
    setFinished(false);
    lastBeepRef.current = -1;
    halfwaySpokenRef.current = false;
  }, [safeDur]);

  useEffect(() => {
    if (!isRunning) return undefined;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setIsRunning(false);
          setFinished(true);
          if (getSoundEnabled()) playCompletionTone();
          speakRestStartCue();
          triggerCelebrateHaptic();
          onComplete?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning, onComplete]);

  useEffect(() => {
    if (!isRunning) return;
    if (safeDur >= 20 && !halfwaySpokenRef.current && timeLeft === Math.floor(safeDur / 2)) {
      halfwaySpokenRef.current = true;
      speakHalfwayCue();
    }
    if (timeLeft >= 1 && timeLeft <= 5 && lastBeepRef.current !== timeLeft) {
      lastBeepRef.current = timeLeft;
      if (timeLeft <= 3 && getSoundEnabled()) {
        playCountdownBeep(timeLeft);
      }
      speakCountdownNumber(timeLeft);
    }
  }, [isRunning, timeLeft, safeDur]);

  const pct = safeDur > 0 ? Math.max(0, Math.min(100, (timeLeft / safeDur) * 100)) : 0;
  const size = 50;
  const stroke = 4.5;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  const isWarning = isRunning && timeLeft <= 3 && timeLeft > 0;

  const toggleRun = () => {
    unlockAudio();
    if (timeLeft === 0) {
      setTimeLeft(safeDur);
      setFinished(false);
      halfwaySpokenRef.current = false;
      lastBeepRef.current = -1;
      setIsRunning(true);
      if (getSoundEnabled()) playGoChime();
      speakStartCue(true);
      return;
    }
    if (!isRunning && timeLeft === safeDur) {
      if (getSoundEnabled()) playGoChime();
      speakStartCue(true);
    }
    setIsRunning((p) => !p);
  };

  const reset = () => {
    setIsRunning(false);
    setFinished(false);
    setTimeLeft(safeDur);
    lastBeepRef.current = -1;
    halfwaySpokenRef.current = false;
  };

  const toggleVoice = () => {
    setVoiceCoachEnabled(!voiceOn);
  };

  return (
    <div
      className={`rounded-xl p-2.5 bg-[#070C15] border flex items-center justify-between gap-2.5 transition-all ${
        isWarning
          ? 'border-neon shadow-[0_0_20px_rgba(57,255,20,0.4)]'
          : isRunning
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
              stroke={finished ? '#22C55E' : isWarning ? '#39FF14' : '#06B6D4'}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={offset}
              style={{
                transition: 'stroke-dashoffset 0.35s linear',
                filter: `drop-shadow(0 0 6px ${isWarning ? '#39FF14' : '#06B6D4'})`,
              }}
            />
          </svg>
          <span
            className={`absolute text-[11px] font-mono font-black ${
              isWarning ? 'text-neon' : finished ? 'text-emerald-400' : 'text-zinc-100'
            }`}
          >
            {timeLeft}s
          </span>
        </div>

        <div className="min-w-0">
          <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1">
            <Timer size={10} />
            <span>{label}</span>
          </p>
          <p className="text-xs font-mono font-bold text-zinc-200 mt-0.5">
            {finished ? 'Hold Complete ✓' : isRunning ? 'Hold steady...' : `${safeDur}s target`}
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
            isRunning
              ? 'bg-zinc-800 border border-amber-400/50 text-amber-300'
              : 'bg-gradient-to-r from-[#22C55E] to-[#06B6D4] text-zinc-950'
          }`}
        >
          {isRunning ? <Pause size={12} /> : <Play size={12} fill="currentColor" />}
          <span>{isRunning ? 'Pause' : finished ? 'Again' : 'Start'}</span>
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
 * Floating Handstand Rest Timer with glowing SVG circular ring, audio beep, and Wake Lock.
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
  const lastBeepRef = useRef(-1);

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
    setPreset(dur);
    setTotalDuration(dur);
    setTimeLeft(dur);
    setIsRunning(true);
    lastBeepRef.current = -1;
    if (getSoundEnabled()) playRestChime();
    speakRestStartCue();
  }, [open, triggerKey, initialSeconds]);

  useEffect(() => {
    if (!open || !isRunning) return undefined;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setIsRunning(false);
          if (getSoundEnabled()) playGoChime();
          speakRestCompleteCue();
          triggerCelebrateHaptic();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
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
  const ringSize = 52;
  const ringStroke = 5;
  const ringR = (ringSize - ringStroke) / 2;
  const ringCirc = 2 * Math.PI * ringR;
  const ringDashOffset = ringCirc - (pct / 100) * ringCirc;

  const applyPreset = (sec) => {
    unlockAudio();
    setPreset(sec);
    setTotalDuration(sec);
    setTimeLeft(sec);
    setIsRunning(true);
    lastBeepRef.current = -1;
  };

  const add15 = () => {
    unlockAudio();
    setTimeLeft((p) => p + 15);
    setTotalDuration((t) => t + 15);
    setIsRunning(true);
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
                    transition: 'stroke-dashoffset 0.35s linear',
                    filter: 'drop-shadow(0 0 6px #06B6D4)',
                  }}
                />
              </svg>
              <span
                className={`absolute text-xs font-mono font-black ${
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
              <p className="text-[10px] font-mono text-zinc-500 mt-0.5">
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
                onClick={() => setIsRunning((p) => !p)}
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
