-- ============================================================================
-- V5 Migration: 6-Level Strength Progression (Days 1–168) + My Gear & AM/PM Split
-- Safe to run multiple times (IF NOT EXISTS / idempotent RLS policies).
-- ============================================================================

-- 1. Sequential 6-Level Strength Progression Table
CREATE TABLE IF NOT EXISTS public.strength_progression (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  unlocked_day INTEGER NOT NULL DEFAULT 1 CHECK (unlocked_day >= 1 AND unlocked_day <= 168),
  completed_days INTEGER[] NOT NULL DEFAULT '{}'::INTEGER[],
  current_level INTEGER NOT NULL DEFAULT 1 CHECK (current_level >= 1 AND current_level <= 6),
  starting_level INTEGER NOT NULL DEFAULT 1 CHECK (starting_level >= 1 AND starting_level <= 6),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.strength_progression ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'strength_progression'
      AND policyname = 'Users can view own strength progression'
  ) THEN
    CREATE POLICY "Users can view own strength progression"
      ON public.strength_progression FOR SELECT
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'strength_progression'
      AND policyname = 'Users can upsert own strength progression'
  ) THEN
    CREATE POLICY "Users can upsert own strength progression"
      ON public.strength_progression FOR INSERT
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'strength_progression'
      AND policyname = 'Users can update own strength progression'
  ) THEN
    CREATE POLICY "Users can update own strength progression"
      ON public.strength_progression FOR UPDATE
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'strength_progression'
      AND policyname = 'Users can delete own strength progression'
  ) THEN
    CREATE POLICY "Users can delete own strength progression"
      ON public.strength_progression FOR DELETE
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- 2. Customizable My Gear & AM/PM Split Columns on user_app_profiles
ALTER TABLE IF EXISTS public.user_app_profiles
  ADD COLUMN IF NOT EXISTS strength_gear JSONB NOT NULL DEFAULT '{"heavy": 13, "pair": 6.5, "light": 5, "plate": 2}'::JSONB;

ALTER TABLE IF EXISTS public.user_app_profiles
  ADD COLUMN IF NOT EXISTS training_split_mode TEXT NOT NULL DEFAULT 'split_am_pm';
