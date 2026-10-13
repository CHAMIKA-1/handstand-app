import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function validate() {
  const errors = [];
  const warnings = [];

  const exercisesPath = path.join(rootDir, 'src', 'data', 'exercises.json');
  const phasesPath = path.join(rootDir, 'src', 'data', 'phases.json');
  const workoutPlanPath = path.join(rootDir, 'src', 'data', 'workoutPlan.json');

  if (!fs.existsSync(exercisesPath)) {
    console.error(`Missing file: ${exercisesPath}`);
    process.exit(1);
  }
  if (!fs.existsSync(phasesPath)) {
    console.error(`Missing file: ${phasesPath}`);
    process.exit(1);
  }
  if (!fs.existsSync(workoutPlanPath)) {
    console.error(`Missing file: ${workoutPlanPath}`);
    process.exit(1);
  }

  const exercises = JSON.parse(fs.readFileSync(exercisesPath, 'utf-8'));
  const phases = JSON.parse(fs.readFileSync(phasesPath, 'utf-8'));
  const workoutPlan = JSON.parse(fs.readFileSync(workoutPlanPath, 'utf-8'));

  const exerciseIdSet = new Set(exercises.map(e => e.id));

  console.log('--- Plan Validation Starting ---');
  console.log(`Loaded ${exercises.length} exercises from exercises.json`);
  console.log(`Loaded ${phases.length} phases from phases.json`);
  console.log(`Loaded ${workoutPlan.length} days from workoutPlan.json`);

  // 1. Check 182 days
  if (workoutPlan.length !== 182) {
    errors.push(`Expected exactly 182 days in workoutPlan.json, found ${workoutPlan.length}`);
  } else {
    console.log('✔ Check passed: exactly 182 days in plan.');
  }

  // 2. Check continuous day numbers 1 to 182
  let continuousDays = true;
  for (let i = 0; i < workoutPlan.length; i++) {
    const expectedDay = i + 1;
    if (workoutPlan[i].day !== expectedDay) {
      errors.push(`Day at index ${i} has day=${workoutPlan[i].day}, expected ${expectedDay}`);
      continuousDays = false;
      break;
    }
  }
  if (continuousDays) {
    console.log('✔ Check passed: day numbers 1 to 182 are strictly continuous.');
  }

  // 3. Check no unknown exerciseId in workoutPlan
  let unknownExercisesFound = false;
  const unknownExerciseIds = new Set();
  for (const day of workoutPlan) {
    if (!Array.isArray(day.blocks)) {
      errors.push(`Day ${day.day} blocks is not an array`);
      continue;
    }
    for (const block of day.blocks) {
      if (!exerciseIdSet.has(block.exerciseId)) {
        unknownExerciseIds.add(block.exerciseId);
        unknownExercisesFound = true;
      }
    }
  }
  if (unknownExercisesFound) {
    errors.push(`Found unknown exerciseId(s) in workoutPlan: ${Array.from(unknownExerciseIds).join(', ')}`);
  } else {
    console.log('✔ Check passed: no unknown exerciseId found in any workout plan day.');
  }

  // 4. Check exactly one test day per phase
  const testDaysByPhase = {};
  for (let p = 1; p <= 6; p++) {
    testDaysByPhase[p] = [];
  }

  for (const day of workoutPlan) {
    if (day.type === 'test') {
      if (testDaysByPhase[day.phase]) {
        testDaysByPhase[day.phase].push(day.day);
      } else {
        errors.push(`Test day ${day.day} has invalid phase ${day.phase}`);
      }
    }
  }

  let testDaysValid = true;
  for (let p = 1; p <= 6; p++) {
    const days = testDaysByPhase[p];
    if (days.length !== 1) {
      errors.push(`Phase ${p} has ${days.length} test days (days: ${days.join(', ')}), expected exactly 1.`);
      testDaysValid = false;
    }
  }
  if (testDaysValid) {
    console.log(`✔ Check passed: exactly one test day per phase (Test days: ${Object.entries(testDaysByPhase).map(([p, d]) => `P${p}: Day ${d[0]}`).join(', ')}).`);
  }

  // 5. Check every phase test refers to a real exercise
  let phaseTestsValid = true;
  for (const phase of phases) {
    if (!Array.isArray(phase.tests) || phase.tests.length === 0) {
      errors.push(`Phase ${phase.phase} has no tests defined`);
      phaseTestsValid = false;
      continue;
    }
    for (const test of phase.tests) {
      if (!exerciseIdSet.has(test.exerciseId)) {
        errors.push(`Phase ${phase.phase} test '${test.id}' refers to unknown exerciseId '${test.exerciseId}'`);
        phaseTestsValid = false;
      }
      if (!['seconds', 'reps'].includes(test.metric)) {
        errors.push(`Phase ${phase.phase} test '${test.id}' has invalid metric '${test.metric}'`);
        phaseTestsValid = false;
      }
      if (typeof test.target !== 'number' || test.target <= 0) {
        errors.push(`Phase ${phase.phase} test '${test.id}' has invalid target '${test.target}'`);
        phaseTestsValid = false;
      }
    }
  }
  if (phaseTestsValid) {
    console.log('✔ Check passed: every phase test refers to a real exercise with valid metric and target.');
  }

  // Additional rules validation
  let structureValid = true;
  for (const day of workoutPlan) {
    if (day.dayInWeek === 6 || day.dayInWeek === 7) {
      if (day.type !== 'rest') {
        errors.push(`Day ${day.day} (dayInWeek=${day.dayInWeek}) should be type 'rest', but is '${day.type}'`);
        structureValid = false;
      }
      if (day.blocks.length !== 1 || day.blocks[0].exerciseId !== 'childs_pose' || !day.blocks[0].note) {
        errors.push(`Rest day ${day.day} must have exactly one block with childs_pose and a note`);
        structureValid = false;
      }
    } else if (day.type === 'training') {
      const firstBlock = day.blocks[0];
      const lastTwoBlocks = day.blocks.slice(-2);
      if (firstBlock.exerciseId !== 'wrist_prep') {
        errors.push(`Training day ${day.day} does not start with wrist_prep (starts with ${firstBlock.exerciseId})`);
        structureValid = false;
      }
      if (lastTwoBlocks[0]?.exerciseId !== 'shoulder_stretch' || lastTwoBlocks[1]?.exerciseId !== 'wrist_stretch') {
        errors.push(`Training day ${day.day} does not end with shoulder_stretch and wrist_stretch`);
        structureValid = false;
      }
    }
  }
  if (structureValid) {
    console.log('✔ Check passed: all rest days have single childs_pose block with note; all training days start with wrist_prep and end with shoulder/wrist stretch.');
  }

  // Report Summary
  console.log('--------------------------------');
  if (errors.length > 0) {
    console.error(`Validation FAILED with ${errors.length} error(s):`);
    for (const err of errors) {
      console.error(` - ❌ ${err}`);
    }
    process.exit(1);
  } else {
    console.log('🎉 ALL VALIDATION CHECKS PASSED SUCCESSFULLY!');
  }
}

validate();
