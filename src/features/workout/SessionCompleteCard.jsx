import { Suspense, lazy, useEffect, useState } from 'react';
import { CheckCircle2, Flame, Trophy, Loader2, Wind } from 'lucide-react';
import { PostWorkoutCheckinForm } from './PostWorkoutCheckinForm';
import { ShareWorkoutButton } from '../../components/common/ShareWorkoutButton';
import { triggerConfettiBurst } from '../../components/common/ConfettiBurst';
import { useLanguage } from '../i18n/LanguageContext';

const BreathingVisualizerModal = lazy(() => import('../../components/wellness/BreathingVisualizerModal'));

export function SessionCompleteCard({
  dayInfo,
  exerciseCount,
  streak,
  isReplay = false,
  unlockedDay = 1,
  saving,
  saveError,
  onSaveCheckin,
  onReturnHome,
}) {
  const { t } = useLanguage();
  const [breatheOpen, setBreatheOpen] = useState(false);

  useEffect(() => {
    if (!isReplay) {
      triggerConfettiBurst({ colors: ['#39FF14', '#06B6D4', '#F59E0B', '#FACC15', '#F8FAFC'] });
    }
  }, [isReplay, dayInfo?.day]);

  return (
    <div className="flex-1 flex flex-col justify-center items-center text-center py-4 px-1 space-y-5">
      <div className="w-16 h-16 rounded-full bg-neon/15 border-2 border-neon flex items-center justify-center shadow-[0_0_25px_rgba(57,255,20,0.3)]">
        <Trophy size={32} className="text-neon" />
      </div>

      <div className="space-y-1.5">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-800/50 text-xs font-bold text-neon">
          <CheckCircle2 size={14} /> {isReplay ? 'Practice Complete!' : 'Workout Complete'}
        </span>
        <h1 className="text-2xl font-bold text-zinc-100">
          {isReplay
            ? `Practice Complete! (Day ${dayInfo.day})`
            : dayInfo.day < 182
              ? `Day ${dayInfo.day} Complete! Day ${dayInfo.day + 1} Unlocked`
              : `Day ${dayInfo.day} Finished!`}
        </h1>
        <p className="text-xs text-zinc-400 max-w-xs mx-auto">
          {isReplay
            ? `Redoing ${dayInfo.title}. Your active progression remains safely on Day ${unlockedDay}.`
            : `${dayInfo.title}. Log how your body & wrists felt before wrapping up.`}
        </p>
      </div>

      <div className="w-full grid grid-cols-2 gap-3">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5">
          <p className="text-[11px] text-zinc-400 uppercase font-semibold">Blocks Logged</p>
          <p className="text-xl font-mono font-bold text-zinc-100 mt-0.5">{exerciseCount}</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5">
          <p className="text-[11px] text-zinc-400 uppercase font-semibold">Active Streak</p>
          <p className="text-xl font-mono font-bold text-orange-400 mt-0.5 flex items-center justify-center gap-1.5">
            <Flame size={18} className="fill-orange-500 text-orange-500" />
            {streak}d
          </p>
        </div>
      </div>

      {saving && (
        <div className="flex items-center gap-2 text-xs text-cyan-400 font-mono">
          <Loader2 size={14} className="animate-spin" />
          <span>Saving progression...</span>
        </div>
      )}

      {saveError && (
        <div className="w-full bg-rose-950/40 border border-rose-800/50 rounded-xl p-3 text-xs text-rose-300">
          {saveError}
        </div>
      )}

      <ShareWorkoutButton
        eyebrow={isReplay ? 'HANDSTAND PRACTICE' : '6-MONTH HANDSTAND'}
        title={isReplay ? `Practice Complete (Day ${dayInfo.day})` : `Day ${dayInfo.day} Complete!`}
        subtitle={dayInfo.title}
        statLabel="ACTIVE STREAK"
        statValue={`${streak} DAYS`}
        secondaryStat={`${exerciseCount} blocks logged`}
        accentPrimary="#39FF14"
        accentSecondary="#06B6D4"
      />

      <button
        type="button"
        onClick={() => setBreatheOpen(true)}
        className="w-full min-h-[42px] rounded-xl bg-cyan-500/12 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/20 font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
      >
        <Wind size={14} />
        <span>{t('v4.breatheBtn')} (4-7-8)</span>
      </button>

      <PostWorkoutCheckinForm
        dayNumber={dayInfo.day}
        parentSaving={saving}
        onSaveCheckin={onSaveCheckin}
        onSkipReturn={onReturnHome}
      />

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
}
