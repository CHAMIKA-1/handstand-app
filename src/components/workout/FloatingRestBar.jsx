import { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Minus,
  Pause,
  Play,
  Plus,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useWakeLock } from '../../features/workout/useWakeLock';
import {
  getSoundEnabled,
  setSoundEnabled,
  unlockAudio,
  playCountdownBeep,
  playGoChime,
  playRestChime,
} from '../../features/workout/audioCues';
import {
  getVoiceCoachEnabled,
  setVoiceCoachEnabled,
  warmUpVoiceCoach,
  speakCountdownNumber,
  speakRestStartCue,
  speakRestCompleteCue,
} from '../../lib/voiceCoach';
import { triggerCelebrateHaptic, triggerSetHaptic } from '../../lib/haptics';

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

/**
 * Sleek glassmorphic auto-start Floating Rest Pill sitting right above BottomTabBar (z-40)
 * so athletes can keep scrolling & reviewing upcoming sets while resting.
 * Features circular SVG progress, -15s / +15s / Skip, and synced Voice Coach countdown.
 */
export function FloatingRestBar({
  open,
  triggerKey,
  initialSeconds = 75,
  contextLabel = 'Rest Between Sets',
  primaryColor = '#39FF14',
  secondaryColor = '#06B6D4',
  onClose,
}) {
  const [totalDuration, setTotalDuration] = useState(initialSeconds);
  const [timeLeft, setTimeLeft] = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const [soundOn, setSoundOn] = useState(() => getSoundEnabled());
  const [voiceOn, setVoiceOn] = useState(() => getVoiceCoachEnabled());
  const [flashTick, setFlashTick] = useState(0);

  const endAtRef = useRef(0);
  const remainingMsRef = useRef(initialSeconds * 1000);
  const lastSpokenRef = useRef(-1);

  useWakeLock(open && isRunning);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onVoiceChange = (e) => setVoiceOn(Boolean(e.detail?.enabled));
    window.addEventListener('voice-coach-pref-changed', onVoiceChange);
    return () => window.removeEventListener('voice-coach-pref-changed', onVoiceChange);
  }, []);

  // Auto-start cleanly whenever a set is checked off
  useEffect(() => {
    if (!open || !triggerKey) return;
    const dur = Math.max(15, Number(initialSeconds) || 60);
    unlockAudio();
    warmUpVoiceCoach();
    setTotalDuration(dur);
    setTimeLeft(dur);
    remainingMsRef.current = dur * 1000;
    endAtRef.current = Date.now() + dur * 1000;
    setIsRunning(true);
    lastSpokenRef.current = -1;
    if (getSoundEnabled()) playRestChime();
    speakRestStartCue();
  }, [open, triggerKey, initialSeconds]);

  // Drift-free 50ms wall-clock countdown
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

  // Final 5-4-3-2-1 Voice Coach & 3-2-1 audio beeps
  useEffect(() => {
    if (!open || !isRunning || timeLeft > 5 || timeLeft < 1) return;
    if (lastSpokenRef.current !== timeLeft) {
      lastSpokenRef.current = timeLeft;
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
  const ringSize = 42;
  const stroke = 4;
  const r = (ringSize - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;

  const adjustTime = (deltaSec) => {
    unlockAudio();
    triggerSetHaptic();
    const baseMs = isRunning ? Math.max(0, endAtRef.current - Date.now()) : remainingMsRef.current;
    const nextMs = Math.max(5000, baseMs + deltaSec * 1000);
    const nextSec = Math.ceil(nextMs / 1000);
    remainingMsRef.current = nextMs;
    endAtRef.current = Date.now() + nextMs;
    setTimeLeft(nextSec);
    setTotalDuration((prev) => Math.max(prev, nextSec));
    setIsRunning(true);
    lastSpokenRef.current = -1;
  };

  const togglePause = () => {
    unlockAudio();
    triggerSetHaptic();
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
          key={`float-rest-flash-${flashTick}`}
          className="pointer-events-none fixed inset-0 z-30 border-[3px] border-cyan-400 timer-flash-rest"
        />
      )}

      <div
        className="fixed left-1/2 -translate-x-1/2 bottom-[calc(4.9rem+env(safe-area-inset-bottom,0px))] w-[calc(100%-1.25rem)] max-w-[428px] z-40 animate-tab-enter"
        role="status"
        aria-live="polite"
      >
        <div
          className={`rounded-2xl bg-[#080E1A]/94 backdrop-blur-xl border px-3 py-2.5 shadow-[0_12px_36px_rgba(0,0,0,0.78)] transition-all ${
            isCritical
              ? 'border-amber-400 shadow-[0_0_26px_rgba(245,158,11,0.42)]'
              : timeLeft === 0
                ? 'border-emerald-400/80 shadow-[0_0_22px_rgba(16,185,129,0.34)]'
                : 'border-white/15 shadow-[0_0_22px_rgba(6,182,212,0.18)]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {/* Circular SVG Progress Ring */}
            <button
              type="button"
              onClick={togglePause}
              aria-label={isRunning ? 'Pause rest timer' : 'Resume rest timer'}
              className="relative w-[42px] h-[42px] shrink-0 flex items-center justify-center btn-spring"
            >
              <svg width={ringSize} height={ringSize} className="-rotate-90">
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={r}
                  fill="none"
                  stroke="rgba(255,255,255,0.1)"
                  strokeWidth={stroke}
                />
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={r}
                  fill="none"
                  stroke={isCritical ? '#F59E0B' : timeLeft === 0 ? '#39FF14' : primaryColor}
                  strokeWidth={stroke}
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={offset}
                  className="svg-ring-smooth"
                  style={{ filter: `drop-shadow(0 0 5px ${isCritical ? '#F59E0B' : primaryColor})` }}
                />
              </svg>
              <span
                className={`absolute text-[10px] font-mono font-black tabular-nums ${
                  timeLeft === 0 ? 'text-[#39FF14]' : isCritical ? 'text-amber-300' : 'text-zinc-50'
                }`}
              >
                {timeLeft === 0 ? 'GO!' : formatClock(timeLeft)}
              </span>
            </button>

            {/* Context Info */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span
                  className="text-[10px] font-mono font-black uppercase tracking-wider"
                  style={{ color: timeLeft === 0 ? '#39FF14' : secondaryColor }}
                >
                  {timeLeft === 0 ? 'Rest Done — Go!' : isRunning ? 'Resting' : 'Paused'}
                </span>
                <button
                  type="button"
                  onClick={() => setVoiceCoachEnabled(!voiceOn)}
                  aria-label={voiceOn ? 'Mute voice coach' : 'Enable voice coach'}
                  className={`w-5 h-5 rounded-md flex items-center justify-center ${
                    voiceOn ? 'text-emerald-300' : 'text-zinc-500'
                  }`}
                >
                  {voiceOn ? <Mic size={11} /> : <MicOff size={11} />}
                </button>
                <button
                  type="button"
                  onClick={toggleSound}
                  aria-label={soundOn ? 'Mute timer sound' : 'Unmute timer sound'}
                  className={`w-5 h-5 rounded-md flex items-center justify-center ${
                    soundOn ? 'text-cyan-300' : 'text-zinc-500'
                  }`}
                >
                  {soundOn ? <Volume2 size={11} /> : <VolumeX size={11} />}
                </button>
              </div>
              <p className="text-[11px] text-zinc-300 truncate leading-tight mt-0.5">
                {contextLabel}
              </p>
            </div>

            {/* Compact Tactile -15s / +15s / Play-Pause / Skip Controls */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => adjustTime(-15)}
                aria-label="Subtract 15 seconds"
                className="min-h-[30px] px-1.5 rounded-lg bg-zinc-900 border border-white/12 text-zinc-300 hover:text-white text-[10px] font-mono font-bold flex items-center gap-0.5 btn-spring"
              >
                <Minus size={10} />
                <span>15</span>
              </button>

              <button
                type="button"
                onClick={() => adjustTime(15)}
                aria-label="Add 15 seconds"
                className="min-h-[30px] px-1.5 rounded-lg bg-zinc-900 border border-cyan-500/35 text-cyan-300 hover:text-cyan-100 text-[10px] font-mono font-bold flex items-center gap-0.5 btn-spring"
              >
                <Plus size={10} />
                <span>15</span>
              </button>

              <button
                type="button"
                onClick={togglePause}
                aria-label={isRunning ? 'Pause rest' : 'Resume rest'}
                className="w-[30px] h-[30px] rounded-lg bg-zinc-800 border border-white/15 text-zinc-100 flex items-center justify-center btn-spring"
              >
                {isRunning ? <Pause size={11} /> : <Play size={11} fill="currentColor" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  onClose?.();
                }}
                aria-label="Skip rest"
                className="min-h-[30px] px-2 rounded-lg text-zinc-950 text-[10px] font-black flex items-center gap-0.5 btn-spring"
                style={{
                  background: `linear-gradient(90deg, ${primaryColor}, ${secondaryColor})`,
                }}
              >
                <SkipForward size={10} />
                <span>Skip</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  onClose?.();
                }}
                aria-label="Dismiss rest bar"
                className="w-6 h-6 rounded-lg text-zinc-500 hover:text-zinc-200 flex items-center justify-center"
              >
                <X size={12} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default FloatingRestBar;
