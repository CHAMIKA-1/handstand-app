import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { isLocalModeEnabled, getLocalAdminSnapshot } from '../../lib/localStore';
import { toLocalDateString } from '../progression/progression';

export function aggregateAdminDashboardData(
  {
    users = [],
    profiles = [],
    progressions = [],
    sessions = [],
    logs = [],
    checkins = [],
    holds = [],
    metrics = [],
  },
  todayDate = toLocalDateString(new Date())
) {
  const userMap = new Map();
  users.forEach((u) => {
    if (u?.id) userMap.set(u.id, u);
  });

  const progMap = new Map();
  progressions.forEach((p) => {
    if (p?.user_id) progMap.set(p.user_id, p);
  });

  const allUserIds = new Set([
    ...profiles.map((p) => p.id),
    ...users.map((u) => u.id),
    ...progressions.map((p) => p.user_id),
  ]);

  const athletes = Array.from(allUserIds)
    .filter(Boolean)
    .map((uid) => {
      const profile = profiles.find((p) => p.id === uid) || {};
      const localUser = userMap.get(uid) || {};
      const prog = progMap.get(uid) || {};

      const userSessions = sessions.filter((s) => s.user_id === uid);
      const userLogs = logs.filter((l) => l.user_id === uid);
      const uniqueDaysFromLogs = new Set(userLogs.map((l) => l.day_number));
      const completedWorkoutsCount = Math.max(userSessions.length, uniqueDaysFromLogs.size);

      const userCheckins = checkins
        .filter((c) => c.user_id === uid)
        .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

      const userHolds = holds
        .filter((h) => h.user_id === uid)
        .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

      const bestHoldSec = userHolds.length
        ? Number(Math.max(...userHolds.map((h) => Number(h.duration_sec) || 0)).toFixed(1))
        : 0;

      const userMetrics = metrics
        .filter((m) => m.user_id === uid)
        .sort((a, b) => new Date(b.measured_on || 0) - new Date(a.measured_on || 0));

      const latestCheckin = userCheckins[0] || null;
      const joinedRaw = profile.created_at || localUser.created_at || '';
      const joinedDate = joinedRaw ? String(joinedRaw).slice(0, 10) : '—';

      const isActiveToday =
        prog.last_completed_on === todayDate ||
        userSessions.some((s) => s.completed_on === todayDate) ||
        userCheckins.some((c) => c.session_date === todayDate) ||
        userHolds.some((h) => h.logged_date === todayDate);

      return {
        id: uid,
        fullName: profile.full_name || localUser.full_name || 'Athlete',
        email: profile.email || localUser.email || '—',
        role: profile.role || 'athlete',
        joinedDate,
        currentPhase: Number(prog.current_phase) || 1,
        currentDay: Number(prog.current_unlocked_day) || 1,
        currentStreak: Number(prog.current_streak) || 0,
        lastCompletedOn: prog.last_completed_on || null,
        completedWorkoutsCount,
        bestHoldSec,
        latestWristComfort: latestCheckin?.wrist_comfort || '',
        latestDifficulty: latestCheckin?.difficulty || '',
        hasWristAlert: latestCheckin?.wrist_comfort === 'Sore',
        isActiveToday,
        screeningFlag: Boolean(profile.screening_flag),
        profile,
        sessions: userSessions,
        logs: userLogs,
        checkins: userCheckins,
        holds: userHolds,
        metrics: userMetrics,
      };
    })
    .sort((a, b) => b.currentDay - a.currentDay || b.completedWorkoutsCount - a.completedWorkoutsCount);

  const kpis = {
    totalAthletes: athletes.length,
    activeToday: athletes.filter((a) => a.isActiveToday).length,
    totalWorkouts: athletes.reduce((sum, a) => sum + a.completedWorkoutsCount, 0),
    wristAlerts: athletes.filter((a) => a.hasWristAlert).length,
  };

  return { kpis, athletes };
}

export async function fetchAdminDashboardData() {
  if (!isSupabaseConfigured || isLocalModeEnabled()) {
    return aggregateAdminDashboardData(getLocalAdminSnapshot());
  }

  const [
    profilesRes,
    progRes,
    sessionsRes,
    logsRes,
    checkinsRes,
    holdsRes,
    metricsRes,
  ] = await Promise.all([
    supabase.from('profiles').select('*').order('created_at', { ascending: false }),
    supabase.from('user_progression').select('*'),
    supabase.from('workout_sessions').select('*').order('completed_at', { ascending: false }),
    supabase.from('workout_logs').select('*').order('completed_at', { ascending: false }),
    supabase.from('post_workout_checkins').select('*').order('created_at', { ascending: false }),
    supabase.from('freestanding_holds').select('*').order('created_at', { ascending: false }),
    supabase.from('body_metrics').select('*').order('measured_on', { ascending: false }),
  ]);

  if (profilesRes.error) {
    throw profilesRes.error;
  }

  return aggregateAdminDashboardData({
    profiles: profilesRes.data || [],
    progressions: progRes.data || [],
    sessions: sessionsRes.data || [],
    logs: logsRes.data || [],
    checkins: checkinsRes.data || [],
    holds: holdsRes.data || [],
    metrics: metricsRes.data || [],
  });
}
