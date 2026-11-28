import { ClipboardCheck, Calendar } from 'lucide-react';

const WRIST_BADGE_MAP = {
  'No Pain': 'bg-emerald-950/70 border-neon/40 text-neon',
  'Mild Tightness': 'bg-amber-950/70 border-amber-500/40 text-amber-300',
  Sore: 'bg-rose-950/70 border-rose-500/40 text-rose-300',
};

export function CheckinHistoryCard({ checkins = [] }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
          <ClipboardCheck size={16} />
          <span>Wrist &amp; Session Check-in Log</span>
        </div>
        <span className="text-[11px] font-mono text-zinc-500">
          {checkins.length} logged
        </span>
      </div>

      {checkins.length === 0 ? (
        <p className="text-xs text-zinc-400 bg-zinc-950/60 border border-zinc-800/60 rounded-xl p-3">
          No post-workout check-ins logged yet. Finish a training session to track workout effort and wrist comfort.
        </p>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
          {checkins.slice(0, 10).map((entry) => {
            const wristCls =
              WRIST_BADGE_MAP[entry.wrist_comfort] ||
              'bg-zinc-800 border-zinc-700 text-zinc-300';

            return (
              <div
                key={entry.id}
                className="bg-zinc-950/75 border border-zinc-800/80 rounded-xl p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold text-zinc-100 flex items-center gap-1.5">
                    <Calendar size={12} className="text-cyan-400" />
                    <span>{`Day ${entry.day_number} •`}</span>
                    <span className="font-mono font-normal text-zinc-400">
                      {entry.session_date}
                    </span>
                  </span>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-200">
                      {entry.difficulty}
                    </span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${wristCls}`}>
                      {entry.wrist_comfort}
                    </span>
                  </div>
                </div>

                {entry.note && (
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    “{entry.note}”
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
