import { describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import { isAdminUser, getConfiguredAdminEmail } from './adminAuth';
import { isValidSupabaseConfig } from '../../lib/supabaseClient';
import { aggregateAdminDashboardData } from './adminRepo';
import { buildAthletesCsv } from './adminCsv';
import { AdminKpiGrid } from './AdminKpiGrid';
import { AdminUsersTable } from './AdminUsersTable';
import {
  calculateBMI,
  calculateBMR,
  buildSixMonthConsistency,
} from '../health/healthMetricsEngine';
import { BrandLogo } from '../navigation/BrandLogo';
import { HealthMetricsCard } from '../health/HealthMetricsCard';
import { ConsistencyHeatmapCard } from '../health/ConsistencyHeatmapCard';

describe('Admin Dashboard, RBAC, CSV Export & Health Engine', () => {
  it('enforces strict admin access based on email or role & validates both JWT and sb_publishable_ keys', () => {
    const adminEmail = getConfiguredAdminEmail() || '28.ict.1.ncoet@gmail.com';
    expect(isAdminUser(null, null)).toBe(false);
    expect(isAdminUser({ email: 'athlete@example.com' }, { role: 'athlete' })).toBe(false);
    expect(isAdminUser({ email: 'athlete@example.com' }, { role: 'admin' })).toBe(true);
    expect(isAdminUser({ email: adminEmail }, { role: 'athlete' })).toBe(true);

    expect(
      isValidSupabaseConfig(
        'https://fcrlnsqvojuxomjterxx.supabase.co',
        'sb_publishable_Rrrtjfje_GI9X4Ac-D4Q5g_TuVve1uv'
      )
    ).toBe(true);
    expect(
      isValidSupabaseConfig(
        'https://example.supabase.co',
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.legacy-jwt'
      )
    ).toBe(true);
    expect(isValidSupabaseConfig('https://your-project.supabase.co', 'your-anon-key-here')).toBe(false);
    expect(isValidSupabaseConfig('', '')).toBe(false);
  });

  it('aggregates athlete KPIs, wrist alerts, and freestanding PBs accurately', () => {
    const today = '2026-11-28';
    const result = aggregateAdminDashboardData(
      {
        profiles: [
          { id: 'u1', full_name: 'Alex', email: 'alex@test.com', created_at: '2026-11-01T10:00:00Z' },
          { id: 'u2', full_name: 'Sam', email: 'sam@test.com', created_at: '2026-11-10T10:00:00Z' },
        ],
        progressions: [
          { user_id: 'u1', current_phase: 2, current_unlocked_day: 32, current_streak: 6, last_completed_on: today },
          { user_id: 'u2', current_phase: 1, current_unlocked_day: 5, current_streak: 2, last_completed_on: '2026-11-25' },
        ],
        sessions: [
          { id: 's1', user_id: 'u1', day_number: 31, completed_on: today },
          { id: 's2', user_id: 'u2', day_number: 4, completed_on: '2026-11-25' },
        ],
        checkins: [
          { id: 'c1', user_id: 'u1', day_number: 31, session_date: today, wrist_comfort: 'No Pain', difficulty: 'Just Right', created_at: '2026-11-28T12:00:00Z' },
          { id: 'c2', user_id: 'u2', day_number: 4, session_date: '2026-11-25', wrist_comfort: 'Sore', difficulty: 'Hard', created_at: '2026-11-25T12:00:00Z' },
        ],
        holds: [
          { id: 'h1', user_id: 'u1', duration_sec: 18.4, logged_date: today, created_at: '2026-11-28T12:10:00Z' },
          { id: 'h2', user_id: 'u1', duration_sec: 9.2, logged_date: '2026-11-20', created_at: '2026-11-20T12:10:00Z' },
        ],
      },
      today
    );

    expect(result.kpis).toEqual({
      totalAthletes: 2,
      activeToday: 1,
      totalWorkouts: 2,
      wristAlerts: 1,
    });
    expect(result.athletes[0].fullName).toBe('Alex');
    expect(result.athletes[0].bestHoldSec).toBe(18.4);
    expect(result.athletes[1].hasWristAlert).toBe(true);

    const kpiHtml = renderToString(<AdminKpiGrid kpis={result.kpis} />);
    expect(kpiHtml).toContain('Total Athletes');
    expect(kpiHtml).toContain('Wrist Soreness Alerts');

    const tableHtml = renderToString(
      <AdminUsersTable
        athletes={result.athletes}
        searchQuery=""
        onSearchChange={() => {}}
        filterMode="all"
        onFilterChange={() => {}}
        onSelectAthlete={() => {}}
      />
    );
    expect(tableHtml).toContain('alex@test.com');
    expect(tableHtml).toContain('18.4s');
    expect(tableHtml).toContain('Sore');
  });

  it('escapes RFC-4180 CSV export rows properly', () => {
    const csv = buildAthletesCsv([
      {
        fullName: 'Jordan "JD", Athlete',
        email: 'jd@example.com',
        joinedDate: '2026-11-01',
        currentPhase: 1,
        currentDay: 12,
        currentStreak: 4,
        completedWorkoutsCount: 11,
        bestHoldSec: 15.5,
        latestWristComfort: 'No Pain',
        latestDifficulty: 'Just Right',
        screeningFlag: false,
      },
    ]);

    expect(csv).toContain('Name,Email,Joined Date');
    expect(csv).toContain('"Jordan ""JD"", Athlete"');
    expect(csv).toContain('15.5');
  });

  it('computes BMI, Mifflin-St Jeor BMR, and 182-day consistency heatmap', () => {
    const bmi = calculateBMI(70, 175);
    expect(bmi.value).toBe(22.9);
    expect(bmi.category).toBe('Normal');

    const bmrMale = calculateBMR({ weightKg: 70, heightCm: 175, age: 25, gender: 'male' });
    const bmrFemale = calculateBMR({ weightKg: 70, heightCm: 175, age: 25, gender: 'female' });
    expect(bmrMale).toBeGreaterThan(bmrFemale);

    const consistency = buildSixMonthConsistency({
      progression: { current_unlocked_day: 8, current_phase: 1, current_streak: 5 },
      phaseTestResults: [],
      workoutLogs: [{ day_number: 1 }, { day_number: 6 }],
      checkins: [{ day_number: 1 }],
    });
    expect(consistency.weeks).toHaveLength(26);
    expect(consistency.totalCompleted).toBe(7);

    const logoHtml = renderToString(<BrandLogo size={48} showWordmark={true} subtitle="v2.0" />);
    expect(logoHtml).toContain('6 Month');
    expect(logoHtml).toContain('Handstand');

    const metricsHtml = renderToString(
      <HealthMetricsCard profile={{ height_cm: 175, weight_kg: 70, age: 25, gender: 'male' }} />
    );
    expect(metricsHtml).toContain('Body Mass Index (BMI)');
    expect(metricsHtml).toContain('Basal Metabolic Rate (BMR)');

    const heatHtml = renderToString(
      <ConsistencyHeatmapCard progression={{ current_unlocked_day: 8, current_streak: 5 }} />
    );
    expect(heatHtml).toContain('6-Month Consistency Heatmap');
  });
});
