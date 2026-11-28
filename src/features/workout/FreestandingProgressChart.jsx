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
    <div className="space-y-3.5">
      {/* Summary Stat Cards */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            <Trophy size={11} className="text-neon" />
            <span>All-Time PB</span>
          </div>
          <p className="text-lg font-mono font-extrabold text-neon mt-1">
            {stats.allTimePbSec.toFixed(1)}s
          </p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            <TrendingUp size={11} className="text-cyan-400" />
            <span>Recent Avg</span>
          </div>
          <p className="text-lg font-mono font-extrabold text-cyan-300 mt-1">
            {stats.recentAvgSec.toFixed(1)}s
          </p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            <Layers size={11} className="text-zinc-400" />
            <span>Total Holds</span>
          </div>
          <p className="text-lg font-mono font-extrabold text-zinc-100 mt-1">
            {stats.totalLogged}
          </p>
        </div>
      </div>

      {/* Dark-mode SVG Progression Line Graph */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-zinc-200 uppercase tracking-wider">
            Freestanding Progression
          </h3>
          <span className="text-[11px] font-mono text-zinc-500">
            {holds.length > 20 ? 'Last 20 holds' : `${holds.length} holds`}
          </span>
        </div>

        {chart.points.length === 0 ? (
          <div className="h-32 rounded-xl bg-zinc-950/70 border border-zinc-800/70 flex items-center justify-center text-center px-4">
            <p className="text-xs text-zinc-500">
              Log your first freestanding hold above to start tracking your Personal Best curve.
            </p>
          </div>
        ) : (
          <svg
            viewBox="0 0 320 145"
            className="w-full h-36 bg-zinc-950/80 rounded-xl border border-zinc-800/70 overflow-visible"
            role="img"
            aria-label="Freestanding handstand hold progression graph"
          >
            <defs>
              <linearGradient id="hsHoldGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#39FF14" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#39FF14" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Horizontal dashed gridlines */}
            {chart.yTicks.map((tick) => (
              <g key={tick.value}>
                <line
                  x1="32"
                  y1={tick.y}
                  x2="306"
                  y2={tick.y}
                  stroke="#27272a"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x="27"
                  y={tick.y + 3}
                  textAnchor="end"
                  fill="#71717a"
                  fontSize="9"
                  fontFamily="monospace"
                >
                  {tick.value}s
                </text>
              </g>
            ))}

            {/* Shaded curve area */}
            {chart.areaPath && <path d={chart.areaPath} fill="url(#hsHoldGrad)" />}

            {/* Trend line */}
            {chart.linePath && (
              <path
                d={chart.linePath}
                fill="none"
                stroke="#39FF14"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Data points */}
            {chart.points.map((pt) => (
              <g key={pt.id}>
                {pt.isPb && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="6"
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="1.5"
                    opacity="0.8"
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={pt.isPb ? '3.5' : '2.8'}
                  fill={pt.isPb ? '#22d3ee' : '#39FF14'}
                  stroke="#09090b"
                  strokeWidth="1"
                />
                <title>{`${pt.durationSec.toFixed(1)}s (${pt.date})`}</title>
              </g>
            ))}
          </svg>
        )}

        {/* Recent Logged Holds */}
        {orderedNewest.length > 0 && (
          <div className="pt-1 space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Recent Logged Holds
            </p>
            <div className="divide-y divide-zinc-800/60 bg-zinc-950/60 border border-zinc-800/60 rounded-xl overflow-hidden">
              {orderedNewest.map((item) => {
                const dur = getHoldDurationSec(item);
                const isPbMatch = stats.allTimePbSec > 0 && dur === stats.allTimePbSec;
                return (
                  <div
                    key={item.id}
                    className="px-3 py-2 flex items-center justify-between text-xs"
                  >
                    <span className="font-mono text-zinc-400">{item.logged_date}</span>
                    <div className="flex items-center gap-2">
                      {isPbMatch && (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-950/80 border border-neon/40 text-neon">
                          PB
                        </span>
                      )}
                      <span className="font-mono font-bold text-zinc-100">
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
