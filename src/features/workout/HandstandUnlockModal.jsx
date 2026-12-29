import { Suspense, lazy, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, CheckCircle2, Flame, LockOpen, Sparkles, Wind, X } from 'lucide-react';
import { ShareWorkoutButton } from '../../components/common/ShareWorkoutButton';
import { SessionRecapBanner } from '../../components/workout/SessionRecapBanner';
import { triggerConfettiBurst } from '../../components/common/ConfettiBurst';
import { useLanguage } from '../i18n/LanguageContext';

const BreathingVisualizerModal = lazy(() => import('../../components/wellness/BreathingVisualizerModal'));

const BURST_DOTS = [
  { tx: '-84px', ty: '-72px', color: '#39FF14', size: 9 },
  { tx: '86px', ty: '-70px', color: '#06B6D4', size: 10 },
  { tx: '-102px', ty: '10px', color: '#10B981', size: 8 },
  { tx: '102px', ty: '12px', color: '#F59E0B', size: 9 },
  { tx: '-54px', ty: '-94px', color: '#22D3EE', size: 8 },
  { tx: '56px', ty: '-94px', color: '#34D399', size: 8 },
  { tx: '-72px', ty: '68px', color: '#39FF14', size: 7 },
  { tx: '72px', ty: '64px', color: '#38BDF8', size: 9 },
  { tx: '0px', ty: '-106px', color: '#F59E0B', size: 9 },
];

export function HandstandUnlockModal({
  open,
  completedDay,
  unlockedNextDay,
  streak = 0,
  isReplay = false,
  setsCompleted = 0,
  totalSets = 0,
  musclesTrained = [],
  prevXp = 0,
  xpEarned = 100,
  onGoToNextDay,
  onClose,
}) {
  const { t } = useLanguage();
  const [breatheOpen, setBreatheOpen] = useState(false);

  useEffect(() => {
    if (open && !isReplay) {
      triggerConfettiBurst({ colors: ['#39FF14', '#06B6D4', '#F59E0B', '#FACC15', '#F8FAFC'] });
    }
  }, [open, isReplay, completedDay]);

  if (!open) return null;

  const isProgramComplete = !isReplay && completedDay >= 182;
  const sessionGrade = !totalSets || setsCompleted >= totalSets ? 'S' : 'A+';
  const defaultMuscles =
    Array.isArray(musclesTrained) && musclesTrained.length > 0
      ? musclesTrained
      : ['Wrists', 'Shoulders', 'Core', 'Balance'];

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/82 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isReplay ? 'Practice Complete' : 'Day Unlocked'}
    >
      <div className="relative w-full max-w-sm max-h-[90dvh] overflow-y-auto pro-card rounded-3xl p-5 border border-emerald-400/35 celebration-modal-in">
        {/* Radial burst particles */}
        <div className="pointer-events-none absolute left-1/2 top-20 -translate-x-1/2 -translate-y-1/2">
          {BURST_DOTS.map((p, idx) => (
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

        <div
          className={`pointer-events-none absolute inset-0 ${
            isReplay
              ? 'bg-[radial-gradient(ellipse_at_top,rgba(6,182,212,0.22),transparent_70%)]'
              : 'bg-[radial-gradient(ellipse_at_top,rgba(57,255,20,0.2),rgba(6,182,212,0.1)_50%,transparent_72%)]'
          }`}
        />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-xl bg-zinc-900/90 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center z-10"
        >
          <X size={15} />
        </button>

        <div className="relative z-10 text-center space-y-3.5 pt-2">
          <div
            className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center text-zinc-950 shadow-xl ${
              isReplay
                ? 'bg-gradient-to-br from-[#06B6D4] to-[#3B82F6] shadow-[0_0_28px_rgba(6,182,212,0.45)]'
                : 'bg-gradient-to-br from-[#39FF14] to-[#06B6D4] shadow-[0_0_28px_rgba(57,255,20,0.4)]'
            }`}
          >
            {isReplay ? (
              <Sparkles size={30} strokeWidth={2.4} />
            ) : (
              <Award size={32} strokeWidth={2.4} />
            )}
          </div>

          <div className="space-y-1">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black uppercase tracking-wider border ${
                isReplay
                  ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300'
                  : 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
              }`}
            >
              <CheckCircle2 size={11} />
              <span>{isReplay ? 'Practice Mode' : 'Sequential Unlock'}</span>
            </span>

            <h3 className="text-xl font-black text-zinc-50 leading-tight pt-0.5">
              {isReplay
                ? 'Practice Complete!'
                : isProgramComplete
                  ? 'Day 182 Complete! Program Cleared!'
                  : `Day ${completedDay} Complete!`}
            </h3>

            {!isReplay && !isProgramComplete && (
              <p className="text-sm font-extrabold text-neon flex items-center justify-center gap-1.5 pt-0.5">
                <LockOpen size={15} strokeWidth={2} />
                <span>Day {unlockedNextDay} Unlocked</span>
              </p>
            )}

            <p className="text-xs text-zinc-400 leading-relaxed px-2">
              {isReplay
                ? `Great extra work redoing Day ${completedDay}. Your active progression remains safely on Day ${unlockedNextDay}.`
                : isProgramComplete
                  ? 'You finished the entire 6-Month Handstand journey. Every day remains open for replay anytime!'
                  : `Day ${completedDay} is marked complete and your streak has been updated.`}
            </p>
          </div>

          {/* Pro Session Recap: S / A+ Grade, Animated XP Bar & Muscles Trained */}
          <SessionRecapBanner
            grade={sessionGrade}
            xpEarned={xpEarned}
            prevXp={prevXp}
            musclesTrained={defaultMuscles}
          />

          {!isReplay && (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#070C14]/90 border border-white/10 text-xs font-mono font-bold text-orange-300">
              <Flame size={14} className="text-orange-400 fill-orange-400" />
              <span>{streak}d Active Streak</span>
            </div>
          )}

          <div className="space-y-2 pt-1">
            <ShareWorkoutButton
              eyebrow={isReplay ? 'HANDSTAND PRACTICE' : '6-MONTH HANDSTAND'}
              title={
                isReplay
                  ? `Day ${completedDay} Practice Complete`
                  : isProgramComplete
                    ? 'Day 182 Program Cleared!'
                    : `Day ${completedDay} Complete!`
              }
              subtitle={
                isReplay
                  ? 'Extra reps & balance mastery'
                  : `Day ${unlockedNextDay} Unlocked • Sequential Progression`
              }
              statLabel="ACTIVE STREAK"
              statValue={`${streak} DAYS`}
              secondaryStat={`Day ${completedDay} of 182`}
              accentPrimary="#39FF14"
              accentSecondary="#06B6D4"
            />

            {!isReplay && !isProgramComplete && onGoToNextDay && (
              <button
                type="button"
                onClick={onGoToNextDay}
                className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-[#22C55E] via-[#39FF14] to-[#06B6D4] text-zinc-950 font-black text-sm shadow-[0_0_22px_rgba(57,255,20,0.32)] hover:brightness-105 active:scale-[0.98] transition-all"
              >
                Open Day {unlockedNextDay} →
              </button>
            )}

            <button
              type="button"
              onClick={() => setBreatheOpen(true)}
              className="w-full min-h-[40px] rounded-xl bg-cyan-500/12 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/20 font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
            >
              <Wind size={14} />
              <span>{t('v4.breatheBtn')} (4-7-8)</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className={`w-full min-h-[42px] rounded-xl font-bold text-xs transition-all ${
                isReplay || isProgramComplete
                  ? 'bg-gradient-to-r from-[#06B6D4] to-[#22C55E] text-zinc-950 font-extrabold text-sm'
                  : 'bg-zinc-900 border border-white/10 text-zinc-200 hover:bg-zinc-800'
              }`}
            >
              Back to Workouts
            </button>
          </div>
        </div>
      </div>

      {breatheOpen && (
        <Suspense fallback={null}>
          <BreathingVisualizerModal
            open={true}
            initialMode="relax"
            onClose={() => setBreatheOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}
