import { useState } from 'react';
import { ClipboardCheck, AlertTriangle, ArrowRight, Loader2 } from 'lucide-react';

const DIFFICULTY_OPTIONS = ['Easy', 'Just Right', 'Hard'];
const WRIST_OPTIONS = [
  { label: 'No Pain', tone: 'active:scale-95', selectedCls: 'bg-emerald-950/80 border-neon text-neon' },
  { label: 'Mild Tightness', tone: 'active:scale-95', selectedCls: 'bg-amber-950/70 border-amber-400 text-amber-300' },
  { label: 'Sore', tone: 'active:scale-95', selectedCls: 'bg-rose-950/70 border-rose-400 text-rose-300' },
];

export function PostWorkoutCheckinForm({
  dayNumber,
  parentSaving,
  onSaveCheckin,
  onSkipReturn,
}) {
  const [difficulty, setDifficulty] = useState('');
  const [wristComfort, setWristComfort] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!difficulty || !wristComfort) {
      setValidationError('Tap both a Difficulty and Wrist Comfort option to log this session.');
      return;
    }

    try {
      setSubmitting(true);
      setValidationError('');
      await onSaveCheckin({
        dayNumber,
        difficulty,
        wristComfort,
        note: note.trim(),
      });
    } catch (err) {
      setValidationError(err.message || 'Could not save check-in.');
      setSubmitting(false);
    }
  };

  const isBusy = Boolean(parentSaving || submitting);

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full bg-zinc-900/95 border border-zinc-800 rounded-2xl p-4 text-left space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold uppercase tracking-wider">
          <ClipboardCheck size={15} />
          <span>Post-Workout Check-in</span>
        </div>
        <span className="text-[11px] font-mono text-zinc-500">Day {dayNumber}</span>
      </div>

      {/* 1-tap Difficulty */}
      <div className="space-y-1.5">
        <span className="text-xs font-semibold text-zinc-300 block">Session Difficulty</span>
        <div className="grid grid-cols-3 gap-2">
          {DIFFICULTY_OPTIONS.map((opt) => {
            const active = difficulty === opt;
            return (
              <button
                key={opt}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setDifficulty(opt);
                  setValidationError('');
                }}
                className={`min-h-[42px] px-2 py-1.5 rounded-xl border text-xs font-semibold transition-all active:scale-95 ${
                  active
                    ? 'bg-emerald-950/75 border-neon text-neon shadow-[0_0_12px_rgba(57,255,20,0.2)]'
                    : 'bg-zinc-950/70 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1-tap Wrist Comfort */}
      <div className="space-y-1.5">
        <span className="text-xs font-semibold text-zinc-300 block">Wrist Comfort</span>
        <div className="grid grid-cols-3 gap-2">
          {WRIST_OPTIONS.map((opt) => {
            const active = wristComfort === opt.label;
            return (
              <button
                key={opt.label}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setWristComfort(opt.label);
                  setValidationError('');
                }}
                className={`min-h-[42px] px-1.5 py-1.5 rounded-xl border text-[11px] font-semibold transition-all ${opt.tone} ${
                  active
                    ? opt.selectedCls
                    : 'bg-zinc-950/70 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {wristComfort === 'Sore' && (
        <div className="flex items-start gap-2 rounded-xl bg-rose-950/40 border border-rose-800/50 p-2.5 text-[11px] text-rose-200">
          <AlertTriangle size={14} className="text-rose-400 shrink-0 mt-0.5" />
          <span>Listen to tendon feedback—prioritize warmups and avoid pushing through sharp pain tomorrow.</span>
        </div>
      )}

      {/* Optional Note */}
      <div className="space-y-1.5">
        <label htmlFor="checkin-note" className="text-xs font-semibold text-zinc-300 block">
          Session Note <span className="text-zinc-500 font-normal">(optional)</span>
        </label>
        <input
          id="checkin-note"
          type="text"
          maxLength={200}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g., scapular push feeling crisp, left wrist slightly tight"
          className="w-full min-h-[42px] rounded-xl bg-zinc-950 border border-zinc-800 px-3 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-cyan-400"
        />
      </div>

      {validationError && (
        <p className="text-xs text-amber-300 font-medium">{validationError}</p>
      )}

      <div className="space-y-2 pt-1">
        <button
          type="submit"
          disabled={isBusy}
          className="w-full min-h-[48px] rounded-xl bg-neon text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 hover:bg-neon/90 active:scale-[0.98] transition-all shadow-[0_0_15px_rgba(57,255,20,0.3)] disabled:opacity-60"
        >
          {isBusy ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <span>Save Check-in &amp; Return to Plan</span>
              <ArrowRight size={16} />
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onSkipReturn}
          disabled={isBusy}
          className="w-full min-h-[38px] rounded-xl text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-colors disabled:opacity-50"
        >
          Skip Check-in &amp; Return
        </button>
      </div>
    </form>
  );
}
