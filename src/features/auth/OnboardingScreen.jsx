import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from './useAuth';
import { supabase } from '../../lib/supabaseClient';
import { MIN_AGE, DISCLAIMER_VERSION, HEALTH_SCREENING_QUESTIONS } from './authConstants';
import { PhysicalMetricsSection } from './PhysicalMetricsSection';
import { HealthScreeningSection } from './HealthScreeningSection';
import { SafetyDisclaimerSection } from './SafetyDisclaimerSection';

export function OnboardingScreen() {
  const navigate = useNavigate();
  const { user, profile, refreshProfile } = useAuth();

  const [fullName, setFullName] = useState(profile?.full_name || user?.user_metadata?.full_name || '');
  const [heightCm, setHeightCm] = useState(profile?.height_cm || '');
  const [weightKg, setWeightKg] = useState(profile?.weight_kg || '');
  const [age, setAge] = useState(profile?.age || '');
  const [gender, setGender] = useState(profile?.gender || 'prefer_not_to_say');

  const [screeningAnswers, setScreeningAnswers] = useState({});
  const [doctorAcknowledged, setDoctorAcknowledged] = useState(false);
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const isUnderage = Boolean(age && Number(age) < MIN_AGE);
  const hasAnyYes = Object.values(screeningAnswers).some((v) => v === true);
  const allScreeningAnswered = HEALTH_SCREENING_QUESTIONS.every(
    (q) => typeof screeningAnswers[q.id] === 'boolean'
  );

  const handleScreeningAnswer = (id, val) => {
    setScreeningAnswers((prev) => ({ ...prev, [id]: val }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (isUnderage) {
      setErrorMsg(`Minimum age required is ${MIN_AGE} years.`);
      return;
    }
    if (!allScreeningAnswered) {
      setErrorMsg('Please answer all 5 health screening questions before continuing.');
      return;
    }
    if (hasAnyYes && !doctorAcknowledged) {
      setErrorMsg('Please acknowledge the physician consultation advice to proceed.');
      return;
    }
    if (!disclaimerAccepted) {
      setErrorMsg('You must accept the safety disclaimer to begin training.');
      return;
    }

    setSubmitting(true);
    const nowIso = new Date().toISOString();
    const todayDate = nowIso.split('T')[0];

    try {
      // 1. Update profiles table
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          full_name: fullName.trim(),
          height_cm: Number(heightCm),
          weight_kg: Number(weightKg),
          age: Number(age),
          gender,
          disclaimer_accepted_at: nowIso,
          disclaimer_version: DISCLAIMER_VERSION,
          screening_completed_at: nowIso,
          screening_flag: hasAnyYes,
        })
        .eq('id', user.id);

      if (profileError) throw profileError;

      // 2. Insert initial entry into body_metrics
      const { error: metricError } = await supabase.from('body_metrics').insert({
        user_id: user.id,
        weight_kg: Number(weightKg),
        measured_on: todayDate,
      });

      if (metricError) throw metricError;

      await refreshProfile();
      navigate('/placement', { replace: true });
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save onboarding data.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 max-w-sm mx-auto w-full py-2 space-y-6">
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neon/10 border border-neon/30 text-[11px] font-semibold text-neon">
          <Sparkles size={12} /> Athlete Setup
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-zinc-100">Welcome to Handstand Journey</h2>
        <p className="text-xs text-zinc-400">Complete your profile to personalize metrics and ensure safe progression.</p>
      </div>

      {errorMsg && (
        <div className="bg-rose-950/50 border border-rose-800/60 rounded-xl p-3 flex items-start gap-2 text-xs text-rose-300">
          <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <PhysicalMetricsSection
          fullName={fullName}
          onFullNameChange={setFullName}
          heightCm={heightCm}
          onHeightChange={setHeightCm}
          weightKg={weightKg}
          onWeightChange={setWeightKg}
          age={age}
          onAgeChange={setAge}
          gender={gender}
          onGenderChange={setGender}
          isUnderage={isUnderage}
        />

        <HealthScreeningSection
          answers={screeningAnswers}
          onAnswerChange={handleScreeningAnswer}
          doctorAcknowledged={doctorAcknowledged}
          onDoctorAckChange={setDoctorAcknowledged}
        />

        <SafetyDisclaimerSection
          accepted={disclaimerAccepted}
          onAcceptChange={setDisclaimerAccepted}
        />

        <button
          type="submit"
          disabled={submitting || isUnderage || !disclaimerAccepted || !allScreeningAnswered || (hasAnyYes && !doctorAcknowledged)}
          className="w-full min-h-[48px] rounded-xl bg-neon text-zinc-950 font-bold text-sm hover:bg-neon/90 disabled:opacity-40 disabled:cursor-not-allowed active:scale-98 transition-all shadow-[0_0_20px_rgba(57,255,20,0.3)] flex items-center justify-center gap-2"
        >
          {submitting ? <Loader2 size={18} className="animate-spin" /> : <span>Complete Setup & Start Day 1</span>}
        </button>
      </form>
    </div>
  );
}
