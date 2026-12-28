/**
 * Visual Handstand Skill Tree Data & Dynamic Progress Evaluator
 * Computes all 9 progressive milestones strictly from real user progress
 * (`unlockedDay`, `completedDays`, and `freestanding_holds` PR — zero fake data).
 */

export const SKILL_TREE_NODES = [
  {
    id: 'foundation_wrists',
    tier: 1,
    title: 'Foundation & Wrists',
    phaseLabel: 'Phase 1 • Start',
    requirementText: 'Day 1 unlocked',
    targetDay: 1,
    targetHoldSec: 0,
    align: 'center',
    colorHex: '#39FF14',
    drills: [
      'Wrist Preparation pulses & circles',
      'Scapular Push-ups (locked elbows)',
      'Plank alignment & floor protraction',
    ],
  },
  {
    id: 'hollow_core',
    tier: 2,
    title: 'Hollow Core Mastery',
    phaseLabel: 'Phase 1 • Week 2',
    requirementText: 'Complete Day 14',
    targetDay: 14,
    targetHoldSec: 0,
    align: 'left',
    colorHex: '#22C55E',
    drills: [
      'Hollow Body Hold (flat lumbar)',
      'Glute Bridge rib-tuck control',
      'Pike Hold shoulder stacking',
    ],
  },
  {
    id: 'wall_plank_endurance',
    tier: 3,
    title: 'Wall Plank Endurance',
    phaseLabel: 'Phase 1 Complete',
    requirementText: 'Complete Day 28 (Phase 1)',
    targetDay: 28,
    targetHoldSec: 0,
    align: 'right',
    colorHex: '#10B981',
    drills: [
      'Wall Plank holds (hip-height feet)',
      'Pike Push-ups overhead pressing',
      'Phase 1 Endurance Benchmark',
    ],
  },
  {
    id: 'chest_to_wall',
    tier: 4,
    title: 'Chest-to-Wall Alignment',
    phaseLabel: 'Phase 2 Complete',
    requirementText: 'Complete Day 56 (Phase 2)',
    targetDay: 56,
    targetHoldSec: 0,
    align: 'left',
    colorHex: '#06B6D4',
    drills: [
      'Wall Walks to vertical line',
      'Chest-to-Wall Handstand Holds',
      'Wall Shoulder Taps stability',
    ],
  },
  {
    id: 'toe_heel_pulls',
    tier: 5,
    title: 'Toe & Heel Pull Balance',
    phaseLabel: 'Phase 3 Complete',
    requirementText: 'Complete Day 84 (Phase 3)',
    targetDay: 84,
    targetHoldSec: 0,
    align: 'right',
    colorHex: '#38BDF8',
    drills: [
      'Toe Pulls (rebalance with fingertips)',
      'Heel Pulls (stack hips off wall)',
      'Back-to-Wall micro-float drills',
    ],
  },
  {
    id: 'kickup_bailout',
    tier: 6,
    title: 'Confident Kick-Up & Bailout',
    phaseLabel: 'Phase 4 Complete',
    requirementText: 'Complete Day 112 (Phase 4)',
    targetDay: 112,
    targetHoldSec: 0,
    align: 'left',
    colorHex: '#8B5CF6',
    drills: [
      'Cartwheel Bailout automatic reflex',
      'Scissor Kick-Ups to balance line',
      'Controlled Split-Leg Entries',
    ],
  },
  {
    id: 'hold_10s',
    tier: 7,
    title: '10s Freestanding Hold',
    phaseLabel: 'Phase 5 • Balance',
    requirementText: 'Best Freestanding Hold ≥ 10s OR Complete Day 140',
    targetDay: 140,
    targetHoldSec: 10,
    align: 'right',
    colorHex: '#A855F7',
    drills: [
      'Freestanding Handstand Attempts',
      'Spider-finger micro-adjustments',
      'Active shoulder elevation breathing',
    ],
  },
  {
    id: 'hold_30s',
    tier: 8,
    title: '30s Freestanding Control',
    phaseLabel: 'Phase 6 • Control',
    requirementText: 'Best Freestanding Hold ≥ 30s OR Complete Day 168',
    targetDay: 168,
    targetHoldSec: 30,
    align: 'left',
    colorHex: '#F59E0B',
    drills: [
      '30s Calm Freestanding Line Holds',
      'Straddle & Tuck Shape Transitions',
      'Slow Eccentric Balance Recovery',
    ],
  },
  {
    id: 'gravity_master_60s',
    tier: 9,
    title: '60s Gravity Master',
    phaseLabel: 'Final Mastery',
    requirementText: 'Best Freestanding Hold ≥ 60s OR Complete Day 182',
    targetDay: 182,
    targetHoldSec: 60,
    align: 'center',
    colorHex: '#FACC15',
    drills: [
      '60s Unassisted Freestanding Handstand',
      'Consistent 1-Rep Kick-Up Lock-In',
      'Full 6-Month Program Completion',
    ],
  },
];

export function evaluateSkillTree({
  unlockedDay = 1,
  completedDays = [],
  holds = [],
} = {}) {
  const safeUnlocked = Math.max(1, Number(unlockedDay) || 1);
  const completedSet = new Set((Array.isArray(completedDays) ? completedDays : []).map(Number));
  const bestHoldSec = (Array.isArray(holds) ? holds : []).reduce(
    (max, h) => Math.max(max, Number(h?.duration_sec) || 0),
    0
  );

  const isDayDone = (dayNum) => completedSet.has(dayNum) || safeUnlocked > dayNum;

  const rawNodes = SKILL_TREE_NODES.map((node) => {
    let unlocked = false;
    let progressPct = 0;

    if (node.id === 'foundation_wrists') {
      unlocked = safeUnlocked >= 1;
      progressPct = 100;
    } else if (node.targetHoldSec > 0) {
      const holdUnlocked = bestHoldSec >= node.targetHoldSec;
      const dayUnlocked = isDayDone(node.targetDay);
      unlocked = holdUnlocked || dayUnlocked;
      const holdPct = Math.min(100, Math.round((bestHoldSec / node.targetHoldSec) * 100));
      const dayPct = Math.min(100, Math.round((completedSet.size / node.targetDay) * 100));
      progressPct = unlocked ? 100 : Math.max(holdPct, dayPct);
    } else {
      unlocked = isDayDone(node.targetDay);
      progressPct = unlocked
        ? 100
        : Math.min(99, Math.round((completedSet.size / Math.max(1, node.targetDay)) * 100));
    }

    return {
      ...node,
      unlocked,
      progressPct,
    };
  });

  // Mark the first locked node in sequence as 'in_progress'
  let assignedInProgress = false;
  const evaluated = rawNodes.map((n) => {
    if (n.unlocked) {
      return { ...n, status: 'unlocked' };
    }
    if (!assignedInProgress) {
      assignedInProgress = true;
      return { ...n, status: 'in_progress' };
    }
    return { ...n, status: 'locked' };
  });

  const unlockedCount = evaluated.filter((n) => n.status === 'unlocked').length;

  return {
    nodes: evaluated,
    unlockedCount,
    totalCount: evaluated.length,
    bestHoldSec,
  };
}
