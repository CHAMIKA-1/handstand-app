import { useCallback, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Dumbbell, Layers, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useAuth } from '../auth/useAuth';
import { useProgression } from '../progression/useProgression';
import { useUserAppProfile } from '../profile/UserAppProfileContext';
import { useLanguage } from '../i18n/LanguageContext';
import { syncLeaderboardIfOptedIn } from '../leaderboard/leaderboardRepo';
import { canAccessStrength } from './strengthAuth';
import { getDayTheme } from './dayThemes';
import {
  TOTAL_STRENGTH_DAYS,
  getCycleDayForStrengthDay,
  getLevelForStrengthDay,
  normalizeStrengthGear,
} from './strengthData';
import {
  fetchDailyRoutineHistory,
  fetchStrengthWorkoutLogs,
  syncPendingStrengthData,
} from './strengthRepo';
import {
  applyExperiencedStrengthStart,
  buildDefaultStrengthProgression,
  fetchStrengthProgression,
} from './strengthProgressionRepo';
import { StrengthWorkoutTab } from './StrengthWorkoutTab';
import { StrengthLevelsTab } from './StrengthLevelsTab';
import { MyGearTab } from './MyGearTab';
import { StrengthSkeleton } from '../../components/common/SkeletonCard';
import { useToast } from '../../components/common/ToastContext';

const SUB_TABS = [
  { id: 'today', labelKey: 'strength.subToday', icon: Dumbbell },
  { id: 'levels', labelKey: 'strength.subLevels', icon: Layers },
  { id: 'gear', labelKey: 'strength.subGear', icon: SlidersHorizontal },
];

export function StrengthScreen() {
  const { user, session } = useAuth();
  const { completedDays: handstandCompletedDays } = useProgression();
  const { appProfile, updateAppProfile } = useUserAppProfile();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const location = useLocation();
  const isAllowed = canAccessStrength(user, session);
  const userId = user?.id || session?.user?.id || '';

  const [activeTab, setActiveTab] = useState('today');
  const [strengthProgression, setStrengthProgression] = useState(() =>
    buildDefaultStrengthProgression(userId)
  );
  const [selectedProgramDay, setSelectedProgramDay] = useState(1);
  const [viewedCycleDay, setViewedCycleDay] = useState(1);
  const [workoutLogs, setWorkoutLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const gearConfig = normalizeStrengthGear(appProfile?.strength_gear);

  // Immediately clear in-memory state when switching accounts
  useEffect(() => {
    setStrengthProgression(buildDefaultStrengthProgression(userId));
    setSelectedProgramDay(1);
    setViewedCycleDay(1);
    setWorkoutLogs([]);
    setLoading(Boolean(userId && isAllowed));
  }, [userId, isAllowed]);

  const loadAll = useCallback(async () => {
    if (!userId || !isAllowed) {
      setLoading(false);
      return;
    }
    try {
      await syncPendingStrengthData(userId);
      const [prog, wLogs] = await Promise.all([
        fetchStrengthProgression(userId),
        fetchStrengthWorkoutLogs(userId, 120),
      ]);
      setStrengthProgression(prog);
      const unlocked = Number(prog?.unlocked_day) || 1;
      setSelectedProgramDay(unlocked);
      setViewedCycleDay(getCycleDayForStrengthDay(unlocked));
      setWorkoutLogs(Array.isArray(wLogs) ? wLogs : []);
    } finally {
      setLoading(false);
    }
  }, [userId, isAllowed]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Listen for online reconnect, progression updates, and account resets
  useEffect(() => {
    if (!userId || !isAllowed || typeof window === 'undefined') return undefined;
    const handleOnline = () => {
      syncPendingStrengthData(userId).then(() => loadAll());
    };
    const handleSync = () => loadAll();
    window.addEventListener('online', handleOnline);
    window.addEventListener('strength-data-reset', handleSync);
    window.addEventListener('strength-progression-updated', handleSync);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('strength-data-reset', handleSync);
      window.removeEventListener('strength-progression-updated', handleSync);
    };
  }, [userId, isAllowed, loadAll]);

  if (!isAllowed) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const activeTheme = getDayTheme(viewedCycleDay || 1);
  const unlockedDay = Number(strengthProgression?.unlocked_day) || 1;
  const activeLevel = getLevelForStrengthDay(unlockedDay);

  const handleWorkoutCompleted = async (result) => {
    if (result?.progression) {
      setStrengthProgression(result.progression);
    }
    const updatedLogs = result?.log ? [result.log, ...workoutLogs] : workoutLogs;
    setWorkoutLogs(updatedLogs);

    const routineRes = await fetchDailyRoutineHistory(userId).catch(() => ({ history: [] }));
    syncLeaderboardIfOptedIn(userId, appProfile, {
      strengthLogs: updatedLogs,
      routineHistory: routineRes.history,
    }).catch(() => {});
  };

  const handleSelectProgramDay = (dayNum) => {
    setSelectedProgramDay(dayNum);
    setViewedCycleDay(getCycleDayForStrengthDay(dayNum));
    setActiveTab('today');
  };

  const handleStartLevelTwo = async () => {
    if (!userId) return;
    const updated = await applyExperiencedStrengthStart(userId, 29);
    setStrengthProgression(updated);
    setSelectedProgramDay(29);
    setViewedCycleDay(getCycleDayForStrengthDay(29));
    showToast({
      type: 'success',
      title: 'Level 2 Unlocked (Day 29)',
      message: 'Hypertrophy Volume is now your active Strength starting point.',
    });
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Crisp Commercial Header */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="min-w-0">
          <div
            className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-widest"
            style={{ color: activeTheme.primaryHex }}
          >
            <Sparkles size={11} />
            <span>{t('strength.eyebrow')}</span>
          </div>
          <h1 className="text-lg font-black tracking-tight text-zinc-50 leading-tight truncate">
            {t('strength.title')}
          </h1>
        </div>

        <span
          className={`px-2.5 py-1 rounded-full border text-[10px] font-mono font-black shrink-0 tabular-nums ${activeTheme.badgeClass}`}
        >
          L{activeLevel.level} • D{unlockedDay}/{TOTAL_STRENGTH_DAYS}
        </span>
      </div>

      {/* 3-Tab Segmented Sub-Navigation: Today | Levels | My Gear */}
      <div
        role="tablist"
        aria-label="Strength module sections"
        className="p-1 rounded-2xl bg-[#070B14]/95 border border-white/12 grid grid-cols-3 gap-1 shadow-[0_10px_28px_rgba(0,0,0,0.5)]"
      >
        {SUB_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`btn-spring min-h-[42px] rounded-xl px-2 py-1.5 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all duration-200 ${
                isActive
                  ? 'bg-gradient-to-r from-[#F97316]/25 via-[#F59E0B]/20 to-[#06B6D4]/25 border border-[#F59E0B]/65 text-zinc-50 shadow-[0_0_18px_rgba(245,158,11,0.24)]'
                  : 'border border-transparent text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <Icon
                size={13}
                style={isActive ? { color: activeTheme.primaryHex } : undefined}
                className={isActive ? '' : 'text-zinc-500'}
              />
              <span className="truncate">{t(tab.labelKey)}</span>
            </button>
          );
        })}
      </div>

      {/* Sub-tab Body */}
      {loading ? (
        <StrengthSkeleton />
      ) : activeTab === 'today' ? (
        <div key="today" className="animate-tab-enter">
          <StrengthWorkoutTab
            userId={userId}
            programDay={selectedProgramDay}
            strengthProgression={strengthProgression}
            gearConfig={gearConfig}
            workoutLogs={workoutLogs}
            handstandCompletedCount={handstandCompletedDays?.length || 0}
            onWorkoutCompleted={handleWorkoutCompleted}
            onReturnToActiveDay={() => {
              const nextDay = Number(strengthProgression?.unlocked_day) || 1;
              setSelectedProgramDay(nextDay);
              setViewedCycleDay(getCycleDayForStrengthDay(nextDay));
            }}
            onOpenGearTab={() => setActiveTab('gear')}
            onOpenLevelsTab={() => setActiveTab('levels')}
            onSelectedCycleChange={setViewedCycleDay}
          />
        </div>
      ) : activeTab === 'levels' ? (
        <div key="levels" className="animate-tab-enter">
          <StrengthLevelsTab
            progression={strengthProgression}
            selectedProgramDay={selectedProgramDay}
            onSelectDay={handleSelectProgramDay}
            onStartLevelTwo={handleStartLevelTwo}
          />
        </div>
      ) : (
        <div key="gear" className="animate-tab-enter">
          <MyGearTab
            appProfile={appProfile}
            onUpdateAppProfile={updateAppProfile}
          />
        </div>
      )}
    </div>
  );
}

export default StrengthScreen;
