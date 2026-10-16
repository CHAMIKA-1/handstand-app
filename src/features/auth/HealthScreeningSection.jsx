import { AlertTriangle, CheckCircle } from 'lucide-react';
import { HEALTH_SCREENING_QUESTIONS } from './authConstants';

export function HealthScreeningSection({
  answers,
  onAnswerChange,
  doctorAcknowledged,
  onDoctorAckChange,
}) {
  const hasAnyYes = Object.values(answers).some((val) => val === true);

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-1.5">
          Health & Safety Screening
        </h3>
        <p className="text-xs text-zinc-400">
          Please answer these 5 preliminary questions accurately. Your responses determine if physician clearance is advised.
        </p>
      </div>

      <div className="space-y-3">
        {HEALTH_SCREENING_QUESTIONS.map((q, idx) => {
          const currentVal = answers[q.id];
          return (
            <div
              key={q.id}
              className="bg-zinc-900 border border-zinc-800 rounded-xl p-3.5 space-y-2.5"
            >
              <p className="text-xs text-zinc-200 font-medium leading-relaxed">
                <span className="text-neon font-mono mr-1.5">{idx + 1}.</span>
                {q.question}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onAnswerChange(q.id, false)}
                  className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold border transition-all ${
                    currentVal === false
                      ? 'bg-emerald-950/70 border-emerald-600 text-emerald-400'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  No
                </button>
                <button
                  type="button"
                  onClick={() => onAnswerChange(q.id, true)}
                  className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold border transition-all ${
                    currentVal === true
                      ? 'bg-rose-950/70 border-rose-600 text-rose-400'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Yes
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {hasAnyYes && (
        <div className="bg-amber-950/50 border border-amber-600/70 rounded-xl p-3.5 space-y-3 text-xs text-amber-200">
          <div className="flex items-start gap-2.5">
            <AlertTriangle size={18} className="text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-300">Physician Clearance Recommended</p>
              <p className="text-amber-200/90 mt-1 leading-relaxed">
                You answered &quot;Yes&quot; to one or more screening questions. Inversion and upper-body load place substantial stress on your wrists, neck, and circulatory system. We strongly recommend checking with your physician before continuing.
              </p>
            </div>
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer pt-1 border-t border-amber-800/60">
            <input
              type="checkbox"
              checked={doctorAcknowledged}
              onChange={(e) => onDoctorAckChange(e.target.checked)}
              className="mt-0.5 rounded border-amber-600 bg-zinc-900 text-amber-500 focus:ring-amber-500"
            />
            <span className="text-[11px] text-amber-100 font-medium leading-tight">
              I acknowledge this recommendation and confirm that I have consulted (or will consult) a healthcare provider prior to training.
            </span>
          </label>
        </div>
      )}

      {!hasAnyYes && Object.keys(answers).length === HEALTH_SCREENING_QUESTIONS.length && (
        <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-3 flex items-center gap-2 text-xs text-emerald-400">
          <CheckCircle size={16} />
          <span>No medical contraindications reported.</span>
        </div>
      )}
    </div>
  );
}
