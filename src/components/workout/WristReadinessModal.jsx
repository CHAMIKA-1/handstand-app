import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Hand,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  TriangleAlert,
  X,
} from 'lucide-react';
import { toLocalDateString } from '../../features/progression/progression';
import { useWakeLock } from '../../features/workout/useWakeLock';
import {
  getSoundEnabled,
  playCompletionTone,
  playCountdownBeep,
  playGoChime,
  unlockAudio,
} from '../../features/workout/audioCues';
import {
  speakCountdownNumber,
  speakHalfwayCue,
  speakStartCue,
} from '../../lib/voiceCoach';
import { triggerCelebrateHaptic, triggerSetHaptic } from '../../lib/haptics';
import { useLanguage } from '../../features/i18n/LanguageContext';

function readinessKey(userId, dateStr = toLocalDateString()) {
  return `handstand_wrist_readiness_v1_${String(userId || 'anon')}_${dateStr}`;
}

export function getTodayWristReadiness(userId) {
  if (!userId || typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const val = window.localStorage.getItem(readinessKey(userId));
    return val === 'Fresh' || val === 'Tight' || val === 'Sore' ? val : null;
  } catch {
    return null;
  }
}

export function saveTodayWristReadiness(userId, status) {
  if (!userId || typeof window === 'undefined' || !window.localStorage) return status;
  try {
    window.localStorage.setItem(readinessKey(userId), status);
  } catch {
    // Ignore storage quota errors
  }
  return status;
}

const BADGE_STYLES = {
  Fresh: 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300',
  Tight: 'bg-amber-500/15 border-amber-400/50 text-amber-300',
  Sore: 'bg-rose-500/18 border-rose-400/55 text-rose-300',
};

export function WristReadinessBadge({ status, onClick }) {
  const { t } = useLanguage();
  const statusText =
    status === 'Fresh'
      ? t('wrist.fresh')
      : status === 'Tight'
        ? t('wrist.tight')
        : status === 'Sore'
          ? t('wrist.sore')
          : null;
  const style = BADGE_STYLES[status] || 'bg-zinc-900 border-white/15 text-zinc-300';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-mono font-bold transition-all hover:brightness-110 active:scale-95 ${style}`}
      title="Tap to update today's wrist readiness check"
    >
      <Hand size={11} strokeWidth={2} />
      <span>{statusText ? `${t('wrist.badgeLabel')}: ${statusText}` : t('wrist.checkLabel')}</span>
    </button>
  );
}

export function WristReadinessModal({
  open,
  userId,
  initialStatus = null,
  onSelectStatus,
  onClose,
  onBackToWorkouts,
}) {
  const { t } = useLanguage();
  const [selected, setSelected] = useState(initialStatus);
  const [warmupLeft, setWarmupLeft] = useState(60);
  const [warmupRunning, setWarmupRunning] = useState(false);
  const [warmupDone, setWarmupDone] = useState(false);
  const lastCueRef = useRef(-1);
  const halfwayRef = useRef(false);

  useWakeLock(open && warmupRunning);

  useEffect(() => {
    if (open) {
      setSelected(null);
      setWarmupLeft(60);
      setWarmupRunning(false);
      setWarmupDone(false);
      lastCueRef.current = -1;
      halfwayRef.current = false;
    }
  }, [open]);

  useEffect(() => {
    if (!open || !warmupRunning) return undefined;
    const id = window.setInterval(() => {
      setWarmupLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setWarmupRunning(false);
          setWarmupDone(true);
          if (getSoundEnabled()) playCompletionTone();
          triggerCelebrateHaptic();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, warmupRunning]);

  useEffect(() => {
    if (!open || !warmupRunning) return;
    if (!halfwayRef.current && warmupLeft === 30) {
      halfwayRef.current = true;
      speakHalfwayCue();
    }
    if (warmupLeft >= 1 && warmupLeft <= 5 && lastCueRef.current !== warmupLeft) {
      lastCueRef.current = warmupLeft;
      if (warmupLeft <= 3 && getSoundEnabled()) playCountdownBeep(warmupLeft);
      speakCountdownNumber(warmupLeft);
    }
  }, [open, warmupRunning, warmupLeft]);

  if (!open) return null;

  const choose = (status) => {
    triggerSetHaptic();
    saveTodayWristReadiness(userId, status);
    onSelectStatus?.(status);
    if (status === 'Fresh') {
      onClose?.();
      return;
    }
    setSelected(status);
    setWarmupLeft(60);
    setWarmupRunning(false);
    setWarmupDone(false);
    lastCueRef.current = -1;
    halfwayRef.current = false;
  };

  const toggleWarmup = () => {
    unlockAudio();
    if (warmupLeft === 0) {
      setWarmupLeft(60);
      setWarmupDone(false);
      halfwayRef.current = false;
      lastCueRef.current = -1;
      setWarmupRunning(true);
      if (getSoundEnabled()) playGoChime();
      speakStartCue(false);
      return;
    }
    if (!warmupRunning && warmupLeft === 60) {
      if (getSoundEnabled()) playGoChime();
      speakStartCue(false);
    }
    setWarmupRunning((r) => !r);
  };

  return (
    <div
      className="fixed inset-0 z-[85] bg-black/82 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pre-Workout Wrist Readiness Check"
    >
      <div className="relative w-full max-w-sm pro-card rounded-3xl p-5 border border-cyan-500/35 space-y-4 celebration-modal-in">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close wrist readiness check"
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center"
        >
          <X size={15} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 pr-6">
          <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 flex items-center justify-center shrink-0">
            <Hand size={22} strokeWidth={2} />
          </div>
          <div>
            <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400">
              {t('wrist.eyebrow')}
            </p>
            <h3 className="text-base font-black text-zinc-50 leading-tight mt-0.5">
              {t('wrist.question')}
            </h3>
          </div>
        </div>

        {/* 3 Readiness Cards */}
        {!selected ? (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => choose('Fresh')}
              className="w-full p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/45 hover:bg-emerald-500/20 text-left flex items-center gap-3 transition-all active:scale-[0.98]"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 flex items-center justify-center shrink-0">
                <ShieldCheck size={20} strokeWidth={2} />
              </div>
              <div>
                <p className="text-sm font-extrabold text-emerald-200">{t('wrist.fresh')}</p>
                <p className="text-[11px] text-zinc-300">
                  {t('wrist.freshDesc')}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => choose('Tight')}
              className="w-full p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/45 hover:bg-amber-500/20 text-left flex items-center gap-3 transition-all active:scale-[0.98]"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/45 text-amber-300 flex items-center justify-center shrink-0">
                <Hand size={20} strokeWidth={2} />
              </div>
              <div>
                <p className="text-sm font-extrabold text-amber-200">{t('wrist.tight')}</p>
                <p className="text-[11px] text-zinc-300">
                  {t('wrist.tightDesc')}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => choose('Sore')}
              className="w-full p-3.5 rounded-2xl bg-rose-500/10 border border-rose-400/45 hover:bg-rose-500/20 text-left flex items-center gap-3 transition-all active:scale-[0.98]"
            >
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-400/45 text-rose-300 flex items-center justify-center shrink-0">
                <TriangleAlert size={20} strokeWidth={2} />
              </div>
              <div>
                <p className="text-sm font-extrabold text-rose-200">{t('wrist.sore')}</p>
                <p className="text-[11px] text-zinc-300">
                  {t('wrist.soreDesc')}
                </p>
              </div>
            </button>
          </div>
        ) : (
          /* Guided Follow-Up for Tight or Sore */
          <div className="space-y-3.5">
            {selected === 'Tight' ? (
              <div className="rounded-2xl bg-amber-950/35 border border-amber-400/40 p-3.5 text-xs text-amber-100 leading-relaxed space-y-1">
                <p className="font-extrabold text-amber-200">{t('wrist.tightTitle')}</p>
                <p className="text-zinc-300">{t('wrist.tightTip')}</p>
              </div>
            ) : (
              <div className="rounded-2xl bg-rose-950/35 border border-rose-400/45 p-3.5 text-xs text-rose-100 leading-relaxed space-y-1">
                <p className="font-extrabold text-rose-200">{t('wrist.soreTitle')}</p>
                <p className="text-zinc-300">{t('wrist.soreTip')}</p>
              </div>
            )}

            {/* 60-Second Guided Wrist Warm-Up / Mobility Timer */}
            <div className="rounded-2xl bg-[#070C15] border border-white/10 p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                  {selected === 'Tight' ? t('wrist.timerWarmup') : t('wrist.timerMobility')}
                </p>
                <p className="text-3xl font-mono font-black text-zinc-50 tabular-nums mt-0.5">
                  00:{String(warmupLeft).padStart(2, '0')}
                </p>
                {warmupDone && (
                  <p className="text-[10px] font-mono text-emerald-400 flex items-center gap-1 mt-0.5">
                    <CheckCircle2 size={11} /> {t('wrist.complete')}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleWarmup}
                  className="min-h-[40px] px-3.5 rounded-xl bg-gradient-to-r from-[#22C55E] to-[#06B6D4] text-zinc-950 font-black text-xs flex items-center gap-1.5"
                >
                  {warmupRunning ? <Pause size={14} /> : <Play size={14} fill="currentColor" />}
                  <span>{warmupRunning ? t('wrist.pause') : warmupDone ? t('wrist.again') : t('wrist.do60s')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWarmupRunning(false);
                    setWarmupDone(false);
                    setWarmupLeft(60);
                  }}
                  aria-label="Reset 60s timer"
                  className="w-10 h-10 rounded-xl bg-zinc-900 border border-white/10 text-zinc-300 flex items-center justify-center"
                >
                  <RotateCcw size={14} />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              {selected === 'Sore' && onBackToWorkouts && (
                <button
                  type="button"
                  onClick={() => {
                    onClose?.();
                    onBackToWorkouts();
                  }}
                  className="flex-1 min-h-[42px] rounded-xl bg-zinc-900 border border-white/12 text-zinc-300 font-bold text-xs"
                >
                  {t('wrist.restToday')}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex-1 min-h-[42px] rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-zinc-50 font-extrabold text-xs transition-colors"
              >
                {warmupDone
                  ? t('wrist.startWorkout')
                  : selected === 'Sore'
                    ? t('wrist.proceedCarefully')
                    : t('wrist.continueWorkout')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
