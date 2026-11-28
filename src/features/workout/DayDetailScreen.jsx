import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Clock, Dumbbell, ShieldAlert, Award, Coffee, CheckCircle2, Play, Loader2 } from 'lucide-react';
import { getDayInfo, getDayStatus } from '../progression/progression';
import { useProgression } from '../progression/useProgression';
import { DayBlockItem } from './DayBlockItem';
import { playStartCue } from './audioCues';

export function DayDetailScreen() {
  const { dayNumber } = useParams();
  const navigate = useNavigate();
  const dayNum = Number(dayNumber);
  const dayInfo = getDayInfo(dayNum);

  const { progression, phaseTestResults, completeRestDay } = useProgression();
  const [submittingRest, setSubmittingRest] = useState(false);
  const [actionNotice, setActionNotice] = useState('');

  if (!dayInfo) {
    return (
      <div className="text-center py-12 space-y-4">
        <p className="text-sm text-zinc-400">Day {dayNumber} not found in training curriculum.</p>
        <button type="button" onClick={() => navigate('/')} className="px-4 py-2 bg-zinc-800 text-zinc-200 rounded-xl text-xs font-semibold">
          Return to Workout Tab
        </button>
      </div>
    );
  }

  const status = getDayStatus(dayNum, progression, new Date(), { phaseTestResults });
  const isLocked = status === 'locked';
  const isCompleted = status === 'completed';
  const isRest = dayInfo.type === 'rest';
  const isTest = dayInfo.type === 'test';

  const handleRestDone = async () => {
    try {
      setSubmittingRest(true);
      setActionNotice('');
      await completeRestDay(dayNum);
      setActionNotice('Rest day marked as completed!');
    } catch (err) {
      setActionNotice(`Failed to complete rest day: ${err.message}`);
    } finally {
      setSubmittingRest(false);
    }
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Top Header / Navigation */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="min-h-[44px] min-w-[44px] flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 active:scale-95 transition-all"
        >
          <ArrowLeft size={16} />
          <span>Back to Workouts</span>
        </button>

        <span className="text-xs font-mono font-bold text-zinc-400">
          Day {dayInfo.day} of 182
        </span>
      </div>

      {/* Day Overview Card */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 shadow-lg relative overflow-hidden">
        <div className="flex items-center justify-between text-xs text-zinc-400 mb-1">
          <span className="font-semibold text-cyan-400">
            Phase {dayInfo.phase} • Week {dayInfo.week}, Day {dayInfo.dayInWeek}
          </span>
          <span
            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
              isTest
                ? 'bg-amber-950/80 text-amber-400 border-amber-800/50'
                : isRest
                  ? 'bg-cyan-950/80 text-cyan-400 border-cyan-800/50'
                  : 'bg-zinc-800 text-zinc-300 border-zinc-700/60'
            }`}
          >
            {dayInfo.type}
          </span>
        </div>

        <h1 className="text-xl font-bold text-zinc-100 mt-1">{dayInfo.title}</h1>

        <div className="flex items-center gap-4 mt-3 text-xs text-zinc-400">
          <span className="flex items-center gap-1">
            <Clock size={13} className="text-cyan-400" />
            <span>{dayInfo.estimatedMinutes} min</span>
          </span>
          <span className="flex items-center gap-1">
            <Dumbbell size={13} className="text-neon" />
            <span>{dayInfo.blocks?.length || 0} exercises/blocks</span>
          </span>
          {isCompleted && (
            <span className="flex items-center gap-1 text-neon font-semibold">
              <CheckCircle2 size={13} /> Completed
            </span>
          )}
        </div>

        {!isRest && !isTest && !isLocked && (
          <Link
            to={`/day/${dayInfo.day}/active`}
            onClick={playStartCue}
            className="mt-4 w-full min-h-[48px] rounded-xl bg-neon text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 hover:bg-neon/90 active:scale-[0.98] transition-all shadow-[0_0_15px_rgba(57,255,20,0.3)]"
          >
            <Play size={16} fill="currentColor" />
            <span>{isCompleted ? 'Replay Workout' : 'Start Workout'}</span>
          </Link>
        )}
      </div>

      {/* Safety Notice (SRS Domain Rule 24) */}
      <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-3 flex items-start gap-2.5">
        <ShieldAlert size={16} className="text-amber-400 shrink-0 mt-0.5" />
        <p className="text-xs text-zinc-400 leading-relaxed">
          <strong className="text-zinc-200">Safety First:</strong> Warm up wrists thoroughly.
          Stop immediately if you feel sharp joint or tendon pain.
        </p>
      </div>

      {/* Locked Warning */}
      {isLocked && (
        <div className="bg-red-950/30 border border-red-900/50 rounded-xl p-3 text-xs text-red-300">
          This day is currently locked. Complete earlier training days and phase tests to unlock it.
        </div>
      )}

      {/* Action feedback */}
      {actionNotice && (
        <div className="bg-emerald-950/40 border border-emerald-800/60 rounded-xl p-3 text-xs text-emerald-300">
          {actionNotice}
        </div>
      )}

      {/* Routine Blocks List */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 px-1">
          Session Structure ({dayInfo.blocks?.length || 0} Blocks)
        </h3>

        {dayInfo.blocks?.map((block, idx) => (
          <DayBlockItem key={idx} block={block} index={idx} />
        ))}
      </div>

      {/* Primary Action Section */}
      <div className="pt-2">
        {isRest ? (
          <button
            type="button"
            onClick={handleRestDone}
            disabled={submittingRest || isCompleted}
            className={`w-full min-h-[48px] rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${
              isCompleted
                ? 'bg-zinc-800 text-zinc-400 cursor-default'
                : 'bg-cyan-500 text-zinc-950 hover:bg-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.3)] active:scale-[0.98]'
            }`}
          >
            {submittingRest ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Logging Rest Day...</span>
              </>
            ) : isCompleted ? (
              <>
                <CheckCircle2 size={16} className="text-neon" />
                <span>Rest Day Completed</span>
              </>
            ) : (
              <>
                <Coffee size={16} />
                <span>Rest day done</span>
              </>
            )}
          </button>
        ) : isTest ? (
          <Link
            to={`/phase-test/${dayInfo.phase}`}
            className="w-full min-h-[48px] rounded-xl bg-amber-400 text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 hover:bg-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.3)] active:scale-[0.98] transition-all"
          >
            <Award size={16} />
            <span>Take Phase {dayInfo.phase} Benchmark Test</span>
          </Link>
        ) : isLocked ? (
          <button type="button" disabled className="w-full min-h-[48px] rounded-xl bg-zinc-800 text-zinc-500 font-bold text-sm flex items-center justify-center gap-2 cursor-not-allowed">
            <Play size={16} /> <span>Day Locked</span>
          </button>
        ) : (
          <Link to={`/day/${dayInfo.day}/active`} onClick={playStartCue} className="w-full min-h-[48px] rounded-xl bg-neon text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 hover:bg-neon/90 active:scale-[0.98] transition-all shadow-[0_0_15px_rgba(57,255,20,0.3)]">
            <Play size={16} fill="currentColor" /> <span>{isCompleted ? 'Replay Workout' : 'Start Workout'}</span>
          </Link>
        )}
      </div>
    </div>
  );
}
