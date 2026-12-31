import { useCallback, useEffect, useState } from 'react';
import { Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { Dumbbell, Layers, SlidersHorizontal } from 'lucide-react';
import { useAuth } from '../auth/useAuth';
import { useProgression } from '../progression/useProgression';
import { useUserAppProfile } from '../profile/UserAppProfileContext';
import { useLanguage } from '../i18n/LanguageContext';
import { syncLeaderboardIfOptedIn } from '../leaderboard/leaderboardRepo';
import { canAccessStrength } from './strengthAuth';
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
  const [searchParams, setSearchParams] = useSearchParams();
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

  // Honor ?focusCycle=1..4 links from Home Body Focus hub cleanly
  useEffect(() => {
    if (loading) return;
    const fc = Number(searchParams.get('focusCycle'));
    if (fc >= 1 && fc <= 4) {
      const unlocked = Number(strengthProgression?.unlocked_day) || 1;
      const lvl = getLevelForStrengthDay(unlocked);
      // Pick the matching cycle day (1=Push, 2=Pull, 3=Legs, 4=Recovery) within the user's current level
      const targetDay = Math.min(TOTAL_STRENGTH_DAYS, lvl.startDay + (fc - 1));
      setSelectedProgramDay(targetDay);
      setViewedCycleDay(fc);
      setActiveTab('today');
      setSearchParams({}, { replace: true });
    }
  }, [loading, searchParams, setSearchParams, strengthProgression?.unlocked_day]);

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
      {/* Clean Studio Header */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="min-w-0">
          <h1 className="text-xl font-extrabold tracking-tight text-[var(--app-text,#111827)] leading-tight truncate">
            {t('strength.title')}
          </h1>
          <p className="text-xs font-medium text-[var(--app-text-secondary,#6B7280)] truncate mt-0.5">
            {t('strength.eyebrow')}
          </p>
        </div>

        <span className="px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#0D5BFF] text-xs font-extrabold shrink-0 tabular-nums">
          L{activeLevel.level} • D{unlockedDay}/{TOTAL_STRENGTH_DAYS}
        </span>
      </div>

      {/* Clean White Play Store Segmented Sub-Navigation: Today | Levels | My Gear */}
      <div
        role="tablist"
        aria-label="Strength module sections"
        className="p-1 rounded-full bg-[var(--app-subtle,#EEF2F7)] grid grid-cols-3 gap-1"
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
              className={`min-h-[38px] rounded-full px-2 text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                isActive
                  ? 'bg-[var(--app-surface,#FFFFFF)] text-[#0D5BFF] shadow-sm'
                  : 'text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)]'
              }`}
            >
              <Icon size={13} strokeWidth={isActive ? 2.2 : 1.9} />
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
