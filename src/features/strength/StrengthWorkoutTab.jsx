import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeftRight,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Flame,
  Gauge,
  HeartPulse,
  History,
  LockOpen,
  Maximize2,
  Minus,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Video,
  Wind,
  X,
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

const BURST_PARTICLES = [
  { tx: '-88px', ty: '-72px', color: '#F97316', size: 9 },
  { tx: '86px', ty: '-76px', color: '#06B6D4', size: 10 },
  { tx: '-105px', ty: '8px', color: '#EC4899', size: 8 },
  { tx: '104px', ty: '14px', color: '#8B5CF6', size: 9 },
  { tx: '-54px', ty: '-98px', color: '#F59E0B', size: 7 },
  { tx: '58px', ty: '-96px', color: '#10B981', size: 8 },
  { tx: '-74px', ty: '70px', color: '#38BDF8', size: 8 },
  { tx: '76px', ty: '66px', color: '#F472B6', size: 9 },
  { tx: '0px', ty: '-108px', color: '#39FF14', size: 10 },
  { tx: '0px', ty: '92px', color: '#F59E0B', size: 7 },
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
  useEffect(() => {
    if (!summary || typeof document === 'undefined') return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [summary]);

  if (!summary) return null;
  const theme = getDayTheme(summary.cycleDay);
  const nextPlan = getStrengthDayPlan(summary.unlockedNextDay);
  const sessionGrade = summary.setsCompleted >= summary.totalSets ? 'S' : 'A+';
  const recapMuscles =
    Array.isArray(summary.musclesTrained) && summary.musclesTrained.length > 0
      ? summary.musclesTrained
      : getStrengthFocusTags(summary.cycleDay);

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Strength Day Unlocked Summary"
    >
      <div className="relative w-full max-w-sm max-h-[90dvh] overflow-y-auto strength-card rounded-3xl p-5 border border-white/15 celebration-modal-in">
        <div className="pointer-events-none absolute left-1/2 top-20 -translate-x-1/2 -translate-y-1/2">
          {BURST_PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="burst-particle absolute rounded-full"
              style={{
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
                boxShadow: `0 0 12px ${p.color}`,
                '--tx': p.tx,
                '--ty': p.ty,
              }}
            />
          ))}
        </div>

        <div className={`pointer-events-none absolute inset-0 ${theme.headerAura}`} />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close strength summary"
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-xl bg-zinc-900/90 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center z-10"
        >
          <X size={15} />
        </button>

        <div className="relative z-10 text-center space-y-3 pt-2">
          <div
            className="w-16 h-16 mx-auto rounded-2xl flex items-center justify-center text-zinc-950 shadow-xl"
            style={{
              background: `linear-gradient(135deg, ${theme.primaryHex}, ${theme.secondaryHex})`,
              boxShadow: `0 0 32px ${theme.glowRgba}`,
            }}
          >
            <Award size={32} strokeWidth={2.4} />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-center gap-1.5">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/18 border border-emerald-400/50 text-[10px] font-mono font-black uppercase tracking-wider text-emerald-300">
                {summary.isReplay ? 'Replay Mode Logged ✓' : 'Strength Day Unlocked ✓'}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/18 border border-amber-400/50 text-[10px] font-mono font-black text-amber-200">
                +100 XP
              </span>
            </div>

            <h3 className="text-lg font-black text-zinc-50 leading-tight pt-0.5">
              {summary.dayTitle}
            </h3>

            {!summary.isReplay && !summary.endlessMasteryUnlocked && (
              <p className="text-xs font-extrabold text-[#39FF14] flex items-center justify-center gap-1">
                <LockOpen size={13} />
                <span>Next: Day {summary.unlockedNextDay} — {nextPlan.name} (Level {nextPlan.level})</span>
              </p>
            )}
            {summary.endlessMasteryUnlocked && !summary.isReplay && (
              <p className="text-xs font-extrabold text-yellow-300">
                All 168 Days Complete! Endless Mastery Mode Unlocked!
              </p>
            )}
            {summary.isReplay && (
              <p className="text-xs text-cyan-200">
                Extra volume &amp; XP logged safely. Your active progression stays on Day {summary.unlockedNextDay}.
              </p>
            )}
          </div>

          {/* Pro Session Recap: S / A+ Grade, Animated XP Bar & Muscles Trained */}
          <SessionRecapBanner
            grade={sessionGrade}
            xpEarned={100}
            prevXp={summary.prevXp || 0}
            musclesTrained={recapMuscles}
          />

          <div className="grid grid-cols-3 gap-2 pt-1 tabular-nums">
            <div className="rounded-xl bg-[#070C16]/90 border border-white/10 p-2.5">
              <p className="text-[9px] font-mono uppercase text-zinc-500">Sets</p>
              <p className="text-base font-mono font-black text-zinc-50 mt-0.5">
                {summary.setsCompleted}/{summary.totalSets}
              </p>
            </div>
            <div className="rounded-xl bg-[#070C16]/90 border border-white/10 p-2.5">
              <p className="text-[9px] font-mono uppercase text-zinc-500">Tonnage</p>
              <p className="text-base font-mono font-black text-[#F59E0B] mt-0.5">
                {summary.totalVolumeKg > 0
                  ? `${Math.round(summary.totalVolumeKg).toLocaleString()} kg`
                  : `${summary.totalReps} reps`}
              </p>
            </div>
            <div className="rounded-xl bg-[#070C16]/90 border border-white/10 p-2.5">
              <p className="text-[9px] font-mono uppercase text-zinc-500">XP Earned</p>
              <p className="text-base font-mono font-black text-[#39FF14] mt-0.5">
                +100
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-emerald-950/50 border border-emerald-500/40 px-3 py-2 text-[11px] text-emerald-200 flex items-center justify-center gap-1.5">
            <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
            <span>
              Synced to Weekly Strip, Muscle Recovery Map &amp; Daily Routine.
            </span>
          </div>

          <div className="space-y-2 pt-1">
            <ShareWorkoutButton
              eyebrow={`LEVEL ${summary.level} STRENGTH • DAY ${summary.completedDay}/168`}
              title={summary.dayTitle}
              subtitle={summary.isReplay ? 'Practice Replay Session (+100 XP)' : 'Strength Day Unlocked (+100 XP)'}
              statLabel="SESSION TONNAGE"
              statValue={
                summary.totalVolumeKg > 0
                  ? `${Math.round(summary.totalVolumeKg).toLocaleString()} KG`
                  : `${summary.setsCompleted}/${summary.totalSets} SETS`
              }
              secondaryStat={`${summary.setsCompleted} sets logged • ${summary.durationMinutes} min`}
              accentPrimary={theme.primaryHex}
              accentSecondary={theme.secondaryHex}
            />

            {onOpenBreathing && (
              <button
                type="button"
                onClick={onOpenBreathing}
                className="w-full min-h-[40px] rounded-xl bg-cyan-500/12 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/20 font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
              >
                <Wind size={14} />
                <span>Breathe &amp; Recover (4-7-8)</span>
              </button>
            )}

            <button
              type="button"
              onClick={summary.isReplay || summary.endlessMasteryUnlocked ? onClose : onGoToNextDay}
              className={`w-full min-h-[44px] rounded-xl font-extrabold text-sm transition-all btn-spring ${theme.gradientBtn}`}
            >
              {summary.isReplay
                ? 'Done'
                : summary.endlessMasteryUnlocked
                  ? 'Enter Endless Mastery →'
                  : `Continue to Day ${summary.unlockedNextDay} →`}
            </button>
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
  const [expandedAnimMap, setExpandedAnimMap] = useState(() => {
    const initial = {};
    for (const ex of dayPlan.exercises) initial[ex.id] = true;
    return initial;
  });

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
    const nextOpen = {};
    for (const ex of nextPlan.exercises) nextOpen[ex.id] = true;
    setExpandedAnimMap(nextOpen);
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
        colors: [dayTheme.primaryHex, dayTheme.secondaryHex, '#39FF14', '#FACC15', '#F8FAFC'],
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

  return (
    <div className="space-y-4 animate-tab-enter">
      {/* Replay Mode Banner */}
      {isReplayMode && (
        <div className="rounded-2xl px-3.5 py-2.5 bg-cyan-500/14 border border-cyan-400/45 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <RotateCcw size={14} className="text-cyan-300 shrink-0" />
            <span className="text-cyan-100 font-semibold truncate">
              Replay Mode • Active day is Day {unlockedDay}
            </span>
          </div>
          {programDay !== unlockedDay && onReturnToActiveDay && (
            <button
              type="button"
              onClick={onReturnToActiveDay}
              className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-[10px] font-mono font-bold shrink-0 btn-spring"
            >
              Day {unlockedDay} →
            </button>
          )}
        </div>
      )}

      {/* Hero Active Strength Day Card */}
      <div
        className={`relative overflow-hidden strength-card rounded-3xl p-4 sm:p-5 space-y-3 border border-t-white/25 bg-[radial-gradient(ellipse_92%_58%_at_18%_0%,rgba(245,158,11,0.16),rgba(6,182,212,0.1)_46%,rgba(8,12,20,0.96)_88%)] shadow-[0_14px_40px_rgba(0,0,0,0.55)] transition-all duration-300 ${dayTheme.borderAccent}`}
      >
        <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/65 to-transparent" />
        <div className={`pointer-events-none absolute inset-0 ${dayTheme.headerAura}`} />

        <div className="relative flex items-center justify-between gap-2 flex-wrap">
          <button
            type="button"
            onClick={onOpenLevelsTab}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-mono font-black btn-spring ${dayTheme.badgeClass}`}
          >
            <Dumbbell size={11} />
            <span>
              Level {dayPlan.level}: {dayPlan.levelName}
            </span>
          </button>

          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-zinc-950/75 border border-white/15 text-[10px] font-mono text-zinc-200 tabular-nums">
            <Clock size={10} style={{ color: dayTheme.primaryHex }} />
            <span>
              Day {dayPlan.programDay}/{TOTAL_STRENGTH_DAYS} • Cycle {dayPlan.cycleInLevel}/7
            </span>
          </span>
        </div>

        <div className="relative flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-black text-zinc-50 leading-snug">
              {dayPlan.dayTitle}
            </h2>
            <p className="text-[11px] text-zinc-300/90 mt-0.5">{dayPlan.subtitle}</p>
          </div>

          <div className="text-right tabular-nums shrink-0">
            <p
              className="text-sm font-mono font-black"
              style={{ color: dayTheme.primaryHex }}
            >
              {completedSets}/{totalSets}
            </p>
            <p className="text-[10px] text-zinc-500">Sets</p>
          </div>
        </div>

        {/* Today's Focus Micro-Strip (3-Second Clarity) */}
        <div className="relative rounded-2xl bg-[#060B14]/88 border border-white/[0.09] px-3 py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300">
              <Sparkles size={11} />
              <span>{t('v7.todaysFocus')}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-cyan-200 tabular-nums">
              <Clock size={11} className="text-cyan-400" />
              <span>{dayPlan.isRestDay ? '~15 min' : '~45 min'}</span>
            </span>
          </div>
          <div className="flex items-center flex-wrap gap-1.5">
            {getStrengthFocusTags(dayPlan.cycleDay).map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500/14 to-cyan-500/14 border border-amber-400/30 text-[10px] font-semibold text-amber-100"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Prominent Primary CTA: Start Guided Workout + Compact OLED Focus Mode */}
        <div className="relative flex items-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => {
              unlockAudio();
              triggerSetHaptic();
              setGuidedOpen(true);
            }}
            className={`flex-1 min-h-[46px] px-4 rounded-xl font-black text-sm flex items-center justify-center gap-2 btn-spring ${dayTheme.gradientBtn}`}
          >
            <Play size={16} fill="currentColor" />
            <span>{t('v6.startGuidedWorkout')}</span>
          </button>

          {!dayPlan.isRestDay && (
            <button
              type="button"
              onClick={() => setFocusOpen(true)}
              aria-label={t('workout.focusMode')}
              title={t('workout.focusMode')}
              className="min-h-[46px] px-3 rounded-xl bg-black/75 border border-white/20 text-zinc-100 hover:border-white/45 text-xs font-bold flex items-center gap-1.5 shrink-0 btn-spring"
            >
              <Maximize2 size={14} strokeWidth={2.2} />
              <span className="hidden sm:inline">{t('workout.focusMode')}</span>
            </button>
          )}
        </div>

        {/* Level Tempo / Rest / Gear Badges */}
        <div className="relative flex items-center gap-1.5 flex-wrap">
          <span className="px-2 py-0.5 rounded-lg bg-black/50 border border-white/10 text-[10px] font-mono text-zinc-300">
            {dayPlan.intensityBadge}
          </span>
          <span className="px-2 py-0.5 rounded-lg bg-black/50 border border-white/10 text-[10px] font-mono text-cyan-300">
            {dayPlan.restSeconds}s rest
          </span>
          {dayPlan.tempoBadge && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-violet-500/20 border border-violet-400/50 text-[10px] font-mono font-bold text-violet-200">
              <Gauge size={10} />
              <span>{dayPlan.tempoBadge}</span>
            </span>
          )}
          {!dayPlan.isRestDay && onOpenGearTab && (
            <button
              type="button"
              onClick={onOpenGearTab}
              className={`ml-auto px-2 py-0.5 rounded-lg border text-[10px] font-mono font-bold transition-colors inline-flex items-center gap-1 ${
                isBodyweightMode
                  ? 'bg-emerald-500/18 border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/25'
                  : 'bg-amber-500/15 border-amber-400/40 text-amber-200 hover:bg-amber-500/25'
              }`}
            >
              {isBodyweightMode ? (
                <>
                  <Flame size={10} />
                  <span>{t('v7.bwModeActive')}</span>
                </>
              ) : (
                <span>
                  My Gear: {formatKg(normalizedGear.heavy)}/{formatKg(normalizedGear.pair)}/{formatKg(normalizedGear.light)}/{formatKg(normalizedGear.plate)}kg
                </span>
              )}
            </button>
          )}
        </div>

        {/* Live Session Volume / Tonnage Bar */}
        {!dayPlan.isRestDay && (
          <div className="relative rounded-xl bg-black/45 border border-white/10 px-3 py-2 flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
            <span className="text-zinc-400 flex items-center gap-1.5">
              <Flame size={12} style={{ color: dayTheme.primaryHex }} />
              <span>{t('v4.sessionVolume')}</span>
            </span>
            <span className="font-black text-zinc-100">
              {liveVolume.totalVolumeKg > 0
                ? `${liveVolume.totalVolumeKg.toLocaleString()} kg lifted`
                : '0 kg lifted'}
              {liveVolume.bodyweightReps > 0 ? ` • ${liveVolume.bodyweightReps} BW reps` : ''}
            </span>
          </div>
        )}
      </div>

      {/* CYCLE DAY 4: ACTIVE RECOVERY & MOBILITY (4 DRILLS) */}
      {dayPlan.isRestDay ? (
        <div className="space-y-4">
          <div className="rounded-2xl p-4 bg-gradient-to-br from-emerald-950/75 via-[#0B161C] to-teal-950/60 border border-emerald-400/50 shadow-[0_0_24px_rgba(16,185,129,0.18)] space-y-2.5">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-mono font-bold uppercase tracking-wider">
              <HeartPulse size={15} />
              <span>Active Recovery &amp; Mobility (4 Drills)</span>
            </div>
            <h3 className="text-sm font-extrabold text-zinc-50">
              Zero Heavy Lifting — Restore Joints, Wrists &amp; Nervous System
            </h3>
            <div className="rounded-xl bg-amber-500/12 border border-amber-400/40 p-2.5 flex items-start gap-2">
              <ShieldAlert size={15} className="text-[#F59E0B] shrink-0 mt-0.5" />
              <p className="text-[11px] text-amber-100/95 leading-snug">
                Tendons grow stronger on recovery days. Complete these 4 gentle mobility &amp; breathing drills to unlock Day {Math.min(TOTAL_STRENGTH_DAYS, dayPlan.programDay + 1)}.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {activeExercises.map((drill, idx) => {
              const sets = setsBySlot[drill.slotKey] || [];
              const doneCount = sets.filter((s) => s.completed).length;
              const isExpanded = Boolean(expandedAnimMap[drill.slotKey]);
              return (
                <div
                  key={drill.slotKey}
                  className="strength-card rounded-2xl p-4 space-y-3 border border-emerald-400/30"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-black ${dayTheme.indexBadge}`}>
                          #{idx + 1}
                        </span>
                        <span className={`text-[10px] font-mono font-semibold border px-2 py-0.5 rounded-full ${dayTheme.repsPill}`}>
                          {drill.sets} × {drill.repsLabel}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-zinc-50 mt-1.5 leading-snug">
                        {drill.name}
                      </h3>
                      {getExerciseSubtitle(drill.id) && (
                        <p className="text-[11px] text-emerald-200/90 mt-0.5 leading-snug">
                          {getExerciseSubtitle(drill.id)}
                        </p>
                      )}
                      <p className="text-[11px] text-zinc-400 mt-1">{drill.shortCue}</p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setFormModal({
                            id: drill.id,
                            name: drill.name,
                            gearBadge: 'Recovery',
                          })
                        }
                        className="min-h-[28px] px-2 rounded-lg bg-cyan-500/12 border border-cyan-400/40 text-cyan-200 text-[10px] font-bold flex items-center gap-1 btn-spring"
                      >
                        <Video size={11} />
                        <span>{t('v6.watchForm')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleAnim(drill.slotKey)}
                        aria-label={isExpanded ? 'Hide animation' : 'Show animation'}
                        className="w-7 h-7 rounded-lg bg-zinc-900 border border-white/10 text-zinc-400 hover:text-zinc-100 flex items-center justify-center shrink-0"
                      >
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <StrengthFormAnimation
                      exerciseId={drill.id}
                      exerciseName={drill.name}
                      cues={drill.cues}
                      musclesLabel={drill.muscles}
                      gearBadgeLabel="Recovery"
                      primaryColor={dayTheme.primaryHex}
                      secondaryColor={dayTheme.secondaryHex}
                    />
                  )}

                  {drill.launchBreathing ? (
                    <button
                      type="button"
                      onClick={() => setBreatheModal({ open: true, mode: 'box' })}
                      className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#06B6D4] via-[#14B8A6] to-[#39FF14] text-zinc-950 font-black text-xs flex items-center justify-center gap-2 shadow-[0_0_18px_rgba(6,182,212,0.3)] btn-spring"
                    >
                      <Wind size={15} />
                      <span>Launch 4-4-4-4 Box Breathing Visualizer (3 min)</span>
                    </button>
                  ) : (
                    <PlankHoldTimer
                      title={`${drill.name} • Timer`}
                      presets={drill.holdPresets || [45, 60]}
                      defaultSeconds={drill.defaultReps || 45}
                      onHoldCompleted={(sec) => handleTimedHoldFinished(drill, sec)}
                    />
                  )}

                  <div className="flex items-center gap-2 flex-wrap">
                    {sets.map((s, sIdx) => (
                      <button
                        key={s.setNumber}
                        type="button"
                        onClick={() => toggleSetComplete(drill, sIdx)}
                        className={`min-h-[36px] px-3 rounded-xl border text-xs font-mono font-bold flex items-center gap-1.5 transition-all btn-spring ${
                          s.completed
                            ? `${dayTheme.checkActive} animate-check-pop`
                            : 'bg-[#080E18] border-white/15 text-zinc-300 hover:border-emerald-400/50'
                        }`}
                      >
                        <Check size={13} strokeWidth={2.8} />
                        <span>
                          Set {s.setNumber} ({drill.repsLabel})
                        </span>
                      </button>
                    ))}
                    <span className="ml-auto text-[10px] font-mono text-zinc-500 tabular-nums">
                      {doneCount}/{sets.length} done
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          <InlineBlockTimer
            title="Warm-up • 6 Mins"
            subtitle="Joint circles, wrist prep, scapular activation & light dynamic reps"
            durationSeconds={6 * 60}
            accent={dayPlan.cycleDay === 2 ? 'cyan' : 'amber'}
          />

          {/* 8 TARGETED STRENGTH EXERCISES WITH ZERO-KEYBOARD STEPPERS, WATCH FORM & SWAP */}
          <div className="space-y-4">
            {activeExercises.map((exercise, exIndex) => {
              const sets = setsBySlot[exercise.slotKey] || [];
              const doneCount = sets.filter((s) => s.completed).length;
              const allDone = doneCount === sets.length && sets.length > 0;
              const isAnimExpanded = Boolean(expandedAnimMap[exercise.slotKey]);
              const lastLabel = lastSessionHints[exercise.id];

              return (
                <div
                  key={exercise.slotKey}
                  className={`strength-card rounded-2xl p-4 space-y-3 border transition-all ${
                    allDone
                      ? 'border-emerald-400/55 shadow-[0_0_24px_rgba(16,185,129,0.16)]'
                      : 'border-white/12'
                  }`}
                >
                  {/* Exercise Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-black ${dayTheme.indexBadge}`}
                        >
                          #{exIndex + 1}
                        </span>
                        <span
                          className={`text-[10px] font-mono font-semibold border px-2 py-0.5 rounded-full ${dayTheme.repsPill}`}
                        >
                          {exercise.sets} × {exercise.repsLabel}
                        </span>
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                            exercise.gearBadge === 'Bodyweight Mode'
                              ? 'bg-emerald-500/18 border-emerald-400/50 text-emerald-200'
                              : 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                          }`}
                        >
                          {exercise.gearBadge}
                        </span>
                        {exercise.isSwapped && (
                          <span className="text-[9px] font-mono font-black uppercase px-1.5 py-0.5 rounded-full bg-fuchsia-500/18 border border-fuchsia-400/45 text-fuchsia-200">
                            Swapped
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm font-extrabold text-zinc-50 mt-1.5 leading-snug">
                        {exercise.name}
                      </h3>

                      {getExerciseSubtitle(exercise.id) && (
                        <p className="text-[11px] text-amber-200/90 mt-0.5 leading-snug">
                          {getExerciseSubtitle(exercise.id)}
                        </p>
                      )}

                      {lastLabel && (
                        <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-mono font-bold text-cyan-200 bg-cyan-500/12 border border-cyan-400/35 px-2 py-0.5 rounded-full tabular-nums">
                          <History size={10} />
                          <span>{lastLabel}</span>
                        </p>
                      )}

                      <p className="mt-1.5 text-[11px] text-zinc-300/90 bg-white/[0.04] border border-white/[0.08] rounded-lg px-2 py-1 leading-snug">
                        {exercise.shortCue}
                      </p>

                      {(isBodyweightMode || exercise.gearBadge === 'Bodyweight Mode') &&
                        exercise.gearType !== 'bodyweight' && (
                          <p className="mt-1 text-[10px] font-semibold text-emerald-300/95 bg-emerald-950/35 border border-emerald-500/35 rounded-lg px-2 py-1 leading-snug">
                            {t('v7.bwModeSwapHint')}
                          </p>
                        )}

                      {exercise.levelHint && (
                        <p className="mt-1 text-[10px] font-mono font-bold text-violet-300">
                          ★ Level {dayPlan.level}: {exercise.levelHint}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border tabular-nums ${
                          allDone
                            ? 'bg-emerald-500/20 border-emerald-400/55 text-emerald-300'
                            : 'bg-zinc-900 border-white/10 text-zinc-300'
                        }`}
                      >
                        {doneCount}/{sets.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleAnim(exercise.slotKey)}
                        aria-label={isAnimExpanded ? 'Hide form guide' : 'Show form guide'}
                        className="w-7 h-7 rounded-lg bg-zinc-900 border border-white/10 text-zinc-400 hover:text-zinc-100 flex items-center justify-center"
                      >
                        {isAnimExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                    </div>
                  </div>

                  {/* Compact Utility Row: Watch Form + 1-Tap Swap */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setFormModal({
                          id: exercise.id,
                          name: exercise.name,
                          gearBadge: exercise.animGearBadge || exercise.gearBadge,
                        })
                      }
                      className="flex-1 min-h-[34px] px-2.5 rounded-xl bg-cyan-500/12 border border-cyan-400/35 text-cyan-200 hover:bg-cyan-500/20 text-[11px] font-bold flex items-center justify-center gap-1.5 btn-spring"
                    >
                      <Video size={13} />
                      <span>{t('v6.watchForm')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSwapSlot(exercise.originalExercise)}
                      className="flex-1 min-h-[34px] px-2.5 rounded-xl bg-amber-500/12 border border-amber-400/35 text-amber-200 hover:bg-amber-500/20 text-[11px] font-bold flex items-center justify-center gap-1.5 btn-spring"
                    >
                      <ArrowLeftRight size={13} />
                      <span>{exercise.isSwapped ? t('v6.swappedBtn') : t('v6.swapExerciseBtn')}</span>
                    </button>
                  </div>

                  {/* Dedicated Pro 2D SVG Exercise Form Animation (with Slow Eccentric Tempo on Levels 3+) */}
                  {isAnimExpanded && (
                    <StrengthFormAnimation
                      exerciseId={exercise.id}
                      exerciseName={exercise.name}
                      cues={exercise.cues}
                      musclesLabel={exercise.muscles}
                      gearBadgeLabel={exercise.animGearBadge}
                      slowTempo={isSlowTempo}
                      primaryColor={dayTheme.primaryHex}
                      secondaryColor={dayTheme.secondaryHex}
                    />
                  )}

                  {/* Built-in Hold Timer for Timed Strength Exercises */}
                  {exercise.isTimed && (
                    <PlankHoldTimer
                      title={`${exercise.name} • Hold Timer`}
                      presets={exercise.holdPresets || [30, 40, 45]}
                      defaultSeconds={exercise.defaultReps || 30}
                      onHoldCompleted={(sec) => handleTimedHoldFinished(exercise, sec)}
                    />
                  )}

                  {/* Zero-Keyboard Tactile -/+ Stepper Set Logging Table */}
                  <div className="space-y-1.5 pt-1">
                    <div className="grid grid-cols-[28px_1fr_1fr_40px] gap-1.5 px-1 text-[9px] font-mono uppercase tracking-wider text-zinc-500">
                      <span>Set</span>
                      <span className="text-center">{exercise.isTimed ? 'Hold (s)' : 'Reps'}</span>
                      <span className="text-center">{exercise.unitHint || 'kg'}</span>
                      <span className="text-right">Done</span>
                    </div>

                    {sets.map((s, sIdx) => (
                      <div
                        key={s.setNumber}
                        className={`grid grid-cols-[28px_1fr_1fr_40px] gap-1.5 items-center rounded-xl px-2 py-1.5 border transition-all duration-200 ${
                          s.completed
                            ? dayTheme.rowCompleted
                            : 'bg-[#080E18]/90 border-white/[0.08]'
                        }`}
                      >
                        <span className="text-[11px] font-mono font-bold text-zinc-400">
                          S{s.setNumber}
                        </span>

                        {/* Reps / Seconds Zero-Keyboard Stepper */}
                        <div className="flex items-center justify-between rounded-lg bg-zinc-950/90 border border-white/10 p-0.5">
                          <button
                            type="button"
                            onClick={() => adjustSetReps(exercise.slotKey, sIdx, exercise.isTimed ? -5 : -1)}
                            aria-label={`Decrease set ${s.setNumber} ${exercise.isTimed ? 'seconds' : 'reps'}`}
                            className="w-7 h-7 rounded-md bg-zinc-900 hover:bg-zinc-800 text-zinc-300 flex items-center justify-center btn-spring"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="text-xs font-mono font-black text-zinc-100 tabular-nums px-1">
                            {s.reps}{exercise.isTimed ? 's' : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustSetReps(exercise.slotKey, sIdx, exercise.isTimed ? 5 : 1)}
                            aria-label={`Increase set ${s.setNumber} ${exercise.isTimed ? 'seconds' : 'reps'}`}
                            className="w-7 h-7 rounded-md bg-zinc-900 hover:bg-zinc-800 text-zinc-300 flex items-center justify-center btn-spring"
                          >
                            <Plus size={12} />
                          </button>
                        </div>

                        {/* Weight (kg) Zero-Keyboard Stepper */}
                        <div className="flex items-center justify-between rounded-lg bg-zinc-950/90 border border-white/10 p-0.5">
                          <button
                            type="button"
                            onClick={() => adjustSetWeight(exercise.slotKey, sIdx, -0.5)}
                            aria-label={`Decrease set ${s.setNumber} weight`}
                            className="w-7 h-7 rounded-md bg-zinc-900 hover:bg-zinc-800 text-cyan-300 flex items-center justify-center btn-spring"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="text-xs font-mono font-black text-cyan-200 tabular-nums px-1">
                            {Number(s.weightKg) > 0 ? formatKg(s.weightKg) : 'BW'}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustSetWeight(exercise.slotKey, sIdx, 0.5)}
                            aria-label={`Increase set ${s.setNumber} weight`}
                            className="w-7 h-7 rounded-md bg-zinc-900 hover:bg-zinc-800 text-cyan-300 flex items-center justify-center btn-spring"
                          >
                            <Plus size={12} />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleSetComplete(exercise, sIdx)}
                          aria-label={`Mark ${exercise.name} set ${s.setNumber} complete`}
                          className={`ml-auto w-9 h-9 rounded-xl border flex items-center justify-center transition-all btn-spring ${
                            s.completed
                              ? `${dayTheme.checkActive} animate-check-pop`
                              : 'bg-zinc-900 border-white/15 text-zinc-500 hover:border-white/40 hover:text-zinc-200'
                          }`}
                        >
                          <Check size={16} strokeWidth={2.8} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <InlineBlockTimer
            title="Cool-down • 5 Mins"
            subtitle="Gentle shoulder stretch, wrist decompression & calm nasal exhales"
            durationSeconds={5 * 60}
            accent="cyan"
            tone="calm"
          />
        </>
      )}

      {/* COMPLETE STRENGTH DAY CTA */}
      <div className={`strength-card rounded-2xl p-4 border space-y-2.5 ${dayTheme.borderAccent}`}>
        <div className="flex items-center justify-between text-xs gap-2">
          <span className="text-zinc-300 flex items-center gap-1.5 truncate">
            <Flame size={14} style={{ color: dayTheme.primaryHex }} className="shrink-0" />
            <span className="truncate">
              {isReplayMode ? 'Safe Replay Mode (+100 XP)' : 'Sequential Day Unlock (+100 XP)'}
            </span>
          </span>
          <span
            className="font-mono font-bold text-[11px] shrink-0"
            style={{ color: dayTheme.secondaryHex }}
          >
            {isReplayMode
              ? `Active: D${unlockedDay}`
              : dayPlan.programDay < TOTAL_STRENGTH_DAYS
                ? `Unlocks D${dayPlan.programDay + 1}`
                : 'Final Day 168'}
          </span>
        </div>

        <button
          type="button"
          onClick={handleCompleteWorkout}
          disabled={submitting}
          className={`w-full min-h-[50px] rounded-xl font-black text-sm flex items-center justify-center gap-2 hover:brightness-105 btn-spring disabled:opacity-60 ${dayTheme.gradientBtn}`}
        >
          <Sparkles size={16} />
          <span>
            {submitting
              ? 'Saving Session...'
              : isReplayMode
                ? `Log Day ${dayPlan.programDay} Replay (+100 XP)`
                : dayPlan.programDay >= TOTAL_STRENGTH_DAYS
                  ? 'Complete Final Day 168 & Unlock Endless Mastery'
                  : dayPlan.isRestDay
                    ? `Complete Recovery Day ${dayPlan.programDay} & Unlock Day ${dayPlan.programDay + 1}`
                    : `Complete Day ${dayPlan.programDay} & Unlock Day ${dayPlan.programDay + 1}`}
          </span>
        </button>

        <p className="text-[11px] text-zinc-500 text-center">
          Day {Math.min(TOTAL_STRENGTH_DAYS, dayPlan.programDay + 1)} unlocks automatically when Day {dayPlan.programDay} is finished.
        </p>
      </div>

      {/* Auto-Start Glassmorphic Floating Rest Pill directly above BottomTabBar (z-40) */}
      <FloatingRestBar
        open={restOpen && !guidedOpen}
        triggerKey={restTriggerKey}
        initialSeconds={dayPlan.restSeconds || 75}
        contextLabel={restContext}
        primaryColor={dayTheme.primaryHex}
        secondaryColor={dayTheme.secondaryHex}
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
