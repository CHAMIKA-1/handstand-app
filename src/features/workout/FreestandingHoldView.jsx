import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../auth/useAuth';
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
import { ShareWorkoutButton } from '../../components/common/ShareWorkoutButton';
import { triggerCelebrateHaptic } from '../../lib/haptics';

const PREP_SECONDS = 5;

export function FreestandingHoldView() {
  const { user } = useAuth();
  const [holds, setHolds] = useState([]);
  const [mode, setMode] = useState('idle');
  const [prepLeft, setPrepLeft] = useState(PREP_SECONDS);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [capturedMs, setCapturedMs] = useState(0);
  const [isNewPb, setIsNewPb] = useState(false);
  const [saving, setSaving] = useState(false);
  const [soundOn, setSoundOn] = useState(() => getSoundEnabled());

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
    </div>
  );
}
