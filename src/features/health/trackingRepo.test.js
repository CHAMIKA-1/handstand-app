import { describe, it, expect, beforeEach } from 'vitest';
import {
  saveWorkoutCheckin,
  getWorkoutCheckins,
  saveFreestandingHold,
  getFreestandingHolds,
} from './trackingRepo';
import { setLocalModeEnabled } from '../../lib/localStore';

describe('Tracking Repository (LocalStorage Check-ins & Freestanding Holds)', () => {
  beforeEach(() => {
    setLocalModeEnabled(true);
  });

  it('persists workout check-ins & wrist comfort scoped per userId', async () => {
    const uid = `u-checkin-${Date.now()}`;
    const otherUid = `u-other-${Date.now()}`;

    await saveWorkoutCheckin(uid, {
      dayNumber: 2,
      sessionDate: '2026-11-28',
      difficulty: 'Just Right',
      wristComfort: 'Mild Tightness',
      note: 'Warm-up helped right wrist.',
    });

    const userRows = await getWorkoutCheckins(uid);
    const otherRows = await getWorkoutCheckins(otherUid);

    expect(userRows).toHaveLength(1);
    expect(userRows[0].day_number).toBe(2);
    expect(userRows[0].difficulty).toBe('Just Right');
    expect(userRows[0].wrist_comfort).toBe('Mild Tightness');
    expect(userRows[0].note).toBe('Warm-up helped right wrist.');
    expect(otherRows).toHaveLength(0);
  });

  it('persists freestanding holds chronologically scoped per userId', async () => {
    const uid = `u-hold-${Date.now()}`;

    await saveFreestandingHold(uid, {
      durationMs: 6420,
      durationSec: 6.4,
      loggedDate: '2026-11-28',
    });
    await saveFreestandingHold(uid, {
      durationMs: 14750,
      durationSec: 14.7,
      loggedDate: '2026-11-28',
    });

    const rows = await getFreestandingHolds(uid);
    expect(rows).toHaveLength(2);
    expect(rows[0].duration_sec).toBe(6.4);
    expect(rows[1].duration_sec).toBe(14.7);
  });
});
