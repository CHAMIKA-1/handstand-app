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
  Flame,
  Loader2,
  Lock,
  Maximize2,
  Play,
  RotateCcw,
  Settings,
  ShieldAlert,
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
  // Default collapsed for ultra-clean Play Store Day Preview; user can expand any row for manual set checks
  const [expandedRowIdx, setExpandedRowIdx] = useState({});
  const [quickToolsOpen, setQuickToolsOpen] = useState(false);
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
    setExpandedRowIdx({});
    setQuickToolsOpen(false);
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
          primaryColor: '#0D5BFF',
          secondaryColor: '#38BDF8',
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
          primaryColor: '#0D5BFF',
          secondaryColor: '#38BDF8',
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
        durationMinutes: Number(dayInfo.estimatedMinutes) || 15,
        exerciseCount: Math.max(1, blocks.length),
        musclesTrained: recapMuscles,
        prevXp: prevXpSnapshot,
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Partition blocks cleanly into Warm Up vs Training sub-groups (preserving original block indices)
  const warmupBlocks = blocks
    .map((block, idx) => ({ block, idx }))
    .filter(({ block }) => block.section === 'warmup');
  const trainingBlocks = blocks
    .map((block, idx) => ({ block, idx }))
    .filter(({ block }) => block.section !== 'warmup');

  const formatBlockMeta = (block, setCount) => {
    if (Number(block.holdSeconds) > 0) {
      const m = Math.floor(block.holdSeconds / 60);
      const r = block.holdSeconds % 60;
      const clock = `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
      return setCount > 1 ? `${setCount} × ${clock}` : clock;
    }
    if (block.reps) {
      return `${setCount} × ${block.reps}`;
    }
    return `${setCount} ${setCount === 1 ? 'set' : 'sets'}`;
  };

  const renderExerciseRow = ({ block, idx: bIdx }) => {
    const exercise = exercisesData.find((e) => e.id === block.exerciseId);
    const exerciseName = exercise?.name || block.exerciseId;
    const setCount = Math.max(1, Number(block.sets) || 1);
    const setStates = Array.from({ length: setCount }, (_, i) => Boolean(checkedSets[bIdx]?.[i]));
    const blockDoneCount = setStates.filter(Boolean).length;
    const blockAllDone = blockDoneCount === setCount;
    const isRowExpanded = Boolean(expandedRowIdx[bIdx]);
    const metaText = formatBlockMeta(block, setCount);

    return (
      <div
        key={`${block.exerciseId}-${bIdx}`}
        className="border-b border-[#EDF0F5] last:border-b-0"
      >
        <div className="flex items-center gap-3.5 py-3">
          {/* Left: Clean 72x56 Light-Studio Live Animation Thumbnail */}
          <button
            type="button"
            onClick={() => setFormModal({ id: block.exerciseId, name: exerciseName })}
            aria-label={`View form for ${exerciseName}`}
            className="w-[72px] h-[56px] rounded-xl overflow-hidden bg-[#F8FAFC] border border-[#E8EDF5] shrink-0"
          >
            <ProAthleteAnimation
              exerciseId={block.exerciseId}
              exerciseName={exerciseName}
              isPlaying={true}
              showControls={false}
              minimal={true}
            />
          </button>

          {/* Center: Bold Exercise Name + Single Muted Line (Tapping opens Form Guide) */}
          <button
            type="button"
            onClick={() => setFormModal({ id: block.exerciseId, name: exerciseName })}
            className="min-w-0 flex-1 text-left"
          >
            <p className="text-[15px] font-bold text-[#111827] leading-snug truncate">
              {exerciseName}
            </p>
            <p className="text-xs font-medium text-[#6B7280] mt-0.5 tabular-nums flex items-center gap-1.5">
              <span>{metaText}</span>
              {blockDoneCount > 0 && (
                <span className={blockAllDone ? 'text-emerald-600 font-bold' : 'text-[#0D5BFF] font-bold'}>
                  • {blockDoneCount}/{setCount}
                </span>
              )}
            </p>
          </button>

          {/* Right: Subtle Expand Manual Sets Chevron */}
          {!isLocked && (
            <button
              type="button"
              onClick={() =>
                setExpandedRowIdx((prev) => ({ ...prev, [bIdx]: !prev[bIdx] }))
              }
              aria-label={isRowExpanded ? 'Hide set tracker' : 'Show set tracker'}
              className="w-9 h-9 rounded-full bg-[#F1F4F9] hover:bg-[#E8EDF5] text-[#6B7280] hover:text-[#111827] flex items-center justify-center shrink-0 transition-colors"
            >
              {isRowExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          )}
        </div>

        {/* Optional Expanded Manual Set Tracking & Hold Timer */}
        {isRowExpanded && !isLocked && (
          <div className="pb-3.5 pl-1 space-y-2.5">
            {getExerciseSubtitle(block.exerciseId) && (
              <p className="text-xs text-[#6B7280] leading-snug">
                {getExerciseSubtitle(block.exerciseId)}
              </p>
            )}
            {Number(block.holdSeconds) > 0 && (
              <div className="rounded-xl bg-[#0F172A] p-2">
                <HandstandHoldTimer
                  durationSeconds={block.holdSeconds}
                  label={`${block.holdSeconds}s Hold Timer`}
                  onComplete={() => handleHoldComplete(bIdx, block, exerciseName)}
                />
              </div>
            )}
            <div className="grid grid-cols-3 gap-2">
              {setStates.map((checked, sIdx) => (
                <button
                  key={sIdx}
                  type="button"
                  onClick={() => toggleSet(bIdx, sIdx, block, exerciseName)}
                  className={`min-h-[40px] px-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-1.5 tabular-nums transition-colors ${
                    checked
                      ? 'bg-[#EFF6FF] border-[#0D5BFF] text-[#0D5BFF]'
                      : 'bg-[#F8FAFC] border-[#E8EDF5] text-[#111827] hover:bg-[#F1F4F9]'
                  }`}
                >
                  <span>Set {sIdx + 1}</span>
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center ${
                      checked ? 'bg-[#0D5BFF] text-white' : 'bg-white border border-[#D1D5DB] text-transparent'
                    }`}
                  >
                    <Check size={11} strokeWidth={3} />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="pb-10 -mx-4 sm:-mx-5 -mt-4 bg-[#F5F7FA] min-h-[calc(100vh-4rem)] text-[#111827]">
      {/* TOP HERO PHOTO BANNER (/images/day-header.jpeg) */}
      <div className="relative h-48 sm:h-56 w-full overflow-hidden bg-[#111827]">
        <img
          src="/images/day-header.jpeg"
          alt={`Day ${dayInfo.day} Handstand Workout`}
          className="w-full h-full object-cover object-top"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(17,24,39,0.48) 0%, rgba(17,24,39,0.12) 55%, rgba(17,24,39,0.5) 100%)',
          }}
        />

        {/* Minimal Translucent Circular Top-Left Back Button + Top-Right Wrist Check */}
        <div className="absolute inset-x-4 top-3.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="Back to Workouts"
            className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md text-white hover:bg-black/55 flex items-center justify-center transition-colors"
          >
            <ArrowLeft size={19} strokeWidth={2.2} />
          </button>

          {!isLocked && !isRest && (
            <WristReadinessBadge
              status={wristStatus}
              onClick={() => setWristModalOpen(true)}
            />
          )}
        </div>
      </div>

      {/* OVERLAPPING PURE WHITE ROUNDED SHEET */}
      <div className="relative -mt-6 rounded-t-[28px] bg-white px-5 pt-6 pb-8 shadow-sm space-y-5">
        {/* Replay / Locked Banners (Clean Studio Light) */}
        {isReplayMode && (
          <div className="rounded-2xl p-3.5 bg-[#EFF6FF] border border-[#BFDBFE] flex items-start gap-2.5 text-xs">
            <RotateCcw size={15} className="text-[#0D5BFF] shrink-0 mt-0.5" />
            <p className="text-[#1E3A8A] leading-snug">
              <strong className="font-bold">Practice Mode:</strong> Redoing Day {dayInfo.day} will keep your active progress safely on Day {unlockedDay}.
            </p>
          </div>
        )}

        {isLocked && (
          <div className="rounded-2xl p-4 bg-[#FEF2F2] border border-[#FECACA] text-center space-y-2.5">
            <div className="w-10 h-10 mx-auto rounded-full bg-white border border-[#FECACA] flex items-center justify-center text-rose-600">
              <Lock size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#111827]">Day {dayInfo.day} is Locked</h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Complete Day {prevDay} to unlock Day {dayInfo.day}.
              </p>
            </div>
            <Link
              to={`/day/${unlockedDay}`}
              className="inline-flex items-center justify-center px-4 py-2 rounded-full bg-[#0D5BFF] text-white text-xs font-bold"
            >
              Go to Day {unlockedDay}
            </Link>
          </div>
        )}

        {/* Headline Row: DAY X + Metadata + Quick Settings Button */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-3xl font-extrabold text-[#111827] tracking-tight leading-none">
              DAY {dayInfo.day}
            </h1>
            <p className="text-xs font-medium text-[#6B7280] mt-1.5 truncate">
              Phase {dayInfo.phase} • Week {dayInfo.week} • {dayInfo.title}
            </p>
            <div className="mt-2.5 flex items-center gap-4 text-xs font-semibold text-[#6B7280] tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Clock size={14} strokeWidth={2} className="text-[#0D5BFF]" />
                <span>~{dayInfo.estimatedMinutes} mins</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Flame size={14} strokeWidth={2} className="text-[#D97706]" />
                <span>{blocks.length} {t('v8.exercisesTitle')}</span>
              </span>
            </div>
          </div>

          {!isLocked && !isRest && (
            <button
              type="button"
              onClick={() => setQuickToolsOpen((v) => !v)}
              aria-label="Workout options"
              className={`w-10 h-10 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                quickToolsOpen
                  ? 'bg-[#0D5BFF] border-[#0D5BFF] text-white'
                  : 'bg-[#F1F4F9] border-[#E8EDF5] text-[#111827] hover:bg-[#E8EDF5]'
              }`}
            >
              <Settings size={17} strokeWidth={2} />
            </button>
          )}
        </div>

        {/* Collapsible Clean Quick Tools Strip (Preserves Focus Mode, Auto Timer & Form Cam) */}
        {quickToolsOpen && !isLocked && !isRest && (
          <div className="grid grid-cols-3 gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => setFocusOpen(true)}
              className="h-10 px-2 rounded-xl bg-[#F1F4F9] hover:bg-[#E8EDF5] text-[#111827] text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Maximize2 size={13} />
              <span className="truncate">{t('workout.focusMode')}</span>
            </button>
            <Link
              to={`/day/${dayInfo.day}/active`}
              onClick={playStartCue}
              className="h-10 px-2 rounded-xl bg-[#F1F4F9] hover:bg-[#E8EDF5] text-[#111827] text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Timer size={13} />
              <span className="truncate">Auto Timer</span>
            </Link>
            <button
              type="button"
              onClick={() => setFormCamOpen(true)}
              className="h-10 px-2 rounded-xl bg-[#F1F4F9] hover:bg-[#E8EDF5] text-[#111827] text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Video size={13} />
              <span className="truncate">{t('v4.formCam')}</span>
            </button>
          </div>
        )}

        {/* PRIMARY TALL ROYAL BLUE PILL CTA */}
        {!isLocked && !isRest && !isTest && (
          <button
            type="button"
            onClick={() => {
              unlockAudio();
              triggerSetHaptic();
              setGuidedOpen(true);
            }}
            className="w-full h-14 rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white font-bold text-lg flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform"
          >
            <Play size={18} fill="currentColor" />
            <span>{t('v8.startWorkout')}</span>
          </button>
        )}

        {!isLocked && isTest && (
          <Link
            to={`/phase-test/${dayInfo.phase}`}
            className="w-full h-14 rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white font-bold text-base flex items-center justify-center gap-2 shadow-sm"
          >
            <Award size={18} />
            <span>Phase {dayInfo.phase} Benchmark Test</span>
          </Link>
        )}

        {/* EXERCISES LIST (Warm Up + Training) */}
        <div className="space-y-4 pt-1">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#111827] tracking-tight">
              {t('v8.exercisesTitle')}
            </h2>
            {!isLocked && totalSets > 0 && (
              <span className="text-xs font-bold text-[#6B7280] tabular-nums">
                {doneSets}/{totalSets} sets
              </span>
            )}
          </div>

          {warmupBlocks.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#9CA3AF] pb-1">
                {t('v8.warmUpSection')}
              </p>
              <div className="border-t border-[#EDF0F5]">
                {warmupBlocks.map(renderExerciseRow)}
              </div>
            </div>
          )}

          {trainingBlocks.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#9CA3AF] pb-1">
                {isRest ? 'Recovery' : t('v8.trainingSection')}
              </p>
              <div className="border-t border-[#EDF0F5]">
                {trainingBlocks.map(renderExerciseRow)}
              </div>
            </div>
          )}
        </div>

        {/* Subtle Safety Line */}
        <div className="rounded-2xl bg-[#F8FAFC] border border-[#E8EDF5] px-3.5 py-3 flex items-start gap-2.5 text-xs text-[#6B7280]">
          <ShieldAlert size={15} className="text-[#D97706] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Warm up wrists thoroughly. Stop immediately if you feel sharp joint or tendon pain.
          </p>
        </div>

        {/* Bottom Complete Day CTA */}
        {!isLocked && (
          <div className="pt-1 space-y-2">
            <button
              type="button"
              onClick={handleCompleteSession}
              disabled={submitting}
              className="w-full h-[52px] rounded-full bg-[#111827] hover:bg-[#1F2937] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Saving Session...</span>
                </>
              ) : isReplayMode ? (
                <>
                  <CheckCircle2 size={16} />
                  <span>Finish Practice (Day {dayInfo.day})</span>
                </>
              ) : isRest ? (
                <>
                  <Coffee size={16} />
                  <span>
                    {dayInfo.day < 182
                      ? `Complete Rest Day ${dayInfo.day}`
                      : `Complete Final Day ${dayInfo.day}`}
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} />
                  <span>
                    {dayInfo.day < 182
                      ? `Mark Day ${dayInfo.day} Complete`
                      : `Complete Final Day 182`}
                  </span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Auto-Start Glassmorphic Floating Rest Pill directly above BottomTabBar (z-40) */}
      <FloatingRestBar
        open={restState.open && !guidedOpen}
        triggerKey={restState.triggerKey}
        initialSeconds={restState.seconds}
        contextLabel={restState.label}
        primaryColor="#0D5BFF"
        secondaryColor="#38BDF8"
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
            primaryColor="#0D5BFF"
            secondaryColor="#38BDF8"
          />
        </Suspense>
      )}

      {/* Celebratory Clean White Workout Complete Modal */}
      <HandstandUnlockModal
        open={Boolean(unlockModal)}
        completedDay={unlockModal?.completedDay}
        unlockedNextDay={unlockModal?.unlockedNextDay}
        streak={unlockModal?.streak}
        isReplay={Boolean(unlockModal?.isReplay)}
        setsCompleted={unlockModal?.setsCompleted || 0}
        totalSets={unlockModal?.totalSets || 0}
        durationMinutes={unlockModal?.durationMinutes || Number(dayInfo.estimatedMinutes) || 15}
        exerciseCount={unlockModal?.exerciseCount || blocks.length}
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
