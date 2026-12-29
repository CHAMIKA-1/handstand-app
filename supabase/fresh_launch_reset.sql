-- ============================================================================
-- 6 Month Handstand & Strength — Full Fresh Launch Reset SQL
-- Safely wipes ALL test workout, progression, hold, check-in, body metric,
-- Strength Cycle, Daily Routine, and Bulk Weight rows across ALL tables.
--
-- KEEPS 100% INTACT:
--   • All table structures, constraints, and indexes
--   • All Row Level Security (RLS) policies
--   • auth.users login accounts
--   • public.profiles & public.user_app_profiles (avatars, display names, themes)
--   • Supabase Storage `avatars` bucket files
-- ============================================================================

BEGIN;

DO $$
DECLARE
  tbl text;
  tables_to_wipe text[] := ARRAY[
    -- 6-Month Handstand Core Tables
    'user_progression',
    'workout_logs',
    'workout_sessions',
    'phase_test_results',
    'post_workout_checkins',
    'freestanding_holds',
    'body_metrics',
    -- 6-Level Strength, Daily Routine & Bulk Progress Tables
    'strength_progression',
    'strength_cycle_state',
    'strength_workout_logs',
    'daily_routine_logs',
    'body_weight_logs'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables_to_wipe LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      EXECUTE format('DELETE FROM public.%I;', tbl);
    END IF;
  END LOOP;
END $$;

COMMIT;
