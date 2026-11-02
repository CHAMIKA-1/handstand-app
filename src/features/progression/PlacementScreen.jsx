import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass, ShieldAlert, Award, CheckCircle2, ArrowRight, Loader2 } from 'lucide-react';
import { evaluatePhaseTest, calculatePlacement } from './placement';
import { useProgression } from './useProgression';

import { PlacementCompleteStep } from './PlacementCompleteStep';

export function PlacementScreen() {
  const navigate = useNavigate();
  const { applyPlacementResult } = useProgression();

  const [step, setStep] = useState(0); // 0: intro, 1: phase 1 test, 2: phase 2 test, 3: completed
  const [p1Inputs, setP1Inputs] = useState({ p1_plank: '', p1_hollow_hold: '' });
  const [p2Inputs, setP2Inputs] = useState({ p2_wall_plank: '', p2_pike_pushups: '' });
  const [p1Outcome, setP1Outcome] = useState(null);
  const [placementOutcome, setPlacementOutcome] = useState(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleFinishPlacement = async (phase1Result, phase2Result = null) => {
    try {
      setSaving(true);
      setErrorMsg('');
      const placement = calculatePlacement(phase1Result, phase2Result);
      const recordsToSave = [];
      const nowIso = new Date().toISOString();

      const addRecords = (outcome, p) => {
        if (outcome?.testResults) {
          outcome.testResults.forEach((t) => {
            recordsToSave.push({ phase: p, test_id: t.testId, value: t.value, passed: t.passed, taken_at: nowIso });
          });
        }
      };
      addRecords(phase1Result, 1);
      addRecords(phase2Result, 2);

      await applyPlacementResult(placement.startingPhase, placement.startingUnlockedDay, recordsToSave);
      setPlacementOutcome(placement);
      setStep(3);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to apply placement.');
    } finally {
      setSaving(false);
    }
  };

  const submitPhase1 = (e) => {
    e.preventDefault();
    if (!p1Inputs.p1_plank || !p1Inputs.p1_hollow_hold) {
      setErrorMsg('Please enter both hold times.');
      return;
    }
    setErrorMsg('');
    const outcome = evaluatePhaseTest(1, p1Inputs);
    setP1Outcome(outcome);
    if (!outcome.passed) {
      handleFinishPlacement(outcome, null);
    }
  };

  const submitPhase2 = (e) => {
    e.preventDefault();
    if (!p2Inputs.p2_wall_plank || !p2Inputs.p2_pike_pushups) {
      setErrorMsg('Please enter both results.');
      return;
    }
    setErrorMsg('');
    const outcome = evaluatePhaseTest(2, p2Inputs);
    handleFinishPlacement(p1Outcome, outcome);
  };

  return (
    <div className="space-y-4 pb-8 max-w-md mx-auto">
      {/* Header */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 shadow-lg relative overflow-hidden">
        <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold uppercase tracking-wider mb-1">
          <Compass size={16} /> Optional Athlete Placement
        </div>
        <h1 className="text-xl font-bold text-zinc-100">Find Your Starting Phase</h1>
        <p className="text-xs text-zinc-400 mt-1">
          If you have prior calisthenics training, take this test to place into Phase 2 or 3.
        </p>
      </div>

      {/* Safety Notice (SRS 3.8 / 3.9) */}
      <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-3 flex items-start gap-2.5">
        <ShieldAlert size={16} className="text-amber-400 shrink-0 mt-0.5" />
        <p className="text-xs text-zinc-400 leading-relaxed">
          <strong className="text-zinc-200">Safety Cap:</strong> Maximum starting placement is Phase 3.
          Phase 5 contains mandatory bail-out lessons that must never be skipped.
        </p>
      </div>

      {errorMsg && (
        <div className="bg-red-950/40 border border-red-900/50 rounded-xl p-3 text-xs text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Step 0: Intro / Choice */}
      {step === 0 && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
          <div className="space-y-1.5 text-xs text-zinc-300">
            <p>• <strong>Phase 1 Test:</strong> Plank (60s) and Hollow Hold (30s).</p>
            <p>• <strong>Phase 2 Test:</strong> Wall Plank (40s) and Pike Push-ups (8 reps).</p>
            <p>• Beginners are recommended to start with Day 1 to build tendon strength.</p>
          </div>
          <div className="pt-2 space-y-2">
            <button type="button" onClick={() => setStep(1)} className="w-full min-h-[44px] rounded-xl bg-cyan-500 text-zinc-950 font-bold text-xs flex items-center justify-center gap-2 hover:bg-cyan-400">
              <span>Take Placement Assessment</span>
              <ArrowRight size={14} />
            </button>
            <button type="button" onClick={() => navigate('/')} className="w-full min-h-[44px] rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs">
              Start at Day 1 (Recommended for Beginners)
            </button>
          </div>
        </div>
      )}

      {/* Step 1: Phase 1 Test */}
      {step === 1 && !p1Outcome?.passed && (
        <form onSubmit={submitPhase1} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
            <Award size={16} className="text-amber-400" /> Phase 1 Benchmark Test
          </h2>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-zinc-300 block mb-1">Plank Hold (seconds) • Target: 60s</label>
              <input type="number" min="0" required value={p1Inputs.p1_plank} onChange={(e) => setP1Inputs((prev) => ({ ...prev, p1_plank: e.target.value }))} className="w-full min-h-[44px] px-3 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-300 block mb-1">Hollow Body Hold (seconds) • Target: 30s</label>
              <input type="number" min="0" required value={p1Inputs.p1_hollow_hold} onChange={(e) => setP1Inputs((prev) => ({ ...prev, p1_hollow_hold: e.target.value }))} className="w-full min-h-[44px] px-3 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm" />
            </div>
          </div>
          <button type="submit" disabled={saving} className="w-full min-h-[44px] rounded-xl bg-neon text-zinc-950 font-bold text-xs flex items-center justify-center gap-2">
            {saving ? <Loader2 size={16} className="animate-spin" /> : <span>Evaluate Phase 1 Criteria</span>}
          </button>
        </form>
      )}

      {/* Passed Phase 1 Choice */}
      {step === 1 && p1Outcome?.passed && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-neon text-sm font-bold">
            <CheckCircle2 size={18} /> Phase 1 Benchmark Achieved!
          </div>
          <p className="text-xs text-zinc-300">
            You met Phase 1 foundation criteria. You can start Phase 2 now (Day 29), or test for Phase 3.
          </p>
          <div className="space-y-2 pt-2">
            <button type="button" disabled={saving} onClick={() => handleFinishPlacement(p1Outcome, null)} className="w-full min-h-[44px] rounded-xl bg-cyan-500 text-zinc-950 font-bold text-xs">
              {saving ? 'Saving...' : 'Start Phase 2 (Day 29)'}
            </button>
            <button type="button" disabled={saving} onClick={() => setStep(2)} className="w-full min-h-[44px] rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-xs">
              Test for Phase 3 (Wall Walk)
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Phase 2 Test */}
      {step === 2 && (
        <form onSubmit={submitPhase2} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
            <Award size={16} className="text-amber-400" /> Phase 2 Benchmark Test
          </h2>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-zinc-300 block mb-1">Wall Plank Hold (seconds) • Target: 40s</label>
              <input type="number" min="0" required value={p2Inputs.p2_wall_plank} onChange={(e) => setP2Inputs((prev) => ({ ...prev, p2_wall_plank: e.target.value }))} className="w-full min-h-[44px] px-3 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-300 block mb-1">Pike Push-ups (reps) • Target: 8 reps</label>
              <input type="number" min="0" required value={p2Inputs.p2_pike_pushups} onChange={(e) => setP2Inputs((prev) => ({ ...prev, p2_pike_pushups: e.target.value }))} className="w-full min-h-[44px] px-3 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm" />
            </div>
          </div>
          <button type="submit" disabled={saving} className="w-full min-h-[44px] rounded-xl bg-neon text-zinc-950 font-bold text-xs flex items-center justify-center gap-2">
            {saving ? <Loader2 size={16} className="animate-spin" /> : <span>Evaluate Phase 2 Criteria</span>}
          </button>
        </form>
      )}

      {/* Step 3: Placement Complete */}
      {step === 3 && placementOutcome && (
        <PlacementCompleteStep outcome={placementOutcome} onGoToWorkouts={() => navigate('/')} />
      )}
    </div>
  );
}
