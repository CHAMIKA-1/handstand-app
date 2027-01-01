import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  History,
  Maximize2,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Settings,
  Trophy,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { StrengthFormAnimation } from '../../components/strength/StrengthFormAnimation';
import {
  DEFAULT_STRENGTH_GEAR,
  TOTAL_STRENGTH_DAYS,
  formatKg,
  getStrengthDayPlan,
  isBodyweightOnlyGear,
  normalizeStrengthGear,
} from './strengthData';
import { buildHydratedSwapExercise } from './exerciseSwaps';
import { getDayTheme } from './dayThemes';
import {
  completeStrengthWorkout,
  formatLastPerfBadge,
  getLocalLastExerciseMemory,
} from './strengthRepo';
import {
  clearProgramDayDraft,
  completeStrengthProgramDay,
  getProgramDayDraft,
  saveProgramDayDraft,
} from './strengthProgressionRepo';
import {
  InlineBlockTimer,
  PlankHoldTimer,
} from './StrengthTimerControls';
import { FloatingRestBar } from '../../components/workout/FloatingRestBar';
import { MuscleFocusCard } from '../../components/workout/MuscleFocusCard';
import { SessionRecapBanner } from '../../components/workout/SessionRecapBanner';
import { ShareWorkoutButton } from '../../components/common/ShareWorkoutButton';
import { triggerConfettiBurst } from '../../components/common/ConfettiBurst';
import { computeLiveStrengthSessionVolume } from '../analytics/fitnessWrappedEngine';
import { toLocalDateString } from '../progression/progression';
import { useLanguage } from '../i18n/LanguageContext';
import { playCompletionTone, unlockAudio, getSoundEnabled } from '../workout/audioCues';
import { triggerSetHaptic, triggerCelebrateHaptic } from '../../lib/haptics';

const GymFocusOverlay = lazy(() => import('../../components/workout/GymFocusOverlay'));
const GuidedWorkoutPlayerModal = lazy(() =>
  import('../../components/workout/GuidedWorkoutPlayerModal')
);
const FormVideoModal = lazy(() => import('../../components/common/FormVideoModal'));
const ExerciseSwapSheet = lazy(() => import('../../components/strength/ExerciseSwapSheet'));
const BreathingVisualizerModal = lazy(() =>
  import('../../components/wellness/BreathingVisualizerModal')
);

const STUDIO_CONFETTI = [
  { x: '14%', y: '18px', color: '#0D5BFF', size: 7, rot: '18deg' },
  { x: '26%', y: '34px', color: '#F59E0B', size: 6, rot: '-24deg' },
  { x: '38%', y: '14px', color: '#38BDF8', size: 6, rot: '35deg' },
  { x: '62%', y: '16px', color: '#F59E0B', size: 7, rot: '-18deg' },
  { x: '74%', y: '32px', color: '#0D5BFF', size: 6, rot: '22deg' },
  { x: '86%', y: '20px', color: '#38BDF8', size: 7, rot: '-30deg' },
];

function buildSetsForExercise(ex, draftSets) {
  if (Array.isArray(draftSets) && draftSets.length === ex.sets) {
    return draftSets;
  }
  return Array.from({ length: ex.sets }, (_, idx) => ({
    setNumber: idx + 1,
    reps: ex.defaultReps,
    weightKg: ex.defaultWeightKg,
    completed: false,
  }));
}

function buildInitialSets(exercises, savedDraft) {
  const map = {};
  for (const ex of exercises) {
    const slotKey = ex.slotKey || ex.id;
    map[slotKey] = buildSetsForExercise(ex, savedDraft?.[slotKey] || savedDraft?.[ex.id]);
  }
  return map;
}

function getStrengthFocusTags(cycleDay) {
  switch (Number(cycleDay)) {
    case 1:
      return ['Chest', 'Front/Side Delts', 'Triceps', 'Wrists', 'Abs'];
    case 2:
      return ['Lats', 'Mid-Back', 'Traps', 'Biceps', 'Grip'];
    case 3:
      return ['Quads', 'Glutes', 'Hamstrings', 'Calves', 'Core'];
    default:
      return ['Thoracic', 'Wrists', 'Hips', 'Breathwork'];
  }
}

function StrengthUnlockModal({ summary, onClose, onGoToNextDay, onOpenBreathing }) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!summary || typeof document === 'undefined') return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [summary]);

  if (!summary) return null;
  const nextPlan = getStrengthDayPlan(summary.unlockedNextDay);
  const sessionGrade = summary.setsCompleted >= summary.totalSets ? 'S' : 'A+';
  const recapMuscles =
    Array.isArray(summary.musclesTrained) && summary.musclesTrained.length > 0
      ? summary.musclesTrained
      : getStrengthFocusTags(summary.cycleDay);
  const exerciseCount = summary.exerciseCount || (summary.cycleDay === 4 ? 4 : 8);
  const thirdMetricValue =
    summary.totalVolumeKg > 0
      ? `${Math.round(summary.totalVolumeKg).toLocaleString()} kg`
      : `${Math.round((summary.durationMinutes || 20) * 7)}`;
  const thirdMetricLabel =
    summary.totalVolumeKg > 0 ? t('v8.metricTonnage') : t('v8.metricKcal');

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Workout Complete"
    >
      <div className="relative w-full max-w-sm max-h-[92dvh] overflow-y-auto bg-white rounded-[28px] p-5 border border-[#E8EDF5] shadow-2xl celebration-modal-in text-[#111827]">
        {/* Tasteful Blue & Gold Top Confetti Dots */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-16 overflow-hidden">
          {STUDIO_CONFETTI.map((dot, idx) => (
            <span
              key={idx}
              className="absolute rounded-sm opacity-75"
              style={{
                left: dot.x,
                top: dot.y,
                width: dot.size,
                height: dot.size,
                backgroundColor: dot.color,
                transform: `rotate(${dot.rot})`,
              }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close strength summary"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#F1F4F9] text-[#6B7280] hover:text-[#111827] flex items-center justify-center z-10 transition-colors"
        >
          <X size={16} />
        </button>

        <div className="relative z-10 text-center space-y-4 pt-3">
          {/* Clean Trophy Emblem */}
          <div className="w-16 h-16 mx-auto rounded-full bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center">
            <Trophy size={30} strokeWidth={2} className="text-[#D97706]" />
          </div>

          {/* Headline + Day Done + Emerald Completed Badge */}
          <div className="space-y-1.5">
            <h3 className="text-2xl font-extrabold text-[#0D5BFF] tracking-tight uppercase leading-none">
              {t('v8.workoutComplete')}
            </h3>
            <p className="text-base font-extrabold text-[#111827] tracking-tight">
              {t('v8.dayDone', { day: summary.completedDay })}
            </p>
            <div className="flex items-center justify-center pt-0.5">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                <CheckCircle2 size={13} strokeWidth={2.4} />
                <span>{summary.isReplay ? 'Replay Logged' : t('v8.completedBadge')}</span>
              </span>
            </div>
          </div>

          {/* 3 Crisp White Metric Cards: MINUTES | EXERCISES | TONNAGE / KCAL */}
          <div className="grid grid-cols-3 gap-2 tabular-nums">
            <div className="rounded-2xl bg-[#F8FAFC] border border-[#E8EDF5] p-3">
              <p className="text-lg font-extrabold text-[#111827] leading-none">
                {summary.durationMinutes || 25}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280] mt-1.5">
                {t('v8.metricMinutes')}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F8FAFC] border border-[#E8EDF5] p-3">
              <p className="text-lg font-extrabold text-[#111827] leading-none">
                {exerciseCount}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280] mt-1.5">
                {t('v8.metricExercises')}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F8FAFC] border border-[#E8EDF5] p-3">
              <p className="text-base font-extrabold text-[#111827] leading-none truncate">
                {thirdMetricValue}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280] mt-1.5">
                {thirdMetricLabel}
              </p>
            </div>
          </div>

          {/* Compact Royal Blue +XP Pill & Amber Level Pill */}
          <div className="flex items-center justify-center gap-2 flex-wrap tabular-nums">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#0D5BFF] text-xs font-bold">
              <Zap size={13} strokeWidth={2.3} />
              <span>+100 XP</span>
            </span>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FEF3C7] border border-[#F59E0B]/35 text-[#D97706] text-xs font-bold">
              <Flame size={13} strokeWidth={2.3} />
              <span>Level {summary.level}</span>
            </span>
          </div>

          {/* Clean White Session Recap (S / A+ Grade & Animated XP Bar) */}
          <SessionRecapBanner
            variant="light"
            grade={sessionGrade}
            xpEarned={100}
            prevXp={summary.prevXp || 0}
            musclesTrained={recapMuscles}
          />

          {/* Centered Official App Emblem + 1-Line Summary */}
          <div className="pt-1 flex flex-col items-center space-y-2">
            <img
              src="/images/app-logo.png"
              alt="Handstand Pro"
              className="w-16 h-16 rounded-2xl object-cover border border-[#E8EDF5] shadow-sm"
            />
            <p className="text-xs font-medium text-[#6B7280] leading-relaxed px-2">
              {summary.isReplay
                ? `Extra volume logged safely. Active progression remains on Day ${summary.unlockedNextDay}.`
                : summary.endlessMasteryUnlocked
                  ? 'All 168 Strength days completed — Endless Mastery unlocked.'
                  : `Next unlocked: Day ${summary.unlockedNextDay} — ${nextPlan.name}.`}
            </p>
          </div>

          {/* Full-Width Royal Blue CONTINUE Pill + Clean Outlined SHARE RESULTS Pill */}
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={summary.isReplay || summary.endlessMasteryUnlocked ? onClose : onGoToNextDay}
              className="w-full h-14 rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white font-bold text-base flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform"
            >
              <span>{t('v8.continueBtn')}</span>
              <ArrowRight size={18} strokeWidth={2.5} />
            </button>

            <ShareWorkoutButton
              variant="light"
              label={t('v8.shareResults')}
              eyebrow={`LEVEL ${summary.level} STRENGTH • DAY ${summary.completedDay}/168`}
              title={`DAY ${summary.completedDay} COMPLETE`}
              subtitle={summary.dayTitle || (summary.isReplay ? 'Practice Replay Session' : 'Strength Day Unlocked')}
              minutes={summary.durationMinutes || 25}
              exercises={exerciseCount}
              thirdMetricValue={thirdMetricValue}
              thirdMetricLabel={thirdMetricLabel}
              streak={Math.max(1, Number(summary.streak) || 1)}
            />

            {onOpenBreathing && (
              <button
                type="button"
                onClick={onOpenBreathing}
                className="w-full py-2 text-xs font-semibold text-[#6B7280] hover:text-[#0D5BFF] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Wind size={13} />
                <span>{t('v4.breatheBtn')} (4-7-8)</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}

function buildLastSessionMap(userId, workoutLogs = []) {
  const map = {};
  // 1. Fast per-user LocalStorage memory
  const localMem = getLocalLastExerciseMemory(userId);
  Object.entries(localMem).forEach(([exId, entry]) => {
    const label = formatLastPerfBadge(entry);
    if (label) map[exId] = label;
  });

  // 2. Supplement from synced Supabase workout logs
  for (const session of workoutLogs || []) {
    const exercises = Array.isArray(session.exercises_json) ? session.exercises_json : [];
    for (const ex of exercises) {
      if (map[ex.id]) continue;
      const doneSets = (Array.isArray(ex.sets) ? ex.sets : []).filter((s) => s.completed);
      if (doneSets.length === 0) continue;
      const avgReps = Math.round(
        doneSets.reduce((sum, s) => sum + (Number(s.reps) || 0), 0) / doneSets.length
      );
      const maxWeight = Math.max(...doneSets.map((s) => Number(s.weightKg) || 0));
      map[ex.id] = formatLastPerfBadge({
        sets: doneSets.length,
        reps: avgReps,
        weightKg: maxWeight,
        isTimed: ex.isTimed,
      });
    }
  }
  return map;
}

export function StrengthWorkoutTab({
  userId,
  programDay = 1,
  strengthProgression,
  gearConfig = DEFAULT_STRENGTH_GEAR,
  workoutLogs = [],
  handstandCompletedCount = 0,
  onWorkoutCompleted,
  onReturnToActiveDay,
  onOpenGearTab,
  onOpenLevelsTab,
  onSelectedCycleChange,
}) {
  const { t, getExerciseSubtitle } = useLanguage();
  const normalizedGear = useMemo(() => normalizeStrengthGear(gearConfig), [gearConfig]);
  const isBodyweightMode = useMemo(
    () => isBodyweightOnlyGear(normalizedGear),
    [normalizedGear]
  );
  const unlockedDay = Number(strengthProgression?.unlocked_day) || 1;
  const completedSet = useMemo(
    () =>
      new Set(
        Array.isArray(strengthProgression?.completed_days)
          ? strengthProgression.completed_days
          : []
      ),
    [strengthProgression?.completed_days]
  );

  const isEndlessReplay =
    unlockedDay >= TOTAL_STRENGTH_DAYS && completedSet.has(TOTAL_STRENGTH_DAYS);
  const isReplayMode = programDay < unlockedDay || isEndlessReplay;

  const dayPlan = useMemo(
    () => getStrengthDayPlan(programDay, normalizedGear),
    [programDay, normalizedGear]
  );
  const dayTheme = useMemo(() => getDayTheme(dayPlan.cycleDay), [dayPlan.cycleDay]);
  const isSlowTempo = dayPlan.level >= 3 && !dayPlan.isRestDay;

  // Per-session 1-tap Exercise Swaps map: { [originalExerciseId]: swappedExerciseId }
  const [swappedMap, setSwappedMap] = useState({});

  // Hydrated exercises with active swaps applied (preserving slotKey for clean set tracking)
  const activeExercises = useMemo(() => {
    return dayPlan.exercises.map((origEx) => {
      const swapTargetId = swappedMap[origEx.id];
      if (!swapTargetId || swapTargetId === origEx.id) {
        return { ...origEx, slotKey: origEx.id, originalExercise: origEx, isSwapped: false };
      }
      const hydrated = buildHydratedSwapExercise(
        swapTargetId,
        origEx,
        normalizedGear,
        dayPlan.level
      );
      return {
        ...hydrated,
        slotKey: origEx.id,
        originalExercise: origEx,
        isSwapped: true,
      };
    });
  }, [dayPlan.exercises, dayPlan.level, swappedMap, normalizedGear]);

  const lastSessionHints = useMemo(
    () => buildLastSessionMap(userId, workoutLogs),
    [userId, workoutLogs]
  );

  const [setsBySlot, setSetsBySlot] = useState(() =>
    buildInitialSets(
      dayPlan.exercises.map((e) => ({ ...e, slotKey: e.id })),
      getProgramDayDraft(userId, programDay, toLocalDateString())
    )
  );
  const [expandedAnimMap, setExpandedAnimMap] = useState({});
  const [showWarmupTimer, setShowWarmupTimer] = useState(false);

  // Auto-start Floating Rest Bar state
  const [restOpen, setRestOpen] = useState(false);
  const [restTriggerKey, setRestTriggerKey] = useState(0);
  const [restContext, setRestContext] = useState('Rest Between Sets');

  // Modals & Overlays (all lazy-loaded & portaled at z-[9999])
  const [submitting, setSubmitting] = useState(false);
  const [unlockSummary, setUnlockSummary] = useState(null);
  const [guidedOpen, setGuidedOpen] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const [formModal, setFormModal] = useState(null); // { id, name, gearBadge }
  const [swapSlot, setSwapSlot] = useState(null); // originalExercise object
  const [breatheModal, setBreatheModal] = useState({ open: false, mode: 'box' });

  const sessionStartRef = useRef(Date.now());
  const normalizedGearRef = useRef(normalizedGear);
  normalizedGearRef.current = normalizedGear;
  const prevGearKeyRef = useRef(JSON.stringify(normalizedGear));

  // Build volume map keyed by active exercise id for live tonnage computation
  const liveVolume = useMemo(() => {
    const mappedSets = {};
    for (const ex of activeExercises) {
      mappedSets[ex.id] = setsBySlot[ex.slotKey] || [];
    }
    return computeLiveStrengthSessionVolume(activeExercises, mappedSets);
  }, [activeExercises, setsBySlot]);

  useEffect(() => {
    onSelectedCycleChange?.(dayPlan.cycleDay);
  }, [dayPlan.cycleDay, onSelectedCycleChange]);

  // Reload draft & reset swaps whenever programDay or userId changes
  useEffect(() => {
    const nextPlan = getStrengthDayPlan(programDay, normalizedGearRef.current);
    setSwappedMap({});
    setSetsBySlot(
      buildInitialSets(
        nextPlan.exercises.map((e) => ({ ...e, slotKey: e.id })),
        getProgramDayDraft(userId, programDay, toLocalDateString())
      )
    );
    setExpandedAnimMap({});
    setShowWarmupTimer(false);
    setRestOpen(false);
    sessionStartRef.current = Date.now();
  }, [programDay, userId]);

  // Update uncompleted set weights cleanly when user changes My Gear
  useEffect(() => {
    const nextKey = JSON.stringify(normalizedGear);
    if (prevGearKeyRef.current === nextKey) return;
    prevGearKeyRef.current = nextKey;
    setSetsBySlot((prev) => {
      const updated = { ...prev };
      for (const ex of activeExercises) {
        const list = prev[ex.slotKey];
        if (!Array.isArray(list)) continue;
        updated[ex.slotKey] = list.map((s) =>
          s.completed ? s : { ...s, weightKg: ex.defaultWeightKg }
        );
      }
      return updated;
    });
  }, [normalizedGear, activeExercises]);

  // Persist per-day draft automatically
  useEffect(() => {
    if (!userId) return;
    saveProgramDayDraft(userId, programDay, setsBySlot, toLocalDateString());
  }, [userId, programDay, setsBySlot]);

  const { totalSets, completedSets } = useMemo(() => {
    let total = 0;
    let done = 0;
    for (const ex of activeExercises) {
      const list = setsBySlot[ex.slotKey] || [];
      total += list.length;
      done += list.filter((s) => s.completed).length;
    }
    return { totalSets: total, completedSets: done };
  }, [activeExercises, setsBySlot]);

  const updateSetPatch = (slotKey, setIndex, patch) => {
    setSetsBySlot((prev) => {
      const list = [...(prev[slotKey] || [])];
      if (!list[setIndex]) return prev;
      list[setIndex] = { ...list[setIndex], ...patch };
      return { ...prev, [slotKey]: list };
    });
  };

  const adjustSetReps = (slotKey, setIndex, delta) => {
    triggerSetHaptic();
    setSetsBySlot((prev) => {
      const list = [...(prev[slotKey] || [])];
      if (!list[setIndex]) return prev;
      const nextVal = Math.max(1, Math.min(600, (Number(list[setIndex].reps) || 0) + delta));
      list[setIndex] = { ...list[setIndex], reps: nextVal };
      return { ...prev, [slotKey]: list };
    });
  };

  const adjustSetWeight = (slotKey, setIndex, delta) => {
    triggerSetHaptic();
    setSetsBySlot((prev) => {
      const list = [...(prev[slotKey] || [])];
      if (!list[setIndex]) return prev;
      const nextVal = Math.max(
        0,
        Math.min(300, Math.round(((Number(list[setIndex].weightKg) || 0) + delta) * 2) / 2)
      );
      list[setIndex] = { ...list[setIndex], weightKg: nextVal };
      return { ...prev, [slotKey]: list };
    });
  };

  const toggleSetComplete = (exercise, setIndex) => {
    const list = setsBySlot[exercise.slotKey] || [];
    const current = list[setIndex];
    if (!current) return;
    const nextCompleted = !current.completed;

    updateSetPatch(exercise.slotKey, setIndex, { completed: nextCompleted });

    if (nextCompleted) {
      triggerSetHaptic();
    }
    if (nextCompleted && !dayPlan.isRestDay) {
      setRestContext(`${exercise.name} • Set ${setIndex + 1} done`);
      setRestOpen(true);
      setRestTriggerKey((k) => k + 1);
    }
  };

  const handleTimedHoldFinished = (exercise, secondsHeld) => {
    setSetsBySlot((prev) => {
      const list = [...(prev[exercise.slotKey] || [])];
      const nextUnfinished = list.findIndex((s) => !s.completed);
      if (nextUnfinished >= 0) {
        list[nextUnfinished] = {
          ...list[nextUnfinished],
          reps: secondsHeld,
          completed: true,
        };
      }
      return { ...prev, [exercise.slotKey]: list };
    });
    if (!dayPlan.isRestDay) {
      setRestContext(`${exercise.name} ${secondsHeld}s completed`);
      setRestOpen(true);
      setRestTriggerKey((k) => k + 1);
    }
  };

  const handleApplySwap = (origEx, targetId) => {
    setSwappedMap((prev) => ({ ...prev, [origEx.id]: targetId }));
    const nextHydrated = buildHydratedSwapExercise(
      targetId,
      origEx,
      normalizedGear,
      dayPlan.level
    );
    setSetsBySlot((prev) => {
      const curList = prev[origEx.id] || [];
      return {
        ...prev,
        [origEx.id]: curList.map((s) =>
          s.completed
            ? s
            : {
                ...s,
                reps: nextHydrated.defaultReps,
                weightKg: nextHydrated.defaultWeightKg,
              }
        ),
      };
    });
  };

  const handleResetSwap = (origEx) => {
    setSwappedMap((prev) => {
      const copy = { ...prev };
      delete copy[origEx.id];
      return copy;
    });
    setSetsBySlot((prev) => {
      const curList = prev[origEx.id] || [];
      return {
        ...prev,
        [origEx.id]: curList.map((s) =>
          s.completed
            ? s
            : {
                ...s,
                reps: origEx.defaultReps,
                weightKg: origEx.defaultWeightKg,
              }
        ),
      };
    });
  };

  const handleCompleteWorkout = async () => {
    if (!userId || submitting) return;
    unlockAudio();
    setSubmitting(true);
    try {
      let totalVolumeKg = 0;
      let totalReps = 0;
      let doneSetsCount = 0;

      const exercisesJson = activeExercises.map((ex) => {
        const mult = Number(ex.weightMultiplier) || 1;
        const mappedSets = (setsBySlot[ex.slotKey] || []).map((s) => {
          const isDone = dayPlan.isRestDay ? true : Boolean(s.completed);
          const repsVal = Number(s.reps) || 0;
          const weightVal = Number(s.weightKg) || 0;
          if (isDone) {
            doneSetsCount += 1;
            if (!ex.isTimed) {
              totalReps += repsVal;
              totalVolumeKg += repsVal * weightVal * mult;
            }
          }
          return {
            setNumber: s.setNumber,
            reps: repsVal,
            weightKg: weightVal,
            completed: isDone,
          };
        });
        return {
          id: ex.id,
          name: ex.name,
          equipment: ex.gearBadge,
          weightMultiplier: mult,
          isTimed: ex.isTimed,
          sets: mappedSets,
        };
      });

      const elapsedMin = Math.max(
        dayPlan.isRestDay ? 10 : 18,
        Math.round((Date.now() - sessionStartRef.current) / 60000)
      );

      const progRes = await completeStrengthProgramDay(userId, dayPlan.programDay);
      const logRes = await completeStrengthWorkout(userId, {
        cycleDay: dayPlan.cycleDay,
        dayTitle: dayPlan.dayTitle,
        exercisesJson,
        durationMinutes: elapsedMin,
        advanceCycle: !progRes.wasReplay,
      });

      clearProgramDayDraft(userId, dayPlan.programDay);

      if (getSoundEnabled()) playCompletionTone();
      triggerCelebrateHaptic();
      triggerConfettiBurst({
        colors: ['#0D5BFF', '#38BDF8', '#F59E0B', '#FBBF24', '#10B981'],
      });
      setRestOpen(false);
      setGuidedOpen(false);

      setUnlockSummary({
        completedDay: dayPlan.programDay,
        unlockedNextDay: progRes.unlockedNextDay,
        level: dayPlan.level,
        cycleDay: dayPlan.cycleDay,
        dayTitle: dayPlan.dayTitle,
        setsCompleted: doneSetsCount,
        totalSets: Math.max(1, totalSets),
        exerciseCount: activeExercises.length,
        totalVolumeKg,
        totalReps,
        durationMinutes: elapsedMin,
        isReplay: progRes.wasReplay,
        endlessMasteryUnlocked: progRes.endlessMasteryUnlocked,
        musclesTrained: getStrengthFocusTags(dayPlan.cycleDay),
        prevXp: handstandCompletedCount * 100 + (workoutLogs?.length || 0) * 100,
      });

      onWorkoutCompleted?.({
        ...logRes,
        progression: progRes.progression,
        wasReplay: progRes.wasReplay,
        unlockedNextDay: progRes.unlockedNextDay,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const toggleAnim = (slotKey) => {
    setExpandedAnimMap((prev) => ({ ...prev, [slotKey]: !prev[slotKey] }));
  };

  const guidedItems = useMemo(
    () =>
      activeExercises.map((ex) => ({
        slotKey: ex.slotKey,
        id: ex.id,
        name: ex.name,
        animationType: 'strength',
        totalSets: ex.sets,
        sets: setsBySlot[ex.slotKey] || [],
        repsLabel: ex.repsLabel,
        defaultReps: ex.defaultReps,
        defaultWeightKg: ex.defaultWeightKg,
        gearBadge: ex.gearBadge,
        animGearBadge: ex.animGearBadge,
        lastHint: lastSessionHints[ex.id] || '',
        isTimed: ex.isTimed,
        holdSeconds: ex.isTimed ? Number(ex.defaultReps) || 30 : 0,
        restSeconds: dayPlan.restSeconds || 75,
        primaryColor: dayTheme.primaryHex,
        secondaryColor: dayTheme.secondaryHex,
        cue: ex.shortCue || ex.cues?.[0] || '',
        muscles: ex.muscles,
        canSwap: !dayPlan.isRestDay,
      })),
    [
      activeExercises,
      setsBySlot,
      lastSessionHints,
      dayPlan.restSeconds,
      dayPlan.isRestDay,
      dayTheme.primaryHex,
      dayTheme.secondaryHex,
    ]
  );

  const focusItems = useMemo(
    () =>
      activeExercises.map((ex) => {
        const list = setsBySlot[ex.slotKey] || [];
        return {
          id: ex.id,
          name: ex.name,
          animationType: 'strength',
          totalSets: ex.sets,
          completedSets: list.map((s) => Boolean(s.completed)),
          targetLabel: `${ex.sets} × ${ex.repsLabel} • ${ex.gearBadge}`,
          holdSeconds: ex.isTimed ? Number(ex.defaultReps) || 30 : 0,
          restSeconds: dayPlan.restSeconds || 75,
          primaryColor: dayTheme.primaryHex,
          secondaryColor: dayTheme.secondaryHex,
          cue: ex.shortCue || ex.cues?.[0] || '',
        };
      }),
    [activeExercises, dayPlan.restSeconds, setsBySlot, dayTheme.primaryHex, dayTheme.secondaryHex]
  );

  const playerLevelBadge = dayPlan.tempoBadge
    ? `Lv.${dayPlan.level} • ${dayPlan.tempoBadge}`
    : `Lv.${dayPlan.level} • ${dayPlan.levelName}`;

  const formatExerciseMetaLine = (ex) => {
    if (ex.isTimed) {
      const sec = Number(ex.defaultReps) || 30;
      const m = Math.floor(sec / 60);
      const r = sec % 60;
      return `${ex.sets} × ${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    }
    const loadLabel =
      isBodyweightMode || ex.gearBadge === 'Bodyweight Mode'
        ? 'Bodyweight'
        : ex.gearBadge || 'Bodyweight';
    return `${ex.sets} × ${ex.repsLabel} • ${loadLabel}`;
  };

  return (
    <div className="space-y-4 animate-tab-enter">
      {/* V8.1 CLEAN WHITE PLAY STORE DAY PREVIEW SHEET */}
      <div className="rounded-[28px] overflow-hidden bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_4px_20px_rgba(13,91,255,0.05)] text-[var(--app-text,#111827)]">
        {/* Calming Ice-Blue Recovery Hero Banner on Day 4, or Athletic Photo Banner on Push/Pull/Legs */}
        {dayPlan.isRestDay ? (
          <div className="relative bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] dark:from-[#16233C] dark:to-[#101B33] px-5 pt-4 pb-10">
            <div className="flex items-center justify-between gap-2 mb-4">
              <button
                type="button"
                onClick={onOpenLevelsTab}
                aria-label="Open Strength Levels"
                className="h-9 px-3 rounded-full bg-white/85 border border-[#BFDBFE] text-[#0D5BFF] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-white transition-colors"
              >
                <ArrowLeft size={14} strokeWidth={2.2} />
                <span>Level {dayPlan.level}</span>
              </button>

              <span className="px-3 py-1 rounded-full bg-white/85 text-[#0D5BFF] text-[11px] font-bold">
                Active Recovery
              </span>
            </div>

            <div className="flex items-center gap-3.5">
              <img
                src="/images/focus-recovery.jpeg"
                alt="Active Recovery & Mobility"
                className="w-16 h-16 rounded-2xl object-cover border-2 border-white shadow-sm shrink-0"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0D5BFF]">
                  RECOVERY &amp; MOBILITY DAY
                </p>
                <p className="text-sm font-bold text-[#1E3A8A] leading-snug mt-0.5">
                  Decompress wrists, open shoulders &amp; reset your CNS for the next heavy cycle.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative h-48 sm:h-52 w-full overflow-hidden bg-[#111827]">
            <img
              src="/images/day-header.jpeg"
              alt={dayPlan.dayTitle}
              className="w-full h-full object-cover object-top"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(17,24,39,0.48) 0%, rgba(17,24,39,0.12) 55%, rgba(17,24,39,0.48) 100%)',
              }}
            />

            <div className="absolute inset-x-3.5 top-3.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onOpenLevelsTab}
                aria-label="Open Strength Levels"
                className="h-9 px-3 rounded-full bg-black/40 backdrop-blur-md text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-black/55 transition-colors"
              >
                <ArrowLeft size={14} strokeWidth={2.2} />
                <span>Level {dayPlan.level}</span>
              </button>

              {onOpenGearTab && (
                <button
                  type="button"
                  onClick={onOpenGearTab}
                  className="h-9 px-3 rounded-full bg-black/40 backdrop-blur-md text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-black/55 transition-colors"
                >
                  <Settings size={13} strokeWidth={2} />
                  <span>{isBodyweightMode ? t('v7.bwModeActive') : t('strength.subGear')}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Overlapping Pure White Rounded Sheet */}
        <div className="relative -mt-6 rounded-t-[28px] bg-[var(--app-surface,#FFFFFF)] px-5 pt-6 pb-6 space-y-5">
          {/* Replay Banner (Clean Studio Light) */}
          {isReplayMode && (
            <div className="rounded-2xl px-3.5 py-2.5 bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-between gap-2 text-xs">
              <span className="text-[#1E3A8A] font-semibold truncate flex items-center gap-1.5">
                <RotateCcw size={13} className="text-[#0D5BFF] shrink-0" />
                <span>Replay Mode • Active: Day {unlockedDay}</span>
              </span>
              {programDay !== unlockedDay && onReturnToActiveDay && (
                <button
                  type="button"
                  onClick={onReturnToActiveDay}
                  className="px-2.5 py-1 rounded-full bg-[#0D5BFF] text-white text-[11px] font-bold shrink-0"
                >
                  Day {unlockedDay}
                </button>
              )}
            </div>
          )}

          {/* Headline Row: DAY X + Meta + Quick Focus Icon */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-3xl font-extrabold text-[#111827] tracking-tight leading-none">
                DAY {dayPlan.programDay}
              </h2>
              <p className="text-xs font-medium text-[#6B7280] mt-1.5 truncate">
                Level {dayPlan.level} • {dayPlan.name}
                {dayPlan.tempoBadge ? ` • ${dayPlan.tempoBadge}` : ''}
              </p>
              <div className="mt-2.5 flex items-center gap-4 text-xs font-semibold text-[#6B7280] tabular-nums flex-wrap">
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={14} strokeWidth={2} className="text-[#0D5BFF]" />
                  <span>{dayPlan.isRestDay ? '~15 mins' : '~45 mins'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Flame size={14} strokeWidth={2} className="text-[#D97706]" />
                  <span>{activeExercises.length} {t('v8.exercisesTitle')}</span>
                </span>
                {liveVolume.totalVolumeKg > 0 && (
                  <span className="text-[#0D5BFF] font-bold">
                    {liveVolume.totalVolumeKg.toLocaleString()} kg
                  </span>
                )}
              </div>
            </div>

            {!dayPlan.isRestDay && (
              <button
                type="button"
                onClick={() => setFocusOpen(true)}
                aria-label={t('workout.focusMode')}
                title={t('workout.focusMode')}
                className="w-10 h-10 rounded-full bg-[#F1F4F9] border border-[#E8EDF5] text-[#111827] hover:bg-[#E8EDF5] flex items-center justify-center shrink-0 transition-colors"
              >
                <Maximize2 size={16} strokeWidth={2} />
              </button>
            )}
          </div>

          {/* PRIMARY TALL ROYAL BLUE PILL CTA */}
          <button
            type="button"
            onClick={() => {
              unlockAudio();
              triggerSetHaptic();
              setGuidedOpen(true);
            }}
            className="w-full h-14 rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white font-bold text-lg flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform duration-150"
          >
            <Play size={18} fill="currentColor" />
            <span>{t('v8.startWorkout')}</span>
          </button>

          {/* Interactive Muscle Focus Flat-Vector SVG Card */}
          <MuscleFocusCard
            focusType={
              dayPlan.cycleDay === 1
                ? 'push'
                : dayPlan.cycleDay === 2
                  ? 'pull'
                  : dayPlan.cycleDay === 3
                    ? 'legs'
                    : 'recovery'
            }
          />

          {/* EXERCISES SECTION */}
          <div className="space-y-4 pt-1">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#111827] tracking-tight">
                {t('v8.exercisesTitle')}
              </h3>
              <span className="text-xs font-bold text-[#6B7280] tabular-nums">
                {completedSets}/{totalSets} sets
              </span>
            </div>

            {/* Clean Warm Up Sub-Heading (Strength Training Days) */}
            {!dayPlan.isRestDay && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#9CA3AF] pb-1">
                  {t('v8.warmUpSection')}
                </p>
                <div className="border-t border-[#EDF0F5]">
                  <div className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[15px] font-bold text-[#111827]">
                        Joint &amp; Wrist Mobility Warm-Up
                      </p>
                      <p className="text-xs font-medium text-[#6B7280] mt-0.5 tabular-nums">
                        06:00 • Dynamic prep
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowWarmupTimer((v) => !v)}
                      className="px-3.5 py-1.5 rounded-full bg-[#F1F4F9] hover:bg-[#E8EDF5] text-[#111827] text-xs font-bold shrink-0"
                    >
                      {showWarmupTimer ? 'Hide' : 'Timer'}
                    </button>
                  </div>
                  {showWarmupTimer && (
                    <div className="pb-3 rounded-xl bg-[#0F172A] p-2 mb-2">
                      <InlineBlockTimer
                        title="Warm-up • 6 Mins"
                        subtitle="Joint circles, wrist prep & light dynamic reps"
                        durationSeconds={6 * 60}
                        accent="amber"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Training / Recovery Sub-Heading + Ultra-Clean Hairline Rows */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#9CA3AF] pb-1">
                {dayPlan.isRestDay ? 'Recovery' : t('v8.trainingSection')}
              </p>

              <div className="border-t border-[#EDF0F5]">
                {activeExercises.map((exercise) => {
                  const sets = setsBySlot[exercise.slotKey] || [];
                  const doneCount = sets.filter((s) => s.completed).length;
                  const allDone = doneCount === sets.length && sets.length > 0;
                  const isRowExpanded = Boolean(expandedAnimMap[exercise.slotKey]);
                  const lastLabel = lastSessionHints[exercise.id];

                  return (
                    <div
                      key={exercise.slotKey}
                      className="border-b border-[#EDF0F5] last:border-b-0"
                    >
                      <div className="flex items-center gap-2.5 sm:gap-3 py-3">
                        {/* Left: Clean 72x56 Studio Live Animation Thumbnail */}
                        <button
                          type="button"
                          onClick={() =>
                            setFormModal({
                              id: exercise.id,
                              name: exercise.name,
                              gearBadge: exercise.animGearBadge || exercise.gearBadge,
                            })
                          }
                          aria-label={`View form for ${exercise.name}`}
                          className="w-[70px] h-[54px] rounded-xl overflow-hidden bg-[#F8FAFC] v8-studio-stage border border-[#E8EDF5] shrink-0"
                        >
                          <StrengthFormAnimation
                            exerciseId={exercise.id}
                            exerciseName={exercise.name}
                            slowTempo={isSlowTempo}
                            showControls={false}
                            minimal={true}
                          />
                        </button>

                        {/* Center: Bold Exercise Name + Full Un-Truncated Weight Metadata Line */}
                        <button
                          type="button"
                          onClick={() =>
                            setFormModal({
                              id: exercise.id,
                              name: exercise.name,
                              gearBadge: exercise.animGearBadge || exercise.gearBadge,
                            })
                          }
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="text-[14.5px] font-bold text-[var(--app-text,#111827)] leading-snug line-clamp-2">
                            {exercise.name}
                          </p>
                          <p className="text-[13px] font-medium text-[#6B7280] mt-0.5 tabular-nums leading-snug break-words">
                            {formatExerciseMetaLine(exercise)}
                            {doneCount > 0 && (
                              <span className={allDone ? ' text-emerald-600 font-bold' : ' text-[#0D5BFF] font-bold'}>
                                {` • ${doneCount}/${sets.length}`}
                              </span>
                            )}
                          </p>
                        </button>

                        {/* Right: Compact Swap Icon + Expand Steppers Chevron */}
                        <div className="flex items-center gap-1 shrink-0">
                          {!dayPlan.isRestDay && (
                            <button
                              type="button"
                              onClick={() => setSwapSlot(exercise.originalExercise)}
                              aria-label={t('v6.swapExerciseBtn')}
                              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                                exercise.isSwapped
                                  ? 'bg-[#EFF6FF] text-[#0D5BFF]'
                                  : 'bg-[#F1F4F9] hover:bg-[#E8EDF5] text-[#6B7280] hover:text-[#111827]'
                              }`}
                            >
                              <ArrowLeftRight size={14} strokeWidth={2} />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => toggleAnim(exercise.slotKey)}
                            aria-label={isRowExpanded ? 'Hide set tracker' : 'Show set tracker'}
                            className="w-8 h-8 rounded-full bg-[#F1F4F9] hover:bg-[#E8EDF5] text-[#6B7280] hover:text-[#111827] flex items-center justify-center transition-colors"
                          >
                            {isRowExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                          </button>
                        </div>
                      </div>

                      {/* Optional Expanded Inline Manual Set Steppers / Breathing / Hold Timer */}
                      {isRowExpanded && (
                        <div className="pb-4 space-y-2.5">
                          {(getExerciseSubtitle(exercise.id) || lastLabel) && (
                            <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280]">
                              <span className="truncate">
                                {getExerciseSubtitle(exercise.id) || exercise.shortCue}
                              </span>
                              {lastLabel && (
                                <span className="inline-flex items-center gap-1 font-semibold text-[#0D5BFF] shrink-0 tabular-nums">
                                  <History size={11} />
                                  <span>{lastLabel}</span>
                                </span>
                              )}
                            </div>
                          )}

                          {isBodyweightMode && exercise.gearType !== 'bodyweight' && (
                            <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                              {t('v7.bwModeSwapHint')}
                            </p>
                          )}

                          {exercise.launchBreathing ? (
                            <button
                              type="button"
                              onClick={() => setBreatheModal({ open: true, mode: 'box' })}
                              className="w-full h-11 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#0D5BFF] font-bold text-xs flex items-center justify-center gap-2"
                            >
                              <Wind size={15} />
                              <span>Launch 4-4-4-4 Box Breathing (3 min)</span>
                            </button>
                          ) : exercise.isTimed ? (
                            <div className="rounded-xl bg-[#0F172A] p-2">
                              <PlankHoldTimer
                                title={`${exercise.name} • Hold Timer`}
                                presets={exercise.holdPresets || [30, 40, 45]}
                                defaultSeconds={exercise.defaultReps || 30}
                                onHoldCompleted={(sec) => handleTimedHoldFinished(exercise, sec)}
                              />
                            </div>
                          ) : null}

                          {/* Clean Studio Light Zero-Keyboard -/+ Steppers */}
                          <div className="space-y-1.5">
                            {sets.map((s, sIdx) => (
                              <div
                                key={s.setNumber}
                                className={`grid grid-cols-[28px_1fr_1fr_40px] gap-1.5 items-center rounded-xl px-2.5 py-1.5 border ${
                                  s.completed
                                    ? 'bg-[#EFF6FF] border-[#BFDBFE]'
                                    : 'bg-[#F8FAFC] border-[#E8EDF5]'
                                }`}
                              >
                                <span className="text-xs font-bold text-[#6B7280] tabular-nums">
                                  S{s.setNumber}
                                </span>

                                <div className="flex items-center justify-between rounded-lg bg-white border border-[#E8EDF5] p-0.5">
                                  <button
                                    type="button"
                                    onClick={() => adjustSetReps(exercise.slotKey, sIdx, exercise.isTimed ? -5 : -1)}
                                    aria-label="Decrease reps"
                                    className="w-7 h-7 rounded-md bg-[#F1F4F9] text-[#111827] flex items-center justify-center"
                                  >
                                    <Minus size={12} />
                                  </button>
                                  <span className="text-xs font-bold text-[#111827] tabular-nums px-1">
                                    {s.reps}{exercise.isTimed ? 's' : ''}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => adjustSetReps(exercise.slotKey, sIdx, exercise.isTimed ? 5 : 1)}
                                    aria-label="Increase reps"
                                    className="w-7 h-7 rounded-md bg-[#F1F4F9] text-[#111827] flex items-center justify-center"
                                  >
                                    <Plus size={12} />
                                  </button>
                                </div>

                                <div className="flex items-center justify-between rounded-lg bg-white border border-[#E8EDF5] p-0.5">
                                  <button
                                    type="button"
                                    onClick={() => adjustSetWeight(exercise.slotKey, sIdx, -0.5)}
                                    aria-label="Decrease weight"
                                    className="w-7 h-7 rounded-md bg-[#F1F4F9] text-[#111827] flex items-center justify-center"
                                  >
                                    <Minus size={12} />
                                  </button>
                                  <span className="text-xs font-bold text-[#111827] tabular-nums px-1">
                                    {Number(s.weightKg) > 0 ? `${formatKg(s.weightKg)}kg` : 'BW'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => adjustSetWeight(exercise.slotKey, sIdx, 0.5)}
                                    aria-label="Increase weight"
                                    className="w-7 h-7 rounded-md bg-[#F1F4F9] text-[#111827] flex items-center justify-center"
                                  >
                                    <Plus size={12} />
                                  </button>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => toggleSetComplete(exercise, sIdx)}
                                  aria-label={`Complete set ${s.setNumber}`}
                                  className={`ml-auto w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                                    s.completed
                                      ? 'bg-[#0D5BFF] text-white'
                                      : 'bg-white border border-[#D1D5DB] text-[#9CA3AF] hover:border-[#0D5BFF]'
                                  }`}
                                >
                                  <Check size={15} strokeWidth={2.8} />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Complete Strength Day CTA */}
          <div className="pt-2 space-y-2">
            <button
              type="button"
              onClick={handleCompleteWorkout}
              disabled={submitting}
              className="w-full h-[52px] rounded-full bg-[#111827] hover:bg-[#1F2937] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <CheckCircle2 size={16} />
              <span>
                {submitting
                  ? 'Saving Session...'
                  : isReplayMode
                    ? `Log Day ${dayPlan.programDay} Replay`
                    : dayPlan.programDay >= TOTAL_STRENGTH_DAYS
                      ? 'Complete Final Day 168'
                      : `Mark Day ${dayPlan.programDay} Complete`}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Auto-Start Glassmorphic Floating Rest Pill directly above BottomTabBar (z-40) */}
      <FloatingRestBar
        open={restOpen && !guidedOpen}
        triggerKey={restTriggerKey}
        initialSeconds={dayPlan.restSeconds || 75}
        contextLabel={restContext}
        primaryColor="#0D5BFF"
        secondaryColor="#38BDF8"
        onClose={() => setRestOpen(false)}
      />

      {/* Portaled Strength Day Unlocked Modal (z-[9999]) */}
      <StrengthUnlockModal
        summary={unlockSummary}
        onClose={() => setUnlockSummary(null)}
        onGoToNextDay={() => {
          setUnlockSummary(null);
          onReturnToActiveDay?.();
        }}
        onOpenBreathing={() => {
          setUnlockSummary(null);
          setBreatheModal({ open: true, mode: 'relax' });
        }}
      />

      {/* Full-Screen Guided Workout Player Modal (z-[9999]) */}
      {guidedOpen && (
        <Suspense fallback={null}>
          <GuidedWorkoutPlayerModal
            open={true}
            mode="strength"
            sessionTitle={dayPlan.dayTitle}
            levelBadge={playerLevelBadge}
            slowTempo={isSlowTempo}
            items={guidedItems}
            onUpdateSet={(exIdx, setIdx, patch) => {
              const ex = activeExercises[exIdx];
              if (!ex) return;
              updateSetPatch(ex.slotKey, setIdx, patch);
            }}
            onRequestSwap={(exIdx) => {
              const ex = activeExercises[exIdx];
              if (ex?.originalExercise) {
                setSwapSlot(ex.originalExercise);
              }
            }}
            onCompleteWorkout={handleCompleteWorkout}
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
            animationType="strength"
            gearBadgeLabel={formModal.gearBadge}
            slowTempo={isSlowTempo}
            primaryColor={dayTheme.primaryHex}
            secondaryColor={dayTheme.secondaryHex}
          />
        </Suspense>
      )}

      {/* 1-Tap Exercise Swap Bottom Sheet (z-[9999]) */}
      {swapSlot && (
        <Suspense fallback={null}>
          <ExerciseSwapSheet
            open={true}
            onClose={() => setSwapSlot(null)}
            originalExercise={swapSlot}
            activeExerciseId={swappedMap[swapSlot.id] || swapSlot.id}
            gearConfig={normalizedGear}
            levelNumber={dayPlan.level}
            onSelectSwap={(targetId) => handleApplySwap(swapSlot, targetId)}
            onResetOriginal={() => handleResetSwap(swapSlot)}
          />
        </Suspense>
      )}

      {/* Breathing Visualizer Modal */}
      {breatheModal.open && (
        <Suspense fallback={null}>
          <BreathingVisualizerModal
            open={true}
            initialMode={breatheModal.mode}
            onClose={() => setBreatheModal({ open: false, mode: 'box' })}
          />
        </Suspense>
      )}

      {/* OLED Distraction-Free Gym Focus Mode Overlay */}
      {focusOpen && (
        <Suspense fallback={null}>
          <GymFocusOverlay
            open={true}
            mode="strength"
            sessionTitle={dayPlan.dayTitle}
            items={focusItems}
            onToggleSet={(exIdx, setIdx, forceVal) => {
              const ex = activeExercises[exIdx];
              if (!ex) return;
              const current = setsBySlot[ex.slotKey]?.[setIdx];
              if (!current) return;
              const nextVal = forceVal !== undefined ? Boolean(forceVal) : !current.completed;
              updateSetPatch(ex.slotKey, setIdx, { completed: nextVal });
            }}
            onCompleteWorkout={handleCompleteWorkout}
            onClose={() => setFocusOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
