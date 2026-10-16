# Row Level Security (RLS) Manual Test Suite

This document defines 5 manual verification tests to ensure that the PostgreSQL Row Level Security (RLS) policies implemented in `supabase/migrations/001_init.sql` strictly protect user data isolation according to SRS Section 3.1 and Section 5.

---

## Prerequisites

You can execute these tests either in the **Supabase Dashboard SQL Editor** using impersonation (`SET LOCAL ROLE` and `SET LOCAL "request.jwt.claim.sub"`), or in your browser console using two test user accounts (`athlete1@test.com` and `athlete2@test.com`).

---

## Test 1: Unauthenticated Requests Return Nothing (Zero Access for Anonymous / Public)

### Objective
Verify that requests made without an authenticated session (unauthenticated anonymous users) cannot read or insert data into any application table.

### Supabase SQL Editor Simulation:
```sql
-- 1. Switch to the anonymous role (simulate unauthenticated client)
SET LOCAL ROLE anon;
SET LOCAL "request.jwt.claim.sub" TO '';

-- 2. Attempt to select all profiles and workout logs
SELECT * FROM public.profiles;
SELECT * FROM public.body_metrics;
SELECT * FROM public.workout_logs;

-- 3. Attempt to insert a row
INSERT INTO public.workout_logs (user_id, day_number, exercise_id)
VALUES ('00000000-0000-0000-0000-000000000000', 1, 'plank');
```

### Expected Result:
- `SELECT` queries return **0 rows** (empty result set).
- `INSERT` query fails with error: `new row violates row-level security policy for table "workout_logs"`.

---

## Test 2: Authenticated User Can Read, Insert, and Update Their Own Data

### Objective
Verify that User A can perform full CRUD operations on their own rows where `user_id = auth.uid()` (or `id = auth.uid()` for profiles).

### Supabase SQL Editor Simulation:
```sql
-- Assume User A has UUID: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claim.sub" TO 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

-- 1. User A reads their own profile
SELECT * FROM public.profiles WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

-- 2. User A inserts their own body metric
INSERT INTO public.body_metrics (user_id, weight_kg, measured_on)
VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 72.5, CURRENT_DATE);

-- 3. User A queries body metrics
SELECT * FROM public.body_metrics WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

-- 4. User A logs a workout
INSERT INTO public.workout_logs (user_id, day_number, exercise_id)
VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1, 'wrist_prep');
```

### Expected Result:
- Queries execute successfully (`INSERT 0 1`).
- `SELECT` returns the rows inserted by User A.

---

## Test 3: Authenticated User B Cannot Read User A's Data (Read Isolation)

### Objective
Verify that User B cannot query or inspect any data belonging to User A, even if User B explicitly specifies User A's `user_id`.

### Supabase SQL Editor Simulation:
```sql
-- User A UUID: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
-- User B UUID: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claim.sub" TO 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

-- 1. User B attempts to read User A's profile
SELECT * FROM public.profiles WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

-- 2. User B attempts to view all workout logs
SELECT * FROM public.workout_logs;

-- 3. User B queries body metrics explicitly targeting User A
SELECT * FROM public.body_metrics WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
```

### Expected Result:
- All queries return **0 rows**.
- User B cannot see User A's profile, health metrics, progression, or training logs.

---

## Test 4: Authenticated User B Cannot Update or Delete User A's Data (Write Isolation)

### Objective
Verify that User B cannot alter or remove User A's workout logs or hold timers.

### Supabase SQL Editor Simulation:
```sql
-- Impersonate User B
SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claim.sub" TO 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

-- 1. User B attempts to update User A's workout log
UPDATE public.workout_logs
SET completed_on = '2000-01-01'
WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

-- 2. User B attempts to delete User A's hold logs
DELETE FROM public.hold_logs
WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

-- 3. User B attempts to update User A's progression
UPDATE public.user_progression
SET current_phase = 6
WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
```

### Expected Result:
- Output is `UPDATE 0` and `DELETE 0`.
- Zero rows are modified or deleted. User A's data remains untouched.

---

## Test 5: Cascade Deletion on User Deletion

### Objective
Verify that when a user account is deleted from `auth.users`, all corresponding records across all 6 tables (`profiles`, `user_progression`, `body_metrics`, `workout_logs`, `phase_test_results`, `hold_logs`) are automatically deleted via `ON DELETE CASCADE`.

### Supabase SQL Editor Simulation:
```sql
-- Check that User A's rows exist before deletion
SELECT count(*) FROM public.profiles WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
SELECT count(*) FROM public.user_progression WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
SELECT count(*) FROM public.body_metrics WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
SELECT count(*) FROM public.workout_logs WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

-- Delete user from auth.users (requires service/postgres role)
DELETE FROM auth.users WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

-- Verify cascaded removal
SELECT count(*) FROM public.profiles WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
SELECT count(*) FROM public.user_progression WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
SELECT count(*) FROM public.body_metrics WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
SELECT count(*) FROM public.workout_logs WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
```

### Expected Result:
- Before deletion, count is >= 1.
- After deleting from `auth.users`, all counts return **0**.
- No orphaned records remain in any table.
