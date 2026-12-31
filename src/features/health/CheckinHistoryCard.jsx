import { ClipboardCheck, Calendar } from 'lucide-react';

const WRIST_BADGE_MAP = {
  'No Pain': 'bg-emerald-50 border-emerald-200 text-emerald-700',
  'Mild Tightness': 'bg-amber-50 border-amber-200 text-amber-700',
  Sore: 'bg-rose-50 border-rose-200 text-rose-700',
};

export function CheckinHistoryCard({ checkins = [] }) {
  return (
    <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[#EEF4FF] text-[#0D5BFF] flex items-center justify-center">
            <ClipboardCheck size={16} />
          </div>
          <h3 className="text-sm font-extrabold tracking-tight text-[var(--app-text,#111827)]">
            Wrist &amp; Session Check-in Log
          </h3>
        </div>
        <span className="text-xs font-semibold text-[var(--app-text-secondary,#6B7280)] tabular-nums">
          {checkins.length} logged
        </span>
      </div>

      {checkins.length === 0 ? (
        <p className="text-xs text-[var(--app-text-secondary,#6B7280)] bg-[var(--app-subtle,#F1F4F9)] rounded-xl p-3.5">
          No post-workout check-ins logged yet. Finish a training session to track workout effort and wrist comfort.
        </p>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
          {checkins.slice(0, 10).map((entry) => {
            const wristCls =
              WRIST_BADGE_MAP[entry.wrist_comfort] ||
              'bg-[var(--app-subtle,#F1F4F9)] border-[var(--app-border,#E8EDF5)] text-[var(--app-text-secondary,#6B7280)]';

            return (
              <div
                key={entry.id}
                className="bg-[var(--app-subtle,#F1F4F9)] rounded-xl p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold text-[var(--app-text,#111827)] flex items-center gap-1.5 tabular-nums">
                    <Calendar size={12} className="text-[#0D5BFF]" />
                    <span>{`Day ${entry.day_number} •`}</span>
                    <span className="font-medium text-[var(--app-text-secondary,#6B7280)]">
                      {entry.session_date}
                    </span>
                  </span>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] text-[var(--app-text,#111827)]">
                      {entry.difficulty}
                    </span>
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${wristCls}`}>
                      {entry.wrist_comfort}
                    </span>
                  </div>
                </div>

                {entry.note && (
                  <p className="text-xs text-[var(--app-text-secondary,#6B7280)] leading-relaxed">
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
