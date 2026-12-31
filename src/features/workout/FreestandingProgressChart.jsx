import { Trophy, TrendingUp, Layers } from 'lucide-react';
import {
  buildProgressChartData,
  computeHoldStats,
  getHoldDurationSec,
} from './freestandingEngine';

export function FreestandingProgressChart({ holds = [] }) {
  const stats = computeHoldStats(holds);
  const chart = buildProgressChartData(holds, 320, 145);

  const orderedNewest = [...holds]
    .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
    .slice(0, 5);

  return (
    <div className="space-y-3">
      {/* Summary Stat Cards */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-3 text-center">
          <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)]">
            <Trophy size={12} className="text-amber-500" />
            <span>All-Time PB</span>
          </div>
          <p className="text-lg font-extrabold tabular-nums text-[#0D5BFF] mt-1">
            {stats.allTimePbSec.toFixed(1)}s
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-3 text-center">
          <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)]">
            <TrendingUp size={12} className="text-[#0D5BFF]" />
            <span>Recent Avg</span>
          </div>
          <p className="text-lg font-extrabold tabular-nums text-[var(--app-text,#111827)] mt-1">
            {stats.recentAvgSec.toFixed(1)}s
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-3 text-center">
          <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)]">
            <Layers size={12} className="text-[var(--app-text-muted,#9CA3AF)]" />
            <span>Total Holds</span>
          </div>
          <p className="text-lg font-extrabold tabular-nums text-[var(--app-text,#111827)] mt-1">
            {stats.totalLogged}
          </p>
        </div>
      </div>

      {/* Clean Studio SVG Progression Line Graph */}
      <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold tracking-tight text-[var(--app-text,#111827)]">
            Freestanding Progression
          </h3>
          <span className="text-xs font-semibold text-[var(--app-text-secondary,#6B7280)] tabular-nums">
            {holds.length > 20 ? 'Last 20 holds' : `${holds.length} holds`}
          </span>
        </div>

        {chart.points.length === 0 ? (
          <div className="h-28 rounded-xl bg-[var(--app-subtle,#F1F4F9)] flex items-center justify-center text-center px-4">
            <p className="text-xs text-[var(--app-text-secondary,#6B7280)]">
              Log your first freestanding hold to start tracking your Personal Best curve.
            </p>
          </div>
        ) : (
          <svg
            viewBox="0 0 320 145"
            className="w-full h-36 bg-[var(--app-subtle,#F1F4F9)]/65 rounded-xl border border-[var(--app-border,#E8EDF5)] overflow-visible"
            role="img"
            aria-label="Freestanding handstand hold progression graph"
          >
            <defs>
              <linearGradient id="hsHoldGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0D5BFF" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#0D5BFF" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {chart.yTicks.map((tick) => (
              <g key={tick.value}>
                <line
                  x1="32"
                  y1={tick.y}
                  x2="306"
                  y2={tick.y}
                  stroke="#CBD5E1"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x="27"
                  y={tick.y + 3}
                  textAnchor="end"
                  fill="#6B7280"
                  fontSize="9"
                  fontWeight="600"
                >
                  {tick.value}s
                </text>
              </g>
            ))}

            {chart.areaPath && <path d={chart.areaPath} fill="url(#hsHoldGrad)" />}

            {chart.linePath && (
              <path
                d={chart.linePath}
                fill="none"
                stroke="#0D5BFF"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {chart.points.map((pt) => (
              <g key={pt.id}>
                {pt.isPb && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="6"
                    fill="none"
                    stroke="#D97706"
                    strokeWidth="1.5"
                    opacity="0.85"
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={pt.isPb ? '3.8' : '3'}
                  fill={pt.isPb ? '#D97706' : '#0D5BFF'}
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                <title>{`${pt.durationSec.toFixed(1)}s (${pt.date})`}</title>
              </g>
            ))}
          </svg>
        )}

        {orderedNewest.length > 0 && (
          <div className="pt-1 space-y-1.5">
            <p className="text-[11px] font-bold text-[var(--app-text-secondary,#6B7280)]">
              Recent Logged Holds
            </p>
            <div className="divide-y divide-[var(--app-border,#E8EDF5)] bg-[var(--app-subtle,#F1F4F9)] rounded-xl overflow-hidden">
              {orderedNewest.map((item) => {
                const dur = getHoldDurationSec(item);
                const isPbMatch = stats.allTimePbSec > 0 && dur === stats.allTimePbSec;
                return (
                  <div
                    key={item.id}
                    className="px-3 py-2 flex items-center justify-between text-xs tabular-nums"
                  >
                    <span className="text-[var(--app-text-secondary,#6B7280)]">{item.logged_date}</span>
                    <div className="flex items-center gap-2">
                      {isPbMatch && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700">
                          PB
                        </span>
                      )}
                      <span className="font-bold text-[var(--app-text,#111827)]">
                        {dur.toFixed(1)}s
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
