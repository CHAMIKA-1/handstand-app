import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import { useWakeLock } from '../../features/workout/useWakeLock';
import {
  getSoundEnabled,
  playCompletionTone,
  playGoChime,
  playRestChime,
  unlockAudio,
} from '../../features/workout/audioCues';
import { getVoiceCoachEnabled, speakVoiceCue } from '../../lib/voiceCoach';
import { triggerCelebrateHaptic, triggerSetHaptic } from '../../lib/haptics';
import { useLanguage } from '../../features/i18n/LanguageContext';

const BREATHING_MODES = {
  box: {
    id: 'box',
    labelKey: 'v4.boxMode',
    desc: 'Inhale 4s • Hold 4s • Exhale 4s • Hold 4s',
    phases: [
      { key: 'inhale', labelKey: 'v4.inhale', spoken: 'Inhale', seconds: 4, scale: 1.15, color: '#06B6D4' },
      { key: 'hold1', labelKey: 'v4.hold', spoken: 'Hold', seconds: 4, scale: 1.15, color: '#39FF14' },
      { key: 'exhale', labelKey: 'v4.exhale', spoken: 'Exhale', seconds: 4, scale: 0.72, color: '#8B5CF6' },
      { key: 'hold2', labelKey: 'v4.hold', spoken: 'Hold', seconds: 4, scale: 0.72, color: '#38BDF8' },
    ],
  },
  relax: {
    id: 'relax',
    labelKey: 'v4.relaxMode',
    desc: 'Inhale 4s • Hold 7s • Exhale 8s (Heart-rate recovery)',
    phases: [
      { key: 'inhale', labelKey: 'v4.inhale', spoken: 'Inhale slowly', seconds: 4, scale: 1.16, color: '#10B981' },
      { key: 'hold', labelKey: 'v4.hold', spoken: 'Hold gently', seconds: 7, scale: 1.16, color: '#06B6D4' },
      { key: 'exhale', labelKey: 'v4.exhale', spoken: 'Exhale completely', seconds: 8, scale: 0.7, color: '#A855F7' },
    ],
  },
};

const DURATION_OPTIONS = [
  { minutes: 1, label: '1 min' },
  { minutes: 3, label: '3 min' },
  { minutes: 5, label: '5 min' },
];

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function BreathingVisualizerModal({ open, onClose, initialMode = 'box' }) {
  const { t } = useLanguage();

  const [modeId, setModeId] = useState(initialMode === 'relax' ? 'relax' : 'box');
  const [durationMin, setDurationMin] = useState(3);
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [sessionLeft, setSessionLeft] = useState(180);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [phaseLeft, setPhaseLeft] = useState(4);
  const [chimeOn, setChimeOn] = useState(() => getSoundEnabled());
  const [voiceOn, setVoiceOn] = useState(() => getVoiceCoachEnabled());

  const phaseRef = useRef({ idx: 0, left: 4 });

  useWakeLock(open && running);

  const activeMode = BREATHING_MODES[modeId] || BREATHING_MODES.box;
  const activePhase = activeMode.phases[phaseIdx] || activeMode.phases[0];

  const resetSession = (nextModeId = modeId, nextMin = durationMin) => {
    const mode = BREATHING_MODES[nextModeId] || BREATHING_MODES.box;
    const firstSec = mode.phases[0].seconds;
    setRunning(false);
    setCompleted(false);
    setSessionLeft(nextMin * 60);
    setPhaseIdx(0);
    setPhaseLeft(firstSec);
    phaseRef.current = { idx: 0, left: firstSec };
  };

  useEffect(() => {
    if (!open) return undefined;
    const m = initialMode === 'relax' ? 'relax' : 'box';
    setModeId(m);
    resetSession(m, durationMin);

    const prevOverflow = typeof document !== 'undefined' ? document.body.style.overflow : '';
    if (typeof document !== 'undefined') document.body.style.overflow = 'hidden';
    return () => {
      if (typeof document !== 'undefined') document.body.style.overflow = prevOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialMode]);

  useEffect(() => {
    if (!open || !running) return undefined;

    const id = window.setInterval(() => {
      setSessionLeft((prevTotal) => {
        if (prevTotal <= 1) {
          window.clearInterval(id);
          setRunning(false);
          setCompleted(true);
          if (chimeOn) playCompletionTone();
          triggerCelebrateHaptic();
          if (voiceOn) speakVoiceCue('Breathing session complete. Great recovery.', { rate: 0.94 });
          return 0;
        }
        return prevTotal - 1;
      });

      const cur = phaseRef.current;
      if (cur.left <= 1) {
        const nextIdx = (cur.idx + 1) % activeMode.phases.length;
        const nextPhase = activeMode.phases[nextIdx];
        phaseRef.current = { idx: nextIdx, left: nextPhase.seconds };
        setPhaseIdx(nextIdx);
        setPhaseLeft(nextPhase.seconds);

        if (chimeOn) {
          if (nextPhase.key === 'inhale') playGoChime();
          else playRestChime();
        }
        if (voiceOn) {
          speakVoiceCue(nextPhase.spoken, { rate: 0.92, pitch: 0.96 });
        }
      } else {
        phaseRef.current = { idx: cur.idx, left: cur.left - 1 };
        setPhaseLeft(cur.left - 1);
      }
    }, 1000);

    return () => window.clearInterval(id);
  }, [open, running, activeMode, chimeOn, voiceOn]);

  if (!open) return null;

  const handleToggleRun = () => {
    unlockAudio();
    triggerSetHaptic();
    if (completed || sessionLeft <= 0) {
      resetSession(modeId, durationMin);
      setRunning(true);
      if (chimeOn) playGoChime();
      if (voiceOn) speakVoiceCue(activeMode.phases[0].spoken, { rate: 0.92 });
      return;
    }
    if (!running && sessionLeft === durationMin * 60) {
      if (chimeOn) playGoChime();
      if (voiceOn) speakVoiceCue(activePhase.spoken, { rate: 0.92 });
    }
    setRunning((r) => !r);
  };

  const orbScale = running ? activePhase.scale : 0.88;
  const orbTransitionSec = running
    ? activePhase.key.startsWith('hold')
      ? 0.4
      : Math.max(1, activePhase.seconds * 0.92)
    : 0.5;

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/88 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('v4.breatheTitle')}
    >
      <div className="w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden rounded-2xl bg-[#080E1A] border border-cyan-400/35 shadow-[0_24px_64px_rgba(0,0,0,0.9)] celebration-modal-in">
        {/* Pinned Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-3.5 border-b border-white/10 bg-slate-950/95">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-violet-500 text-zinc-950 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(6,182,212,0.4)]">
              <Wind size={18} strokeWidth={2.3} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black text-zinc-50 leading-tight truncate">
                {t('v4.breatheTitle')}
              </h2>
              <p className="text-[10px] font-mono text-cyan-300 truncate">
                {t('v4.breatheSub')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setChimeOn((c) => !c)}
              aria-label={chimeOn ? 'Mute breathing chime' : 'Enable breathing chime'}
              className={`w-8 h-8 rounded-xl border flex items-center justify-center ${
                chimeOn
                  ? 'bg-cyan-500/15 border-cyan-400/45 text-cyan-300'
                  : 'bg-zinc-900 border-white/10 text-zinc-500'
              }`}
            >
              {chimeOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
            </button>
            <button
              type="button"
              onClick={() => setVoiceOn((v) => !v)}
              aria-label={voiceOn ? 'Mute voice cues' : 'Enable voice cues'}
              className={`w-8 h-8 rounded-xl border flex items-center justify-center ${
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
              aria-label="Close breathing visualizer"
              className="w-8 h-8 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Scrollable Middle */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {/* Mode Selector */}
          <div className="grid grid-cols-2 gap-1.5">
            {Object.values(BREATHING_MODES).map((m) => {
              const active = modeId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setModeId(m.id);
                    resetSession(m.id, durationMin);
                  }}
                  className={`min-h-[40px] px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-all ${
                    active
                      ? 'bg-cyan-500/18 border-cyan-400/60 text-cyan-100 shadow-[0_0_14px_rgba(6,182,212,0.22)]'
                      : 'bg-[#070C15] border-white/10 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {t(m.labelKey)}
                </button>
              );
            })}
          </div>

          <p className="text-[11px] font-mono text-zinc-400 text-center">
            {activeMode.desc}
          </p>

          {/* Expanding / Contracting Concentric Neon Breathing Rings */}
          <div className="relative h-[220px] flex items-center justify-center">
            {/* Outer soft halo */}
            <div
              style={{
                transform: `scale(${orbScale})`,
                transition: `transform ${orbTransitionSec}s ease-in-out, border-color 0.4s ease`,
                borderColor: `${activePhase.color}55`,
                boxShadow: `0 0 46px ${activePhase.color}40`,
              }}
              className="absolute w-44 h-44 rounded-full border-2 bg-gradient-to-br from-cyan-500/12 via-violet-500/12 to-emerald-500/12"
            />

            {/* Middle concentric ring */}
            <div
              style={{
                transform: `scale(${orbScale * 0.92})`,
                transition: `transform ${orbTransitionSec}s ease-in-out, border-color 0.4s ease`,
                borderColor: `${activePhase.color}99`,
              }}
              className="absolute w-36 h-36 rounded-full border-2 border-dashed"
            />

            {/* Inner glowing core orb */}
            <div
              style={{
                transform: `scale(${orbScale * 0.86})`,
                transition: `transform ${orbTransitionSec}s ease-in-out, background-color 0.4s ease`,
                background: `radial-gradient(circle, ${activePhase.color}38 0%, rgba(8,14,26,0.94) 78%)`,
                borderColor: activePhase.color,
              }}
              className="relative z-10 w-32 h-32 rounded-full border-2 flex flex-col items-center justify-center text-center shadow-2xl"
            >
              {completed ? (
                <>
                  <CheckCircle2 size={28} className="text-emerald-400 mb-1" />
                  <span className="text-xs font-black text-emerald-300 uppercase">Done</span>
                </>
              ) : (
                <>
                  <span
                    className="text-xs font-mono font-black uppercase tracking-widest"
                    style={{ color: activePhase.color }}
                  >
                    {t(activePhase.labelKey)}
                  </span>
                  <span className="text-4xl font-mono font-black text-zinc-50 tabular-nums leading-none mt-1">
                    {phaseLeft}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Session Length Selector + Remaining Clock */}
          <div className="rounded-2xl bg-[#070C15] border border-white/10 p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {DURATION_OPTIONS.map((opt) => (
                <button
                  key={opt.minutes}
                  type="button"
                  onClick={() => {
                    setDurationMin(opt.minutes);
                    resetSession(modeId, opt.minutes);
                  }}
                  className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-mono font-bold transition-all ${
                    durationMin === opt.minutes
                      ? 'bg-emerald-500/20 border-emerald-400/55 text-emerald-200'
                      : 'bg-zinc-900 border-white/10 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="text-right font-mono tabular-nums">
              <p className="text-[9px] uppercase text-zinc-500">Remaining</p>
              <p className="text-sm font-black text-zinc-100">{formatClock(sessionLeft)}</p>
            </div>
          </div>
        </div>

        {/* Pinned Footer */}
        <div className="shrink-0 border-t border-white/10 p-3.5 bg-slate-950/95 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => resetSession(modeId, durationMin)}
            aria-label="Reset breathing session"
            className="w-11 min-h-[44px] rounded-xl bg-zinc-900 border border-white/12 text-zinc-300 hover:text-white flex items-center justify-center shrink-0"
          >
            <RotateCcw size={15} />
          </button>

          <button
            type="button"
            onClick={handleToggleRun}
            className="flex-1 min-h-[44px] rounded-xl bg-gradient-to-r from-[#06B6D4] via-[#22C55E] to-[#39FF14] text-zinc-950 font-black text-sm flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:brightness-105 active:scale-[0.98] transition-all"
          >
            {running ? (
              <>
                <Pause size={15} />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play size={15} fill="currentColor" />
                <span>{completed ? 'Start Again' : 'Begin Breathing'}</span>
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


export default BreathingVisualizerModal;
