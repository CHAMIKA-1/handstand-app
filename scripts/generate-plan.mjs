import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Exact phase definitions from SRS section 3.8
export const PHASES = [
  {
    phase: 1,
    name: "Foundation",
    weeks: 4,
    exercises: [
      { section: "skill", exerciseId: "plank", sets: 3, holdSecondsRange: [30, 45], restSeconds: 60 },
      { section: "skill", exerciseId: "hollow_hold", sets: 3, holdSecondsRange: [20, 30], restSeconds: 60 },
      { section: "strength", exerciseId: "glute_bridge", sets: 3, reps: 12, restSeconds: 60 },
      { section: "strength", exerciseId: "scapular_pushups", sets: 3, reps: 10, restSeconds: 60 }
    ],
    tests: [
      { id: "p1_plank", exerciseId: "plank", metric: "seconds", target: 60, label: "Plank >= 60s" },
      { id: "p1_hollow_hold", exerciseId: "hollow_hold", metric: "seconds", target: 30, label: "Hollow Body Hold >= 30s" }
    ]
  },
  {
    phase: 2,
    name: "Wall Plank",
    weeks: 4,
    exercises: [
      { section: "skill", exerciseId: "wall_plank", sets: 3, holdSecondsRange: [20, 40], restSeconds: 60 },
      { section: "skill", exerciseId: "pike_hold", sets: 3, holdSecondsRange: [20, 30], restSeconds: 60 },
      { section: "strength", exerciseId: "pike_pushups", sets: 3, repsRange: [6, 8], restSeconds: 60 },
      { section: "strength", exerciseId: "hollow_rocks", sets: 3, reps: 10, restSeconds: 60 },
      { section: "strength", exerciseId: "hollow_hold", sets: 3, holdSeconds: 30, restSeconds: 60 }
    ],
    tests: [
      { id: "p2_wall_plank", exerciseId: "wall_plank", metric: "seconds", target: 40, label: "Wall Plank >= 40s" },
      { id: "p2_pike_pushups", exerciseId: "pike_pushups", metric: "reps", target: 8, label: "Pike Push-ups >= 8 reps" }
    ]
  },
  {
    phase: 3,
    name: "Wall Walk",
    weeks: 4,
    exercises: [
      { section: "skill", exerciseId: "wall_walk", sets: 3, repsRange: [4, 5], restSeconds: 90 },
      { section: "skill", exerciseId: "chest_to_wall_hold", sets: 3, holdSecondsRange: [15, 30], restSeconds: 60 },
      { section: "skill", exerciseId: "wall_shoulder_taps", sets: 3, reps: 8, restSeconds: 60, note: "8 per side" },
      { section: "strength", exerciseId: "handstand_shrugs", sets: 3, reps: 10, restSeconds: 60 },
      { section: "strength", exerciseId: "hollow_hold", sets: 3, holdSeconds: 40, restSeconds: 60 }
    ],
    tests: [
      { id: "p3_chest_to_wall_hold", exerciseId: "chest_to_wall_hold", metric: "seconds", target: 30, label: "Chest-to-Wall Hold >= 30s" }
    ]
  },
  {
    phase: 4,
    name: "Line and Kick-up",
    weeks: 4,
    exercises: [
      { section: "skill", exerciseId: "chest_to_wall_hold", sets: 3, holdSecondsRange: [30, 45], restSeconds: 60 },
      { section: "skill", exerciseId: "toe_pulls", sets: 5, reps: 5, restSeconds: 60 },
      { section: "skill", exerciseId: "back_to_wall_kickups", sets: 3, repsRange: [5, 8], restSeconds: 60 },
      { section: "strength", exerciseId: "pike_pushups", sets: 3, repsRange: [8, 10], restSeconds: 60 },
      { section: "strength", exerciseId: "hollow_hold", sets: 3, holdSeconds: 40, restSeconds: 60 }
    ],
    tests: [
      { id: "p4_chest_to_wall_hold", exerciseId: "chest_to_wall_hold", metric: "seconds", target: 45, label: "Chest-to-Wall Hold >= 45s (straight line)" },
      { id: "p4_back_to_wall_kickups", exerciseId: "back_to_wall_kickups", metric: "reps", target: 5, label: "Back-to-Wall Kick-ups >= 5 reps" }
    ]
  },
  {
    phase: 5,
    name: "Balance Entry",
    weeks: 4,
    exercises: [
      { section: "skill", exerciseId: "cartwheel_bailout", sets: 3, reps: 3, restSeconds: 60, note: "3 reps each side" },
      { section: "skill", exerciseId: "forward_roll_bailout", sets: 3, reps: 3, restSeconds: 60, note: "3 reps each side" },
      { section: "skill", exerciseId: "kickups_away_from_wall", sets: 3, repsRange: [5, 10], restSeconds: 60, note: "5 to 10 attempts" },
      { section: "skill", exerciseId: "toe_pulls", sets: 5, reps: 5, restSeconds: 60 },
      { section: "skill", exerciseId: "heel_pulls", sets: 5, reps: 5, restSeconds: 60 },
      { section: "strength", exerciseId: "chest_to_wall_hold", sets: 2, holdSeconds: 30, restSeconds: 60 }
    ],
    tests: [
      { id: "p5_heel_pulls", exerciseId: "heel_pulls", metric: "seconds", target: 15, label: "Wall balance (heels off wall) >= 15s" },
      { id: "p5_cartwheel_bailout", exerciseId: "cartwheel_bailout", metric: "reps", target: 3, label: "Safe bail-out >= 3 reps" }
    ]
  },
  {
    phase: 6,
    name: "Freestanding",
    weeks: 6,
    exercises: [
      { section: "skill", exerciseId: "freestanding_attempts", sets: 3, holdSecondsRange: [100, 200], restSeconds: 90, note: "Total practice time 5 to 10 minutes" },
      { section: "skill", exerciseId: "kickups_away_from_wall", sets: 3, repsRange: [5, 10], restSeconds: 60, note: "5 to 10 attempts" },
      { section: "skill", exerciseId: "toe_pulls", sets: 5, reps: 5, restSeconds: 60 },
      { section: "strength", exerciseId: "handstand_shrugs", sets: 3, reps: 10, restSeconds: 60 },
      { section: "strength", exerciseId: "hollow_hold", sets: 3, holdSeconds: 40, restSeconds: 60 }
    ],
    tests: [
      { id: "p6_freestanding", exerciseId: "freestanding_attempts", metric: "seconds", target: 5, label: "Freestanding Hold >= 5s (best of 5 attempts)" }
    ]
  }
];

function calculateEstimatedMinutes(blocks) {
  let totalSeconds = 0;
  for (const block of blocks) {
    const workSecondsPerSet = block.holdSeconds || (block.reps ? block.reps * 3 : 30);
    const setTime = block.sets * workSecondsPerSet;
    const restTime = block.sets * (block.restSeconds || 0);
    totalSeconds += setTime + restTime;
  }
  totalSeconds += blocks.length * 15;
  return Math.max(5, Math.round(totalSeconds / 60));
}

function generatePlan() {
  const workoutPlan = [];
  const phasesMeta = [];

  let currentDay = 1;
  let overallWeek = 1;

  for (const phase of PHASES) {
    const phaseStartDay = currentDay;

    for (let weekInPhase = 1; weekInPhase <= phase.weeks; weekInPhase++) {
      const isLastWeekOfPhase = weekInPhase === phase.weeks;

      for (let dayInWeek = 1; dayInWeek <= 7; dayInWeek++) {
        const dayNumber = currentDay;

        if (dayInWeek === 6 || dayInWeek === 7) {
          // Rest days
          workoutPlan.push({
            day: dayNumber,
            phase: phase.phase,
            week: overallWeek,
            dayInWeek,
            type: "rest",
            title: `Phase ${phase.phase}: Rest & Recovery`,
            estimatedMinutes: 5,
            blocks: [
              {
                section: "cooldown",
                exerciseId: "childs_pose",
                sets: 1,
                holdSeconds: 60,
                restSeconds: 0,
                note: "Rest day: breathe deeply and allow wrists and shoulders to recover."
              }
            ]
          });
        } else if (isLastWeekOfPhase && dayInWeek === 5) {
          // Phase Test Day
          const testBlocks = [
            {
              section: "warmup",
              exerciseId: "wrist_prep",
              sets: 1,
              reps: 10,
              restSeconds: 30,
              note: "Prepare wrists thoroughly before testing"
            }
          ];

          for (const test of phase.tests) {
            const block = {
              section: "skill",
              exerciseId: test.exerciseId,
              sets: 1,
              restSeconds: 120,
              note: `Phase ${phase.phase} Test: ${test.label}`
            };
            if (test.metric === "seconds") {
              block.holdSeconds = test.target;
            } else {
              block.reps = test.target;
            }
            testBlocks.push(block);
          }

          testBlocks.push(
            {
              section: "cooldown",
              exerciseId: "shoulder_stretch",
              sets: 1,
              holdSeconds: 30,
              restSeconds: 15,
              note: "Relaxation shoulder stretch"
            },
            {
              section: "cooldown",
              exerciseId: "wrist_stretch",
              sets: 1,
              holdSeconds: 30,
              restSeconds: 0,
              note: "Wrist decompression stretch"
            }
          );

          workoutPlan.push({
            day: dayNumber,
            phase: phase.phase,
            week: overallWeek,
            dayInWeek,
            type: "test",
            title: `Phase ${phase.phase}: ${phase.name} - Benchmark Test`,
            estimatedMinutes: calculateEstimatedMinutes(testBlocks),
            blocks: testBlocks
          });
        } else {
          // Training days (days 1-5 in regular weeks, days 1-4 in test week)
          const isLightDay = isLastWeekOfPhase && dayInWeek <= 4;
          const trainingBlocks = [
            {
              section: "warmup",
              exerciseId: "wrist_prep",
              sets: 1,
              reps: 10,
              restSeconds: 30,
              note: "Wrist circles and palm pulses"
            }
          ];

          // Progressive overload step for weeks 1 to 3
          // Week 1 -> 0, Week 2 -> 0.5, Week 3 -> 1.0; Weeks 4-5 in phase 6 maintain 1.0
          const stepRatio = Math.min(1, Math.max(0, (weekInPhase - 1) / 2));

          for (const ex of phase.exercises) {
            const block = {
              section: ex.section,
              exerciseId: ex.exerciseId,
              sets: isLightDay ? Math.max(2, ex.sets - 1) : ex.sets,
              restSeconds: ex.restSeconds
            };

            if (ex.note) {
              block.note = ex.note;
            }

            if (ex.holdSecondsRange) {
              const [minVal, maxVal] = ex.holdSecondsRange;
              block.holdSeconds = Math.round(minVal + (maxVal - minVal) * stepRatio);
            } else if (ex.holdSeconds !== undefined) {
              block.holdSeconds = ex.holdSeconds;
            }

            if (ex.repsRange) {
              const [minVal, maxVal] = ex.repsRange;
              block.reps = Math.round(minVal + (maxVal - minVal) * stepRatio);
            } else if (ex.reps !== undefined) {
              block.reps = ex.reps;
            }

            trainingBlocks.push(block);
          }

          trainingBlocks.push(
            {
              section: "cooldown",
              exerciseId: "shoulder_stretch",
              sets: 1,
              holdSeconds: 30,
              restSeconds: 15,
              note: "Overhead shoulder stretch"
            },
            {
              section: "cooldown",
              exerciseId: "wrist_stretch",
              sets: 1,
              holdSeconds: 30,
              restSeconds: 0,
              note: "Wrist extensor and flexor stretch"
            }
          );

          const dayTitle = isLightDay
            ? `Phase ${phase.phase}: ${phase.name} - Light Training (Deload)`
            : `Phase ${phase.phase}: ${phase.name} - Week ${overallWeek}, Day ${dayInWeek}`;

          workoutPlan.push({
            day: dayNumber,
            phase: phase.phase,
            week: overallWeek,
            dayInWeek,
            type: "training",
            title: dayTitle,
            estimatedMinutes: calculateEstimatedMinutes(trainingBlocks),
            blocks: trainingBlocks
          });
        }

        currentDay++;
      }
      overallWeek++;
    }

    const phaseEndDay = currentDay - 1;
    phasesMeta.push({
      phase: phase.phase,
      name: phase.name,
      startDay: phaseStartDay,
      endDay: phaseEndDay,
      tests: phase.tests
    });
  }

  const dataDir = path.join(rootDir, 'src', 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const workoutPlanPath = path.join(dataDir, 'workoutPlan.json');
  fs.writeFileSync(workoutPlanPath, JSON.stringify(workoutPlan, null, 2), 'utf-8');
  console.log(`Successfully generated ${workoutPlan.length} days in ${workoutPlanPath}`);

  const phasesPath = path.join(dataDir, 'phases.json');
  fs.writeFileSync(phasesPath, JSON.stringify(phasesMeta, null, 2), 'utf-8');
  console.log(`Successfully generated ${phasesMeta.length} phases in ${phasesPath}`);
}

generatePlan();
