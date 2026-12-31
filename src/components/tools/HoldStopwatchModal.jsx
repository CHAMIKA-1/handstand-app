import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useWakeLock } from '../../hooks/useWakeLock';
import { playCompleteChime, playCountdownBeep, triggerHaptic } from '../../lib/workoutAudio';
import { speakVoiceCue, warmUpVoiceCoach } from '../../lib/voiceCoach';
import { getFreestandingHolds, saveFreestandingHold } from '../../features/health/trackingRepo';
import { toLocalDateString } from '../../features/progression/progression';
import { useLanguage } from '../../features/i18n/LanguageContext';
import { useToast } from '../common/ToastContext';

const PREP_SECONDS = 5;

function pbStorageKey(userId) {
  return `v8_longest_hold_sec_${String(userId || 'anon')}`;
}

function readStoredPb(userId) {
  if (typeof window === 'undefined' || !window.localStorage) return 0;
  try {
    const raw = Number(window.localStorage.getItem(pbStorageKey(userId)));
    return Number.isFinite(raw) && raw > 0 ? raw : 0;
  } catch {
    return 0;
  }
}

function writeStoredPb(userId, sec) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(pbStorageKey(userId), String(Number(sec.toFixed(1))));
  } catch {
    // Ignore storage quota errors
  }
}

function formatStopwatch(ms) {
  const safeMs = Math.max(0, Math.floor(ms));
  const totalSec = Math.floor(safeMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const tenths = Math.floor((safeMs % 1000) / 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

/**
 * V8.1 Clean White Audio-Callout Handstand Hold Stopwatch Modal.
 * - Optional 5s Get-Ready countdown so the athlete can place phone on floor and kick up
 * - Huge tabular-nums display (00:00.0) with Screen Wake Lock active
 * - Live speech callouts every 5s ("5 seconds", "10 seconds"...) + "New Personal Best!"
 * - Persists directly to freestanding_holds + Personal Best tracker
 */
export function HoldStopwatchModal({ open, onClose, userId, onHoldSaved }) {
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [phase, setPhase] = useState('idle'); // 'idle' | 'prep' | 'running' | 'stopped'
  const [usePrepCountdown, setUsePrepCountdown] = useState(true);
  const [audioOn, setAudioOn] = useState(true);
  const [prepLeft, setPrepLeft] = useState(PREP_SECONDS);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [personalBestSec, setPersonalBestSec] = useState(() => readStoredPb(userId));
  const [beatPbLive, setBeatPbLive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  const prepEndRef = useRef(0);
  const runStartRef = useRef(0);
  const lastPrepBeepRef = useRef(-1);
  const lastMilestoneRef = useRef(0);
  const pbAnnouncedRef = useRef(false);
  const rafRef = useRef(0);

  // Keep phone awake during Prep and active Hold
  useWakeLock(open && (phase === 'prep' || phase === 'running'));

  // Lock page scroll while open
  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Load Personal Best from user's saved freestanding holds
  useEffect(() => {
    if (!open || !userId) return;
    let active = true;
    const stored = readStoredPb(userId);
    setPersonalBestSec(stored);

    getFreestandingHolds(userId)
      .then((rows) => {
        if (!active || !Array.isArray(rows)) return;
        const maxFromHistory = rows.reduce((max, r) => {
          const sec =
            Number(r?.duration_sec) ||
            (Number(r?.duration_ms) ? Number(r.duration_ms) / 1000 : 0);
          return Math.max(max, Number.isFinite(sec) ? sec : 0);
        }, 0);
        const best = Math.max(stored, Number(maxFromHistory.toFixed(1)));
        setPersonalBestSec(best);
        if (best > stored) writeStoredPb(userId, best);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [open, userId]);

  // Reset state cleanly on close
  useEffect(() => {
    if (!open) {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      setPhase('idle');
      setElapsedMs(0);
      setPrepLeft(PREP_SECONDS);
      setBeatPbLive(false);
      setSavedFlag(false);
      lastPrepBeepRef.current = -1;
      lastMilestoneRef.current = 0;
      pbAnnouncedRef.current = false;
    }
  }, [open]);

  // 5s Get-Ready countdown timer
  useEffect(() => {
    if (!open || phase !== 'prep') return undefined;

    const id = window.setInterval(() => {
      const remMs = prepEndRef.current - Date.now();
      if (remMs <= 0) {
        window.clearInterval(id);
        setPrepLeft(0);
        runStartRef.current = Date.now();
        lastMilestoneRef.current = 0;
        pbAnnouncedRef.current = false;
        setElapsedMs(0);
        setBeatPbLive(false);
        setPhase('running');
        if (audioOn) {
          playCountdownBeep(true);
          speakVoiceCue('Hold!', { force: true, rate: 1.1 });
        }
        triggerHaptic([20, 30, 20]);
        return;
      }
      const nextSec = Math.ceil(remMs / 1000);
      setPrepLeft((prev) => (prev === nextSec ? prev : nextSec));
      if (nextSec <= 3 && nextSec >= 1 && lastPrepBeepRef.current !== nextSec) {
        lastPrepBeepRef.current = nextSec;
        if (audioOn) {
          playCountdownBeep(false);
          speakVoiceCue(String(nextSec), { force: true, rate: 1.15 });
        }
        triggerHaptic(14);
      }
    }, 50);

    return () => window.clearInterval(id);
  }, [open, phase, audioOn]);

  // 60fps stopwatch loop + 5-second audio callouts + Personal Best announcement
  useEffect(() => {
    if (!open || phase !== 'running') return undefined;

    const tick = () => {
      const nowMs = Date.now() - runStartRef.current;
      setElapsedMs(nowMs);

      const secFloat = nowMs / 1000;
      const wholeSec = Math.floor(secFloat);

      // Check New Personal Best live!
      if (
        personalBestSec > 0 &&
        secFloat > personalBestSec + 0.1 &&
        !pbAnnouncedRef.current
      ) {
        pbAnnouncedRef.current = true;
        setBeatPbLive(true);
        if (audioOn) {
          playCompleteChime();
          speakVoiceCue('New Personal Best!', { force: true, rate: 1.05 });
        }
        triggerHaptic([24, 40, 24]);
      }

      // 5-second milestone audio callouts ("5 seconds", "10 seconds", ...)
      if (wholeSec >= 5 && wholeSec % 5 === 0 && wholeSec !== lastMilestoneRef.current) {
        lastMilestoneRef.current = wholeSec;
        if (audioOn) {
          speakVoiceCue(`${wholeSec} seconds`, { force: true, rate: 1.08 });
        }
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [open, phase, audioOn, personalBestSec]);

  if (!open) return null;

  const currentSec = Number((elapsedMs / 1000).toFixed(1));
  const isNewPbResult = currentSec > 0 && (personalBestSec === 0 || currentSec > personalBestSec);

  const handleStart = () => {
    warmUpVoiceCoach();
    triggerHaptic(16);
    setSavedFlag(false);
    setBeatPbLive(false);
    lastPrepBeepRef.current = -1;
    lastMilestoneRef.current = 0;
    pbAnnouncedRef.current = false;

    if (usePrepCountdown) {
      setPrepLeft(PREP_SECONDS);
      prepEndRef.current = Date.now() + PREP_SECONDS * 1000;
      setPhase('prep');
      if (audioOn) {
        speakVoiceCue('Get ready', { force: true, rate: 1.08 });
      }
    } else {
      runStartRef.current = Date.now();
      setElapsedMs(0);
      setPhase('running');
      if (audioOn) {
        playCountdownBeep(true);
        speakVoiceCue('Hold!', { force: true, rate: 1.1 });
      }
    }
  };

  const handleStop = () => {
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    const finalMs = phase === 'running' ? Date.now() - runStartRef.current : elapsedMs;
    setElapsedMs(finalMs);
    setPhase('stopped');
    triggerHaptic(24);
    if (audioOn) playCompleteChime();
  };

  const handleReset = () => {
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    triggerHaptic(12);
    setPhase('idle');
    setElapsedMs(0);
    setPrepLeft(PREP_SECONDS);
    setBeatPbLive(false);
    setSavedFlag(false);
  };

  const handleSaveHold = async () => {
    if (!userId || elapsedMs < 500 || saving || savedFlag) return;
    setSaving(true);
    try {
      const durationSec = Number((elapsedMs / 1000).toFixed(1));
      await saveFreestandingHold(userId, {
        durationMs: Math.round(elapsedMs),
        durationSec,
        loggedDate: toLocalDateString(),
      });
      if (durationSec > personalBestSec) {
        setPersonalBestSec(durationSec);
        writeStoredPb(userId, durationSec);
      }
      setSavedFlag(true);
      triggerHaptic([20, 40, 20]);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('handstand-progression-updated'));
      }
      onHoldSaved?.(durationSec);
      showToast({
        type: 'success',
        title: durationSec > personalBestSec ? t('v81.newPbTitle') : t('v81.holdSaved'),
        message: `${durationSec.toFixed(1)}s freestanding hold logged to your history.`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Save Failed',
        message: err?.message || 'Unable to save hold right now.',
      });
    } finally {
      setSaving(false);
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('v81.holdTimerTitle')}
    >
      <div className="w-full max-w-md rounded-t-[28px] sm:rounded-[28px] bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-2xl p-5 space-y-5 text-[var(--app-text,#111827)]">
        {/* Clean Mobile Bottom-Sheet Drag Handle */}
        <div className="flex justify-center sm:hidden -mt-1.5 -mb-2">
          <div className="w-10 h-1 rounded-full bg-[#CBD5E1]" />
        </div>
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#EEF4FF] text-[#0D5BFF] flex items-center justify-center shrink-0">
              <Timer size={20} strokeWidth={2.1} />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight leading-tight">
                {t('v81.holdTimerTitle')}
              </h2>
              <p className="text-xs text-[var(--app-text-secondary,#6B7280)]">
                {t('v81.holdTimerSub')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAudioOn((v) => !v)}
              aria-label={audioOn ? 'Mute audio callouts' : 'Enable audio callouts'}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                audioOn
                  ? 'bg-[#EEF4FF] text-[#0D5BFF]'
                  : 'bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)]'
              }`}
            >
              {audioOn ? <Volume2 size={17} /> : <VolumeX size={17} />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close hold timer"
              className="w-9 h-9 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)] flex items-center justify-center"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* Personal Best Pill */}
        <div className="flex items-center justify-center">
          {beatPbLive || (phase === 'stopped' && isNewPbResult && currentSec >= 1) ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold tabular-nums">
              <Trophy size={13} className="text-amber-500" />
              <span>{t('v81.newPbTitle')}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] text-xs font-bold tabular-nums">
              <Trophy size={13} className="text-[#D97706]" />
              <span>
                {personalBestSec > 0
                  ? t('v81.beatPb', { sec: personalBestSec.toFixed(1) })
                  : t('v81.noPbYet')}
              </span>
            </span>
          )}
        </div>

        {/* Center Stopwatch Stage */}
        <div className="rounded-3xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] py-8 px-4 text-center space-y-2">
          {phase === 'prep' ? (
            <>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#0D5BFF]">
                {t('v81.getReady')}
              </p>
              <p className="text-7xl font-extrabold tracking-tight tabular-nums text-[#0D5BFF] leading-none">
                {prepLeft}
              </p>
              <p className="text-xs text-[var(--app-text-secondary,#6B7280)] pt-1">
                Place phone down &amp; kick up on GO
              </p>
            </>
          ) : (
            <>
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--app-text-secondary,#6B7280)]">
                {phase === 'running'
                  ? 'HOLD ACTIVE • SCREEN AWAKE'
                  : phase === 'stopped'
                    ? 'HOLD FINISHED'
                    : 'READY TO TIME'}
              </p>
              <p className="text-6xl sm:text-7xl font-extrabold tracking-tight tabular-nums text-[var(--app-text,#111827)] leading-none">
                {formatStopwatch(elapsedMs)}
              </p>
              <p className="text-xs text-[var(--app-text-secondary,#6B7280)] pt-1">
                {audioOn
                  ? 'Voice calls out every 5s & new PB'
                  : 'Audio callouts muted'}
              </p>
            </>
          )}
        </div>

        {/* 5s Get-Ready Toggle (when idle) */}
        {phase === 'idle' && (
          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-[var(--app-subtle,#F1F4F9)]">
            <span className="text-xs font-bold text-[var(--app-text,#111827)]">
              {t('v81.prepToggle')}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={usePrepCountdown}
              onClick={() => setUsePrepCountdown((v) => !v)}
              className={`relative w-11 h-6 rounded-full transition-colors ${
                usePrepCountdown ? 'bg-[#0D5BFF]' : 'bg-[#CBD5E1]'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                  usePrepCountdown ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        )}

        {/* Primary Action Controls */}
        <div className="space-y-2.5">
          {phase === 'idle' && (
            <button
              type="button"
              onClick={handleStart}
              className="w-full h-14 rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white font-bold text-base flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform"
            >
              <Play size={18} fill="currentColor" />
              <span>{usePrepCountdown ? 'Start 5s Countdown' : 'Start Hold Timer'}</span>
            </button>
          )}

          {(phase === 'prep' || phase === 'running') && (
            <button
              type="button"
              onClick={phase === 'prep' ? handleReset : handleStop}
              className="w-full h-14 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-base flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all"
            >
              <Pause size={18} />
              <span>{phase === 'prep' ? 'Cancel Countdown' : 'Stop Hold'}</span>
            </button>
          )}

          {phase === 'stopped' && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleReset}
                className="h-12 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text,#111827)] font-bold text-sm flex items-center justify-center gap-1.5"
              >
                <RotateCcw size={15} />
                <span>Reset</span>
              </button>

              <button
                type="button"
                onClick={handleSaveHold}
                disabled={saving || savedFlag || elapsedMs < 500}
                className="h-12 rounded-full bg-[#0D5BFF] hover:bg-[#0B4EE0] text-white font-bold text-sm flex items-center justify-center gap-1.5 disabled:opacity-60 transition-colors"
              >
                {saving ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Check size={16} strokeWidth={2.6} />
                )}
                <span>{savedFlag ? t('v81.holdSaved') : t('v81.saveHold')}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}

export default HoldStopwatchModal;
