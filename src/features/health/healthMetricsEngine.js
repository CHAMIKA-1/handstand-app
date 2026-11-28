import workoutPlan from '../../data/workoutPlan.json';
import { getDayStatus } from '../progression/progression';

export function calculateBMI(weightKg, heightCm) {
  const w = Number(weightKg);
  const hCm = Number(heightCm);
  if (!w || !hCm || w <= 0 || hCm <= 0) {
    return { value: 22.4, category: 'Normal', badgeTone: 'text-[#22C55E] bg-[#22C55E]/10 border-[#22C55E]/30', markerPct: 38 };
  }
  const hM = hCm / 100;
  const bmi = Number((w / (hM * hM)).toFixed(1));

  let category = 'Normal';
  let badgeTone = 'text-[#22C55E] bg-[#22C55E]/10 border-[#22C55E]/30';
  if (bmi < 18.5) {
    category = 'Underweight';
    badgeTone = 'text-cyan-300 bg-cyan-950/60 border-cyan-500/30';
  } else if (bmi >= 25 && bmi < 30) {
    category = 'Overweight';
    badgeTone = 'text-amber-300 bg-amber-950/60 border-amber-500/30';
  } else if (bmi >= 30) {
    category = 'Obese';
    badgeTone = 'text-rose-300 bg-rose-950/60 border-rose-500/30';
  }

  const markerPct = Math.min(96, Math.max(4, Math.round(((bmi - 14) / 24) * 100)));
  return { value: bmi, category, badgeTone, markerPct };
}

export function calculateBMR({ weightKg, heightCm, age = 26, gender = 'male' }) {
  const w = Number(weightKg) || 70;
  const h = Number(heightCm) || 175;
  const a = Number(age) || 26;
  const base = 10 * w + 6.25 * h - 5 * a;
  const offset = String(gender).toLowerCase() === 'female' ? -161 : 5;
  return Math.max(900, Math.round(base + offset));
}

export function buildSixMonthConsistency({
  progression,
  phaseTestResults = [],
  workoutLogs = [],
  checkins = [],
}) {
  const logsByDay = new Map();
  (workoutLogs || []).forEach((l) => {
    const dNum = Number(l.day_number);
    if (!logsByDay.has(dNum)) logsByDay.set(dNum, []);
    logsByDay.get(dNum).push(l);
  });

  const checkinDays = new Set((checkins || []).map((c) => Number(c.day_number)));

  let completedTrainingCount = 0;
  let completedRestCount = 0;

  const weeks = [];
  for (let w = 0; w < 26; w++) {
    const days = [];
    for (let d = 1; d <= 7; d++) {
      const dayNumber = w * 7 + d;
      const planDay = workoutPlan[dayNumber - 1];
      const status = getDayStatus(dayNumber, progression, new Date(), { phaseTestResults });
      const dayLogs = logsByDay.get(dayNumber) || [];
      const isCompleted = status === 'completed' || dayLogs.length > 0;
      const isRest = planDay?.type === 'rest';

      if (isCompleted) {
        if (isRest) completedRestCount += 1;
        else completedTrainingCount += 1;
      }

      days.push({
        dayNumber,
        type: planDay?.type || 'training',
        isCompleted,
        hasCheckin: checkinDays.has(dayNumber),
        isCurrent: dayNumber === (Number(progression?.current_unlocked_day) || 1),
      });
    }
    weeks.push({ weekNumber: w + 1, days });
  }

  const totalCompleted = completedTrainingCount + completedRestCount;
  return {
    weeks,
    completedTrainingCount,
    completedRestCount,
    totalCompleted,
    completionPct: Math.round((totalCompleted / 182) * 100),
  };
}
