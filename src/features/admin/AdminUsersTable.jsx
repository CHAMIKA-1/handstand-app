import { Search, ChevronRight, Flame, Trophy } from 'lucide-react';

const WRIST_BADGE = {
  'No Pain': 'bg-emerald-950/70 border-[#22C55E]/40 text-[#22C55E]',
  'Mild Tightness': 'bg-amber-950/70 border-amber-500/40 text-amber-300',
  Sore: 'bg-rose-950/70 border-rose-500/40 text-rose-300',
};

export function AdminUsersTable({
  athletes = [],
  searchQuery,
  onSearchChange,
  filterMode,
  onFilterChange,
  onSelectAthlete,
}) {
  return (
    <div className="pro-card rounded-2xl p-4 space-y-4">
      {/* Search & Filter Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search athlete by name or email..."
            className="w-full min-h-[42px] bg-[#0A0F14]/90 border border-white/10 rounded-xl pl-9 pr-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-cyan-400"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'active', label: 'Active Today' },
            { id: 'alerts', label: 'Wrist Alerts' },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => onFilterChange(pill.id)}
              className={`min-h-[34px] px-3 py-1 rounded-full text-[11px] font-semibold border transition-all ${
                filterMode === pill.id
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
                  : 'bg-zinc-900/70 border-white/10 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {athletes.length === 0 ? (
        <div className="py-10 text-center text-xs text-zinc-500">
          No athletes match the current filter.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                <th className="py-2.5 px-2">Athlete</th>
                <th className="py-2.5 px-2">Joined</th>
                <th className="py-2.5 px-2">Progress</th>
                <th className="py-2.5 px-2">Streak</th>
                <th className="py-2.5 px-2">Hold PB</th>
                <th className="py-2.5 px-2">Wrist Log</th>
                <th className="py-2.5 px-2 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs">
              {athletes.map((athlete) => {
                const wristCls =
                  WRIST_BADGE[athlete.latestWristComfort] ||
                  'bg-zinc-900 border-white/10 text-zinc-500';
                return (
                  <tr
                    key={athlete.id}
                    onClick={() => onSelectAthlete(athlete)}
                    className="hover:bg-white/[0.04] cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-2">
                      <p className="font-semibold text-zinc-100">{athlete.fullName}</p>
                      <p className="text-[11px] font-mono text-zinc-400">{athlete.email}</p>
                    </td>
                    <td className="py-3 px-2 font-mono text-[11px] text-zinc-400 whitespace-nowrap">
                      {athlete.joinedDate}
                    </td>
                    <td className="py-3 px-2 whitespace-nowrap">
                      <span className="font-mono text-cyan-300 font-semibold">
                        {`P${athlete.currentPhase} • Day ${athlete.currentDay}`}
                      </span>
                    </td>
                    <td className="py-3 px-2 font-mono whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 text-orange-400">
                        <Flame size={12} /> {`${athlete.currentStreak}d`}
                      </span>
                    </td>
                    <td className="py-3 px-2 font-mono whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 text-[#22C55E] font-semibold">
                        <Trophy size={12} /> {`${athlete.bestHoldSec.toFixed(1)}s`}
                      </span>
                    </td>
                    <td className="py-3 px-2 whitespace-nowrap">
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${wristCls}`}>
                        {athlete.latestWristComfort || 'No logs'}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectAthlete(athlete);
                        }}
                        aria-label={`Inspect ${athlete.fullName}`}
                        className="p-1.5 rounded-lg bg-zinc-900 border border-white/10 text-zinc-300 hover:text-white"
                      >
                        <ChevronRight size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
