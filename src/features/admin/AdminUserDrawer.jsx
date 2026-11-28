import { X, Trophy, Flame, Activity, ClipboardCheck, Calendar } from 'lucide-react';

export function AdminUserDrawer({ athlete, onClose }) {
  if (!athlete) return null;

  const p = athlete.profile || {};
  const heightM = p.height_cm ? Number(p.height_cm) / 100 : null;
  const bmi =
    heightM && p.weight_kg
      ? (Number(p.weight_kg) / (heightM * heightM)).toFixed(1)
      : '—';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Athlete details for ${athlete.fullName}`}
    >
      <div className="w-full max-w-md bg-[#0A0F14] border-l border-white/10 h-full overflow-y-auto p-5 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-zinc-100 truncate">{athlete.fullName}</h2>
            <p className="text-xs font-mono text-cyan-400 truncate">{athlete.email}</p>
            <p className="text-[11px] text-zinc-500 mt-0.5">{`Joined ${athlete.joinedDate}`}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail drawer"
            className="min-h-[38px] min-w-[38px] rounded-xl bg-zinc-900 border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="pro-card rounded-xl p-3">
            <span className="text-[10px] text-zinc-400 uppercase block">Progress</span>
            <span className="text-sm font-mono font-bold text-cyan-300">
              {`P${athlete.currentPhase} D${athlete.currentDay}`}
            </span>
          </div>
          <div className="pro-card rounded-xl p-3">
            <span className="text-[10px] text-zinc-400 uppercase block">Streak</span>
            <span className="text-sm font-mono font-bold text-orange-400 inline-flex items-center gap-1">
              <Flame size={13} /> {`${athlete.currentStreak}d`}
            </span>
          </div>
          <div className="pro-card rounded-xl p-3">
            <span className="text-[10px] text-zinc-400 uppercase block">Hold PB</span>
            <span className="text-sm font-mono font-bold text-[#22C55E] inline-flex items-center gap-1">
              <Trophy size={13} /> {`${athlete.bestHoldSec.toFixed(1)}s`}
            </span>
          </div>
        </div>

        {/* Health & Metrics */}
        <div className="pro-card rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-400 uppercase tracking-wider">
            <Activity size={14} />
            <span>Health &amp; Onboarding</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs text-zinc-300">
            <div>Height: <span className="font-mono text-zinc-100">{p.height_cm ? `${p.height_cm} cm` : '—'}</span></div>
            <div>Weight: <span className="font-mono text-zinc-100">{p.weight_kg ? `${p.weight_kg} kg` : '—'}</span></div>
            <div>Age: <span className="font-mono text-zinc-100">{p.age || '—'}</span></div>
            <div>BMI: <span className="font-mono text-zinc-100">{bmi}</span></div>
          </div>
          <p className="text-[11px] text-zinc-400 pt-1">
            Medical Screening Flag:{' '}
            <span className={athlete.screeningFlag ? 'text-amber-300 font-semibold' : 'text-[#22C55E]'}>
              {athlete.screeningFlag ? 'Flagged — Caution Advised' : 'Cleared'}
            </span>
          </p>
        </div>

        {/* Post-Workout Check-ins & Notes */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-200 uppercase tracking-wider">
            <ClipboardCheck size={14} className="text-cyan-400" />
            <span>{`Check-in Notes (${athlete.checkins.length})`}</span>
          </div>
          {athlete.checkins.length === 0 ? (
            <p className="text-xs text-zinc-500 pro-card rounded-xl p-3">No check-ins logged yet.</p>
          ) : (
            <div className="space-y-2">
              {athlete.checkins.slice(0, 8).map((c) => (
                <div key={c.id} className="pro-card rounded-xl p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-zinc-200">{`Day ${c.day_number} • ${c.session_date}`}</span>
                    <span className="font-mono text-[10px] text-cyan-300">
                      {`${c.difficulty} • ${c.wrist_comfort}`}
                    </span>
                  </div>
                  {c.note && <p className="text-[11px] text-zinc-400">“{c.note}”</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Workout History */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-200 uppercase tracking-wider">
            <Calendar size={14} className="text-[#22C55E]" />
            <span>{`Workout Sessions (${athlete.completedWorkoutsCount})`}</span>
          </div>
          {athlete.sessions.length === 0 ? (
            <p className="text-xs text-zinc-500 pro-card rounded-xl p-3">No completed workout sessions yet.</p>
          ) : (
            <div className="space-y-1.5">
              {athlete.sessions.slice(0, 10).map((s) => (
                <div key={s.id} className="pro-card rounded-xl px-3 py-2 flex items-center justify-between text-xs">
                  <span className="text-zinc-200 font-medium">{`Phase ${s.phase} • Day ${s.day_number}`}</span>
                  <span className="font-mono text-[11px] text-zinc-400">{s.completed_on}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
