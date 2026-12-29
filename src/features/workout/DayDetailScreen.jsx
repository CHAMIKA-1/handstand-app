import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Coffee,
  Dumbbell,
  Loader2,
  Lock,
  Maximize2,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Timer,
  Video,
} from 'lucide-react';
import exercisesData from '../../data/exercises.json';
import { getDayInfo, getDayStatus } from '../progression/progression';
import { useProgression } from '../progression/useProgression';
import { useAuth } from '../auth/useAuth';
import { useUserAppProfile } from '../profile/UserAppProfileContext';
import { useLanguage } from '../i18n/LanguageContext';
import { syncLeaderboardIfOptedIn } from '../leaderboard/leaderboardRepo';
import { getFreestandingHolds } from '../health/trackingRepo';
import { ProAthleteAnimation } from './ProAthleteAnimation';
import { HandstandHoldTimer } from './HandstandHoldTimer';
import { FloatingRestBar } from '../../components/workout/FloatingRestBar';
import { HandstandUnlockModal } from './HandstandUnlockModal';
import {
  WristReadinessBadge,
  WristReadinessModal,
  getTodayWristReadiness,
} from '../../components/workout/WristReadinessModal';
import { playStartCue, playCompletionTone, unlockAudio, getSoundEnabled } from './audioCues';
import { triggerSetHaptic, triggerCelebrateHaptic } from '../../lib/haptics';

const GymFocusOverlay = lazy(() => import('../../components/workout/GymFocusOverlay'));
const GuidedWorkoutPlayerModal = lazy(() =>
  import('../../components/workout/GuidedWorkoutPlayerModal')
);
const FormVideoModal = lazy(() => import('../../components/common/FormVideoModal'));
const FormCheckCameraModal = lazy(() => import('../../components/camera/FormCheckCameraModal'));

const SECTION_BADGES = {
  warmup: 'text-amber-300 bg-amber-500/15 border-amber-400/40',
  skill: 'text-cyan-300 bg-cyan-500/15 border-cyan-400/40',
  strength: 'text-neon bg-emerald-500/15 border-emerald-400/40',
  cooldown: 'text-violet-300 bg-violet-500/15 border-violet-400/40',
};

function getDraftKey(userId, dayNum) {
  return `handstand_day_draft_v1_${String(userId || 'anon')}_day_${dayNum}`;
}

function loadDraftSets(userId, dayNum, blocks) {
  try {
    if (typeof window !== 'undefined' && window.localStorage && userId) {
      const raw = window.localStorage.getItem(getDraftKey(userId, dayNum));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  const init = {};
  (blocks || []).forEach((b, idx) => {
    const count = Math.max(1, Number(b.sets) || 1);
    init[idx] = Array.from({ length: count }, () => false);
  });
  return init;
}

export function DayDetailScreen() {
  const { dayNumber } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { appProfile } = useUserAppProfile();
  const { t, getExerciseSubtitle } = useLanguage();
  const dayNum = Number(dayNumber);
  const dayInfo = getDayInfo(dayNum);

  const {
    progression,
    unlockedDay,
    completedDays,
    phaseTestResults,
    completeRestDay,
    completeTrainingDay,
  } = useProgression();

  const blocks = useMemo(() => dayInfo?.blocks || [], [dayInfo]);
  const [checkedSets, setCheckedSets] = useState(() =>
    loadDraftSets(user?.id, dayNum, blocks)
  );
  const [openAnimIdx, setOpenAnimIdx] = useState(() => {
    const initial = {};
    blocks.forEach((_, idx) => {
      initial[idx] = true;
    });
    return initial;
  });
  const [restState, setRestState] = useState({
    open: false,
    triggerKey: 0,
    seconds: 60,
    label: 'Rest Between Sets',
  });
  const [submitting, setSubmitting] = useState(false);
  const [unlockModal, setUnlockModal] = useState(null);
  const [bestHoldSec, setBestHoldSec] = useState(0);
  const [guidedOpen, setGuidedOpen] = useState(false);
  const [formModal, setFormModal] = useState(null);
  const [focusOpen, setFocusOpen] = useState(false);
  const [formCamOpen, setFormCamOpen] = useState(false);
  const [wristStatus, setWristStatus] = useState(() => getTodayWristReadiness(user?.id));
  const [wristModalOpen, setWristModalOpen] = useState(false);

  // Auto-open Guided Workout Player when launched with ?guided=1 from TodayCard
  useEffect(() => {
    if (!dayInfo || dayInfo.type === 'rest') return;
    if (searchParams.get('guided') === '1') {
      const st = getDayStatus(dayNum, progression, new Date(), { phaseTestResults });
      if (st !== 'locked') {
        setGuidedOpen(true);
      }
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, dayInfo, dayNum, progression, phaseTestResults]);

  // Show Pre-Workout Wrist Readiness Check once per calendar day on non-rest, unlocked days
  useEffect(() => {
    if (!user?.id || !dayInfo || dayInfo.type === 'rest') return;
    const saved = getTodayWristReadiness(user.id);
    setWristStatus(saved);
    const st = getDayStatus(dayNum, progression, new Date(), { phaseTestResults });
    if (!saved && st !== 'locked') {
      setWristModalOpen(true);
    }
  }, [user?.id, dayNum, dayInfo, progression, phaseTestResults]);

  useEffect(() => {
    let active = true;
    if (!user?.id) return undefined;
    getFreestandingHolds(user.id)
      .then((rows) => {
        if (!active || !Array.isArray(rows) || rows.length === 0) return;
        const maxSec = Math.max(...rows.map((r) => Number(r.duration_sec) || 0));
        setBestHoldSec(maxSec);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    setCheckedSets(loadDraftSets(user?.id, dayNum, blocks));
    const allOpen = {};
    blocks.forEach((_, idx) => {
      allOpen[idx] = true;
    });
    setOpenAnimIdx(allOpen);
    setRestState((prev) => ({ ...prev, open: false }));
  }, [user?.id, dayNum, blocks]);

  useEffect(() => {
    if (!user?.id || typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem(getDraftKey(user.id, dayNum), JSON.stringify(checkedSets));
    } catch {
      // Ignore storage quota errors
    }
  }, [user?.id, dayNum, checkedSets]);

  const { totalSets, doneSets } = useMemo(() => {
    let total = 0;
    let done = 0;
    blocks.forEach((b, idx) => {
      const count = Math.max(1, Number(b.sets) || 1);
      const arr = checkedSets[idx] || [];
      total += count;
      for (let i = 0; i < count; i += 1) {
        if (arr[i]) done += 1;
      }
    });
    return { totalSets: total, doneSets: done };
  }, [blocks, checkedSets]);

  const guidedItems = useMemo(
    () =>
      blocks.map((block, bIdx) => {
        const ex = exercisesData.find((e) => e.id === block.exerciseId);
        const count = Math.max(1, Number(block.sets) || 1);
        const isHold = Number(block.holdSeconds) > 0;
        const targetLabel = isHold
          ? `${count} × ${block.holdSeconds}s hold`
          : block.reps
            ? `${count} × ${block.reps} reps`
            : `${count} sets`;
        return {
          slotKey: `${block.exerciseId}_${bIdx}`,
          id: block.exerciseId,
          name: ex?.name || block.exerciseId,
          animationType: 'handstand',
          totalSets: count,
          sets: Array.from({ length: count }, (_, i) => ({
            setNumber: i + 1,
            reps: isHold ? Number(block.holdSeconds) : Number(block.reps) || 10,
            weightKg: 0,
            completed: Boolean(checkedSets[bIdx]?.[i]),
          })),
          repsLabel: targetLabel,
          gearBadge: isHold ? `${block.holdSeconds}s Hold` : block.reps ? `${block.reps} Reps` : block.section,
          lastHint: isHold && bestHoldSec > 0 ? `Best Hold: ${bestHoldSec.toFixed(1)}s` : '',
          isTimed: isHold,
          holdSeconds: Number(block.holdSeconds) || 0,
          restSeconds: Number(block.restSeconds) || 60,
          primaryColor: '#39FF14',
          secondaryColor: '#06B6D4',
          cue: ex?.cues?.[0] || block.note || '',
          canSwap: false,
        };
      }),
    [blocks, checkedSets, bestHoldSec]
  );

  const focusItems = useMemo(
    () =>
      blocks.map((block, bIdx) => {
        const ex = exercisesData.find((e) => e.id === block.exerciseId);
        const count = Math.max(1, Number(block.sets) || 1);
        return {
          id: block.exerciseId,
          name: ex?.name || block.exerciseId,
          animationType: 'handstand',
          totalSets: count,
          completedSets: Array.from({ length: count }, (_, i) => Boolean(checkedSets[bIdx]?.[i])),
          targetLabel: block.holdSeconds
            ? `${count} × ${block.holdSeconds}s hold`
            : block.reps
              ? `${count} × ${block.reps} reps`
              : `${count} sets`,
          holdSeconds: Number(block.holdSeconds) || 0,
          restSeconds: Number(block.restSeconds) || 60,
          primaryColor: '#39FF14',
          secondaryColor: '#06B6D4',
          cue: ex?.cues?.[0] || block.note || '',
        };
      }),
    [blocks, checkedSets]
  );

  if (!dayInfo) {
    return (
      <div className="text-center py-12 space-y-4">
        <p className="text-sm text-zinc-400">Day {dayNumber} not found in training curriculum.</p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-4 py-2 bg-zinc-800 text-zinc-200 rounded-xl text-xs font-semibold"
        >
          Return to Workout Tab
        </button>
      </div>
    );
  }

  const status = getDayStatus(dayNum, progression, new Date(), { phaseTestResults });
  const isLocked = status === 'locked';
  const isCompleted = status === 'completed';
  const isReplayMode = isCompleted;
  const isRest = dayInfo.type === 'rest';
  const isTest = dayInfo.type === 'test';
  const prevDay = Math.max(1, dayNum - 1);

  const toggleSet = (blockIdx, setIdx, block, exerciseName) => {
    if (isLocked) return;
    const count = Math.max(1, Number(block.sets) || 1);
    const currentArr = Array.from({ length: count }, (_, i) => Boolean(checkedSets[blockIdx]?.[i]));
    const nextVal = !currentArr[setIdx];
    currentArr[setIdx] = nextVal;

    setCheckedSets((prev) => ({ ...prev, [blockIdx]: currentArr }));

    if (nextVal) {
      triggerSetHaptic();
      const restSec = Number(block.restSeconds) > 0 ? Number(block.restSeconds) : 60;
      setRestState((prev) => ({
        open: true,
        triggerKey: prev.triggerKey + 1,
        seconds: restSec,
        label: `${exerciseName} • Set ${setIdx + 1} done`,
      }));
    }
  };

  const handleHoldComplete = (blockIdx, block, exerciseName) => {
    const count = Math.max(1, Number(block.sets) || 1);
    const currentArr = Array.from({ length: count }, (_, i) => Boolean(checkedSets[blockIdx]?.[i]));
    const nextUnchecked = currentArr.findIndex((v) => !v);
    if (nextUnchecked >= 0) {
      currentArr[nextUnchecked] = true;
      setCheckedSets((prev) => ({ ...prev, [blockIdx]: currentArr }));
    }
    const restSec = Number(block.restSeconds) > 0 ? Number(block.restSeconds) : 60;
    setRestState((prev) => ({
      open: true,
      triggerKey: prev.triggerKey + 1,
      seconds: restSec,
      label: `${exerciseName} hold done`,
    }));
  };

  const clearDraft = () => {
    if (!user?.id || typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.removeItem(getDraftKey(user.id, dayNum));
    } catch {
      // Ignore
    }
  };

  const handleCompleteSession = async () => {
    if (isLocked || submitting) return;
    unlockAudio();
    setSubmitting(true);
    try {
      let res;
      if (isRest) {
        res = await completeRestDay(dayNum);
      } else {
        const exerciseIds = blocks.map((b) => b.exerciseId);
        res = await completeTrainingDay(dayNum, exerciseIds);
      }
      if (getSoundEnabled()) playCompletionTone();
      triggerCelebrateHaptic();
      clearDraft();
      setRestState((prev) => ({ ...prev, open: false }));
      if (user?.id) {
        syncLeaderboardIfOptedIn(user.id, appProfile, { progression: res }).catch(() => {});
      }
      const recapMuscles = isRest
        ? ['Mobility', 'Wrists', 'Recovery']
        : (() => {
            const tags = [];
            const add = (label) => {
              if (!tags.includes(label)) tags.push(label);
            };
            for (const b of blocks) {
              const id = String(b?.exerciseId || '').toLowerCase();
              if (id.includes('wrist')) add('Wrists');
              if (id.includes('plank') || id.includes('hollow') || id.includes('arch')) add('Core');
              if (
                id.includes('wall') ||
                id.includes('pike') ||
                id.includes('scap') ||
                id.includes('shoulder') ||
                id.includes('push')
              ) {
                add('Shoulders');
              }
              if (
                id.includes('freestanding') ||
                id.includes('heel') ||
                id.includes('toe') ||
                id.includes('kick') ||
                id.includes('bail') ||
                id.includes('crow')
              ) {
                add('Balance');
              }
              if (id.includes('pike_push') || id.includes('crow') || id.includes('tap')) {
                add('Triceps');
              }
            }
            return tags.length > 0 ? tags.slice(0, 4) : ['Wrists', 'Shoulders', 'Core'];
          })();
      const prevXpSnapshot = (completedDays?.length || 0) * 100;

      setUnlockModal({
        completedDay: dayNum,
        unlockedNextDay: res?.unlockedNextDay || unlockedDay,
        streak: res?.current_streak || progression?.current_streak || 1,
        isReplay: Boolean(res?.wasReplay || isReplayMode),
        setsCompleted: isRest ? 1 : doneSets,
        totalSets: isRest ? 1 : Math.max(1, totalSets),
        musclesTrained: recapMuscles,
        prevXp: prevXpSnapshot,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 pb-10">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="min-h-[42px] px-2 flex items-center gap-1.5 text-xs font-semibold text-zinc-300 hover:text-white active:scale-95 transition-all"
        >
          <ArrowLeft size={16} />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-1.5">
          {!isLocked && !isRest && (
            <WristReadinessBadge
              status={wristStatus}
              onClick={() => setWristModalOpen(true)}
            />
          )}
          <span className="px-2.5 py-1 rounded-full bg-[#090F1A] border border-white/10 text-[11px] font-mono font-bold text-zinc-200 tabular-nums">
            Day {dayInfo.day}/182
          </span>
        </div>
      </div>

      {/* Replay / Practice Mode Banner (NEVER downgrades progression) */}
      {isReplayMode && (
        <div className="rounded-2xl p-3.5 bg-gradient-to-r from-cyan-950/75 via-[#0B1624] to-sky-950/60 border border-cyan-400/55 shadow-[0_0_20px_rgba(6,182,212,0.16)] flex items-start gap-2.5">
          <RotateCcw size={16} className="text-cyan-300 shrink-0 mt-0.5" />
          <div className="text-xs leading-snug">
            <p className="font-extrabold text-cyan-200">
              Practice Mode — Redoing Day {dayInfo.day}
            </p>
            <p className="text-zinc-300/90 mt-0.5">
              Enjoy extra practice! Finishing this replay will NOT reset or overwrite your active progress (Day {unlockedDay}).
            </p>
          </div>
        </div>
      )}

      {/* Locked Banner */}
      {isLocked && (
        <div className="rounded-2xl p-4 bg-rose-950/40 border border-rose-500/45 space-y-2.5 text-center">
          <div className="w-11 h-11 mx-auto rounded-xl bg-rose-950/80 border border-rose-500/40 flex items-center justify-center text-rose-300">
            <Lock size={20} />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-rose-200">
              Day {dayInfo.day} is Locked
            </h2>
            <p className="text-xs text-zinc-300 mt-0.5">
              Complete Day {prevDay} to unlock Day {dayInfo.day}.
            </p>
          </div>
          <Link
            to={`/day/${unlockedDay}`}
            className="inline-flex items-center justify-center min-h-[40px] px-4 rounded-xl bg-neon text-zinc-950 font-bold text-xs"
          >
            Go to Active Day {unlockedDay} →
          </Link>
        </div>
      )}

      {/* Day Overview Hero Card */}
      <div className="pro-card rounded-2xl p-4 space-y-3 border-emerald-400/25">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[11px] font-mono font-bold text-cyan-300">
            {`Phase ${dayInfo.phase} • Week ${dayInfo.week} • Day ${dayInfo.day}`}
          </span>

          <div className="flex items-center gap-1.5">
            {!isLocked && !isReplayMode && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-neon/15 border border-neon/50 text-[10px] font-mono font-black uppercase text-neon">
                <span className="w-1.5 h-1.5 rounded-full bg-neon animate-pulse" />
                <span>Today&apos;s Workout</span>
              </span>
            )}
            {isReplayMode && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/45 text-[10px] font-mono font-bold text-emerald-300">
                <CheckCircle2 size={11} /> Completed
              </span>
            )}
          </div>
        </div>

        <h1 className="text-xl font-black text-zinc-50 leading-tight">{dayInfo.title}</h1>

        <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-zinc-300">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 font-mono text-[11px]">
              <Clock size={13} className="text-cyan-400" />
              <span>{dayInfo.estimatedMinutes} min</span>
            </span>
            <span className="flex items-center gap-1 font-mono text-[11px]">
              <Dumbbell size={13} className="text-neon" />
              <span>{blocks.length} exercises</span>
            </span>
          </div>

          {!isLocked && totalSets > 0 && (
            <span className="font-mono text-xs font-bold text-neon">
              {doneSets}/{totalSets} sets done
            </span>
          )}
        </div>

        {/* Prominent Primary Start Guided Workout CTA + Focus Mode / Auto Timer / Cam */}
        {!isLocked && !isRest && !isTest && (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                unlockAudio();
                triggerSetHaptic();
                setGuidedOpen(true);
              }}
              className="w-full min-h-[48px] px-4 rounded-xl bg-gradient-to-r from-[#22C55E] via-[#39FF14] to-[#06B6D4] text-zinc-950 font-black text-sm flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(57,255,20,0.32)] btn-spring"
            >
              <Play size={16} fill="currentColor" />
              <span>{t('v6.startGuidedWorkout')}</span>
            </button>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setFocusOpen(true)}
                className="min-h-[38px] px-2 rounded-xl bg-[#070C14]/90 border border-neon/40 text-neon hover:brightness-110 font-extrabold text-[11px] flex items-center justify-center gap-1 transition-all btn-spring"
              >
                <Maximize2 size={12} strokeWidth={2.2} />
                <span className="truncate">{t('workout.focusMode')}</span>
              </button>

              <Link
                to={`/day/${dayInfo.day}/active`}
                onClick={playStartCue}
                className="min-h-[38px] px-2 rounded-xl bg-[#070C14]/90 border border-cyan-500/35 text-cyan-300 hover:bg-cyan-950/40 font-bold text-[11px] flex items-center justify-center gap-1 transition-all btn-spring"
              >
                <Play size={12} fill="currentColor" />
                <span className="truncate">Auto Timer</span>
              </Link>

              <button
                type="button"
                onClick={() => setFormCamOpen(true)}
                className="min-h-[38px] px-2 rounded-xl bg-[#070C14]/90 border border-white/15 text-zinc-200 hover:border-cyan-400/50 hover:text-cyan-200 font-bold text-[11px] flex items-center justify-center gap-1 transition-all btn-spring"
              >
                <Video size={12} strokeWidth={2.1} />
                <span className="truncate">{t('v4.formCam')}</span>
              </button>
            </div>
          </div>
        )}

        {!isLocked && isTest && (
          <Link
            to={`/phase-test/${dayInfo.phase}`}
            className="w-full min-h-[42px] rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 hover:bg-amber-500/30 font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
          >
            <Award size={14} />
            <span>Open Phase {dayInfo.phase} Benchmark Test Form</span>
          </Link>
        )}
      </div>

      {/* Compact Safety Notice */}
      <div className="bg-[#090F1A]/75 border border-white/[0.08] rounded-xl px-3.5 py-2.5 flex items-start gap-2.5">
        <ShieldAlert size={15} className="text-amber-400 shrink-0 mt-0.5" />
        <p className="text-[11px] text-zinc-400 leading-relaxed">
          <strong className="text-zinc-200">Safety First:</strong> Warm up wrists thoroughly. Stop immediately if you feel sharp joint or tendon pain.
        </p>
      </div>

      {/* Guided Interactive Exercise Cards */}
      <div className="space-y-3.5">
        {blocks.map((block, bIdx) => {
          const exercise = exercisesData.find((e) => e.id === block.exerciseId);
          const exerciseName = exercise?.name || block.exerciseId;
          const setCount = Math.max(1, Number(block.sets) || 1);
          const setStates = Array.from({ length: setCount }, (_, i) =>
            Boolean(checkedSets[bIdx]?.[i])
          );
          const blockDoneCount = setStates.filter(Boolean).length;
          const blockAllDone = blockDoneCount === setCount;
          const sectionStyle =
            SECTION_BADGES[block.section] || 'text-zinc-300 bg-zinc-800 border-zinc-700';
          const isAnimOpen = Boolean(openAnimIdx[bIdx]);
          const targetLabel = block.holdSeconds
            ? `${setCount} × ${block.holdSeconds}s hold`
            : block.reps
              ? `${setCount} × ${block.reps} reps`
              : `${setCount} ${setCount === 1 ? 'set' : 'sets'}`;

          return (
            <div
              key={`${block.exerciseId}-${bIdx}`}
              className={`pro-card rounded-2xl p-4 space-y-3 transition-all ${
                blockAllDone
                  ? 'border-emerald-400/55 shadow-[0_0_20px_rgba(34,197,94,0.12)]'
                  : 'border-white/12'
              }`}
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded-md bg-gradient-to-br from-[#22C55E] to-[#06B6D4] text-zinc-950 text-[10px] font-mono font-black">
                      #{bIdx + 1}
                    </span>
                    <span
                      className={`text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded-full border ${sectionStyle}`}
                    >
                      {block.section}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-zinc-200 bg-zinc-900 border border-white/10 px-2 py-0.5 rounded-full tabular-nums">
                      {targetLabel}
                    </span>
                    {Number(block.holdSeconds) > 0 && bestHoldSec > 0 && (
                      <span className="text-[10px] font-mono font-bold text-cyan-300 bg-cyan-500/12 border border-cyan-400/35 px-2 py-0.5 rounded-full tabular-nums">
                        Best Hold: {bestHoldSec.toFixed(1)}s
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-extrabold text-zinc-50 mt-1.5 leading-snug">
                    {exerciseName}
                  </h3>
                  {getExerciseSubtitle(block.exerciseId) && (
                    <p className="text-[11px] text-emerald-300/90 mt-0.5 leading-snug">
                      {getExerciseSubtitle(block.exerciseId)}
                    </p>
                  )}
                  {/* Beginner 1-line scannable exercise tooltip */}
                  <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-cyan-200/90 bg-cyan-500/10 border border-cyan-500/25 rounded-lg px-2 py-0.5 max-w-full">
                    <span className="truncate">
                      Focus: <span className="capitalize">{block.section}</span>
                      {exercise?.cues?.[0] ? ` • ${exercise.cues[0]}` : ''}
                    </span>
                  </p>
                  {block.note && (
                    <p className="text-[11px] text-zinc-400 mt-1">{block.note}</p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setFormModal({
                        id: block.exerciseId,
                        name: exerciseName,
                      })
                    }
                    className="min-h-[28px] px-2 rounded-lg bg-cyan-500/12 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/20 text-[10px] font-bold flex items-center gap-1 btn-spring"
                  >
                    <Video size={11} />
                    <span>{t('v6.watchForm')}</span>
                  </button>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                      blockAllDone
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                        : 'bg-zinc-900 border-white/10 text-zinc-300'
                    }`}
                  >
                    {blockDoneCount}/{setCount}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenAnimIdx((prev) => ({ ...prev, [bIdx]: !prev[bIdx] }))
                    }
                    aria-label={isAnimOpen ? 'Hide form guide' : 'Show form guide'}
                    className="w-7 h-7 rounded-lg bg-zinc-900 border border-white/10 text-zinc-400 hover:text-cyan-300 flex items-center justify-center"
                  >
                    {isAnimOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                </div>
              </div>

              {/* Expandable Live SVG Form Guide + Form Cues */}
              {isAnimOpen && (
                <div className="space-y-2.5">
                  <div className="rounded-xl overflow-hidden border border-white/10 h-44 bg-zinc-950">
                    <ProAthleteAnimation
                      exerciseId={block.exerciseId}
                      exerciseName={exerciseName}
                      isPlaying={true}
                    />
                  </div>

                  {Array.isArray(exercise?.cues) && exercise.cues.length > 0 && (
                    <ul className="space-y-1 px-0.5">
                      {exercise.cues.slice(0, 3).map((cue, cIdx) => (
                        <li
                          key={cIdx}
                          className="flex items-start gap-2 text-[11px] text-zinc-300 leading-snug"
                        >
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
                          <span>{cue}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {exercise?.safety && (
                    <div className="flex items-start gap-1.5 text-[11px] text-amber-300/90 bg-amber-950/25 rounded-lg p-2 border border-amber-500/30">
                      <ShieldAlert size={12} className="shrink-0 mt-0.5" />
                      <span>{exercise.safety}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Built-in Hold Timer for Timed Exercises */}
              {!isLocked && Number(block.holdSeconds) > 0 && (
                <HandstandHoldTimer
                  durationSeconds={block.holdSeconds}
                  label={`${block.holdSeconds}s Hold Timer`}
                  onComplete={() => handleHoldComplete(bIdx, block, exerciseName)}
                />
              )}

              {/* Interactive Set-by-Set Checkboxes */}
              {!isLocked && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500 px-0.5">
                    <span>TAP EACH SET WHEN DONE</span>
                    {Number(block.restSeconds) > 0 && (
                      <span className="flex items-center gap-1 text-cyan-400">
                        <Timer size={10} /> Rest {block.restSeconds}s
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {setStates.map((checked, sIdx) => (
                      <button
                        key={sIdx}
                        type="button"
                        onClick={() => toggleSet(bIdx, sIdx, block, exerciseName)}
                        className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-mono font-bold flex items-center justify-between gap-2 transition-all active:scale-95 ${
                          checked
                            ? 'bg-gradient-to-r from-emerald-500/20 to-cyan-500/15 border-neon/65 text-neon set-check-pop shadow-[0_0_12px_rgba(57,255,20,0.2)]'
                            : 'bg-[#070C15] border-white/10 text-zinc-300 hover:border-white/30'
                        }`}
                      >
                        <span>
                          S{sIdx + 1}
                          {block.holdSeconds
                            ? ` • ${block.holdSeconds}s`
                            : block.reps
                              ? ` • ${block.reps}`
                              : ''}
                        </span>
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center ${
                            checked
                              ? 'bg-neon text-zinc-950'
                              : 'bg-zinc-900 border border-white/15 text-transparent'
                          }`}
                        >
                          <Check size={12} strokeWidth={3} />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Complete Day CTA */}
      <div className="pro-card rounded-2xl p-4 border-emerald-400/35 space-y-2">
        {isLocked ? (
          <button
            type="button"
            disabled
            className="w-full min-h-[48px] rounded-xl bg-zinc-900 border border-white/10 text-zinc-500 font-bold text-sm flex items-center justify-center gap-2 cursor-not-allowed"
          >
            <Lock size={15} />
            <span>Complete Day {prevDay} to unlock</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleCompleteSession}
            disabled={submitting}
            className={`w-full min-h-[50px] rounded-xl font-black text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-all disabled:opacity-60 ${
              isReplayMode
                ? 'bg-gradient-to-r from-[#06B6D4] via-[#38BDF8] to-[#3B82F6] text-zinc-950 shadow-[0_0_22px_rgba(6,182,212,0.34)]'
                : 'bg-gradient-to-r from-[#22C55E] via-[#39FF14] to-[#06B6D4] text-zinc-950 shadow-[0_0_24px_rgba(57,255,20,0.34)]'
            }`}
          >
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Saving Session...</span>
              </>
            ) : isReplayMode ? (
              <>
                <Sparkles size={16} />
                <span>Finish Practice Session (Day {dayInfo.day})</span>
              </>
            ) : isRest ? (
              <>
                <Coffee size={16} />
                <span>
                  {dayInfo.day < 182
                    ? `Complete Rest Day ${dayInfo.day} & Unlock Day ${dayInfo.day + 1}`
                    : `Complete Final Day ${dayInfo.day}`}
                </span>
              </>
            ) : (
              <>
                <Sparkles size={16} />
                <span>
                  {dayInfo.day < 182
                    ? `Complete Day ${dayInfo.day} & Unlock Day ${dayInfo.day + 1}`
                    : `Complete Day 182 & Finish Program!`}
                </span>
              </>
            )}
          </button>
        )}

        {!isLocked && (
          <p className="text-[11px] text-zinc-500 text-center">
            {isReplayMode
              ? `Replay mode keeps your active Day ${unlockedDay} progression untouched.`
              : `Unlocks Day ${Math.min(182, dayInfo.day + 1)} immediately and updates your streak.`}
          </p>
        )}
      </div>

      {/* Auto-Start Glassmorphic Floating Rest Pill directly above BottomTabBar (z-40) */}
      <FloatingRestBar
        open={restState.open && !guidedOpen}
        triggerKey={restState.triggerKey}
        initialSeconds={restState.seconds}
        contextLabel={restState.label}
        primaryColor="#39FF14"
        secondaryColor="#06B6D4"
        onClose={() => setRestState((prev) => ({ ...prev, open: false }))}
      />

      {/* Full-Screen Guided Workout Player Modal (z-[9999]) */}
      {guidedOpen && (
        <Suspense fallback={null}>
          <GuidedWorkoutPlayerModal
            open={true}
            mode="handstand"
            sessionTitle={`Day ${dayInfo.day} • ${dayInfo.title}`}
            levelBadge={`Phase ${dayInfo.phase} • Week ${dayInfo.week} • Day ${dayInfo.day}/182`}
            items={guidedItems}
            onUpdateSet={(blockIdx, setIdx, patch) => {
              const block = blocks[blockIdx];
              if (!block || patch.completed === undefined) return;
              const count = Math.max(1, Number(block.sets) || 1);
              const arr = Array.from({ length: count }, (_, i) => Boolean(checkedSets[blockIdx]?.[i]));
              arr[setIdx] = Boolean(patch.completed);
              setCheckedSets((prev) => ({ ...prev, [blockIdx]: arr }));
            }}
            onCompleteWorkout={handleCompleteSession}
            onClose={() => setGuidedOpen(false)}
          />
        </Suspense>
      )}

      {/* 1-Tap Watch Form & Real YouTube Demo Modal (z-[9999]) */}
      {formModal && (
        <Suspense fallback={null}>
          <FormVideoModal
            open={true}
            onClose={() => setFormModal(null)}
            exerciseId={formModal.id}
            exerciseName={formModal.name}
            animationType="handstand"
            primaryColor="#39FF14"
            secondaryColor="#06B6D4"
          />
        </Suspense>
      )}

      {/* Celebratory Unlock / Practice Complete Modal */}
      <HandstandUnlockModal
        open={Boolean(unlockModal)}
        completedDay={unlockModal?.completedDay}
        unlockedNextDay={unlockModal?.unlockedNextDay}
        streak={unlockModal?.streak}
        isReplay={Boolean(unlockModal?.isReplay)}
        setsCompleted={unlockModal?.setsCompleted || 0}
        totalSets={unlockModal?.totalSets || 0}
        musclesTrained={unlockModal?.musclesTrained || []}
        prevXp={unlockModal?.prevXp || 0}
        onGoToNextDay={() => {
          const next = unlockModal?.unlockedNextDay;
          setUnlockModal(null);
          if (next) navigate(`/day/${next}`);
        }}
        onClose={() => {
          setUnlockModal(null);
          navigate('/');
        }}
      />

      {/* Pre-Workout Wrist Readiness Check */}
      <WristReadinessModal
        open={wristModalOpen}
        userId={user?.id}
        initialStatus={wristStatus}
        onSelectStatus={setWristStatus}
        onClose={() => setWristModalOpen(false)}
        onBackToWorkouts={() => navigate('/')}
      />

      {/* OLED Distraction-Free Gym Focus Mode Overlay (lazy-loaded on tap) */}
      {focusOpen && (
        <Suspense fallback={null}>
          <GymFocusOverlay
            open={true}
            mode="handstand"
            sessionTitle={`Day ${dayInfo.day} • ${dayInfo.title}`}
            items={focusItems}
            onToggleSet={(blockIdx, setIdx, forceVal) => {
              const block = blocks[blockIdx];
              if (!block) return;
              const count = Math.max(1, Number(block.sets) || 1);
              const arr = Array.from({ length: count }, (_, i) => Boolean(checkedSets[blockIdx]?.[i]));
              arr[setIdx] = forceVal !== undefined ? Boolean(forceVal) : !arr[setIdx];
              setCheckedSets((prev) => ({ ...prev, [blockIdx]: arr }));
            }}
            onCompleteWorkout={handleCompleteSession}
            onClose={() => setFocusOpen(false)}
          />
        </Suspense>
      )}

      {/* Form-Check Alignment Camera (lazy-loaded on tap) */}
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


export default DayDetailScreen;
