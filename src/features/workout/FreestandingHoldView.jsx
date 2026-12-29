import { Suspense, lazy, useState, useEffect, useRef, useCallback } from 'react';
import { Video } from 'lucide-react';
import { useAuth } from '../auth/useAuth';
import { useLanguage } from '../i18n/LanguageContext';
import { getFreestandingHolds, saveFreestandingHold } from '../health/trackingRepo';
import { useWakeLock } from './useWakeLock';
import {
  getSoundEnabled,
  setSoundEnabled,
  unlockAudio,
  playCountdownBeep,
  playGoChime,
  playCompletionTone,
} from './audioCues';
import { computeHoldStats, isNewPersonalBest } from './freestandingEngine';
import { FreestandingStopwatchCard } from './FreestandingStopwatchCard';
import { FreestandingProgressChart } from './FreestandingProgressChart';
import { ProAthleteAnimation } from './ProAthleteAnimation';
import { ShareWorkoutButton } from '../../components/common/ShareWorkoutButton';
import { triggerConfettiBurst } from '../../components/common/ConfettiBurst';
import { triggerCelebrateHaptic } from '../../lib/haptics';

const FormCheckCameraModal = lazy(() => import('../../components/camera/FormCheckCameraModal'));

const PREP_SECONDS = 5;

export function FreestandingHoldView() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [holds, setHolds] = useState([]);
  const [mode, setMode] = useState('idle');
  const [prepLeft, setPrepLeft] = useState(PREP_SECONDS);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [capturedMs, setCapturedMs] = useState(0);
  const [isNewPb, setIsNewPb] = useState(false);
  const [saving, setSaving] = useState(false);
  const [soundOn, setSoundOn] = useState(() => getSoundEnabled());
  const [formCamOpen, setFormCamOpen] = useState(false);

  const startTimeRef = useRef(0);
  const lastPrepBeepRef = useRef(0);

  useWakeLock(mode === 'prep' || mode === 'holding');

  useEffect(() => {
    let mounted = true;
    const loadHolds = () => {
      if (!user?.id) {
        setHolds([]);
        return;
      }
      getFreestandingHolds(user.id)
        .then((rows) => {
          if (mounted) setHolds(Array.isArray(rows) ? rows : []);
        })
        .catch(() => {});
    };

    loadHolds();
    if (typeof window !== 'undefined') {
      window.addEventListener('handstand-progression-updated', loadHolds);
    }
    return () => {
      mounted = false;
      if (typeof window !== 'undefined') {
        window.removeEventListener('handstand-progression-updated', loadHolds);
      }
    };
  }, [user?.id]);

  useEffect(() => {
    if (mode !== 'prep') return undefined;
    const prepEndMs = Date.now() + PREP_SECONDS * 1000;
    lastPrepBeepRef.current = PREP_SECONDS;

    const id = setInterval(() => {
      const remainingMs = prepEndMs - Date.now();
      if (remainingMs <= 0) {
        clearInterval(id);
        if (soundOn) playGoChime();
        startTimeRef.current = Date.now();
        setElapsedMs(0);
        setMode('holding');
        return;
      }

      const nextSec = Math.ceil(remainingMs / 1000);
      if (nextSec !== lastPrepBeepRef.current && nextSec >= 1 && nextSec <= PREP_SECONDS) {
        lastPrepBeepRef.current = nextSec;
        setPrepLeft(nextSec);
        if (soundOn) playCountdownBeep(nextSec);
      }
    }, 60);

    return () => clearInterval(id);
  }, [mode, soundOn]);

  useEffect(() => {
    if (mode !== 'holding') return undefined;
    const id = setInterval(() => {
      setElapsedMs(Math.max(0, Date.now() - startTimeRef.current));
    }, 50);
    return () => clearInterval(id);
  }, [mode]);

  const handleStartPrep = useCallback(() => {
    unlockAudio();
    setCapturedMs(0);
    setElapsedMs(0);
    setIsNewPb(false);
    setPrepLeft(PREP_SECONDS);
    if (soundOn) playCountdownBeep(PREP_SECONDS);
    setMode('prep');
  }, [soundOn]);

  const handleStopHold = useCallback(() => {
    const finalMs = Math.max(0, Date.now() - startTimeRef.current);
    const candidateSec = Number((Math.floor(finalMs / 100) / 10).toFixed(1));
    const pbBeat = isNewPersonalBest(candidateSec, holds);
    setCapturedMs(finalMs);
    setIsNewPb(pbBeat);
    if (pbBeat) {
      if (soundOn) playCompletionTone();
      triggerCelebrateHaptic();
      triggerConfettiBurst({ colors: ['#06B6D4', '#39FF14', '#FACC15', '#38BDF8', '#F8FAFC'] });
    }
    setMode('review');
  }, [holds, soundOn]);

  const handleSaveHold = async () => {
    if (!user?.id || saving) return;
    try {
      setSaving(true);
      const sec = Number((Math.floor(capturedMs / 100) / 10).toFixed(1));
      const saved = await saveFreestandingHold(user.id, {
        durationMs: capturedMs,
        durationSec: sec,
      });
      if (saved) setHolds((prev) => [...prev, saved]);
      setMode('idle');
    } finally {
      setSaving(false);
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

  const stats = computeHoldStats(holds);
  const liveSec = Math.floor(elapsedMs / 100) / 10;

  return (
    <div className="space-y-4">
      <FreestandingStopwatchCard
        mode={mode}
        prepLeft={prepLeft}
        elapsedMs={elapsedMs}
        capturedMs={capturedMs}
        isNewPb={isNewPb}
        isLivePbPace={mode === 'holding' && liveSec > stats.allTimePbSec && liveSec > 0}
        previousPbSec={stats.allTimePbSec}
        saving={saving}
        soundOn={soundOn}
        onToggleSound={toggleSound}
        onStartPrep={handleStartPrep}
        onCancelPrep={() => setMode('idle')}
        onStopHold={handleStopHold}
        onDiscard={() => setMode('idle')}
        onSaveHold={handleSaveHold}
      />

      {/* Pro 2D Anatomical Freestanding Alignment Reference (pauses automatically while holding) */}
      <div className="pro-card rounded-2xl p-3 space-y-2 border border-white/10">
        <div className="flex items-center justify-between px-1 text-[10px] font-mono">
          <span className="font-bold uppercase tracking-wider text-cyan-300">
            Freestanding Alignment Guide
          </span>
          <span className="text-zinc-400">Wrists • Shoulders • Hips • Toes</span>
        </div>
        <div className="rounded-xl overflow-hidden border border-white/10 h-48 bg-[#060A10]">
          <ProAthleteAnimation
            exerciseId="freestanding_attempts"
            exerciseName="Freestanding Handstand"
            isPlaying={mode === 'idle'}
          />
        </div>
      </div>

      {/* Form-Check Alignment Camera Launcher */}
      <button
        type="button"
        onClick={() => setFormCamOpen(true)}
        className="w-full min-h-[44px] px-4 rounded-2xl bg-[#090F1B] border border-cyan-400/35 hover:border-cyan-300 text-cyan-200 font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
      >
        <Video size={15} strokeWidth={2.2} />
        <span>{t('v4.formCam')} • Plumb-Line Grid &amp; Slow-Mo</span>
      </button>

      {stats.allTimePbSec > 0 && (
        <ShareWorkoutButton
          eyebrow="FREESTANDING HANDSTAND PR"
          title={`${stats.allTimePbSec.toFixed(1)}s Personal Best`}
          subtitle="Freestanding Balance Hold"
          statLabel="ALL-TIME RECORD"
          statValue={`${stats.allTimePbSec.toFixed(1)}s`}
          secondaryStat={`${stats.totalLogged} holds logged • Avg ${stats.recentAvgSec.toFixed(1)}s`}
          accentPrimary="#06B6D4"
          accentSecondary="#39FF14"
          label={`Share ${stats.allTimePbSec.toFixed(1)}s PR Story Card`}
        />
      )}

      <FreestandingProgressChart holds={holds} />

      {formCamOpen && (
        <Suspense fallback={null}>
          <FormCheckCameraModal
            open={true}
            onClose={() => setFormCamOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
