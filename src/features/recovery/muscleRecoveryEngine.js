/**
 * Real-Time 72-Hour Muscle Recovery Engine.
 * Computes live recovery % across 9 anatomical muscle groups from actual
 * logged Handstand workouts and 4-Day Strength sessions (zero mock/fake data).
 */

export const MUSCLE_GROUPS = [
  { id: 'shoulders', label: 'Shoulders (Delts)', shortLabel: 'Shoulders', view: 'both' },
  { id: 'wrists', label: 'Wrists & Forearms', shortLabel: 'Forearms', view: 'both' },
  { id: 'chest', label: 'Chest', shortLabel: 'Chest', view: 'front' },
  { id: 'triceps', label: 'Triceps', shortLabel: 'Triceps', view: 'back' },
  { id: 'back', label: 'Upper Back & Lats', shortLabel: 'Upper Back', view: 'back' },
  { id: 'biceps', label: 'Biceps', shortLabel: 'Biceps', view: 'front' },
  { id: 'core', label: 'Core & Abs', shortLabel: 'Core', view: 'front' },
  { id: 'quads_glutes', label: 'Quads & Glutes', shortLabel: 'Quads & Glutes', view: 'both' },
  { id: 'hamstrings_calves', label: 'Hamstrings & Calves', shortLabel: 'Hamstrings', view: 'back' },
];

// Accurate mapping for ALL 23 Handstand exercises + 19 Strength exercises
const EXERCISE_TO_MUSCLES = {
  // Handstand exercises
  wrist_prep: ['wrists'],
  plank: ['core', 'shoulders'],
  hollow_hold: ['core'],
  glute_bridge: ['quads_glutes', 'hamstrings_calves'],
  scapular_pushups: ['shoulders', 'chest', 'core'],
  wall_plank: ['shoulders', 'core', 'wrists'],
  pike_hold: ['shoulders', 'triceps', 'wrists'],
  pike_pushups: ['shoulders', 'triceps', 'chest', 'wrists'],
  hollow_rocks: ['core'],
  wall_walk: ['shoulders', 'triceps', 'core', 'wrists'],
  chest_to_wall_hold: ['shoulders', 'wrists', 'core', 'triceps'],
  wall_shoulder_taps: ['shoulders', 'wrists', 'core', 'triceps'],
  handstand_shrugs: ['shoulders', 'back', 'wrists'],
  toe_pulls: ['wrists', 'shoulders', 'core'],
  heel_pulls: ['wrists', 'shoulders', 'core'],
  back_to_wall_kickups: ['shoulders', 'wrists', 'core', 'quads_glutes'],
  kickups_away_from_wall: ['shoulders', 'wrists', 'core'],
  cartwheel_bailout: ['shoulders', 'wrists'],
  forward_roll_bailout: ['shoulders', 'back'],
  freestanding_attempts: ['shoulders', 'wrists', 'core'],
  // Strength V5 Day 1 — Push + Wrists + Abs (8 exercises)
  db_floor_press: ['chest', 'triceps', 'shoulders'],
  decline_pushups: ['chest', 'shoulders', 'triceps', 'core'],
  db_floor_flyes: ['chest', 'shoulders'],
  db_overhead_press: ['shoulders', 'triceps'],
  single_arm_lateral_raise: ['shoulders'],
  heavy_overhead_tricep_ext: ['triceps'],
  plate_wrist_curls: ['wrists'],
  lying_hanging_leg_raises: ['core'],
  // Strength V5 Day 2 — Pull (8 exercises)
  pullups_chinups: ['back', 'biceps', 'wrists'],
  heavy_single_arm_row: ['back', 'biceps', 'wrists'],
  heavy_db_pullover: ['back', 'chest', 'triceps'],
  heavy_db_shrugs: ['back', 'shoulders', 'wrists'],
  single_arm_rear_delt_fly: ['shoulders', 'back'],
  alternating_bicep_curls: ['biceps', 'wrists'],
  db_hammer_curls: ['biceps', 'wrists'],
  double_plate_pinch_hold: ['wrists'],
  // Strength V5 Day 3 — Legs + Glutes + Back + Calves + Obliques (8 exercises)
  heavy_goblet_squat: ['quads_glutes', 'core'],
  bulgarian_split_squat: ['quads_glutes', 'hamstrings_calves'],
  db_rdl: ['hamstrings_calves', 'quads_glutes', 'back'],
  heavy_weighted_glute_bridge: ['quads_glutes', 'hamstrings_calves'],
  heavy_sumo_squat: ['quads_glutes', 'hamstrings_calves'],
  single_leg_weighted_calf_raise: ['hamstrings_calves'],
  weighted_back_extension: ['back', 'quads_glutes', 'hamstrings_calves'],
  heavy_suitcase_carry: ['core', 'wrists', 'shoulders'],
  // Legacy V1–V4 Strength IDs (preserved for historical logs)
  'push-ups': ['chest', 'shoulders', 'triceps', 'core'],
  'db-floor-press': ['chest', 'triceps', 'shoulders'],
  'db-shoulder-press': ['shoulders', 'triceps'],
  'db-lateral-raises': ['shoulders'],
  'chair-dips': ['triceps', 'chest', 'shoulders'],
  'overhead-db-tricep-ext': ['triceps'],
  'pull-ups': ['back', 'biceps', 'wrists'],
  'chin-ups': ['biceps', 'back', 'wrists'],
  'one-arm-db-row': ['back', 'biceps', 'wrists'],
  'db-rear-delt-fly': ['shoulders', 'back'],
  'db-bicep-curls': ['biceps', 'wrists'],
  'db-hammer-curls': ['biceps', 'wrists'],
  'db-goblet-squats': ['quads_glutes', 'core'],
  'bulgarian-split-squats': ['quads_glutes', 'hamstrings_calves'],
  'db-rdl': ['hamstrings_calves', 'quads_glutes', 'back'],
  'single-leg-calf-raises': ['hamstrings_calves'],
  'leg-raises': ['core'],
};

const CYCLE_DAY_FALLBACK_MUSCLES = {
  1: ['chest', 'shoulders', 'triceps'],
  2: ['back', 'biceps', 'wrists'],
  3: ['quads_glutes', 'hamstrings_calves', 'core'],
};

function parseTimestampMs(isoOrDate) {
  if (!isoOrDate) return null;
  const str = String(isoOrDate);
  const parsed = str.length === 10 ? new Date(`${str}T12:00:00`) : new Date(str);
  const ms = parsed.getTime();
  return Number.isNaN(ms) ? null : ms;
}

export function formatRelativeHours(hoursAgo) {
  if (hoursAgo === null || hoursAgo === undefined) return 'Untrained (72h+)';
  if (hoursAgo < 1) return 'Just trained (<1h ago)';
  if (hoursAgo < 24) return `${Math.round(hoursAgo)}h ago`;
  const days = Math.floor(hoursAgo / 24);
  const remH = Math.round(hoursAgo % 24);
  return remH > 0 ? `${days}d ${remH}h ago` : `${days}d ago`;
}

export function computeMuscleRecovery({
  handstandLogs = [],
  strengthLogs = [],
  now = new Date(),
}) {
  const nowMs = now.getTime();
  const WINDOW_HOURS = 72;
  const FULL_RECOVERY_HOURS = 48;

  // Map muscleId -> most recent training event { ms, source }
  const latestHit = {};

  const recordHit = (muscleId, timestampMs, sourceLabel) => {
    if (!timestampMs || timestampMs > nowMs + 60 * 60 * 1000) return;
    const hoursAgo = Math.max(0, (nowMs - timestampMs) / (1000 * 60 * 60));
    if (hoursAgo > WINDOW_HOURS) return;
    if (!latestHit[muscleId] || timestampMs > latestHit[muscleId].ms) {
      latestHit[muscleId] = { ms: timestampMs, source: sourceLabel };
    }
  };

  // 1. Scan Handstand workout logs
  for (const log of handstandLogs || []) {
    const exId = log?.exercise_id;
    if (!exId || exId === 'rest' || exId === 'shoulder_stretch' || exId === 'wrist_stretch' || exId === 'childs_pose') {
      continue;
    }
    const ts = parseTimestampMs(log.completed_at || log.completed_on);
    const muscles = EXERCISE_TO_MUSCLES[exId] || (exId === 'session' ? ['shoulders', 'wrists', 'core'] : []);
    muscles.forEach((m) => recordHit(m, ts, `Handstand Day ${log.day_number || ''}`.trim()));
  }

  // 2. Scan Strength workout logs
  for (const session of strengthLogs || []) {
    if (Number(session?.cycle_day) === 4) continue; // Rest day stretching doesn't fatigue muscles
    const ts = parseTimestampMs(session.completed_at || session.workout_date);
    const exercises = Array.isArray(session.exercises_json) ? session.exercises_json : [];

    let matchedAny = false;
    for (const ex of exercises) {
      const doneCount = (Array.isArray(ex.sets) ? ex.sets : []).filter((s) => s.completed).length;
      if (doneCount === 0 && exercises.length > 0) continue;
      const muscles = EXERCISE_TO_MUSCLES[ex.id] || [];
      if (muscles.length > 0) {
        matchedAny = true;
        muscles.forEach((m) => recordHit(m, ts, ex.name || session.day_title || 'Strength'));
      }
    }

    if (!matchedAny && CYCLE_DAY_FALLBACK_MUSCLES[session.cycle_day]) {
      CYCLE_DAY_FALLBACK_MUSCLES[session.cycle_day].forEach((m) =>
        recordHit(m, ts, session.day_title || `Strength Day ${session.cycle_day}`)
      );
    }
  }

  // 3. Build recovery record for all 9 groups
  const muscles = MUSCLE_GROUPS.map((g) => {
    const hit = latestHit[g.id];
    if (!hit) {
      return {
        ...g,
        recoveryPct: 100,
        status: 'Fresh',
        tone: 'fresh',
        colorHex: '#10B981',
        hoursAgo: null,
        hoursUntilFresh: 0,
        lastSource: 'Untrained (72h+)',
      };
    }

    const hoursAgo = Math.max(0, (nowMs - hit.ms) / (1000 * 60 * 60));
    const hoursUntilFresh = Math.max(0, Math.ceil(FULL_RECOVERY_HOURS - hoursAgo));

    if (hoursAgo < 24) {
      const pct = Math.max(15, Math.min(49, Math.round((hoursAgo / FULL_RECOVERY_HOURS) * 100)));
      return {
        ...g,
        recoveryPct: pct,
        status: 'Fatigued',
        tone: 'fatigued',
        colorHex: '#FB7185',
        hoursAgo,
        hoursUntilFresh,
        lastSource: hit.source,
      };
    }

    if (hoursAgo < FULL_RECOVERY_HOURS) {
      const pct = Math.max(50, Math.min(98, Math.round((hoursAgo / FULL_RECOVERY_HOURS) * 100)));
      return {
        ...g,
        recoveryPct: pct,
        status: 'Recovering',
        tone: 'recovering',
        colorHex: '#F59E0B',
        hoursAgo,
        hoursUntilFresh,
        lastSource: hit.source,
      };
    }

    return {
      ...g,
      recoveryPct: 100,
      status: 'Fresh',
      tone: 'fresh',
      colorHex: '#10B981',
      hoursAgo,
      hoursUntilFresh: 0,
      lastSource: hit.source,
    };
  });

  const byId = Object.fromEntries(muscles.map((m) => [m.id, m]));
  const avgPct = Math.round(muscles.reduce((s, m) => s + m.recoveryPct, 0) / muscles.length);
  const fatiguedCount = muscles.filter((m) => m.tone === 'fatigued').length;
  const recoveringCount = muscles.filter((m) => m.tone === 'recovering').length;
  const freshCount = muscles.filter((m) => m.tone === 'fresh').length;

  return {
    muscles,
    byId,
    overallReadinessPct: avgPct,
    fatiguedCount,
    recoveringCount,
    freshCount,
  };
}
