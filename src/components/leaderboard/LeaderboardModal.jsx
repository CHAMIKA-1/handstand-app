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
    ? 'border-amber-300 bg-amber-50/70 dark:bg-amber-500/10 -mt-2'
    : isSecond
      ? 'border-[var(--app-border,#E8EDF5)] bg-[var(--app-subtle,#F8FAFC)] mt-2'
      : 'border-orange-200/80 bg-orange-50/50 dark:bg-orange-500/10 mt-3';

  const badgeColor = isFirst
    ? 'bg-[#F59E0B] text-white'
    : isSecond
      ? 'bg-[#64748B] text-white'
      : 'bg-[#D97706] text-white';

  const RankEmblem = isFirst ? Crown : isSecond ? Medal : Award;

  return (
    <div
      className={`rounded-2xl border p-2.5 flex flex-col items-center text-center relative transition-colors ${frameStyles}`}
    >
      <span
        className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold mb-1.5 ${badgeColor}`}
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

      <p className="text-xs font-extrabold text-[var(--app-text,#111827)] truncate max-w-full mt-1.5 leading-tight">
        {entry.display_name}
        {isCurrentUser && (
          <span className="ml-1 text-[10px] font-bold text-[#0D5BFF]">
            ({youLabel})
          </span>
        )}
      </p>

      <p className="text-[10px] font-medium text-[var(--app-text-secondary,#6B7280)] truncate max-w-full">
        {entry.rank_title || 'Gravity Rookie'}
      </p>

      <p
        className={`text-xs font-extrabold tabular-nums mt-1 ${
          isFirst ? 'text-[#D97706]' : 'text-[#0D5BFF]'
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
      className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('leaderboard.title')}
    >
      <div className="w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-xl text-[var(--app-text,#111827)]">
        {/* Mobile Drag Handle */}
        <div className="flex justify-center pt-2.5 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-[#CBD5E1]" />
        </div>

        {/* Pinned Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-5 py-3.5 border-b border-[var(--app-border,#E8EDF5)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 text-[#D97706] flex items-center justify-center shrink-0">
              <Trophy size={19} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold tracking-tight text-[var(--app-text,#111827)] leading-tight truncate">
                {t('leaderboard.title')}
              </h2>
              <p className="text-xs text-[var(--app-text-secondary,#6B7280)] truncate">
                {t('leaderboard.subtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close leaderboard"
            className="w-8 h-8 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)] flex items-center justify-center shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Opt-In Privacy Switch */}
          <div className="rounded-2xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] p-3.5 flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--app-text,#111827)]">
                <ShieldCheck
                  size={15}
                  className={optedIn ? 'text-emerald-600' : 'text-[var(--app-text-muted,#9CA3AF)]'}
                />
                <span>{t('leaderboard.joinTitle')}</span>
              </div>
              <p className="text-xs text-[var(--app-text-secondary,#6B7280)] leading-snug">
                {t('leaderboard.joinDesc')}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={optedIn}
              onClick={handleToggleOptIn}
              disabled={toggling}
              className={`shrink-0 relative w-12 h-7 rounded-full transition-colors flex items-center px-1 ${
                optedIn ? 'bg-[#0D5BFF]' : 'bg-[#CBD5E1]'
              } disabled:opacity-60`}
            >
              <span
                className={`w-5 h-5 rounded-full bg-white shadow transition-transform flex items-center justify-center ${
                  optedIn ? 'translate-x-5' : 'translate-x-0'
                }`}
              >
                {toggling && <Loader2 size={10} className="animate-spin text-[#0D5BFF]" />}
              </span>
            </button>
          </div>

          {/* 3 Sortable Ranking Tabs */}
          <div
            role="tablist"
            aria-label="Leaderboard sort criteria"
            className="p-1 rounded-full bg-[var(--app-subtle,#F1F4F9)] grid grid-cols-3 gap-1"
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
                  className={`min-h-[36px] rounded-full px-2 text-xs font-bold flex items-center justify-center gap-1 transition-all ${
                    active
                      ? 'bg-[var(--app-surface,#FFFFFF)] text-[#0D5BFF] shadow-sm'
                      : 'text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)]'
                  }`}
                >
                  <Icon size={12} />
                  <span className="truncate">{t(tab.labelKey)}</span>
                </button>
              );
            })}
          </div>

          {/* Leaderboard Body */}
          {loading ? (
            <div className="py-10 flex flex-col items-center justify-center gap-2 text-[var(--app-text-secondary,#6B7280)]">
              <Loader2 size={22} className="animate-spin text-[#0D5BFF]" />
              <p className="text-xs font-semibold">{t('leaderboard.loading')}</p>
            </div>
          ) : entries.length === 0 ? (
            <div className="rounded-2xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] p-6 text-center space-y-3">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#EEF4FF] text-[#0D5BFF] flex items-center justify-center">
                <Users size={22} strokeWidth={2} />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold text-[var(--app-text,#111827)]">
                  {t('leaderboard.emptyTitle')}
                </h3>
                <p className="text-xs text-[var(--app-text-secondary,#6B7280)] leading-relaxed max-w-xs mx-auto">
                  {t('leaderboard.emptyDesc')}
                </p>
              </div>
              {!optedIn && (
                <button
                  type="button"
                  onClick={handleToggleOptIn}
                  disabled={toggling}
                  className="h-10 px-5 rounded-full bg-[#0D5BFF] hover:bg-[#0B4EE0] text-white font-bold text-xs inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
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
                    <div className="h-24 rounded-2xl border border-dashed border-[var(--app-border,#E8EDF5)]" />
                  )}
                </div>

                <div>
                  <PodiumSlot
                    entry={podiumTop3[0]}
                    rankPos={1}
                    sortBy={sortBy}
                    isCurrentUser={podiumTop3[0].user_id === userId}
                    youLabel={youLabel}
                  />
                </div>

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
                    <div className="h-20 rounded-2xl border border-dashed border-[var(--app-border,#E8EDF5)]" />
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
                      className={`cv-list-item rounded-2xl px-3 py-2.5 border flex items-center justify-between gap-2.5 transition-colors ${
                        isMe
                          ? 'bg-[#F5F9FF] dark:bg-[#0D5BFF]/15 border-[#0D5BFF]'
                          : 'bg-[var(--app-surface,#FFFFFF)] border-[var(--app-border,#E8EDF5)]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-6 text-center text-xs font-extrabold tabular-nums shrink-0 ${
                            idx === 0
                              ? 'text-[#D97706]'
                              : idx === 1
                                ? 'text-[#64748B]'
                                : idx === 2
                                  ? 'text-amber-700'
                                  : 'text-[var(--app-text-muted,#9CA3AF)]'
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
                            <p className="text-xs font-bold text-[var(--app-text,#111827)] truncate">
                              {entry.display_name}
                            </p>
                            {isMe && (
                              <span className="px-1.5 py-0.5 rounded-full bg-[#0D5BFF] text-white text-[9px] font-bold uppercase shrink-0">
                                {youLabel}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[var(--app-text-secondary,#6B7280)] truncate">
                            {entry.rank_title || 'Gravity Rookie'} • {entry.total_workouts || 0} workouts
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0 tabular-nums">
                        <p className="text-xs font-extrabold text-[var(--app-text,#111827)]">
                          {formatMetric(entry, sortBy)}
                        </p>
                        <p className="text-[10px] text-[var(--app-text-secondary,#6B7280)]">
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
                <p className="text-center text-xs text-[var(--app-text-secondary,#6B7280)] tabular-nums">
                  Your standing:{' '}
                  <strong className="text-[var(--app-text,#111827)]">#{myRankIdx + 1}</strong> of{' '}
                  {entries.length}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Pinned Footer */}
        <div className="shrink-0 border-t border-[var(--app-border,#E8EDF5)] p-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full h-11 rounded-full bg-[var(--app-subtle,#F1F4F9)] hover:opacity-90 text-[var(--app-text,#111827)] font-bold text-sm transition-opacity"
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
