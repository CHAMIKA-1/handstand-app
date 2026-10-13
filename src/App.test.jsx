import { describe, it, expect } from 'vitest';
import { App } from './App';
import { usePWAInstall } from './hooks/usePWAInstall';
import workoutPlan from './data/workoutPlan.json';
import phases from './data/phases.json';
import exercises from './data/exercises.json';

describe('App Shell & Curriculum Smoke Tests', () => {
  it('App component is defined and is a valid React functional component', () => {
    expect(App).toBeDefined();
    expect(typeof App).toBe('function');
  });

  it('usePWAInstall hook is defined and is a function', () => {
    expect(usePWAInstall).toBeDefined();
    expect(typeof usePWAInstall).toBe('function');
  });

  it('training curriculum data files are intact and populated', () => {
    expect(workoutPlan).toHaveLength(182);
    expect(phases).toHaveLength(6);
    expect(exercises.length).toBeGreaterThanOrEqual(20);
  });
});
