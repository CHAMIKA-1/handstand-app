import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  Crown,
  Flame,
  Loader2,
  Medal,
  ShieldCheck,
  Timer,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { UserAvatar } from '../profile/AthleteAvatars';
import {
  fetchCommunityLeaderboard,
  getLocalLeaderboardSelf,
  setLeaderboardOptIn,
  syncUserLeaderboardEntry,
} from '../../features/leaderboard/leaderboardRepo';
import { useLanguage } from '../../features/i18n/LanguageContext';
import { useToast } from '../common/ToastContext';
import { triggerSetHaptic } from '../../lib/haptics';

const SORT_TABS = [
  { id: 'xp_points', labelKey: 'leaderboard.tabXp', icon: Zap },
  { id: 'current_streak', labelKey: 'leaderboard.tabStreak', icon: Flame },
  { id: 'best_hold_seconds', labelKey: 'leaderboard.tabHold', icon: Timer },
];

function formatMetric(entry, sortBy) {
  if (sortBy === 'current_streak') {
    return `${Number(entry?.current_streak) || 0}d`;
  }
  if (sortBy === 'best_hold_seconds') {
    return `${(Number(entry?.best_hold_seconds) || 0).toFixed(1)}s`;
  }
  return `${(Number(entry?.xp_points) || 0).toLocaleString()} XP`;
}

function PodiumSlot({ entry, rankPos, sortBy, isCurrentUser, youLabel }) {
  if (!entry) return null;

  const isFirst = rankPos === 1;
  const isSecond = rankPos === 2;

  const frameStyles = isFirst
    ? 'border-yellow-400/60 bg-gradient-to-b from-yellow-500/20 via-amber-500/10 to-[#080D18] shadow-[0_0_26px_rgba(250,204,21,0.25)] -mt-2'
    : isSecond
      ? 'border-slate-300/45 bg-gradient-to-b from-slate-300/15 via-slate-500/8 to-[#080D18] shadow-[0_0_18px_rgba(203,213,225,0.14)] mt-2'
      : 'border-amber-600/50 bg-gradient-to-b from-amber-700/20 via-orange-900/10 to-[#080D18] shadow-[0_0_18px_rgba(217,119,6,0.16)] mt-3';

  const badgeColor = isFirst
    ? 'bg-gradient-to-r from-yellow-300 to-amber-400 text-zinc-950'
    : isSecond
      ? 'bg-gradient-to-r from-slate-200 to-slate-400 text-zinc-950'
      : 'bg-gradient-to-r from-amber-500 to-orange-600 text-zinc-950';

  const RankEmblem = isFirst ? Crown : isSecond ? Medal : Award;

  return (
    <div
      className={`rounded-2xl border p-2.5 flex flex-col items-center text-center relative transition-all ${frameStyles}`}
    >
      <span
        className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9px] font-mono font-black mb-1.5 ${badgeColor}`}
      >
        <RankEmblem size={10} strokeWidth={2.5} />
        <span>#{rankPos}</span>
      </span>

      <UserAvatar
        avatarUrl={entry.avatar_url}
        avatarPreset={entry.avatar_preset}
        displayName={entry.display_name}
        size={isFirst ? 48 : 40}
      />

      <p className="text-[11px] font-extrabold text-zinc-50 truncate max-w-full mt-1.5 leading-tight">
        {entry.display_name}
        {isCurrentUser && (
          <span className="ml-1 text-[9px] font-mono text-[var(--accent-primary,#39FF14)]">
            ({youLabel})
          </span>
        )}
      </p>

      <p className="text-[9px] font-mono text-zinc-400 truncate max-w-full">
        {entry.rank_title || 'Gravity Rookie'}
      </p>

      <p
        className={`text-xs font-mono font-black tabular-nums mt-1 ${
          isFirst ? 'text-yellow-300' : isSecond ? 'text-slate-200' : 'text-amber-400'
        }`}
      >
        {formatMetric(entry, sortBy)}
      </p>
    </div>
  );
}

export function LeaderboardModal({
  open,
  onClose,
  userId,
  appProfile,
  updateAppProfile,
  xpState,
  currentStreak = 0,
}) {
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [sortBy, setSortBy] = useState('xp_points');
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toggling, setToggling] = useState(false);

  const localSelf = userId ? getLocalLeaderboardSelf(userId) : null;
  const optedIn =
    typeof appProfile?.leaderboard_opted_in === 'boolean'
      ? appProfile.leaderboard_opted_in
      : Boolean(localSelf?.opted_in);

  const buildCurrentStats = useCallback(
    () => ({
      display_name: appProfile?.display_name || 'Athlete',
      avatar_url: appProfile?.avatar_url || null,
      avatar_preset: appProfile?.avatar_preset || 'handstander',
      current_streak: Number(currentStreak) || 0,
      best_hold_seconds: Number(xpState?.counts?.bestHoldSeconds) || 0,
      total_workouts: Number(xpState?.counts?.totalWorkouts) || 0,
      xp_points: Number(xpState?.totalXp) || 0,
      rank_title: xpState?.currentRank?.title || 'Gravity Rookie',
      opted_in: optedIn,
    }),
    [appProfile, currentStreak, xpState, optedIn]
  );

  const loadBoard = useCallback(
    async (activeSort = sortBy) => {
      setLoading(true);
      try {
        // Keep current user's live stats fresh on the board if already opted in
        if (userId && optedIn) {
          await syncUserLeaderboardEntry(userId, buildCurrentStats());
        }
        const res = await fetchCommunityLeaderboard({
          sortBy: activeSort,
          currentUserId: userId,
          limit: 50,
        });
        setEntries(Array.isArray(res?.entries) ? res.entries : []);
      } finally {
        setLoading(false);
      }
    },
    [sortBy, userId, optedIn, buildCurrentStats]
  );

  useEffect(() => {
    if (!open) return;
    loadBoard(sortBy);
  }, [open, sortBy, loadBoard]);

  // Lock background scroll while modal is open
  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  const handleToggleOptIn = async () => {
    if (!userId || toggling) return;
    triggerSetHaptic();
    const nextState = !optedIn;
    setToggling(true);
    try {
      await setLeaderboardOptIn({
        userId,
        optedIn: nextState,
        statsPayload: buildCurrentStats(),
        updateAppProfile,
      });

      const res = await fetchCommunityLeaderboard({
        sortBy,
        currentUserId: userId,
        limit: 50,
      });
      setEntries(Array.isArray(res?.entries) ? res.entries : []);

      showToast({
        type: nextState ? 'success' : 'info',
        title: nextState ? 'Joined Leaderboard!' : 'Hidden from Leaderboard',
        message: nextState
          ? 'Your XP, streak & best hold are now live on the board.'
          : 'Your stats have been hidden from other athletes.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Update Failed',
        message: err?.message || 'Could not update leaderboard privacy setting.',
      });
    } finally {
      setToggling(false);
    }
  };

  const podiumTop3 = entries.slice(0, 3);
  const myRankIdx = entries.findIndex((e) => e.user_id === userId);
  const youLabel = t('leaderboard.you');

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('leaderboard.title')}
    >
      <div className="w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden rounded-2xl bg-[#0A101C] border border-amber-400/35 shadow-[0_24px_64px_rgba(0,0,0,0.85)] celebration-modal-in">
        {/* Pinned Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-3.5 border-b border-white/10 bg-slate-950/95">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-zinc-950 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(245,158,11,0.4)]">
              <Trophy size={18} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-black text-zinc-50 leading-tight truncate">
                {t('leaderboard.title')}
              </h2>
              <p className="text-[11px] text-zinc-400 truncate">
                {t('leaderboard.subtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close leaderboard"
            className="w-8 h-8 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center shrink-0"
          >
            <X size={15} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-4">
          {/* Opt-In Privacy Switch */}
          <div className="rounded-2xl bg-[#070C15] border border-white/12 p-3.5 flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-zinc-100">
                <ShieldCheck
                  size={14}
                  className={optedIn ? 'text-emerald-400' : 'text-zinc-400'}
                />
                <span>{t('leaderboard.joinTitle')}</span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-snug">
                {t('leaderboard.joinDesc')}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={optedIn}
              onClick={handleToggleOptIn}
              disabled={toggling}
              className={`shrink-0 relative w-12 h-7 rounded-full border transition-all flex items-center px-0.5 ${
                optedIn
                  ? 'bg-[var(--accent-solid,#22C55E)] border-[var(--accent-primary,#39FF14)] shadow-[0_0_12px_var(--accent-glow,rgba(57,255,20,0.35))]'
                  : 'bg-zinc-800 border-white/15'
              } disabled:opacity-60`}
            >
              <span
                className={`w-5 h-5 rounded-full bg-white shadow transition-transform flex items-center justify-center ${
                  optedIn ? 'translate-x-5' : 'translate-x-0'
                }`}
              >
                {toggling && <Loader2 size={10} className="animate-spin text-zinc-900" />}
              </span>
            </button>
          </div>

          {/* 3 Sortable Ranking Tabs */}
          <div
            role="tablist"
            aria-label="Leaderboard sort criteria"
            className="p-1 rounded-xl bg-[#070B14] border border-white/10 grid grid-cols-3 gap-1"
          >
            {SORT_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = sortBy === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSortBy(tab.id)}
                  className={`min-h-[36px] rounded-lg px-2 text-[11px] font-bold flex items-center justify-center gap-1 transition-all ${
                    active
                      ? 'bg-gradient-to-r from-amber-500/25 to-cyan-500/20 border border-amber-400/55 text-zinc-50 shadow-[0_0_14px_rgba(245,158,11,0.2)]'
                      : 'border border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Icon size={12} className={active ? 'text-amber-300' : 'text-zinc-500'} />
                  <span className="truncate">{t(tab.labelKey)}</span>
                </button>
              );
            })}
          </div>

          {/* Leaderboard Body */}
          {loading ? (
            <div className="py-10 flex flex-col items-center justify-center gap-2 text-zinc-400">
              <Loader2 size={22} className="animate-spin text-amber-400" />
              <p className="text-xs font-mono">{t('leaderboard.loading')}</p>
            </div>
          ) : entries.length === 0 ? (
            /* Clean Empty State with Direct 1-Tap Opt-In CTA */
            <div className="rounded-2xl bg-[#070C15] border border-white/10 p-6 text-center space-y-3">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-300 flex items-center justify-center">
                <Users size={22} strokeWidth={2} />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-black text-zinc-100">
                  {t('leaderboard.emptyTitle')}
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed max-w-xs mx-auto">
                  {t('leaderboard.emptyDesc')}
                </p>
              </div>
              {!optedIn && (
                <button
                  type="button"
                  onClick={handleToggleOptIn}
                  disabled={toggling}
                  className="min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-[#F59E0B] to-[#FACC15] text-zinc-950 font-black text-xs inline-flex items-center gap-1.5 shadow-[0_0_16px_rgba(245,158,11,0.28)] hover:brightness-105 active:scale-[0.97] transition-all disabled:opacity-60"
                >
                  <ShieldCheck size={14} />
                  <span>{t('v7.emptyLeaderboardCta')}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Top-3 Podium */}
              <div className="grid grid-cols-3 gap-2 items-end pt-2">
                {/* 2nd Place (Left) */}
                <div>
                  {podiumTop3[1] ? (
                    <PodiumSlot
                      entry={podiumTop3[1]}
                      rankPos={2}
                      sortBy={sortBy}
                      isCurrentUser={podiumTop3[1].user_id === userId}
                      youLabel={youLabel}
                    />
                  ) : (
                    <div className="h-24 rounded-2xl border border-dashed border-white/[0.08] bg-white/[0.01]" />
                  )}
                </div>

                {/* 1st Place (Center) */}
                <div>
                  <PodiumSlot
                    entry={podiumTop3[0]}
                    rankPos={1}
                    sortBy={sortBy}
                    isCurrentUser={podiumTop3[0].user_id === userId}
                    youLabel={youLabel}
                  />
                </div>

                {/* 3rd Place (Right) */}
                <div>
                  {podiumTop3[2] ? (
                    <PodiumSlot
                      entry={podiumTop3[2]}
                      rankPos={3}
                      sortBy={sortBy}
                      isCurrentUser={podiumTop3[2].user_id === userId}
                      youLabel={youLabel}
                    />
                  ) : (
                    <div className="h-20 rounded-2xl border border-dashed border-white/[0.08] bg-white/[0.01]" />
                  )}
                </div>
              </div>

              {/* Full Ranked List */}
              <div className="space-y-1.5">
                {entries.map((entry, idx) => {
                  const isMe = entry.user_id === userId;
                  return (
                    <div
                      key={entry.user_id || idx}
                      className={`cv-list-item rounded-xl px-3 py-2.5 border flex items-center justify-between gap-2.5 transition-colors duration-150 ${
                        isMe
                          ? 'bg-emerald-500/12 border-[var(--accent-primary,#39FF14)] shadow-[0_0_16px_var(--accent-glow,rgba(57,255,20,0.2))]'
                          : 'bg-[#070C15]/90 border-white/[0.08]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-6 text-center text-xs font-mono font-black tabular-nums shrink-0 ${
                            idx === 0
                              ? 'text-yellow-300'
                              : idx === 1
                                ? 'text-slate-300'
                                : idx === 2
                                  ? 'text-amber-500'
                                  : 'text-zinc-500'
                          }`}
                        >
                          #{idx + 1}
                        </span>

                        <UserAvatar
                          avatarUrl={entry.avatar_url}
                          avatarPreset={entry.avatar_preset}
                          displayName={entry.display_name}
                          size={34}
                        />

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-zinc-100 truncate">
                              {entry.display_name}
                            </p>
                            {isMe && (
                              <span className="px-1.5 py-0.5 rounded-full bg-[var(--accent-primary,#39FF14)] text-zinc-950 text-[9px] font-mono font-black uppercase shrink-0">
                                {youLabel}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] font-mono text-zinc-400 truncate">
                            {entry.rank_title || 'Gravity Rookie'} • {entry.total_workouts || 0} workouts
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0 tabular-nums">
                        <p className="text-xs font-mono font-black text-zinc-50">
                          {formatMetric(entry, sortBy)}
                        </p>
                        <p className="text-[9px] font-mono text-zinc-500">
                          {sortBy === 'xp_points'
                            ? `${entry.current_streak || 0}d • ${(Number(entry.best_hold_seconds) || 0).toFixed(0)}s`
                            : `${(entry.xp_points || 0).toLocaleString()} XP`}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {myRankIdx >= 0 && (
                <p className="text-center text-[10px] font-mono text-zinc-400 tabular-nums">
                  Your current standing: <strong className="text-zinc-100">#{myRankIdx + 1}</strong> of {entries.length}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Pinned Footer */}
        <div className="shrink-0 border-t border-white/10 p-3.5 bg-slate-950/95">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[42px] rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-zinc-100 font-bold text-xs transition-colors"
          >
            {t('leaderboard.close')}
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}


export default LeaderboardModal;
