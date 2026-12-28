import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Flame,
  HeartPulse,
  Maximize2,
  ShieldAlert,
  Sparkles,
  Wind,
  X,
} from 'lucide-react';
import { StrengthFormAnimation } from '../../components/strength/StrengthFormAnimation';
import {
  EQUIPMENT_BADGE,
  STRENGTH_CYCLE_DAYS,
  STRENGTH_WINDOW_LABEL,
  getCycleDayConfig,
} from './strengthData';
import { getDayTheme } from './dayThemes';
import {
  getWorkoutDraft,
  saveWorkoutDraft,
  completeStrengthWorkout,
} from './strengthRepo';
import {
  InlineBlockTimer,
  PlankHoldTimer,
  FloatingRestTimer,
} from './StrengthTimerControls';
import { ShareWorkoutButton } from '../../components/common/ShareWorkoutButton';
import { triggerConfettiBurst } from '../../components/common/ConfettiBurst';
import { computeLiveStrengthSessionVolume } from '../analytics/fitnessWrappedEngine';
import { useLanguage } from '../i18n/LanguageContext';
import { playCompletionTone, unlockAudio, getSoundEnabled } from '../workout/audioCues';
import { triggerSetHaptic, triggerCelebrateHaptic } from '../../lib/haptics';

const GymFocusOverlay = lazy(() => import('../../components/workout/GymFocusOverlay'));
const BreathingVisualizerModal = lazy(() => import('../../components/wellness/BreathingVisualizerModal'));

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

function buildInitialSets(dayConfig, savedDraft) {
  const map = {};
  for (const ex of dayConfig.exercises) {
    const draftSets = savedDraft?.[ex.id];
    if (Array.isArray(draftSets) && draftSets.length === ex.sets) {
      map[ex.id] = draftSets;
    } else {
      map[ex.id] = Array.from({ length: ex.sets }, (_, idx) => ({
        setNumber: idx + 1,
        reps: ex.defaultReps,
        weightKg: ex.defaultWeightKg,
        completed: false,
      }));
    }
  }
  return map;
}

function WorkoutCelebrationModal({ summary, onClose, onOpenBreathing }) {
  if (!summary) return null;
  const theme = getDayTheme(summary.completedDay);

  return (
    <div
      className="fixed inset-0 z-[75] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Workout Completed Summary"
    >
      <div className="relative w-full max-w-sm strength-card rounded-3xl p-5 border border-white/15 overflow-hidden celebration-modal-in">
        {/* Radial visual burst particles */}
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

        {/* Top ambient glow */}
        <div className={`pointer-events-none absolute inset-0 ${theme.headerAura}`} />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close celebration summary"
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

          <div>
            <p className="text-[10px] font-mono font-black uppercase tracking-widest text-emerald-400">
              Session Crushed ✓
            </p>
            <h3 className="text-xl font-black text-zinc-50 mt-0.5 leading-tight">
              {summary.dayTitle}
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Logged to your history &amp; auto-checked in today&apos;s Daily Routine.
            </p>
          </div>

          {/* Summary KPI Grid */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="rounded-xl bg-[#070C16]/90 border border-white/10 p-2.5">
              <p className="text-[9px] font-mono uppercase text-zinc-500">Sets</p>
              <p className="text-base font-mono font-black text-zinc-50 mt-0.5">
                {summary.setsCompleted}/{summary.totalSets}
              </p>
            </div>
            <div className="rounded-xl bg-[#070C16]/90 border border-white/10 p-2.5">
              <p className="text-[9px] font-mono uppercase text-zinc-500">Volume</p>
              <p className="text-base font-mono font-black text-[#F59E0B] mt-0.5 tabular-nums">
                {summary.totalVolumeKg > 0
                  ? `${Math.round(summary.totalVolumeKg).toLocaleString()} kg`
                  : `${summary.totalReps} reps`}
              </p>
              {summary.totalVolumeKg > 0 && summary.bodyweightReps > 0 && (
                <p className="text-[9px] font-mono text-zinc-400">
                  +{summary.bodyweightReps} BW reps
                </p>
              )}
            </div>
            <div className="rounded-xl bg-[#070C16]/90 border border-white/10 p-2.5">
              <p className="text-[9px] font-mono uppercase text-zinc-500">Time</p>
              <p className="text-base font-mono font-black text-cyan-300 mt-0.5">
                {summary.durationMinutes}m
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-emerald-950/50 border border-emerald-500/40 px-3 py-2 text-xs text-emerald-200 flex items-center justify-center gap-1.5">
            <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
            <span>
              Cycle advanced to <strong>Day {summary.nextDay}</strong> • Total Sessions:{' '}
              <strong>{summary.totalSessions}</strong>
            </span>
          </div>

          <div className="space-y-2 pt-1">
            <ShareWorkoutButton
              eyebrow="4-DAY STRENGTH CYCLE"
              title={summary.dayTitle}
              subtitle="Bulk & Strength Session Crushed"
              statLabel="SETS LOGGED"
              statValue={`${summary.setsCompleted}/${summary.totalSets}`}
              secondaryStat={
                summary.totalVolumeKg > 0
                  ? `${Math.round(summary.totalVolumeKg)} kg lifted • ${summary.durationMinutes} min`
                  : `${summary.totalReps} reps • ${summary.durationMinutes} min`
              }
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
              onClick={onClose}
              className={`w-full min-h-[44px] rounded-xl font-extrabold text-sm transition-all active:scale-[0.98] ${theme.gradientBtn}`}
            >
              Continue to Day {summary.nextDay} →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function buildLastSessionMap(workoutLogs = []) {
  const map = {};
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
      map[ex.id] = ex.isTimed
        ? `Last: ${doneSets.length}×${avgReps}s`
        : maxWeight > 0
          ? `Last: ${doneSets.length}×${avgReps} @ ${maxWeight}kg`
          : `Last: ${doneSets.length}×${avgReps} BW`;
    }
  }
  return map;
}

export function StrengthWorkoutTab({
  userId,
  cycleState,
  workoutLogs = [],
  onWorkoutCompleted,
  onSwitchCycleDay,
  onSelectedDayChange,
}) {
  const { t, getExerciseSubtitle } = useLanguage();
  const activeCycleDay = cycleState?.current_day || 1;
  const [selectedDay, setSelectedDay] = useState(activeCycleDay);
  const dayConfig = useMemo(() => getCycleDayConfig(selectedDay), [selectedDay]);
  const dayTheme = useMemo(() => getDayTheme(selectedDay), [selectedDay]);
  const lastSessionHints = useMemo(() => buildLastSessionMap(workoutLogs), [workoutLogs]);

  const [setsByExercise, setSetsByExercise] = useState(() =>
    buildInitialSets(dayConfig, getWorkoutDraft(userId, selectedDay))
  );
  const [expandedAnimMap, setExpandedAnimMap] = useState(() => {
    const initial = {};
    for (const ex of dayConfig.exercises) initial[ex.id] = true;
    return initial;
  });

  // Floating Smart Rest Timer state
  const [restOpen, setRestOpen] = useState(false);
  const [restTriggerKey, setRestTriggerKey] = useState(0);
  const [restContext, setRestContext] = useState('Rest Between Sets');

  const [submitting, setSubmitting] = useState(false);
  const [celebrationSummary, setCelebrationSummary] = useState(null);
  const [focusOpen, setFocusOpen] = useState(false);
  const [breatheOpen, setBreatheOpen] = useState(false);

  const liveVolume = useMemo(
    () => computeLiveStrengthSessionVolume(dayConfig.exercises, setsByExercise),
    [dayConfig.exercises, setsByExercise]
  );
  const sessionStartRef = useRef(Date.now());

  // Sync selectedDay when cycle advances externally
  useEffect(() => {
    setSelectedDay(activeCycleDay);
  }, [activeCycleDay]);

  // Inform parent of selected day so header/theme stays unified
  useEffect(() => {
    onSelectedDayChange?.(selectedDay);
  }, [selectedDay, onSelectedDayChange]);

  // Reload draft & default open animations whenever day changes
  useEffect(() => {
    const cfg = getCycleDayConfig(selectedDay);
    setSetsByExercise(buildInitialSets(cfg, getWorkoutDraft(userId, selectedDay)));
    const nextOpen = {};
    for (const ex of cfg.exercises) nextOpen[ex.id] = true;
    setExpandedAnimMap(nextOpen);
    sessionStartRef.current = Date.now();
  }, [selectedDay, userId]);

  // Persist draft automatically
  useEffect(() => {
    if (!userId) return;
    saveWorkoutDraft(userId, selectedDay, setsByExercise);
  }, [userId, selectedDay, setsByExercise]);

  const { totalSets, completedSets } = useMemo(() => {
    let total = 0;
    let done = 0;
    for (const ex of dayConfig.exercises) {
      const list = setsByExercise[ex.id] || [];
      total += list.length;
      done += list.filter((s) => s.completed).length;
    }
    return { totalSets: total, completedSets: done };
  }, [dayConfig.exercises, setsByExercise]);

  const updateSetField = (exerciseId, setIndex, field, value) => {
    setSetsByExercise((prev) => {
      const list = [...(prev[exerciseId] || [])];
      if (!list[setIndex]) return prev;
      list[setIndex] = { ...list[setIndex], [field]: value };
      return { ...prev, [exerciseId]: list };
    });
  };

  const toggleSetComplete = (exercise, setIndex) => {
    const list = setsByExercise[exercise.id] || [];
    const current = list[setIndex];
    if (!current) return;
    const nextCompleted = !current.completed;

    updateSetField(exercise.id, setIndex, 'completed', nextCompleted);

    // Automatically launch Floating Smart Rest Timer on set check-off (non-rest day)
    if (nextCompleted) {
      triggerSetHaptic();
    }
    if (nextCompleted && !dayConfig.isRestDay) {
      setRestContext(`${exercise.name} • Set ${setIndex + 1} done`);
      setRestOpen(true);
      setRestTriggerKey((k) => k + 1);
    }
  };

  const handlePlankHoldFinished = (secondsHeld) => {
    setSetsByExercise((prev) => {
      const list = [...(prev.plank || [])];
      const nextUnfinished = list.findIndex((s) => !s.completed);
      if (nextUnfinished >= 0) {
        list[nextUnfinished] = {
          ...list[nextUnfinished],
          reps: secondsHeld,
          completed: true,
        };
      }
      return { ...prev, plank: list };
    });
    setRestContext(`Plank ${secondsHeld}s hold completed`);
    setRestOpen(true);
    setRestTriggerKey((k) => k + 1);
  };

  const handleCompleteWorkout = async () => {
    if (!userId || submitting) return;
    unlockAudio();
    setSubmitting(true);
    try {
      let totalVolumeKg = 0;
      let totalReps = 0;
      let doneSetsCount = 0;

      const exercisesJson = dayConfig.exercises.map((ex) => {
        const mappedSets = (setsByExercise[ex.id] || []).map((s) => {
          const isDone = dayConfig.isRestDay ? true : Boolean(s.completed);
          const repsVal = Number(s.reps) || 0;
          const weightVal = Number(s.weightKg) || 0;
          if (isDone) {
            doneSetsCount += 1;
            totalReps += repsVal;
            totalVolumeKg += repsVal * weightVal;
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
          equipment: ex.equipment,
          isTimed: ex.isTimed,
          sets: mappedSets,
        };
      });

      const elapsedMin = Math.max(
        dayConfig.isRestDay ? 10 : 15,
        Math.round((Date.now() - sessionStartRef.current) / 60000)
      );

      const result = await completeStrengthWorkout(userId, {
        cycleDay: dayConfig.day,
        dayTitle: dayConfig.dayTitle,
        exercisesJson,
        durationMinutes: elapsedMin,
        advanceCycle: true,
      });

      if (getSoundEnabled()) playCompletionTone();
      triggerCelebrateHaptic();
      triggerConfettiBurst({
        colors: [dayTheme.primaryHex, dayTheme.secondaryHex, '#39FF14', '#FACC15', '#F8FAFC'],
      });
      setRestOpen(false);
      setCelebrationSummary({
        completedDay: dayConfig.day,
        dayTitle: dayConfig.dayTitle,
        setsCompleted: doneSetsCount,
        totalSets: Math.max(1, totalSets),
        totalVolumeKg,
        totalReps,
        bodyweightReps: liveVolume.bodyweightReps,
        durationMinutes: elapsedMin,
        nextDay: result.cycleState.current_day,
        totalSessions: result.cycleState.total_completed_sessions || 1,
      });
      onWorkoutCompleted?.(result);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleAnim = (id) => {
    setExpandedAnimMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const focusItems = useMemo(
    () =>
      dayConfig.exercises.map((ex) => {
        const list = setsByExercise[ex.id] || [];
        return {
          id: ex.id,
          name: ex.name,
          animationType: 'strength',
          totalSets: ex.sets,
          completedSets: list.map((s) => Boolean(s.completed)),
          targetLabel: `${ex.sets} × ${ex.repsLabel}${ex.defaultWeightKg > 0 ? ` • ${ex.defaultWeightKg} kg` : ''}`,
          holdSeconds: ex.isTimed ? Number(ex.defaultReps) || 45 : 0,
          restSeconds: 75,
          primaryColor: dayTheme.primaryHex,
          secondaryColor: dayTheme.secondaryHex,
          cue: ex.cues?.[0] || '',
        };
      }),
    [dayConfig.exercises, setsByExercise, dayTheme.primaryHex, dayTheme.secondaryHex]
  );

  const isPreviewingOtherDay = selectedDay !== activeCycleDay;

  return (
    <div className="space-y-4">
      {/* Dynamic Day-Themed Equipment & Cycle Selector Card */}
      <div
        className={`relative overflow-hidden strength-card rounded-2xl p-4 space-y-3 border transition-all duration-300 ${dayTheme.borderAccent}`}
      >
        <div className={`pointer-events-none absolute inset-0 ${dayTheme.headerAura}`} />

        <div className="relative flex items-center justify-between gap-2 flex-wrap">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-mono font-bold ${dayTheme.badgeClass}`}
          >
            <Dumbbell size={11} />
            <span>{EQUIPMENT_BADGE}</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-zinc-950/70 border border-white/15 text-[10px] font-mono text-zinc-200">
            <Clock size={10} style={{ color: dayTheme.primaryHex }} />
            <span>{STRENGTH_WINDOW_LABEL}</span>
          </span>
        </div>

        {/* 4-Day Cycle Pill Selector (D1 Push | D2 Pull | D3 Legs | D4 Rest) */}
        <div className="relative grid grid-cols-4 gap-1.5">
          {STRENGTH_CYCLE_DAYS.map((d) => {
            const isSelected = d.day === selectedDay;
            const isCurrentCycle = d.day === activeCycleDay;
            const pillTheme = getDayTheme(d.day);
            return (
              <button
                key={d.day}
                type="button"
                onClick={() => setSelectedDay(d.day)}
                className={`relative rounded-xl py-2 px-1.5 border text-center transition-all duration-200 ${
                  isSelected
                    ? pillTheme.pillActive
                    : 'bg-[#080E18]/90 border-white/10 text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                }`}
              >
                {isCurrentCycle && (
                  <span
                    className={`absolute -top-1.5 right-1 px-1.5 py-[1px] rounded-full text-[8px] font-mono font-black uppercase ${pillTheme.nowBadge}`}
                    title="Your active cycle day"
                  >
                    NOW
                  </span>
                )}
                <p className="text-xs font-mono font-extrabold">{d.shortLabel}</p>
                <p className="text-[10px] font-medium truncate mt-0.5">{d.name}</p>
              </button>
            );
          })}
        </div>

        {/* Active Day Title & Completion Summary */}
        <div className="relative flex items-end justify-between gap-3 pt-1">
          <div className="min-w-0">
            <p
              className="text-[10px] font-mono font-bold uppercase tracking-wider"
              style={{ color: dayTheme.secondaryHex }}
            >
              {isPreviewingOtherDay
                ? `Previewing Day ${selectedDay} (Active Cycle: Day ${activeCycleDay})`
                : `Active Cycle Day • Session #${(cycleState?.total_completed_sessions || 0) + 1}`}
            </p>
            <h2 className="text-base font-black text-zinc-50 mt-0.5 leading-snug">
              {dayConfig.dayTitle}
            </h2>
          </div>

          {!dayConfig.isRestDay && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setFocusOpen(true)}
                className="min-h-[34px] px-2.5 rounded-xl bg-black/75 border border-white/20 text-zinc-100 hover:border-white/45 text-[11px] font-bold flex items-center gap-1.5 transition-all"
              >
                <Maximize2 size={12} strokeWidth={2.2} />
                <span>{t('workout.focusMode')}</span>
              </button>
              <div className="text-right tabular-nums">
                <p
                  className="text-xs font-mono font-black"
                  style={{ color: dayTheme.primaryHex }}
                >
                  {completedSets}/{totalSets} sets
                </p>
                <p className="text-[10px] text-zinc-500">Logged</p>
              </div>
            </div>
          )}
        </div>

        {/* Live Session Volume / Tonnage Bar */}
        {!dayConfig.isRestDay && (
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

        {isPreviewingOtherDay && (
          <div className="relative flex items-center justify-between gap-2 rounded-xl bg-zinc-950/75 border border-white/15 px-3 py-2 text-[11px] text-zinc-200">
            <span>Previewing Day {selectedDay}.</span>
            <button
              type="button"
              onClick={() => onSwitchCycleDay?.(selectedDay)}
              className={`px-2.5 py-1 rounded-lg font-bold text-[10px] shrink-0 ${dayTheme.indexBadge}`}
            >
              Set as Active Day
            </button>
          </div>
        )}
      </div>

      {/* DAY 4 REST DAY RECOVERY VIEW (Fresh Emerald & Teal) */}
      {dayConfig.isRestDay ? (
        <div className="space-y-4">
          <div className="rounded-2xl p-4 bg-gradient-to-br from-emerald-950/75 via-[#0B161C] to-teal-950/60 border border-emerald-400/50 shadow-[0_0_28px_rgba(16,185,129,0.2)] space-y-2.5">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-mono font-bold uppercase tracking-wider">
              <HeartPulse size={15} />
              <span>Full Muscle &amp; Tendon Recovery Day</span>
            </div>
            <h3 className="text-base font-extrabold text-zinc-50">
              No Heavy Lifting Today — 10 Mins Light Stretching Only
            </h3>
            <div className="rounded-xl bg-amber-500/12 border border-amber-400/45 p-3 flex items-start gap-2.5">
              <ShieldAlert size={16} className="text-[#F59E0B] shrink-0 mt-0.5" />
              <p className="text-xs text-amber-100/95 leading-relaxed">
                <strong>Handstand Tendon Reminder:</strong> Also rest your wrists &amp; shoulders from heavy
                Handstand sessions today so connective tissue rebounds stronger for Day 1 Push!
              </p>
            </div>
          </div>

          <div className="strength-card rounded-2xl p-4 space-y-3.5 border border-emerald-400/35">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-teal-300">
                  Day 4 Mobility Flow
                </p>
                <h3 className="text-sm font-bold text-zinc-100 mt-0.5">
                  Light Full-Body Stretching (10 mins)
                </h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/18 border border-emerald-400/45 text-[10px] font-mono font-bold text-emerald-300">
                Recovery
              </span>
            </div>

            <StrengthFormAnimation
              exerciseId="rest-stretching"
              exerciseName="Light Full-Body Stretching"
              cues={dayConfig.exercises[0].cues}
              musclesLabel={dayConfig.exercises[0].muscles}
              primaryColor={dayTheme.primaryHex}
              secondaryColor={dayTheme.secondaryHex}
            />

            <InlineBlockTimer
              title="10-Min Stretching Timer"
              subtitle="Gentle shoulder, wrist & hamstring mobility"
              durationSeconds={10 * 60}
              accent="cyan"
              tone="calm"
            />
          </div>
        </div>
      ) : (
        <>
          {/* WARM-UP CARD (10 MINS) */}
          <InlineBlockTimer
            title="Warm-up • 10 Mins"
            subtitle="Joint rotations, arm swings, scapular activation & light cardio"
            durationSeconds={10 * 60}
            accent={selectedDay === 2 ? 'cyan' : 'amber'}
          />

          {/* EXERCISE CARDS (6 MOVEMENTS PER DAY) */}
          <div className="space-y-4">
            {dayConfig.exercises.map((exercise, exIndex) => {
              const sets = setsByExercise[exercise.id] || [];
              const doneCount = sets.filter((s) => s.completed).length;
              const allDone = doneCount === sets.length && sets.length > 0;
              const isAnimExpanded = Boolean(expandedAnimMap[exercise.id]);

              return (
                <div
                  key={exercise.id}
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
                        <span className="text-[10px] font-mono text-zinc-400">
                          {exercise.equipment}
                        </span>
                        {lastSessionHints[exercise.id] && (
                          <span className="text-[10px] font-mono font-bold text-cyan-200 bg-cyan-500/12 border border-cyan-400/35 px-2 py-0.5 rounded-full tabular-nums">
                            {lastSessionHints[exercise.id]}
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
                      {/* Beginner 1-line exercise cue tooltip */}
                      <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-zinc-300/90 bg-white/[0.04] border border-white/[0.09] rounded-lg px-2 py-0.5 max-w-full">
                        <span className="truncate">
                          Targets: {exercise.muscles}
                          {exercise.cues?.[0] ? ` • ${exercise.cues[0]}` : ''}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                          allDone
                            ? 'bg-emerald-500/20 border-emerald-400/55 text-emerald-300'
                            : 'bg-zinc-900 border-white/10 text-zinc-300'
                        }`}
                      >
                        {doneCount}/{sets.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleAnim(exercise.id)}
                        aria-label={isAnimExpanded ? 'Hide form guide' : 'Show form guide'}
                        className="w-7 h-7 rounded-lg bg-zinc-900 border border-white/10 text-zinc-400 hover:text-zinc-100 flex items-center justify-center"
                      >
                        {isAnimExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                    </div>
                  </div>

                  {/* Studio-Grade 2D SVG Exercise Form Animation (Day-Themed!) */}
                  {isAnimExpanded && (
                    <StrengthFormAnimation
                      exerciseId={exercise.id}
                      exerciseName={exercise.name}
                      cues={exercise.cues}
                      musclesLabel={exercise.muscles}
                      primaryColor={dayTheme.primaryHex}
                      secondaryColor={dayTheme.secondaryHex}
                    />
                  )}

                  {/* Built-in Plank 45s / 60s Hold Countdown Timer */}
                  {exercise.id === 'plank' && (
                    <PlankHoldTimer onHoldCompleted={handlePlankHoldFinished} />
                  )}

                  {/* Set Logging Table with Micro-Animated Checkboxes */}
                  <div className="space-y-1.5 pt-1">
                    <div className="grid grid-cols-[40px_1fr_1fr_44px] gap-2 px-1 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                      <span>Set</span>
                      <span>{exercise.isTimed ? 'Hold (sec)' : 'Actual Reps'}</span>
                      <span>Weight (kg)</span>
                      <span className="text-right">Done</span>
                    </div>

                    {sets.map((s, sIdx) => (
                      <div
                        key={s.setNumber}
                        className={`grid grid-cols-[40px_1fr_1fr_44px] gap-2 items-center rounded-xl px-2 py-1.5 border transition-all duration-200 ${
                          s.completed
                            ? dayTheme.rowCompleted
                            : 'bg-[#080E18]/90 border-white/[0.08]'
                        }`}
                      >
                        <span className="text-xs font-mono font-bold text-zinc-400">
                          S{s.setNumber}
                        </span>

                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          max="600"
                          aria-label={`${exercise.name} set ${s.setNumber} ${exercise.isTimed ? 'seconds' : 'reps'}`}
                          value={s.reps}
                          onChange={(e) =>
                            updateSetField(
                              exercise.id,
                              sIdx,
                              'reps',
                              e.target.value === '' ? '' : Number(e.target.value)
                            )
                          }
                          className="w-full min-h-[34px] rounded-lg bg-zinc-950/90 border border-white/10 px-2.5 text-xs font-mono font-bold text-zinc-100 focus:outline-none focus:border-white/40"
                        />

                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.5"
                          min="0"
                          max="300"
                          aria-label={`${exercise.name} set ${s.setNumber} weight in kg`}
                          value={s.weightKg}
                          placeholder={exercise.defaultWeightKg > 0 ? String(exercise.defaultWeightKg) : 'BW'}
                          onChange={(e) =>
                            updateSetField(
                              exercise.id,
                              sIdx,
                              'weightKg',
                              e.target.value === '' ? '' : Number(e.target.value)
                            )
                          }
                          className="w-full min-h-[34px] rounded-lg bg-zinc-950/90 border border-white/10 px-2.5 text-xs font-mono font-bold text-cyan-200 focus:outline-none focus:border-cyan-400/60"
                        />

                        <button
                          type="button"
                          onClick={() => toggleSetComplete(exercise, sIdx)}
                          aria-label={`Mark ${exercise.name} set ${s.setNumber} complete`}
                          className={`ml-auto w-9 h-9 rounded-xl border flex items-center justify-center transition-all active:scale-90 ${
                            s.completed
                              ? `${dayTheme.checkActive} set-check-pop`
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

          {/* COOL-DOWN CARD (15 MINS) */}
          <InlineBlockTimer
            title="Cool-down • 15 Mins"
            subtitle="Static stretching, shoulder decompression & deep recovery breathing"
            durationSeconds={15 * 60}
            accent="cyan"
            tone="calm"
          />
        </>
      )}

      {/* COMPLETE TODAY'S WORKOUT CTA (Dynamic Day Gradient) */}
      <div className={`strength-card rounded-2xl p-4 border space-y-2.5 ${dayTheme.borderAccent}`}>
        <div className="flex items-center justify-between text-xs">
          <span className="text-zinc-300 flex items-center gap-1.5">
            <Flame size={14} style={{ color: dayTheme.primaryHex }} />
            <span>Completion-based cycle progression</span>
          </span>
          <span
            className="font-mono font-bold text-[11px]"
            style={{ color: dayTheme.secondaryHex }}
          >
            Next: Day {dayConfig.day >= 4 ? 1 : dayConfig.day + 1}
          </span>
        </div>

        <button
          type="button"
          onClick={handleCompleteWorkout}
          disabled={submitting}
          className={`w-full min-h-[50px] rounded-xl font-black text-sm flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-60 ${dayTheme.gradientBtn}`}
        >
          <Sparkles size={16} />
          <span>
            {submitting
              ? 'Saving Session...'
              : dayConfig.isRestDay
                ? 'Complete Rest Day & Advance to Day 1'
                : t('strength.completeWorkout')}
          </span>
        </button>

        <p className="text-[11px] text-zinc-500 text-center">
          Missed days never skip a muscle group—your cycle advances only when you tap Complete.
        </p>
      </div>

      {/* Floating Smart Rest Timer with Glowing Circular SVG Progress Ring */}
      <FloatingRestTimer
        open={restOpen}
        triggerKey={restTriggerKey}
        initialSeconds={75}
        contextLabel={restContext}
        primaryColor={dayTheme.primaryHex}
        secondaryColor={dayTheme.secondaryHex}
        onClose={() => setRestOpen(false)}
      />

      {/* Celebratory Visual Burst & Workout Summary Modal */}
      <WorkoutCelebrationModal
        summary={celebrationSummary}
        onClose={() => setCelebrationSummary(null)}
        onOpenBreathing={() => {
          setCelebrationSummary(null);
          setBreatheOpen(true);
        }}
      />

      {/* Post-Workout 4-7-8 Breathing Visualizer (lazy-loaded on tap) */}
      {breatheOpen && (
        <Suspense fallback={null}>
          <BreathingVisualizerModal
            open={true}
            initialMode="relax"
            onClose={() => setBreatheOpen(false)}
          />
        </Suspense>
      )}

      {/* OLED Distraction-Free Gym Focus Mode Overlay (lazy-loaded on tap) */}
      {focusOpen && (
        <Suspense fallback={null}>
          <GymFocusOverlay
            open={true}
            mode="strength"
            sessionTitle={dayConfig.dayTitle}
            items={focusItems}
            onToggleSet={(exIdx, setIdx, forceVal) => {
              const ex = dayConfig.exercises[exIdx];
              if (!ex) return;
              const current = setsByExercise[ex.id]?.[setIdx];
              if (!current) return;
              const nextVal = forceVal !== undefined ? Boolean(forceVal) : !current.completed;
              updateSetField(ex.id, setIdx, 'completed', nextVal);
            }}
            onCompleteWorkout={handleCompleteWorkout}
            onClose={() => setFocusOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
