import { Link } from 'react-router-dom';
import {
  Play,
  Clock,
  Flame,
  Dumbbell,
  Coffee,
  Award,
  Loader2,
  Sparkles,
  Timer,
  Trophy,
} from 'lucide-react';
import phases from '../../data/phases.json';
import exercisesData from '../../data/exercises.json';
import { useLanguage } from '../i18n/LanguageContext';

function getExerciseName(id) {
  return exercisesData.find((e) => e.id === id)?.name || id;
}

function deriveHandstandFocusTags(blocks = [], isRest = false) {
  if (isRest) return ['Mobility', 'Wrists', 'Recovery'];
  const tags = [];
  const add = (label) => {
    if (!tags.includes(label)) tags.push(label);
  };
  for (const b of blocks) {
    const id = String(b?.exerciseId || '').toLowerCase();
    if (id.includes('wrist')) add('Wrists');
    if (id.includes('plank') || id.includes('hollow') || id.includes('arch') || id.includes('core')) {
      add('Core');
    }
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
  if (tags.length === 0) return ['Shoulders', 'Core', 'Wrists'];
  return tags.slice(0, 4);
}

export function TodayCard({
  dayInfo,
  progression,
  completedCount = 0,
  onCompleteRestDay,
  onOpenFreestanding,
  isRestCompleting = false,
}) {
  const { t } = useLanguage();
  if (!dayInfo) return null;

  const phaseDef = phases.find((p) => p.phase === Number(dayInfo.phase)) || phases[0];
  const isRest = dayInfo.type === 'rest';
  const isTest = dayInfo.type === 'test';
  const streak = progression?.current_streak || 0;
  const blocks = dayInfo.blocks || [];
  const exerciseCount = blocks.length;
  const overallPct = Math.min(100, Math.round((completedCount / 182) * 100));
  const phaseTarget =
    phaseDef?.tests?.map((tItem) => tItem.label).join(' & ') || 'Master inverted control & alignment';
  const focusTags = deriveHandstandFocusTags(blocks, isRest);

  return (
    <div className="pro-card rounded-3xl p-5 relative overflow-hidden border border-emerald-400/35 border-t-white/25 bg-[radial-gradient(ellipse_92%_58%_at_18%_0%,rgba(245,158,11,0.14),rgba(6,182,212,0.11)_44%,rgba(8,12,20,0.96)_86%)] shadow-[0_14px_40px_rgba(0,0,0,0.55),0_0_28px_rgba(57,255,20,0.08)]">
      {/* Crisp 1px top specular highlight */}
      <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/60 to-transparent" />
      {/* Subtle GPU-light ambient studio glow */}
      <div className="pointer-events-none absolute -top-14 -right-14 w-44 h-44 rounded-full bg-gradient-to-br from-[#F59E0B]/16 via-[#39FF14]/15 to-[#06B6D4]/18 blur-3xl" />

      {/* Top Row: TODAY'S WORKOUT badge + Streak */}
      <div className="relative flex items-center justify-between gap-2 mb-3">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/50 text-[10px] font-mono font-black uppercase tracking-wider text-neon">
          <span className="w-2 h-2 rounded-full bg-neon animate-pulse shadow-[0_0_8px_#39FF14]" />
          <span>{t('workout.todaysWorkout')}</span>
        </span>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#070C14]/90 border border-white/10 font-mono text-[11px] font-bold text-orange-300 shrink-0">
          <Flame size={13} className="text-orange-400 fill-orange-400" />
          <span>{`${streak}d streak`}</span>
        </div>
      </div>

      {/* Phase / Week / Day Headline */}
      <div className="relative space-y-1">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-mono font-bold text-cyan-300">
            {`Phase ${dayInfo.phase}: ${phaseDef?.name || 'Foundation'}`}
          </span>
          <span className="font-mono font-black text-zinc-200 shrink-0">
            {`Day ${dayInfo.day} / 182`}
          </span>
        </div>
        <h2 className="text-xl font-black text-zinc-50 leading-snug">
          {`Week ${dayInfo.week} • ${dayInfo.title}`}
        </h2>
      </div>

      {/* Today's Focus Micro-Strip (3-Second Clarity) */}
      <div className="relative mt-3 rounded-2xl bg-[#060B14]/88 border border-white/[0.09] px-3 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300">
            <Sparkles size={11} />
            <span>{t('v7.todaysFocus')}</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-cyan-200 tabular-nums">
            <Clock size={11} className="text-cyan-400" />
            <span>{`~${dayInfo.estimatedMinutes} min`}</span>
          </span>
        </div>
        <div className="flex items-center flex-wrap gap-1.5">
          {focusTags.map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500/14 to-cyan-500/14 border border-amber-400/30 text-[10px] font-semibold text-amber-100"
            >
              {tag}
            </span>
          ))}
          <span className="px-2 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-[10px] font-mono text-zinc-300">
            {`${exerciseCount} ${isRest ? 'mobility drills' : 'drills'}`}
          </span>
        </div>
      </div>

      {/* Progress Track */}
      <div className="relative mt-3 space-y-1">
        <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
          <span>{t('workout.sixMonthProgress')}</span>
          <span className="text-emerald-300 font-bold">
            {`${completedCount}/182 days (${overallPct}%)`}
          </span>
        </div>
        <div className="h-2 rounded-full bg-zinc-900/90 overflow-hidden border border-white/5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#06B6D4] via-[#22C55E] to-[#39FF14] transition-all duration-500"
            style={{ width: `${Math.max(overallPct, 2)}%` }}
          />
        </div>
      </div>

      {/* Phase Milestone Target */}
      <div className="relative mt-3 flex items-center flex-wrap gap-2 text-xs">
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-400/35 text-amber-200 text-[11px] font-medium truncate max-w-full">
          <Trophy size={12} className="text-amber-400 shrink-0" />
          <span className="truncate">{phaseTarget}</span>
        </span>
      </div>

      {/* Clean Exercise Preview */}
      {blocks.length > 0 && (
        <div className="relative mt-3.5 grid grid-cols-1 gap-1.5">
          {blocks.slice(0, 3).map((b, i) => (
            <div
              key={`${b.exerciseId}-${i}`}
              className="flex items-center justify-between gap-2 bg-[#070C14]/80 border border-white/[0.08] rounded-xl px-3 py-2 text-xs"
            >
              <span className="text-zinc-200 font-semibold truncate">
                {`${i + 1}. ${getExerciseName(b.exerciseId)}`}
              </span>
              <span className="font-mono text-[11px] font-bold text-cyan-300 shrink-0">
                {b.holdSeconds
                  ? `${b.sets || 1}×${b.holdSeconds}s`
                  : b.reps
                    ? `${b.sets || 1}×${b.reps}`
                    : `${b.sets || 1} sets`}
              </span>
            </div>
          ))}
          {blocks.length > 3 && (
            <p className="text-[11px] font-mono text-zinc-400 pl-1">
              {`+ ${blocks.length - 3} more exercises inside Day ${dayInfo.day}`}
            </p>
          )}
        </div>
      )}

      {/* Primary Action Buttons */}
      <div className="relative mt-4 pt-3.5 border-t border-white/10 space-y-2">
        {isRest ? (
          <button
            type="button"
            onClick={() => onCompleteRestDay?.(dayInfo.day)}
            disabled={isRestCompleting}
            className="w-full min-h-[50px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#06B6D4] via-[#14B8A6] to-[#22C55E] text-zinc-950 font-black text-sm flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all shadow-[0_0_24px_rgba(6,182,212,0.34)] disabled:opacity-60"
          >
            {isRestCompleting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>{t('workout.completingRest')}</span>
              </>
            ) : (
              <>
                <Coffee size={16} />
                <span>
                  {dayInfo.day < 182
                    ? t('workout.completeRestDay', { day: dayInfo.day, next: dayInfo.day + 1 })
                    : t('workout.completeFinalDay', { day: dayInfo.day })}
                </span>
              </>
            )}
          </button>
        ) : isTest ? (
          <div className="grid grid-cols-1 gap-2">
            <Link
              to={`/day/${dayInfo.day}`}
              className="w-full min-h-[50px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F97316] via-[#F59E0B] to-[#FACC15] text-zinc-950 font-black text-sm flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all shadow-[0_0_24px_rgba(245,158,11,0.35)]"
            >
              <Award size={17} />
              <span>{t('workout.startDayTest', { day: dayInfo.day })}</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            <Link
              to={`/day/${dayInfo.day}?guided=1`}
              className="w-full min-h-[50px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#22C55E] via-[#39FF14] to-[#06B6D4] text-zinc-950 font-black text-sm flex items-center justify-center gap-2 hover:brightness-105 btn-spring shadow-[0_0_24px_rgba(57,255,20,0.32)]"
            >
              <Play size={16} fill="currentColor" />
              <span>{t('v6.startGuidedWorkout')} • Day {dayInfo.day}</span>
            </Link>

            <Link
              to={`/day/${dayInfo.day}`}
              className="w-full min-h-[38px] px-4 rounded-xl bg-[#070C14]/85 border border-white/15 text-zinc-200 hover:border-emerald-400/50 text-xs font-bold flex items-center justify-center gap-1.5 btn-spring"
            >
              <Dumbbell size={13} className="text-emerald-300" />
              <span>{t('v6.viewExerciseList')} (Day {dayInfo.day})</span>
            </Link>
          </div>
        )}

        {onOpenFreestanding && (
          <button
            type="button"
            onClick={onOpenFreestanding}
            className="w-full min-h-[38px] rounded-xl bg-[#070C14]/80 border border-cyan-500/30 text-cyan-300 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-cyan-950/40 active:scale-[0.98] transition-all"
          >
            <Timer size={13} />
            <span>{t('workout.launchStopwatch')}</span>
          </button>
        )}
      </div>
    </div>
  );
}
