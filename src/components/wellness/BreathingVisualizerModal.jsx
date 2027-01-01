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
import { useWakeLock } from '../../hooks/useWakeLock';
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
      { key: 'inhale', labelKey: 'v4.inhale', spoken: 'Inhale', seconds: 4, scale: 1.16, color: '#0D5BFF' },
      { key: 'hold1', labelKey: 'v4.hold', spoken: 'Hold', seconds: 4, scale: 1.16, color: '#2563EB' },
      { key: 'exhale', labelKey: 'v4.exhale', spoken: 'Exhale', seconds: 4, scale: 0.74, color: '#0284C7' },
      { key: 'hold2', labelKey: 'v4.hold', spoken: 'Hold', seconds: 4, scale: 0.74, color: '#38BDF8' },
    ],
  },
  relax: {
    id: 'relax',
    labelKey: 'v4.relaxMode',
    desc: 'Inhale 4s • Hold 7s • Exhale 8s (Heart-rate recovery)',
    phases: [
      { key: 'inhale', labelKey: 'v4.inhale', spoken: 'Inhale slowly', seconds: 4, scale: 1.16, color: '#0D5BFF' },
      { key: 'hold', labelKey: 'v4.hold', spoken: 'Hold gently', seconds: 7, scale: 1.16, color: '#2563EB' },
      { key: 'exhale', labelKey: 'v4.exhale', spoken: 'Exhale completely', seconds: 8, scale: 0.72, color: '#0284C7' },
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

  const orbScale = running ? activePhase.scale : 0.9;
  const orbTransitionSec = running
    ? activePhase.key.startsWith('hold')
      ? 0.4
      : Math.max(1, activePhase.seconds * 0.92)
    : 0.5;

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('v4.breatheTitle')}
    >
      <div className="w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-xl text-[var(--app-text,#111827)]">
        {/* Clean Mobile Drag Handle */}
        <div className="flex justify-center pt-2.5 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-[#CBD5E1]" />
        </div>

        {/* Pinned Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-5 py-3.5 border-b border-[var(--app-border,#E8EDF5)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#EEF4FF] text-[#0D5BFF] flex items-center justify-center shrink-0">
              <Wind size={19} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold tracking-tight text-[var(--app-text,#111827)] leading-tight truncate">
                {t('v4.breatheTitle')}
              </h2>
              <p className="text-xs text-[var(--app-text-secondary,#6B7280)] truncate">
                {t('v4.breatheSub')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setChimeOn((c) => !c)}
              aria-label={chimeOn ? 'Mute breathing chime' : 'Enable breathing chime'}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                chimeOn
                  ? 'bg-[#EEF4FF] text-[#0D5BFF]'
                  : 'bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-muted,#9CA3AF)]'
              }`}
            >
              {chimeOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>
            <button
              type="button"
              onClick={() => setVoiceOn((v) => !v)}
              aria-label={voiceOn ? 'Mute voice cues' : 'Enable voice cues'}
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
              aria-label="Close breathing visualizer"
              className="w-8 h-8 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)] flex items-center justify-center"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Scrollable Middle */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Clean Mode Switcher */}
          <div className="p-1 rounded-full bg-[var(--app-subtle,#F1F4F9)] grid grid-cols-2 gap-1">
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
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                    active
                      ? 'bg-[var(--app-surface,#FFFFFF)] text-[#0D5BFF] shadow-sm'
                      : 'text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)]'
                  }`}
                >
                  {t(m.labelKey)}
                </button>
              );
            })}
          </div>

          <p className="text-xs font-medium text-[var(--app-text-secondary,#6B7280)] text-center">
            {activeMode.desc}
          </p>

          {/* Serene Royal Blue / Ice-Blue Concentric Pulsing Breathing Circle */}
          <div className="relative h-[228px] flex items-center justify-center">
            {/* Outer Ice-Blue soft aura */}
            <div
              style={{
                transform: `scale(${orbScale})`,
                transition: `transform ${orbTransitionSec}s ease-in-out`,
              }}
              className="absolute w-48 h-48 rounded-full bg-[#EFF6FF] dark:bg-[#0D5BFF]/15 border border-[#BFDBFE] dark:border-[#0D5BFF]/30"
            />

            {/* Middle crisp Royal Blue animated ring */}
            <div
              style={{
                transform: `scale(${orbScale * 0.9})`,
                transition: `transform ${orbTransitionSec}s ease-in-out`,
              }}
              className="absolute w-40 h-40 rounded-full border-2 border-[#0D5BFF]/35 bg-[#DBEAFE]/45 dark:bg-[#0D5BFF]/20"
            />

            {/* Inner crisp white studio core orb */}
            <div
              style={{
                transform: `scale(${orbScale * 0.84})`,
                transition: `transform ${orbTransitionSec}s ease-in-out`,
              }}
              className="relative z-10 w-32 h-32 rounded-full bg-[var(--app-surface,#FFFFFF)] border-[3px] border-[#0D5BFF] flex flex-col items-center justify-center text-center shadow-[0_8px_24px_rgba(13,91,255,0.14)]"
            >
              {completed ? (
                <>
                  <CheckCircle2 size={28} className="text-emerald-500 mb-1" />
                  <span className="text-xs font-extrabold text-emerald-600 uppercase">Done</span>
                </>
              ) : (
                <>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#0D5BFF]">
                    {t(activePhase.labelKey)}
                  </span>
                  <span className="text-4xl font-extrabold text-[var(--app-text,#111827)] tabular-nums leading-none mt-1">
                    {phaseLeft}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Session Length Selector + Remaining Clock */}
          <div className="rounded-2xl bg-[var(--app-subtle,#F1F4F9)] p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {DURATION_OPTIONS.map((opt) => (
                <button
                  key={opt.minutes}
                  type="button"
                  onClick={() => {
                    setDurationMin(opt.minutes);
                    resetSession(modeId, opt.minutes);
                  }}
                  className={`min-h-[34px] px-3 rounded-full text-xs font-bold transition-colors ${
                    durationMin === opt.minutes
                      ? 'bg-[#0D5BFF] text-white'
                      : 'bg-[var(--app-surface,#FFFFFF)] text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="text-right tabular-nums">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--app-text-muted,#9CA3AF)]">
                Remaining
              </p>
              <p className="text-sm font-extrabold text-[var(--app-text,#111827)]">
                {formatClock(sessionLeft)}
              </p>
            </div>
          </div>
        </div>

        {/* Pinned Footer */}
        <div className="shrink-0 border-t border-[var(--app-border,#E8EDF5)] p-4 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => resetSession(modeId, durationMin)}
            aria-label="Reset breathing session"
            className="w-12 h-12 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)] flex items-center justify-center shrink-0 transition-colors"
          >
            <RotateCcw size={16} />
          </button>

          <button
            type="button"
            onClick={handleToggleRun}
            className="flex-1 h-12 rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform"
          >
            {running ? (
              <>
                <Pause size={16} />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play size={16} fill="currentColor" />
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
