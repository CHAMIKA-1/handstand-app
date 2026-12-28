import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Flame,
  HeartPulse,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { StrengthFormAnimation } from '../../components/strength/StrengthFormAnimation';
import {
  EQUIPMENT_BADGE,
  STRENGTH_CYCLE_DAYS,
  STRENGTH_WINDOW_LABEL,
  getCycleDayConfig,
} from './strengthData';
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
import { playCompletionTone, unlockAudio, getSoundEnabled } from '../workout/audioCues';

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

export function StrengthWorkoutTab({
  userId,
  cycleState,
  onWorkoutCompleted,
  onSwitchCycleDay,
}) {
  const activeCycleDay = cycleState?.current_day || 1;
  const [selectedDay, setSelectedDay] = useState(activeCycleDay);
  const dayConfig = useMemo(() => getCycleDayConfig(selectedDay), [selectedDay]);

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
  const [bannerMsg, setBannerMsg] = useState('');
  const sessionStartRef = useRef(Date.now());

  // Sync selectedDay when cycle advances externally
  useEffect(() => {
    setSelectedDay(activeCycleDay);
  }, [activeCycleDay]);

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
      const exercisesJson = dayConfig.exercises.map((ex) => ({
        id: ex.id,
        name: ex.name,
        equipment: ex.equipment,
        isTimed: ex.isTimed,
        sets: (setsByExercise[ex.id] || []).map((s) => ({
          setNumber: s.setNumber,
          reps: Number(s.reps) || 0,
          weightKg: Number(s.weightKg) || 0,
          completed: dayConfig.isRestDay ? true : Boolean(s.completed),
        })),
      }));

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
      setRestOpen(false);
      setBannerMsg(
        `Day ${dayConfig.day} (${dayConfig.name}) logged! Next up: Day ${result.cycleState.current_day}. Daily Routine auto-checked.`
      );
      onWorkoutCompleted?.(result);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleAnim = (id) => {
    setExpandedAnimMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isPreviewingOtherDay = selectedDay !== activeCycleDay;

  return (
    <div className="space-y-4">
      {/* Equipment & Schedule Header Card */}
      <div className="strength-card rounded-2xl p-4 space-y-3 border border-amber-500/25">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-[10px] font-mono font-bold text-amber-300">
            <Dumbbell size={11} />
            <span>{EQUIPMENT_BADGE}</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/35 text-[10px] font-mono text-cyan-300">
            <Clock size={10} />
            <span>{STRENGTH_WINDOW_LABEL}</span>
          </span>
        </div>

        {/* 4-Day Cycle Pill Selector (D1 | D2 | D3 | D4) */}
        <div className="grid grid-cols-4 gap-1.5">
          {STRENGTH_CYCLE_DAYS.map((d) => {
            const isSelected = d.day === selectedDay;
            const isCurrentCycle = d.day === activeCycleDay;
            return (
              <button
                key={d.day}
                type="button"
                onClick={() => setSelectedDay(d.day)}
                className={`relative rounded-xl py-2 px-1.5 border text-center transition-all ${
                  isSelected
                    ? 'bg-amber-500/18 border-[#F59E0B] text-amber-200 shadow-[0_0_16px_rgba(245,158,11,0.22)]'
                    : 'bg-[#090F18]/90 border-white/10 text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                }`}
              >
                {isCurrentCycle && (
                  <span
                    className="absolute -top-1.5 right-1.5 px-1.5 py-[1px] rounded-full bg-[#06B6D4] text-zinc-950 text-[8px] font-mono font-black uppercase"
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
        <div className="flex items-end justify-between gap-3 pt-1">
          <div className="min-w-0">
            <p className="text-[10px] font-mono uppercase tracking-wider text-cyan-400">
              {isPreviewingOtherDay
                ? `Previewing Day ${selectedDay} (Active Cycle: Day ${activeCycleDay})`
                : `Active Cycle Day • Session #${(cycleState?.total_completed_sessions || 0) + 1}`}
            </p>
            <h2 className="text-base font-extrabold text-zinc-50 mt-0.5 leading-snug">
              {dayConfig.dayTitle}
            </h2>
          </div>

          {!dayConfig.isRestDay && (
            <div className="text-right shrink-0">
              <p className="text-xs font-mono font-bold text-[#F59E0B]">
                {completedSets}/{totalSets} sets
              </p>
              <p className="text-[10px] text-zinc-500">Logged today</p>
            </div>
          )}
        </div>

        {isPreviewingOtherDay && (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-cyan-950/40 border border-cyan-500/30 px-3 py-2 text-[11px] text-cyan-200">
            <span>Switched to Day {selectedDay} preview.</span>
            <button
              type="button"
              onClick={() => onSwitchCycleDay?.(selectedDay)}
              className="px-2 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 font-bold text-[10px] hover:bg-cyan-500/30 shrink-0"
            >
              Set as Active Day
            </button>
          </div>
        )}
      </div>

      {/* Completion Toast Banner */}
      {bannerMsg && (
        <div className="rounded-xl bg-emerald-950/60 border border-emerald-500/50 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-emerald-200">
          <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
          <p className="leading-snug">{bannerMsg}</p>
        </div>
      )}

      {/* DAY 4 REST DAY RECOVERY BANNER */}
      {dayConfig.isRestDay ? (
        <div className="space-y-4">
          <div className="rounded-2xl p-4 bg-gradient-to-br from-cyan-950/70 via-[#0C1420] to-amber-950/40 border border-cyan-400/45 shadow-[0_0_28px_rgba(6,182,212,0.16)] space-y-2.5">
            <div className="flex items-center gap-2 text-cyan-300 text-xs font-mono font-bold uppercase tracking-wider">
              <HeartPulse size={15} />
              <span>Full Muscle &amp; Tendon Recovery Day</span>
            </div>
            <h3 className="text-base font-extrabold text-zinc-50">
              No Heavy Lifting Today — 10 Mins Light Stretching Only
            </h3>
            <div className="rounded-xl bg-amber-500/12 border border-amber-500/40 p-3 flex items-start gap-2.5">
              <ShieldAlert size={16} className="text-[#F59E0B] shrink-0 mt-0.5" />
              <p className="text-xs text-amber-100/95 leading-relaxed">
                <strong>Handstand Tendon Reminder:</strong> Also rest your wrists &amp; shoulders from heavy
                Handstand sessions today so connective tissue rebounds stronger for Day 1 Push!
              </p>
            </div>
          </div>

          {/* 10-Min Light Full-Body Stretching Card */}
          <div className="strength-card rounded-2xl p-4 space-y-3.5 border border-cyan-500/30">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-cyan-400">
                  Day 4 Mobility Flow
                </p>
                <h3 className="text-sm font-bold text-zinc-100 mt-0.5">
                  Light Full-Body Stretching (10 mins)
                </h3>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-[10px] font-mono text-cyan-300">
                Recovery
              </span>
            </div>

            <StrengthFormAnimation
              exerciseId="rest-stretching"
              exerciseName="Light Full-Body Stretching"
              cues={dayConfig.exercises[0].cues}
              musclesLabel={dayConfig.exercises[0].muscles}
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
            accent="amber"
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
                      ? 'border-emerald-500/45 shadow-[0_0_20px_rgba(16,185,129,0.12)]'
                      : 'border-white/10'
                  }`}
                >
                  {/* Exercise Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/35 text-[10px] font-mono font-extrabold text-[#F59E0B]">
                          #{exIndex + 1}
                        </span>
                        <span className="text-[10px] font-mono text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-2 py-0.5 rounded-full">
                          {exercise.sets} × {exercise.repsLabel}
                        </span>
                        <span className="text-[10px] font-mono text-zinc-400">
                          {exercise.equipment}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-zinc-50 mt-1.5 leading-snug">
                        {exercise.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                          allDone
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                            : 'bg-zinc-900 border-white/10 text-zinc-300'
                        }`}
                      >
                        {doneCount}/{sets.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleAnim(exercise.id)}
                        aria-label={isAnimExpanded ? 'Hide form guide' : 'Show form guide'}
                        className="w-7 h-7 rounded-lg bg-zinc-900 border border-white/10 text-zinc-400 hover:text-amber-300 flex items-center justify-center"
                      >
                        {isAnimExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                    </div>
                  </div>

                  {/* Studio-Grade 2D SVG Exercise Form Animation */}
                  {isAnimExpanded && (
                    <StrengthFormAnimation
                      exerciseId={exercise.id}
                      exerciseName={exercise.name}
                      cues={exercise.cues}
                      musclesLabel={exercise.muscles}
                    />
                  )}

                  {/* Built-in Plank 45s / 60s Hold Countdown Timer */}
                  {exercise.id === 'plank' && (
                    <PlankHoldTimer onHoldCompleted={handlePlankHoldFinished} />
                  )}

                  {/* Set Logging Table */}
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
                        className={`grid grid-cols-[40px_1fr_1fr_44px] gap-2 items-center rounded-xl px-2 py-1.5 border transition-all ${
                          s.completed
                            ? 'bg-amber-500/10 border-amber-500/35'
                            : 'bg-[#080E17]/90 border-white/[0.07]'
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
                          className="w-full min-h-[34px] rounded-lg bg-zinc-950/90 border border-white/10 px-2.5 text-xs font-mono font-bold text-zinc-100 focus:outline-none focus:border-[#F59E0B]"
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
                          className="w-full min-h-[34px] rounded-lg bg-zinc-950/90 border border-white/10 px-2.5 text-xs font-mono font-bold text-cyan-200 focus:outline-none focus:border-[#06B6D4]"
                        />

                        <button
                          type="button"
                          onClick={() => toggleSetComplete(exercise, sIdx)}
                          aria-label={`Mark ${exercise.name} set ${s.setNumber} complete`}
                          className={`ml-auto w-9 h-9 rounded-xl border flex items-center justify-center transition-all ${
                            s.completed
                              ? 'bg-[#F59E0B] border-amber-300 text-zinc-950 shadow-[0_0_12px_rgba(245,158,11,0.45)]'
                              : 'bg-zinc-900 border-white/15 text-zinc-500 hover:border-amber-400/60 hover:text-amber-300'
                          }`}
                        >
                          <Check size={16} strokeWidth={2.75} />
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

      {/* COMPLETE TODAY'S WORKOUT CTA (Advances 4-Day Cycle & Auto-Checks Routine) */}
      <div className="strength-card rounded-2xl p-4 border border-amber-500/35 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-zinc-400 flex items-center gap-1.5">
            <Flame size={14} className="text-[#F59E0B]" />
            <span>Completion-based cycle progression</span>
          </span>
          <span className="font-mono text-[11px] text-cyan-300">
            Next: Day {dayConfig.day >= 4 ? 1 : dayConfig.day + 1}
          </span>
        </div>

        <button
          type="button"
          onClick={handleCompleteWorkout}
          disabled={submitting}
          className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-[#F59E0B] via-amber-400 to-[#F59E0B] text-zinc-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(245,158,11,0.35)] hover:brightness-105 active:scale-[0.99] transition-all disabled:opacity-60"
        >
          <Sparkles size={16} />
          <span>
            {submitting
              ? 'Saving Session...'
              : dayConfig.isRestDay
                ? 'Complete Rest Day & Advance to Day 1'
                : "Complete Today's Workout"}
          </span>
        </button>

        <p className="text-[11px] text-zinc-500 text-center">
          Missed days never skip a muscle group—your cycle advances only when you tap Complete.
        </p>
      </div>

      {/* Floating Smart Rest Timer */}
      <FloatingRestTimer
        open={restOpen}
        triggerKey={restTriggerKey}
        initialSeconds={75}
        contextLabel={restContext}
        onClose={() => setRestOpen(false)}
      />
    </div>
  );
}
