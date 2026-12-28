/**
 * Complete 4-Day Strength Cycle, Daily Routine (Weekday / Weekend), and metadata
 * for the private Admin Strength & Daily Routine module.
 */

export const EQUIPMENT_BADGE = '6.5 kg Dumbbells • Pull-up Bar • Bodyweight';
export const STRENGTH_WINDOW_LABEL = '5:00 PM – 6:30 PM';

export const STRENGTH_CYCLE_DAYS = [
  {
    day: 1,
    shortLabel: 'D1',
    name: 'Push',
    subtitle: 'Chest, Shoulders, Triceps',
    dayTitle: 'Day 1: Push (Chest, Shoulders, Triceps)',
    isRestDay: false,
    accent: 'amber',
    exercises: [
      {
        id: 'push-ups',
        name: 'Push-ups (Normal / Decline)',
        sets: 4,
        repsLabel: '12-15 reps',
        defaultReps: 12,
        equipment: 'Bodyweight',
        defaultWeightKg: 0,
        isTimed: false,
        muscles: 'Chest • Front Delts • Triceps',
        cues: [
          'Keep ribs tucked and glutes squeezed into one rigid plank line.',
          'Track elbows ~45° from torso—never flared straight out to 90°.',
          'Lower chest near the floor with control, then drive evenly to lockout.',
        ],
      },
      {
        id: 'db-floor-press',
        name: 'Dumbbell Floor Press',
        sets: 4,
        repsLabel: '12-15 reps',
        defaultReps: 12,
        equipment: '6.5 kg Dumbbells',
        defaultWeightKg: 6.5,
        isTimed: false,
        muscles: 'Chest • Triceps • Anterior Delts',
        cues: [
          'Lie supine with knees bent, feet planted, and shoulder blades retracted.',
          'Lower elbows until triceps softly kiss the floor—pause briefly, no bounce.',
          'Press both 6.5 kg dumbbells smoothly to vertical lockout over mid-chest.',
        ],
      },
      {
        id: 'db-shoulder-press',
        name: 'Dumbbell Shoulder Press',
        sets: 4,
        repsLabel: '10-12 reps',
        defaultReps: 10,
        equipment: '6.5 kg Dumbbells',
        defaultWeightKg: 6.5,
        isTimed: false,
        muscles: 'Shoulders • Upper Chest • Triceps',
        cues: [
          'Brace core firmly so lower back stays neutral—avoid rib flare.',
          'Start dumbbells at ear level with forearms stacked vertically under wrists.',
          'Press smoothly overhead until biceps frame ears, then lower with control.',
        ],
      },
      {
        id: 'db-lateral-raises',
        name: 'Dumbbell Lateral Raises',
        sets: 3,
        repsLabel: '12-15 reps',
        defaultReps: 12,
        equipment: '6.5 kg Dumbbells',
        defaultWeightKg: 6.5,
        isTimed: false,
        muscles: 'Lateral Deltoids • Traps',
        cues: [
          'Keep a soft 15° elbow bend and lead each rep with your elbows.',
          'Raise both dumbbells out to shoulder height (90°)—do not shrug traps.',
          'Pause 1 second at the top, then fight gravity on a slow 2–3s descent.',
        ],
      },
      {
        id: 'chair-dips',
        name: 'Chair Dips',
        sets: 3,
        repsLabel: '12-15 reps',
        defaultReps: 12,
        equipment: 'Bodyweight',
        defaultWeightKg: 0,
        isTimed: false,
        muscles: 'Triceps • Front Delts • Lower Chest',
        cues: [
          'Grip sturdy chair edge securely and keep your back skimming close to it.',
          'Lower hips vertically until elbows reach ~90° with shoulders packed down.',
          'Press firmly through palms to full tricep lockout without shrugging.',
        ],
      },
      {
        id: 'overhead-db-tricep-ext',
        name: 'Overhead Dumbbell Tricep Extension',
        sets: 3,
        repsLabel: '12-15 reps',
        defaultReps: 12,
        equipment: '6.5 kg Dumbbell',
        defaultWeightKg: 6.5,
        isTimed: false,
        muscles: 'Triceps (Long Head)',
        cues: [
          'Cup one 6.5 kg dumbbell overhead with both hands and brace your core.',
          'Lock upper arms vertical beside your ears—hinge ONLY at the elbows.',
          'Lower dumbbell deep behind head for a full stretch, then extend cleanly.',
        ],
      },
    ],
  },
  {
    day: 2,
    shortLabel: 'D2',
    name: 'Pull',
    subtitle: 'Back, Biceps, Forearms',
    dayTitle: 'Day 2: Pull (Back, Biceps, Forearms)',
    isRestDay: false,
    accent: 'cyan',
    exercises: [
      {
        id: 'pull-ups',
        name: 'Pull-ups (Normal / Wide Grip)',
        sets: 4,
        repsLabel: '6-10 reps',
        defaultReps: 8,
        equipment: 'Pull-up Bar • Bodyweight',
        defaultWeightKg: 0,
        isTimed: false,
        muscles: 'Lats • Upper Back • Core',
        cues: [
          'Grip bar slightly wider than shoulders (overhand) and depress shoulder blades first.',
          'Drive elbows down toward your ribs to pull upper chest toward the bar.',
          'Lower under full control back to a clean dead hang without swinging.',
        ],
      },
      {
        id: 'chin-ups',
        name: 'Chin-ups (Underhand Grip)',
        sets: 3,
        repsLabel: '8-10 reps',
        defaultReps: 8,
        equipment: 'Pull-up Bar • Bodyweight',
        defaultWeightKg: 0,
        isTimed: false,
        muscles: 'Biceps • Lats • Forearms',
        cues: [
          'Use a shoulder-width underhand (supinated) grip with active shoulders.',
          'Pull chin clearly over the bar while squeezing biceps and lats hard.',
          'Control the eccentric for 2–3 seconds to build maximum arm thickness.',
        ],
      },
      {
        id: 'one-arm-db-row',
        name: 'One-Arm Dumbbell Row',
        sets: 4,
        repsLabel: '12-15 reps / each arm',
        defaultReps: 12,
        equipment: '6.5 kg Dumbbell',
        defaultWeightKg: 6.5,
        isTimed: false,
        muscles: 'Lats • Rhomboids • Rear Delts',
        cues: [
          'Hinge hips back with a flat spine and brace your free hand on a sturdy chair.',
          'Pull the dumbbell toward your hip pocket—think elbow back, not hand up.',
          'Squeeze your shoulder blade at the top, then stretch fully at the bottom.',
        ],
      },
      {
        id: 'db-rear-delt-fly',
        name: 'Dumbbell Rear Delt Fly',
        sets: 3,
        repsLabel: '12-15 reps',
        defaultReps: 12,
        equipment: '6.5 kg Dumbbells',
        defaultWeightKg: 6.5,
        isTimed: false,
        muscles: 'Rear Deltoids • Upper Back',
        cues: [
          'Hinge forward ~45° with soft knees and flat back; keep neck neutral.',
          'Sweep dumbbells wide in a broad arc with slight elbow bend, squeezing upper back.',
          'Control every inch back down—avoid using torso momentum to swing weights.',
        ],
      },
      {
        id: 'db-bicep-curls',
        name: 'Dumbbell Bicep Curls',
        sets: 4,
        repsLabel: '12-15 reps',
        defaultReps: 12,
        equipment: '6.5 kg Dumbbells',
        defaultWeightKg: 6.5,
        isTimed: false,
        muscles: 'Biceps Brachii • Forearms',
        cues: [
          'Pin elbows quietly beside your ribs and keep palms supinated (facing up).',
          'Curl dumbbells smoothly toward front shoulders without leaning back.',
          'Squeeze peak contraction for 1 second, then lower slowly to full extension.',
        ],
      },
      {
        id: 'db-hammer-curls',
        name: 'Dumbbell Hammer Curls',
        sets: 3,
        repsLabel: '12-15 reps',
        defaultReps: 12,
        equipment: '6.5 kg Dumbbells',
        defaultWeightKg: 6.5,
        isTimed: false,
        muscles: 'Brachialis • Forearms • Biceps',
        cues: [
          'Hold dumbbells in a neutral grip (thumbs pointing up) throughout the set.',
          'Keep upper arms steady at your sides and curl smoothly toward shoulders.',
          'Lower with zero swing to hammer forearm flexors and wrist stability.',
        ],
      },
    ],
  },
  {
    day: 3,
    shortLabel: 'D3',
    name: 'Legs & Core',
    subtitle: 'Quads, Glutes, Hamstrings, Abs',
    dayTitle: 'Day 3: Legs & Core',
    isRestDay: false,
    accent: 'amber',
    exercises: [
      {
        id: 'db-goblet-squats',
        name: 'Dumbbell Goblet Squats',
        sets: 4,
        repsLabel: '15 reps',
        defaultReps: 15,
        equipment: '6.5 kg Dumbbell',
        defaultWeightKg: 6.5,
        isTimed: false,
        muscles: 'Quads • Glutes • Core',
        cues: [
          'Hold one 6.5 kg dumbbell vertically tight against your upper chest.',
          'Sit hips between heels with chest proud and knees tracking over toes.',
          'Drive forcefully through mid-foot and heels to stand tall.',
        ],
      },
      {
        id: 'bulgarian-split-squats',
        name: 'Bulgarian Split Squats',
        sets: 3,
        repsLabel: '10-12 reps / each leg',
        defaultReps: 10,
        equipment: '6.5 kg Dumbbells',
        defaultWeightKg: 6.5,
        isTimed: false,
        muscles: 'Quads • Glutes • Hip Stabilizers',
        cues: [
          'Rest rear laces lightly on a chair behind you; hold dumbbells tall at sides.',
          'Drop back knee vertically toward the floor while keeping front shin stable.',
          'Drive cleanly up through your front heel without letting the knee cave inward.',
        ],
      },
      {
        id: 'db-rdl',
        name: 'Dumbbell Romanian Deadlift (RDL)',
        sets: 4,
        repsLabel: '12-15 reps',
        defaultReps: 12,
        equipment: '6.5 kg Dumbbells',
        defaultWeightKg: 6.5,
        isTimed: false,
        muscles: 'Hamstrings • Glutes • Lower Back',
        cues: [
          'Keep knees softly bent and slide dumbbells right along thighs and shins.',
          'Push hips straight back with a flat, locked spine until deep hamstring tension.',
          'Snap hips forward by squeezing glutes—never round the lower back.',
        ],
      },
      {
        id: 'single-leg-calf-raises',
        name: 'Single-Leg Calf Raises',
        sets: 4,
        repsLabel: '15-20 reps',
        defaultReps: 15,
        equipment: '6.5 kg Dumbbell',
        defaultWeightKg: 6.5,
        isTimed: false,
        muscles: 'Calves (Gastrocnemius & Soleus)',
        cues: [
          'Balance on one foot with a 6.5 kg dumbbell in the same-side hand.',
          'Rise as high as possible onto the ball of your foot and squeeze for 1s.',
          'Lower slowly until heel gently touches down—no fast bouncing.',
        ],
      },
      {
        id: 'leg-raises',
        name: 'Lying / Hanging Leg Raises',
        sets: 3,
        repsLabel: '12-15 reps',
        defaultReps: 12,
        equipment: 'Bodyweight',
        defaultWeightKg: 0,
        isTimed: false,
        muscles: 'Lower Abs • Hip Flexors • Core',
        cues: [
          'Press lower back firmly into the floor (posterior pelvic tilt) before lifting.',
          'Raise straight legs smoothly to 90° without jerking your hips.',
          'Lower legs slowly and stop just before your lower back begins to arch.',
        ],
      },
      {
        id: 'plank',
        name: 'Plank',
        sets: 3,
        repsLabel: '45-60 seconds',
        defaultReps: 45,
        equipment: 'Bodyweight • Hold Timer',
        defaultWeightKg: 0,
        isTimed: true,
        holdPresets: [45, 60],
        muscles: 'Deep Core • Shoulders • Glutes',
        cues: [
          'Stack elbows directly under shoulders and push the floor gently away.',
          'Squeeze glutes, brace abs hard, and maintain a straight line ear-to-ankle.',
          'Breathe steadily through your nose—never let hips sag or pike up.',
        ],
      },
    ],
  },
  {
    day: 4,
    shortLabel: 'D4',
    name: 'Rest Day',
    subtitle: 'Full Recovery & 10m Mobility',
    dayTitle: 'Day 4: Rest Day (Light Full-Body Stretching)',
    isRestDay: true,
    accent: 'cyan',
    exercises: [
      {
        id: 'rest-stretching',
        name: 'Light Full-Body Stretching',
        sets: 1,
        repsLabel: '10 mins gentle mobility',
        defaultReps: 600,
        equipment: 'Bodyweight • Mat Only',
        defaultWeightKg: 0,
        isTimed: true,
        holdPresets: [600],
        muscles: 'Shoulders • Wrists • Hamstrings • Spine',
        cues: [
          'Move slowly through overhead shoulder opens, wrist circles, and hamstring folds.',
          'Keep intensity light (3/10)—no heavy lifting or straining today.',
          'Pair with deep nasal breathing to accelerate muscle and tendon recovery.',
        ],
      },
    ],
  },
];

export function getCycleDayConfig(dayNumber) {
  const num = Number(dayNumber);
  return STRENGTH_CYCLE_DAYS.find((d) => d.day === num) || STRENGTH_CYCLE_DAYS[0];
}

export function getNextCycleDay(currentDay) {
  const num = Number(currentDay) || 1;
  return num >= 4 ? 1 : num + 1;
}

/**
 * Daily Routine & Diet Schedule definitions (Weekday vs Weekend).
 * `startMin` and `endMin` are minutes since midnight (local time) for live NOW / UP NEXT highlight.
 */
export const WEEKDAY_ROUTINE_ITEMS = [
  {
    id: 'morning-meditation',
    timeLabel: '05:15 AM',
    startMin: 5 * 60 + 15,
    endMin: 5 * 60 + 30,
    title: 'Morning Meditation',
    subtitle: '5 mins calm breath & focus',
    category: 'mind',
    timers: [{ id: 'med-am', label: '5m Meditation', seconds: 5 * 60, tone: 'calm' }],
  },
  {
    id: 'morning-pt',
    timeLabel: '05:30 AM',
    startMin: 5 * 60 + 30,
    endMin: 6 * 60 + 50,
    title: 'Morning P.T.',
    subtitle: 'Weekday physical training session',
    category: 'training',
    weekdayOnly: true,
  },
  {
    id: 'handstand-drills',
    timeLabel: '06:50 AM',
    startMin: 6 * 60 + 50,
    endMin: 7 * 60 + 30,
    title: 'Short Exercise / Handstand Drills',
    subtitle: 'Skill work, line drills & wrist prep',
    category: 'handstand',
    actionLink: { to: '/', label: 'Open Handstand →' },
  },
  {
    id: 'breakfast-oats-egg-1',
    timeLabel: '07:30 AM',
    startMin: 7 * 60 + 30,
    endMin: 7 * 60 + 45,
    title: 'Oats Meal 1 & Boiled Egg 1',
    subtitle: 'Oats + Anchor + Dates • Breakfast',
    category: 'diet',
  },
  {
    id: 'morning-face-exercise',
    timeLabel: '07:45 AM',
    startMin: 7 * 60 + 45,
    endMin: 8 * 60 + 15,
    title: 'Morning Face Exercise',
    subtitle: '6 mins jaw, neck & facial tone routine',
    category: 'habit',
    timers: [{ id: 'face-am', label: '6m Face Routine', seconds: 6 * 60, tone: 'standard' }],
  },
  {
    id: 'lunch-egg-2',
    timeLabel: '12:30 PM',
    startMin: 12 * 60 + 30,
    endMin: 13 * 60 + 30,
    title: 'Boiled Egg 2 (Lunch)',
    subtitle: 'Mid-day protein boost with lunch',
    category: 'diet',
  },
  {
    id: 'main-strength-workout',
    timeLabel: '05:00 PM – 06:30 PM',
    startMin: 17 * 60,
    endMin: 18 * 60 + 30,
    title: 'Main Strength Workout (Day 1–4)',
    subtitle: 'Auto-checks when today’s Strength cycle session is completed',
    category: 'strength',
    isStrengthSession: true,
  },
  {
    id: 'dinner-egg-3',
    timeLabel: '07:00 PM',
    startMin: 19 * 60,
    endMin: 20 * 60,
    title: 'Boiled Egg 3 (Dinner)',
    subtitle: 'Post-workout dinner protein',
    category: 'diet',
  },
  {
    id: 'night-oats-meal-2',
    timeLabel: '10:00 PM',
    startMin: 22 * 60,
    endMin: 22 * 60 + 30,
    title: 'Oats Meal 2',
    subtitle: 'Oats + Anchor + Dates • Bulk surplus fuel',
    category: 'diet',
  },
  {
    id: 'night-face-meditation',
    timeLabel: '10:30 PM',
    startMin: 22 * 60 + 30,
    endMin: 23 * 60,
    title: 'Night Face Exercise & Night Meditation',
    subtitle: '6 mins face exercise + 5 mins calm meditation',
    category: 'mind',
    timers: [
      { id: 'face-pm', label: '6m Face Ex.', seconds: 6 * 60, tone: 'standard' },
      { id: 'med-pm', label: '5m Meditation', seconds: 5 * 60, tone: 'calm' },
    ],
  },
  {
    id: 'sleep-target',
    timeLabel: '11:00 PM',
    startMin: 23 * 60,
    endMin: 24 * 60,
    title: 'Sleep Target',
    subtitle: 'Deep recovery for muscle hypertrophy & CNS',
    category: 'recovery',
  },
];

export const WEEKEND_ROUTINE_ITEMS = [
  {
    id: 'morning-meditation',
    timeLabel: '08:00 AM',
    startMin: 8 * 60,
    endMin: 8 * 60 + 15,
    title: 'Morning Meditation',
    subtitle: '5 mins calm breath & focus (Weekend 8:00 AM wake)',
    category: 'mind',
    timers: [{ id: 'med-am', label: '5m Meditation', seconds: 5 * 60, tone: 'calm' }],
  },
  {
    id: 'morning-face-exercise',
    timeLabel: '08:15 AM',
    startMin: 8 * 60 + 15,
    endMin: 8 * 60 + 30,
    title: 'Morning Face Exercise',
    subtitle: '6 mins jaw, neck & facial tone routine',
    category: 'habit',
    timers: [{ id: 'face-am', label: '6m Face Routine', seconds: 6 * 60, tone: 'standard' }],
  },
  {
    id: 'handstand-drills',
    timeLabel: '08:30 AM',
    startMin: 8 * 60 + 30,
    endMin: 9 * 60,
    title: 'Short Exercise / Handstand Drills',
    subtitle: 'Skill work, line drills & wrist prep',
    category: 'handstand',
    actionLink: { to: '/', label: 'Open Handstand →' },
  },
  {
    id: 'breakfast-oats-egg-1',
    timeLabel: '09:00 AM',
    startMin: 9 * 60,
    endMin: 9 * 60 + 45,
    title: 'Oats Meal 1 & Boiled Egg 1',
    subtitle: 'Oats + Anchor + Dates • Breakfast',
    category: 'diet',
  },
  // Identical 12:30 PM – 11:00 PM schedule
  ...WEEKDAY_ROUTINE_ITEMS.slice(5),
];

export function isWeekendDate(date = new Date()) {
  const day = date.getDay();
  return day === 0 || day === 6;
}

export function getRoutineScheduleForDate(date = new Date()) {
  const weekend = isWeekendDate(date);
  return {
    isWeekend: weekend,
    items: weekend ? WEEKEND_ROUTINE_ITEMS : WEEKDAY_ROUTINE_ITEMS,
  };
}

/**
 * Formats 24h "HH:MM" into "hh:mm AM/PM" and minutes since midnight.
 */
export function parseTime24(time24 = '09:00') {
  const [hRaw, mRaw] = String(time24 || '09:00').split(':').map(Number);
  const hours = Number.isFinite(hRaw) ? Math.max(0, Math.min(23, hRaw)) : 9;
  const minutes = Number.isFinite(mRaw) ? Math.max(0, Math.min(59, mRaw)) : 0;
  const period = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  const timeLabel = `${String(h12).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${period}`;
  const startMin = hours * 60 + minutes;
  const endMin = Math.min(24 * 60, startMin + 30);
  return { timeLabel, startMin, endMin };
}

/**
 * Applies per-user routine customizations (hidden default items + custom habits)
 * on top of the starter Weekday/Weekend schedule without mutating defaults.
 */
export function getCustomizedRoutineForDate(date = new Date(), prefs = null) {
  const base = getRoutineScheduleForDate(date);
  const hiddenSet = new Set(Array.isArray(prefs?.hiddenIds) ? prefs.hiddenIds : []);
  const customList = Array.isArray(prefs?.customItems) ? prefs.customItems : [];

  const visibleDefaults = base.items.filter((item) => !hiddenSet.has(item.id));
  const normalizedCustom = customList.map((c) => {
    const parsed = parseTime24(c.time24);
    return {
      id: c.id,
      time24: c.time24 || '09:00',
      timeLabel: c.timeLabel || parsed.timeLabel,
      startMin: Number.isFinite(c.startMin) ? c.startMin : parsed.startMin,
      endMin: Number.isFinite(c.endMin) ? c.endMin : parsed.endMin,
      title: c.title || 'Custom Habit',
      subtitle: c.subtitle || 'Personal daily habit',
      category: c.category || 'habit',
      isCustom: true,
    };
  });

  const merged = [...visibleDefaults, ...normalizedCustom].sort(
    (a, b) => a.startMin - b.startMin
  );

  return {
    isWeekend: base.isWeekend,
    defaultItems: base.items,
    items: merged,
  };
}
