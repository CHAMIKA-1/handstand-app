import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Crown,
  Dumbbell,
  Flame,
  Loader2,
  Share2,
  Sparkles,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import {
  computeFitnessWrapped,
  getCurrentYearMonth,
} from '../../features/analytics/fitnessWrappedEngine';
import { shareOrDownloadWorkoutCard } from '../../lib/shareWorkoutCard';
import { useLanguage } from '../../features/i18n/LanguageContext';
import { useToast } from '../common/ToastContext';

const SLIDE_META = [
  {
    id: 'consistency',
    titleKey: 'v4.wrappedConsistency',
    gradient: 'from-emerald-500/25 via-[#0A1320] to-cyan-500/20',
    accent: '#39FF14',
    icon: Flame,
  },
  {
    id: 'tonnage',
    titleKey: 'v4.wrappedTonnage',
    gradient: 'from-amber-500/25 via-[#131018] to-orange-500/20',
    accent: '#F59E0B',
    icon: Dumbbell,
  },
  {
    id: 'gravity',
    titleKey: 'v4.wrappedGravity',
    gradient: 'from-violet-500/25 via-[#0F1022] to-cyan-500/20',
    accent: '#06B6D4',
    icon: Timer,
  },
  {
    id: 'summary',
    titleKey: 'v4.wrappedSummary',
    gradient: 'from-yellow-400/25 via-[#14121E] to-fuchsia-500/20',
    accent: '#FACC15',
    icon: Crown,
  },
];

export function FitnessWrappedModal({
  open,
  onClose,
  appProfile,
  progression,
  completedDays = [],
  workoutLogs = [],
  strengthLogs = [],
  routineHistory = [],
  holds = [],
  expressLogs = [],
}) {
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [scope, setScope] = useState('month'); // 'month' | 'all'
  const [slideIdx, setSlideIdx] = useState(0);
  const [sharing, setSharing] = useState(false);

  const currentYm = useMemo(() => getCurrentYearMonth(), []);

  const monthData = useMemo(
    () =>
      computeFitnessWrapped({
        scope: 'month',
        yearMonth: currentYm,
        progression,
        completedDays,
        workoutLogs,
        strengthLogs,
        routineHistory,
        holds,
        expressLogs,
      }),
    [currentYm, progression, completedDays, workoutLogs, strengthLogs, routineHistory, holds, expressLogs]
  );

  const allTimeData = useMemo(
    () =>
      computeFitnessWrapped({
        scope: 'all',
        yearMonth: currentYm,
        progression,
        completedDays,
        workoutLogs,
        strengthLogs,
        routineHistory,
        holds,
        expressLogs,
      }),
    [currentYm, progression, completedDays, workoutLogs, strengthLogs, routineHistory, holds, expressLogs]
  );

  useEffect(() => {
    if (!open) return undefined;
    setSlideIdx(0);
    // Auto-switch to All-Time if current month is empty but user has all-time history
    if (monthData.isDayOneStarter && !allTimeData.isDayOneStarter) {
      setScope('all');
    } else {
      setScope('month');
    }

    const prevOverflow = typeof document !== 'undefined' ? document.body.style.overflow : '';
    if (typeof document !== 'undefined') document.body.style.overflow = 'hidden';
    return () => {
      if (typeof document !== 'undefined') document.body.style.overflow = prevOverflow;
    };
  }, [open, monthData.isDayOneStarter, allTimeData.isDayOneStarter]);

  if (!open) return null;

  const data = scope === 'all' ? allTimeData : monthData;
  const slide = SLIDE_META[slideIdx] || SLIDE_META[0];
  const SlideIcon = slide.icon;

  const handleShareWrapped = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      const res = await shareOrDownloadWorkoutCard({
        eyebrow: `FITNESS WRAPPED • ${data.periodLabel}`,
        title: `${data.consistency.totalWorkouts} Workouts • ${data.summary.rankTitle}`,
        subtitle: `Phase ${data.gravity.currentPhase} Day ${data.gravity.unlockedDay} • ${data.summary.totalXp.toLocaleString()} Total XP`,
        statLabel:
          data.ironVolume.totalTonnageKg > 0
            ? 'IRON VOLUME LIFTED'
            : 'BEST FREESTANDING HOLD',
        statValue:
          data.ironVolume.totalTonnageKg > 0
            ? `${data.ironVolume.totalTonnageKg.toLocaleString()} KG`
            : `${data.gravity.bestHoldSec.toFixed(1)}S`,
        secondaryStat: `${data.consistency.longestStreak}d Best Streak • ${data.summary.unlockedBadges}/${data.summary.totalBadges} Badges`,
        displayName: appProfile?.display_name || 'Athlete',
        avatarUrl: appProfile?.avatar_url || null,
        accentPrimary: data.summary.rankColor || '#39FF14',
        accentSecondary: '#06B6D4',
      });

      if (res?.method === 'download') {
        showToast({
          type: 'success',
          title: 'Wrapped Story Card Saved',
          message: 'Ready to share on Instagram Story or WhatsApp Status!',
        });
      }
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Share Failed',
        message: err?.message || 'Could not generate Wrapped Story Card.',
      });
    } finally {
      setSharing(false);
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/88 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('v4.wrappedTitle')}
    >
      <div
        className={`w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden rounded-2xl bg-gradient-to-br ${slide.gradient} border border-white/18 shadow-[0_24px_64px_rgba(0,0,0,0.9)] celebration-modal-in`}
      >
        {/* Story Progress Bars + Pinned Header */}
        <div className="shrink-0 px-4 pt-3 pb-3 border-b border-white/10 bg-slate-950/75 space-y-2.5">
          {/* 4 Story Bars */}
          <div className="grid grid-cols-4 gap-1.5">
            {SLIDE_META.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSlideIdx(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className="h-1.5 rounded-full bg-white/15 overflow-hidden"
              >
                <span
                  className="block h-full rounded-full transition-all duration-300"
                  style={{
                    width: idx <= slideIdx ? '100%' : '0%',
                    backgroundColor: idx === slideIdx ? slide.accent : '#94A3B8',
                  }}
                />
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles size={15} style={{ color: slide.accent }} className="shrink-0" />
              <div className="min-w-0">
                <h2 className="text-sm font-black text-zinc-50 leading-tight truncate">
                  {t('v4.wrappedTitle')}
                </h2>
                <p className="text-[10px] font-mono text-zinc-400 truncate">
                  {data.periodLabel}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Scope Pill: Month | All-Time */}
              <div className="flex items-center p-0.5 rounded-xl bg-zinc-900/90 border border-white/12 text-[10px] font-mono">
                <button
                  type="button"
                  onClick={() => setScope('month')}
                  className={`px-2 py-1 rounded-lg font-bold transition-all ${
                    scope === 'month'
                      ? 'bg-white/15 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Month
                </button>
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`px-2 py-1 rounded-lg font-bold transition-all ${
                    scope === 'all'
                      ? 'bg-white/15 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  All-Time
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close fitness wrapped"
                className="w-8 h-8 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center"
              >
                <X size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Story Slide Stage */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          <div className="text-center space-y-2">
            <div
              className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center text-zinc-950 shadow-xl"
              style={{
                backgroundColor: slide.accent,
                boxShadow: `0 0 28px ${slide.accent}66`,
              }}
            >
              <SlideIcon size={28} strokeWidth={2.3} />
            </div>
            <p
              className="text-[11px] font-mono font-black uppercase tracking-widest"
              style={{ color: slide.accent }}
            >
              Slide {slideIdx + 1}/4 • {t(slide.titleKey)}
            </p>
          </div>

          {data.isDayOneStarter && slideIdx < 3 ? (
            <div className="rounded-2xl bg-black/45 border border-white/12 p-5 text-center space-y-2">
              <Calendar size={22} className="mx-auto text-cyan-300" />
              <h3 className="text-base font-black text-zinc-50">
                Your Day 1 Chapter Begins!
              </h3>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Complete your first Handstand workout, Strength session, or Express circuit and your live Wrapped stats will light up right here automatically.
              </p>
            </div>
          ) : slideIdx === 0 ? (
            /* Slide 1: Consistency */
            <div className="space-y-3 text-center">
              <div className="rounded-2xl bg-black/45 border border-white/12 p-4">
                <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  Total Workouts Completed
                </p>
                <p className="text-5xl font-mono font-black text-[#39FF14] tabular-nums mt-1">
                  {data.consistency.totalWorkouts}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 tabular-nums">
                <div className="rounded-2xl bg-black/40 border border-white/10 p-3">
                  <p className="text-[10px] font-mono text-zinc-400">Active Days</p>
                  <p className="text-2xl font-mono font-black text-cyan-300 mt-0.5">
                    {data.consistency.activeDays}
                  </p>
                </div>
                <div className="rounded-2xl bg-black/40 border border-white/10 p-3">
                  <p className="text-[10px] font-mono text-zinc-400">Best Streak</p>
                  <p className="text-2xl font-mono font-black text-orange-300 mt-0.5">
                    {data.consistency.longestStreak}d
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-[10px] font-mono tabular-nums">
                <div className="rounded-xl bg-black/35 border border-white/[0.08] py-2">
                  <p className="text-zinc-400">Handstand</p>
                  <p className="text-sm font-black text-zinc-100 mt-0.5">
                    {data.consistency.handstandSessions}
                  </p>
                </div>
                <div className="rounded-xl bg-black/35 border border-white/[0.08] py-2">
                  <p className="text-zinc-400">Strength</p>
                  <p className="text-sm font-black text-zinc-100 mt-0.5">
                    {data.consistency.strengthSessions}
                  </p>
                </div>
                <div className="rounded-xl bg-black/35 border border-white/[0.08] py-2">
                  <p className="text-zinc-400">100% Habits</p>
                  <p className="text-sm font-black text-zinc-100 mt-0.5">
                    {data.consistency.perfectRoutineDays}
                  </p>
                </div>
              </div>
            </div>
          ) : slideIdx === 1 ? (
            /* Slide 2: Iron Volume (Tonnage) */
            <div className="space-y-3 text-center">
              <div className="rounded-2xl bg-black/45 border border-amber-400/30 p-4">
                <p className="text-[10px] font-mono uppercase tracking-wider text-amber-200">
                  Total Iron Tonnage Lifted
                </p>
                <p className="text-4xl font-mono font-black text-[#F59E0B] tabular-nums mt-1">
                  {data.ironVolume.totalTonnageKg.toLocaleString()} kg
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 tabular-nums">
                <div className="rounded-2xl bg-black/40 border border-white/10 p-3">
                  <p className="text-[10px] font-mono text-zinc-400">Strength Sets</p>
                  <p className="text-2xl font-mono font-black text-zinc-100 mt-0.5">
                    {data.ironVolume.totalStrengthSets}
                  </p>
                </div>
                <div className="rounded-2xl bg-black/40 border border-white/10 p-3">
                  <p className="text-[10px] font-mono text-zinc-400">Total Reps</p>
                  <p className="text-2xl font-mono font-black text-cyan-300 mt-0.5">
                    {data.ironVolume.totalStrengthReps.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-black/40 border border-white/10 px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="text-zinc-400">Top Muscle Focus</span>
                <span className="font-extrabold text-amber-300">
                  {data.ironVolume.topMuscleFocus}
                </span>
              </div>
            </div>
          ) : slideIdx === 2 ? (
            /* Slide 3: Gravity Defied */
            <div className="space-y-3 text-center">
              <div className="rounded-2xl bg-black/45 border border-cyan-400/35 p-4">
                <p className="text-[10px] font-mono uppercase tracking-wider text-cyan-200">
                  Best Freestanding Hold PR
                </p>
                <p className="text-5xl font-mono font-black text-cyan-300 tabular-nums mt-1">
                  {data.gravity.bestHoldSec.toFixed(1)}s
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 tabular-nums">
                <div className="rounded-2xl bg-black/40 border border-white/10 p-3">
                  <p className="text-[10px] font-mono text-zinc-400">Training Time</p>
                  <p className="text-2xl font-mono font-black text-violet-300 mt-0.5">
                    {data.gravity.totalHandstandMinutes}m
                  </p>
                </div>
                <div className="rounded-2xl bg-black/40 border border-white/10 p-3">
                  <p className="text-[10px] font-mono text-zinc-400">Current Stage</p>
                  <p className="text-lg font-mono font-black text-emerald-300 mt-1">
                    P{data.gravity.currentPhase} • D{data.gravity.unlockedDay}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* Slide 4: Athlete Summary + Share Story Card */
            <div className="space-y-3 text-center">
              <div className="rounded-2xl bg-black/45 border border-yellow-400/35 p-4 space-y-1">
                <p className="text-[10px] font-mono uppercase tracking-wider text-yellow-200">
                  Level {data.summary.rankLevel} Athlete
                </p>
                <h3 className="text-2xl font-black text-zinc-50">
                  {data.summary.rankTitle}
                </h3>
                <p className="text-lg font-mono font-black text-yellow-300 tabular-nums">
                  {data.summary.totalXp.toLocaleString()} TOTAL XP
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 tabular-nums">
                <div className="rounded-2xl bg-black/40 border border-white/10 p-3 flex flex-col items-center">
                  <Trophy size={16} className="text-amber-400 mb-1" />
                  <p className="text-lg font-mono font-black text-zinc-100">
                    {data.summary.unlockedBadges}/{data.summary.totalBadges}
                  </p>
                  <p className="text-[10px] text-zinc-400">Badges Unlocked</p>
                </div>
                <div className="rounded-2xl bg-black/40 border border-white/10 p-3 flex flex-col items-center">
                  <Award size={16} className="text-emerald-400 mb-1" />
                  <p className="text-lg font-mono font-black text-zinc-100">
                    {data.consistency.totalWorkouts}
                  </p>
                  <p className="text-[10px] text-zinc-400">Sessions Logged</p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleShareWrapped}
                disabled={sharing}
                className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 text-zinc-950 font-black text-xs flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(250,204,21,0.38)] hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-60"
              >
                {sharing ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Rendering 1080×1920 Story PNG...</span>
                  </>
                ) : (
                  <>
                    <Share2 size={15} />
                    <span>{t('v4.wrappedShare')}</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Pinned Footer Navigation */}
        <div className="shrink-0 border-t border-white/10 p-3.5 bg-slate-950/90 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
            disabled={slideIdx === 0}
            className="min-h-[42px] px-3.5 rounded-xl bg-zinc-900 border border-white/12 text-zinc-200 font-bold text-xs flex items-center gap-1 disabled:opacity-40"
          >
            <ChevronLeft size={14} />
            <span>Prev</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (slideIdx < SLIDE_META.length - 1) setSlideIdx((i) => i + 1);
              else onClose?.();
            }}
            className="flex-1 min-h-[42px] rounded-xl bg-white/12 hover:bg-white/18 border border-white/20 text-zinc-50 font-black text-xs flex items-center justify-center gap-1 transition-colors"
          >
            <span>{slideIdx < SLIDE_META.length - 1 ? 'Next Slide' : 'Done'}</span>
            {slideIdx < SLIDE_META.length - 1 && <ChevronRight size={14} />}
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}


export default FitnessWrappedModal;
