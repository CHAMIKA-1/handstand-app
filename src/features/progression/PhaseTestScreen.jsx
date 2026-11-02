import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Award, Clock, AlertCircle, ShieldAlert, Loader2 } from 'lucide-react';
import phases from '../../data/phases.json';
import exercises from '../../data/exercises.json';
import { canRetestPhase, PROGRESSION_CONFIG, getDayInfo } from './progression';
import { useProgression } from './useProgression';
import { PhaseTestOutcome } from './PhaseTestOutcome';

export function PhaseTestScreen() {
  const { phase } = useParams();
  const navigate = useNavigate();
  const phaseNum = Number(phase);
  const phaseDef = phases.find((p) => p.phase === phaseNum);

  const { progression, phaseTestResults, recordPhaseTest, completeTestDay } = useProgression();

  const [inputs, setInputs] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [outcome, setOutcome] = useState(null);

  const cooldownInfo = useMemo(() => {
    if (canRetestPhase(phaseNum, phaseTestResults, new Date())) return { inCooldown: false, availableAt: null };
    const failed = phaseTestResults
      .filter((r) => Number(r.phase) === phaseNum && r.passed === false && r.taken_at)
      .map((r) => new Date(r.taken_at).getTime())
      .filter((t) => !Number.isNaN(t));

    if (failed.length === 0) return { inCooldown: false, availableAt: null };
    const availableMs = Math.max(...failed) + PROGRESSION_CONFIG.RETEST_COOLDOWN_HOURS * 3600000;
    return {
      inCooldown: true,
      availableAt: new Date(availableMs).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }),
    };
  }, [phaseNum, phaseTestResults]);

  if (!phaseDef) {
    return (
      <div className="text-center py-12 space-y-4">
        <p className="text-sm text-zinc-400">Phase {phase} does not exist.</p>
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    for (const test of phaseDef.tests) {
      const val = inputs[test.id];
      if (val === undefined || val === '' || Number(val) < 0) {
        setErrorMsg(`Please enter a valid result for ${test.label}`);
        return;
      }
    }

    try {
      setSubmitting(true);
      const { evaluation, takenAt } = await recordPhaseTest(phaseNum, inputs);
      const currentDayInfo = getDayInfo(progression.current_unlocked_day);
      if (evaluation.passed && currentDayInfo?.type === 'test' && currentDayInfo?.phase === phaseNum) {
        await completeTestDay(currentDayInfo.day);
      }

      const nextRetestTime = new Date(new Date(takenAt).getTime() + PROGRESSION_CONFIG.RETEST_COOLDOWN_HOURS * 3600000).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
      setOutcome({ passed: evaluation.passed, results: evaluation.testResults, nextRetestTime });
    } catch (err) {
      setErrorMsg(err.message || 'Failed to submit test results.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="min-h-[44px] min-w-[44px] flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 active:scale-95 transition-all"
        >
          <ArrowLeft size={16} />
          <span>Back to Workouts</span>
        </button>
        <span className="text-xs font-mono font-bold text-amber-400 flex items-center gap-1">
          <Award size={14} /> Phase {phaseDef.phase} Benchmark
        </span>
      </div>

      {/* Phase Test Header */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 shadow-lg relative overflow-hidden">
        <h1 className="text-xl font-bold text-zinc-100">
          Phase {phaseDef.phase} Test: {phaseDef.name}
        </h1>
        <p className="text-xs text-zinc-400 mt-1">
          Record benchmark hold times and repetitions to qualify for progression.
        </p>
      </div>

      {/* Safety Notice */}
      <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-3 flex items-start gap-2.5">
        <ShieldAlert size={16} className="text-amber-400 shrink-0 mt-0.5" />
        <p className="text-xs text-zinc-400 leading-relaxed">
          <strong className="text-zinc-200">Test Safely:</strong> Maintain strict form. Stop test
          immediately if you feel sharp pain or cannot maintain spinal integrity.
        </p>
      </div>

      {/* Cooldown Notice */}
      {cooldownInfo.inCooldown && !outcome && (
        <div className="bg-amber-950/40 border border-amber-800/60 rounded-xl p-4 text-xs space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold text-amber-300">
            <Clock size={15} /> Retest Cooldown Active (48 Hours)
          </div>
          <p className="text-zinc-300">
            Retest becomes available on: <strong className="text-amber-400 font-mono">{cooldownInfo.availableAt}</strong>
          </p>
          <p className="text-zinc-400 pt-1">
            Replay earlier training days to strengthen connective tissues before retesting.
          </p>
        </div>
      )}

      {/* Test Outcome Results Display */}
      {outcome ? (
        <PhaseTestOutcome outcome={outcome} onReturn={() => navigate('/')} />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="bg-red-950/40 border border-red-900/50 rounded-xl p-3 text-xs text-red-300 flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="space-y-3">
            {phaseDef.tests.map((test) => {
              const ex = exercises.find((e) => e.id === test.exerciseId);
              return (
                <div key={test.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-zinc-100">{test.label}</span>
                    <span className="text-xs font-mono text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/40">
                      Target: {test.target} {test.metric}
                    </span>
                  </div>

                  {ex?.cues && (
                    <p className="text-[11px] text-zinc-400 italic">Key cue: {ex.cues[0]}</p>
                  )}

                  <div className="pt-1">
                    <label className="text-[11px] font-mono text-zinc-400 block mb-1">Your Result ({test.metric})</label>
                    <input
                      type="number" min="0" step="1" required placeholder={`Enter ${test.metric}`}
                      value={inputs[test.id] || ''} onChange={(e) => setInputs((prev) => ({ ...prev, [test.id]: e.target.value }))}
                      disabled={cooldownInfo.inCooldown}
                      className="w-full min-h-[44px] px-3 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm focus:outline-none focus:border-neon disabled:opacity-50"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={submitting || cooldownInfo.inCooldown}
            className={`w-full min-h-[48px] rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-all ${
              cooldownInfo.inCooldown ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed' : 'bg-amber-400 text-zinc-950 hover:bg-amber-300 active:scale-[0.98]'
            }`}
          >
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Evaluating Benchmark...</span>
              </>
            ) : (
              <>
                <Award size={16} />
                <span>Submit Phase {phaseDef.phase} Benchmark</span>
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
