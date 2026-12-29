import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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
  warmUpVoiceCoach,
} from '../../lib/voiceCoach';
import { triggerCelebrateHaptic, triggerSetHaptic } from '../../lib/haptics';
import { useLanguage } from '../../features/i18n/LanguageContext';

const PREP_SECONDS = 3;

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
  const [prepLeft, setPrepLeft] = useState(0);
  const [goBanner, setGoBanner] = useState(false);
  const [warmupRunning, setWarmupRunning] = useState(false);
  const [warmupDone, setWarmupDone] = useState(false);
  const endAtRef = useRef(0);
  const remainingMsRef = useRef(60000);
  const lastPrepRef = useRef(-1);
  const lastCueRef = useRef(-1);
  const halfwayRef = useRef(false);

  useWakeLock(open && warmupRunning);

  useEffect(() => {
    if (!goBanner) return undefined;
    const id = window.setTimeout(() => setGoBanner(false), 750);
    return () => window.clearTimeout(id);
  }, [goBanner]);

  useEffect(() => {
    if (open) {
      setSelected(null);
      setWarmupLeft(60);
      setPrepLeft(0);
      setGoBanner(false);
      remainingMsRef.current = 60000;
      setWarmupRunning(false);
      setWarmupDone(false);
      lastPrepRef.current = -1;
      lastCueRef.current = -1;
      halfwayRef.current = false;
    }
  }, [open]);

  // Wall-clock tick loop (50ms resolution, zero drift for 3s Prep + 60s Warmup)
  useEffect(() => {
    if (!open || !warmupRunning) return undefined;
    const id = window.setInterval(() => {
      const remMs = endAtRef.current - Date.now();
      if (prepLeft > 0) {
        if (remMs <= 0) {
          setPrepLeft(0);
          setGoBanner(true);
          remainingMsRef.current = 60000;
          endAtRef.current = Date.now() + 60000;
          lastCueRef.current = -1;
          halfwayRef.current = false;
          setWarmupLeft(60);
          if (getSoundEnabled()) playGoChime();
          speakStartCue(false);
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
        setWarmupLeft(0);
        setWarmupRunning(false);
        setWarmupDone(true);
        if (getSoundEnabled()) playCompletionTone();
        triggerCelebrateHaptic();
        return;
      }
      remainingMsRef.current = remMs;
      const nextSec = Math.ceil(remMs / 1000);
      setWarmupLeft((prev) => (prev === nextSec ? prev : nextSec));
    }, 50);
    return () => window.clearInterval(id);
  }, [open, warmupRunning, prepLeft]);

  // Tick-locked prep spoken digits (3, 2, 1)
  useEffect(() => {
    if (!open || !warmupRunning || prepLeft < 1 || prepLeft > PREP_SECONDS) return;
    if (lastPrepRef.current !== prepLeft) {
      lastPrepRef.current = prepLeft;
      if (getSoundEnabled()) playCountdownBeep(prepLeft);
      speakCountdownNumber(prepLeft);
      triggerSetHaptic();
    }
  }, [open, warmupRunning, prepLeft]);

  // Tick-locked halfway & final 5-4-3-2-1 countdown
  useEffect(() => {
    if (!open || !warmupRunning || prepLeft > 0) return;
    if (!halfwayRef.current && warmupLeft === 30) {
      halfwayRef.current = true;
      speakHalfwayCue();
    }
    if (warmupLeft >= 1 && warmupLeft <= 5 && lastCueRef.current !== warmupLeft) {
      lastCueRef.current = warmupLeft;
      if (warmupLeft <= 3 && getSoundEnabled()) playCountdownBeep(warmupLeft);
      speakCountdownNumber(warmupLeft);
    }
  }, [open, warmupRunning, prepLeft, warmupLeft]);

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
    setPrepLeft(0);
    setGoBanner(false);
    remainingMsRef.current = 60000;
    setWarmupRunning(false);
    setWarmupDone(false);
    lastPrepRef.current = -1;
    lastCueRef.current = -1;
    halfwayRef.current = false;
  };

  const toggleWarmup = () => {
    unlockAudio();
    warmUpVoiceCoach();
    if (warmupRunning) {
      if (prepLeft > 0) {
        setPrepLeft(0);
        setWarmupRunning(false);
        return;
      }
      remainingMsRef.current = Math.max(0, endAtRef.current - Date.now());
      setWarmupRunning(false);
      return;
    }
    if (warmupLeft === 0 || warmupLeft === 60) {
      setWarmupLeft(60);
      setWarmupDone(false);
      setPrepLeft(PREP_SECONDS);
      setGoBanner(false);
      halfwayRef.current = false;
      lastPrepRef.current = -1;
      lastCueRef.current = -1;
      remainingMsRef.current = PREP_SECONDS * 1000;
      endAtRef.current = Date.now() + PREP_SECONDS * 1000;
      setWarmupRunning(true);
      return;
    }
    endAtRef.current = Date.now() + Math.max(100, remainingMsRef.current);
    setWarmupRunning(true);
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/84 backdrop-blur-md flex items-center justify-center p-4"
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
                  {prepLeft > 0
                    ? `Get Ready • ${prepLeft}`
                    : goBanner
                      ? 'GO!'
                      : selected === 'Tight'
                        ? t('wrist.timerWarmup')
                        : t('wrist.timerMobility')}
                </p>
                <p
                  className={`text-3xl font-mono font-black tabular-nums mt-0.5 ${
                    prepLeft > 0 ? 'text-amber-300' : goBanner ? 'text-[#39FF14]' : 'text-zinc-50'
                  }`}
                >
                  {prepLeft > 0
                    ? `00:0${prepLeft}`
                    : goBanner
                      ? 'GO!'
                      : `00:${String(warmupLeft).padStart(2, '0')}`}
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
                    setPrepLeft(0);
                    setGoBanner(false);
                    setWarmupLeft(60);
                    remainingMsRef.current = 60000;
                    lastPrepRef.current = -1;
                    lastCueRef.current = -1;
                    halfwayRef.current = false;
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

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}
