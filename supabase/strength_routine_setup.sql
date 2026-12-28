-- ============================================================================
-- Strength & Daily Routine Module — Non-Destructive Supabase Migration
-- Safe to run on an existing 6 Month Handstand database.
-- Does NOT alter or drop any existing Handstand tables.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Strength Cycle State (completion-based 4-day progression)
CREATE TABLE IF NOT EXISTS public.strength_cycle_state (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  current_day int NOT NULL DEFAULT 1 CHECK (current_day BETWEEN 1 AND 4),
  total_completed_sessions int NOT NULL DEFAULT 0 CHECK (total_completed_sessions >= 0),
  last_completed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Strength Workout Logs (completed sessions & per-set progressive overload JSON)
CREATE TABLE IF NOT EXISTS public.strength_workout_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  workout_date date NOT NULL,
  cycle_day int NOT NULL CHECK (cycle_day BETWEEN 1 AND 4),
  day_title text NOT NULL,
  exercises_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  duration_minutes int NOT NULL DEFAULT 0 CHECK (duration_minutes >= 0),
  completed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_strength_workout_logs_user_date
  ON public.strength_workout_logs (user_id, workout_date DESC, completed_at DESC);

-- 3. Daily Routine & Diet Logs (one row per user per local calendar date)
CREATE TABLE IF NOT EXISTS public.daily_routine_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  log_date date NOT NULL,
  is_weekend boolean NOT NULL DEFAULT false,
  completed_items jsonb NOT NULL DEFAULT '{}'::jsonb,
  completion_percent int NOT NULL DEFAULT 0 CHECK (completion_percent BETWEEN 0 AND 100),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, log_date)
);

CREATE INDEX IF NOT EXISTS idx_daily_routine_logs_user_date
  ON public.daily_routine_logs (user_id, log_date DESC);

-- 4. Body Weight (Bulk) Logs
CREATE TABLE IF NOT EXISTS public.body_weight_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  log_date date NOT NULL,
  weight_kg numeric(5,2) NOT NULL CHECK (weight_kg > 0 AND weight_kg < 500),
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_body_weight_logs_user_date
  ON public.body_weight_logs (user_id, log_date DESC, created_at DESC);

-- ============================================================================
-- Strict Row Level Security (RLS) — Owner-only access (auth.uid() = user_id)
-- ============================================================================

ALTER TABLE public.strength_cycle_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.strength_workout_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_routine_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.body_weight_logs ENABLE ROW LEVEL SECURITY;

-- strength_cycle_state policies
DROP POLICY IF EXISTS "Users can select own strength_cycle_state" ON public.strength_cycle_state;
CREATE POLICY "Users can select own strength_cycle_state"
  ON public.strength_cycle_state FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own strength_cycle_state" ON public.strength_cycle_state;
CREATE POLICY "Users can insert own strength_cycle_state"
  ON public.strength_cycle_state FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own strength_cycle_state" ON public.strength_cycle_state;
CREATE POLICY "Users can update own strength_cycle_state"
  ON public.strength_cycle_state FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own strength_cycle_state" ON public.strength_cycle_state;
CREATE POLICY "Users can delete own strength_cycle_state"
  ON public.strength_cycle_state FOR DELETE
  USING (auth.uid() = user_id);

-- strength_workout_logs policies
DROP POLICY IF EXISTS "Users can select own strength_workout_logs" ON public.strength_workout_logs;
CREATE POLICY "Users can select own strength_workout_logs"
  ON public.strength_workout_logs FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own strength_workout_logs" ON public.strength_workout_logs;
CREATE POLICY "Users can insert own strength_workout_logs"
  ON public.strength_workout_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own strength_workout_logs" ON public.strength_workout_logs;
CREATE POLICY "Users can update own strength_workout_logs"
  ON public.strength_workout_logs FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own strength_workout_logs" ON public.strength_workout_logs;
CREATE POLICY "Users can delete own strength_workout_logs"
  ON public.strength_workout_logs FOR DELETE
  USING (auth.uid() = user_id);

-- daily_routine_logs policies
DROP POLICY IF EXISTS "Users can select own daily_routine_logs" ON public.daily_routine_logs;
CREATE POLICY "Users can select own daily_routine_logs"
  ON public.daily_routine_logs FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own daily_routine_logs" ON public.daily_routine_logs;
CREATE POLICY "Users can insert own daily_routine_logs"
  ON public.daily_routine_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own daily_routine_logs" ON public.daily_routine_logs;
CREATE POLICY "Users can update own daily_routine_logs"
  ON public.daily_routine_logs FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own daily_routine_logs" ON public.daily_routine_logs;
CREATE POLICY "Users can delete own daily_routine_logs"
  ON public.daily_routine_logs FOR DELETE
  USING (auth.uid() = user_id);

-- body_weight_logs policies
DROP POLICY IF EXISTS "Users can select own body_weight_logs" ON public.body_weight_logs;
CREATE POLICY "Users can select own body_weight_logs"
  ON public.body_weight_logs FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own body_weight_logs" ON public.body_weight_logs;
CREATE POLICY "Users can insert own body_weight_logs"
  ON public.body_weight_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own body_weight_logs" ON public.body_weight_logs;
CREATE POLICY "Users can update own body_weight_logs"
  ON public.body_weight_logs FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own body_weight_logs" ON public.body_weight_logs;
CREATE POLICY "Users can delete own body_weight_logs"
  ON public.body_weight_logs FOR DELETE
  USING (auth.uid() = user_id);
