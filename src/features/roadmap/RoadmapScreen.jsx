import { useEffect, useState, useMemo } from 'react';
import { GitBranch, Milestone, Trophy } from 'lucide-react';
import phases from '../../data/phases.json';
import workoutPlan from '../../data/workoutPlan.json';
import { useAuth } from '../auth/useAuth';
import { useProgression } from '../progression/useProgression';
import { useLanguage } from '../i18n/LanguageContext';
import { isPhasePassed, isPhaseUnlocked, getDayStatus } from '../progression/progression';
import { getFreestandingHolds, getWorkoutCheckins } from '../health/trackingRepo';
import { AppSplash } from '../navigation/AppSplash';
import { RoadmapPhaseCard } from './RoadmapPhaseCard';
import { HandstandSkillTree } from '../../components/roadmap/HandstandSkillTree';

export function RoadmapScreen() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { progression, unlockedDay, completedDays, phaseTestResults, loading } = useProgression();
  const [viewMode, setViewMode] = useState('plan'); // 'plan' | 'tree'
  const [checkins, setCheckins] = useState([]);
  const [holds, setHolds] = useState([]);

  useEffect(() => {
    let active = true;
    const loadRoadmapExtras = () => {
      if (!user?.id) {
        setCheckins([]);
        setHolds([]);
        return;
      }
      Promise.all([
        getWorkoutCheckins(user.id, 182).catch(() => []),
        getFreestandingHolds(user.id).catch(() => []),
      ]).then(([cRows, hRows]) => {
        if (!active) return;
        setCheckins(Array.isArray(cRows) ? cRows : []);
        setHolds(Array.isArray(hRows) ? hRows : []);
      });
    };

    loadRoadmapExtras();
    if (typeof window !== 'undefined') {
      window.addEventListener('handstand-progression-updated', loadRoadmapExtras);
    }
    return () => {
      active = false;
      if (typeof window !== 'undefined') {
        window.removeEventListener('handstand-progression-updated', loadRoadmapExtras);
      }
    };
  }, [user?.id]);

  const checkinsByDay = useMemo(() => {
    const map = new Map();
    checkins.forEach((c) => {
      if (!map.has(c.day_number)) {
        map.set(c.day_number, c);
      }
    });
    return map;
  }, [checkins]);

  if (loading) {
    return <AppSplash message="Loading 6-month roadmap..." />;
  }

  const currentUnlockedDay = Number(progression?.current_unlocked_day) || 1;
  const currentPhase = Number(progression?.current_phase) || 1;
  const completedCount = workoutPlan.filter(
    (d) => getDayStatus(d.day, progression, new Date(), { phaseTestResults }) === 'completed'
  ).length;
  const overallPct = Math.min(100, Math.round((completedCount / workoutPlan.length) * 100));

  return (
    <div className="space-y-4">
      {/* Clean Play Store Segmented Switch: 26-Week Plan | Skill Tree */}
      <div
        role="tablist"
        aria-label="Roadmap View Switcher"
        className="p-1 rounded-full bg-[var(--app-subtle,#EEF2F7)] grid grid-cols-2 gap-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'plan'}
          onClick={() => setViewMode('plan')}
          className={`min-h-[36px] rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            viewMode === 'plan'
              ? 'bg-[var(--app-surface,#FFFFFF)] text-[#0D5BFF] shadow-sm'
              : 'text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)]'
          }`}
        >
          <Milestone size={14} />
          <span>{t('v4.weekPlan')}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'tree'}
          onClick={() => setViewMode('tree')}
          className={`min-h-[36px] rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            viewMode === 'tree'
              ? 'bg-[var(--app-surface,#FFFFFF)] text-[#0D5BFF] shadow-sm'
              : 'text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)]'
          }`}
        >
          <GitBranch size={14} />
          <span>{t('v4.skillTree')}</span>
        </button>
      </div>

      {/* Clean White Curriculum Overview Card */}
      <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0D5BFF]">
            <Milestone size={15} />
            <span>6-Month Curriculum</span>
          </span>
          <span className="text-xs font-extrabold text-[#10B981] tabular-nums">
            {overallPct}% Complete
          </span>
        </div>

        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-[var(--app-text,#111827)]">
            Handstand Progression Roadmap
          </h2>
          <p className="text-xs text-[var(--app-text-secondary,#6B7280)] mt-0.5 leading-relaxed">
            26 weeks across 6 milestones. Tap any unlocked phase to inspect completed days and check-ins.
          </p>
        </div>

        <div className="h-2 w-full bg-[var(--app-subtle,#E8EDF5)] rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] transition-all duration-500"
            style={{ width: `${Math.max(overallPct, 2)}%` }}
          />
        </div>

        <div className="grid grid-cols-3 gap-2 text-center tabular-nums pt-0.5">
          <div className="bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] rounded-xl p-2.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--app-text-secondary,#6B7280)] block">
              Phase
            </span>
            <p className="text-sm font-extrabold text-[#0D5BFF] mt-0.5">{`Phase ${currentPhase}`}</p>
          </div>
          <div className="bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] rounded-xl p-2.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--app-text-secondary,#6B7280)] block">
              Days Done
            </span>
            <p className="text-sm font-extrabold text-[var(--app-text,#111827)] mt-0.5">
              {`${completedCount} / ${workoutPlan.length}`}
            </p>
          </div>
          <div className="bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] rounded-xl p-2.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--app-text-secondary,#6B7280)] block">
              Streak
            </span>
            <p className="text-sm font-extrabold text-[#D97706] mt-0.5 inline-flex items-center justify-center gap-1">
              <Trophy size={12} /> {`${progression?.current_streak || 0}d`}
            </p>
          </div>
        </div>
      </div>

      {viewMode === 'tree' ? (
        <HandstandSkillTree
          unlockedDay={unlockedDay}
          completedDays={completedDays}
          holds={holds}
        />
      ) : (
        /* 6 Editorial Milestone Phase Sections */
        <div className="space-y-4">
          {phases.map((phaseDef) => {
            const phaseDays = workoutPlan
              .filter((d) => d.phase === phaseDef.phase)
              .map((d) => ({
                ...d,
                isCompleted:
                  getDayStatus(d.day, progression, new Date(), { phaseTestResults }) === 'completed',
              }));

            const completedDaysInPhase = phaseDays.filter((d) => d.isCompleted).length;
            const passed = isPhasePassed(phaseDef.phase, phaseTestResults);
            const unlocked = isPhaseUnlocked(phaseDef.phase, phaseTestResults, progression);
            const startWeek = Math.floor((phaseDef.startDay - 1) / 7) + 1;
            const endWeek = Math.ceil(phaseDef.endDay / 7);
            const totalWeeks = endWeek - startWeek + 1;
            const completedWeeks = Math.floor(completedDaysInPhase / 7);

            let status = 'locked';
            if (
              completedDaysInPhase === phaseDays.length &&
              (passed || !phaseDef.tests?.length || currentPhase > phaseDef.phase)
            ) {
              status = 'completed';
            } else if (unlocked && (currentPhase === phaseDef.phase || currentUnlockedDay >= phaseDef.startDay)) {
              status = 'current';
            } else if (currentPhase > phaseDef.phase) {
              status = 'completed';
            } else if (unlocked) {
              status = 'current';
            }

            return (
              <div key={phaseDef.phase} className="space-y-2">
                {/* Editorial Phase Header Divider */}
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-1 h-7 rounded-full shrink-0 ${
                        status === 'completed'
                          ? 'bg-[#10B981]'
                          : status === 'current'
                            ? 'bg-[#0D5BFF]'
                            : 'bg-[#CBD5E1] dark:bg-[#334155]'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#0D5BFF] leading-none truncate">
                        {t('v84.phaseLabel', { phase: phaseDef.phase })} • {phaseDef.name}
                      </p>
                      <p className="text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)] mt-0.5 tabular-nums leading-none">
                        Weeks {startWeek}–{endWeek}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums shrink-0 ${
                      status === 'completed'
                        ? 'bg-emerald-50 text-emerald-700'
                        : status === 'current'
                          ? 'bg-[#EEF4FF] text-[#0D5BFF]'
                          : 'bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)]'
                    }`}
                  >
                    {completedWeeks}/{totalWeeks} {t('v84.weeksShort')}
                  </span>
                </div>

                <RoadmapPhaseCard
                  phaseDef={phaseDef}
                  status={status}
                  phaseDays={phaseDays}
                  completedDaysCount={completedDaysInPhase}
                  passedTest={passed}
                  checkinsByDay={checkinsByDay}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default RoadmapScreen;
