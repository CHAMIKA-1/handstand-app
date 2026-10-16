-- Migration 001_init.sql
-- Initial Schema: Profiles, User Progression, Body Metrics, Workout Logs, Phase Test Results, Hold Logs
-- Row Level Security (RLS) enabled on every table with auth.uid() isolation.
-- Auto-creation trigger on auth.users for profiles and user_progression.

-- 1. PROFILES TABLE
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  height_cm numeric,
  weight_kg numeric check (weight_kg is null or weight_kg > 0),
  age int,
  gender text,
  disclaimer_accepted_at timestamptz,
  terms_accepted_at timestamptz,
  disclaimer_version text,
  screening_completed_at timestamptz,
  screening_flag boolean default false,
  created_at timestamptz default now()
);

-- 2. USER PROGRESSION TABLE
create table if not exists public.user_progression (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  current_unlocked_day int not null default 1,
  current_phase int not null default 1,
  current_streak int not null default 0,
  last_completed_on date
);

-- 3. BODY METRICS TABLE
create table if not exists public.body_metrics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  weight_kg numeric not null check (weight_kg > 0),
  measured_on date not null default current_date
);

-- 4. WORKOUT LOGS TABLE
create table if not exists public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  day_number int not null,
  exercise_id text not null,
  completed_at timestamptz not null default now(),
  completed_on date not null default current_date,
  constraint workout_logs_user_day_exercise_unique unique (user_id, day_number, exercise_id)
);

-- 5. PHASE TEST RESULTS TABLE
create table if not exists public.phase_test_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  phase int not null,
  test_id text not null,
  value numeric not null,
  passed boolean not null,
  taken_at timestamptz not null default now()
);

-- 6. HOLD LOGS TABLE
create table if not exists public.hold_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  exercise_id text not null,
  seconds numeric not null check (seconds >= 0),
  logged_at timestamptz not null default now()
);

-- ==========================================
-- INDEXES FOR PERFORMANCE & QUERY FILTERING
-- ==========================================
create index if not exists idx_body_metrics_user_date on public.body_metrics (user_id, measured_on desc);
create index if not exists idx_workout_logs_user_day on public.workout_logs (user_id, day_number);
create index if not exists idx_workout_logs_user_completed on public.workout_logs (user_id, completed_on desc);
create index if not exists idx_phase_test_results_user_phase on public.phase_test_results (user_id, phase, taken_at desc);
create index if not exists idx_hold_logs_user_exercise on public.hold_logs (user_id, exercise_id, logged_at desc);

-- ==========================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==========================================

-- Enable RLS on every table
alter table public.profiles enable row level security;
alter table public.user_progression enable row level security;
alter table public.body_metrics enable row level security;
alter table public.workout_logs enable row level security;
alter table public.phase_test_results enable row level security;
alter table public.hold_logs enable row level security;

-- Policies for public.profiles
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "profiles_delete_own"
  on public.profiles for delete
  to authenticated
  using ((select auth.uid()) = id);

-- Policies for public.user_progression
create policy "user_progression_select_own"
  on public.user_progression for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "user_progression_insert_own"
  on public.user_progression for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "user_progression_update_own"
  on public.user_progression for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "user_progression_delete_own"
  on public.user_progression for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Policies for public.body_metrics
create policy "body_metrics_select_own"
  on public.body_metrics for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "body_metrics_insert_own"
  on public.body_metrics for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "body_metrics_update_own"
  on public.body_metrics for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "body_metrics_delete_own"
  on public.body_metrics for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Policies for public.workout_logs
create policy "workout_logs_select_own"
  on public.workout_logs for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "workout_logs_insert_own"
  on public.workout_logs for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "workout_logs_update_own"
  on public.workout_logs for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "workout_logs_delete_own"
  on public.workout_logs for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Policies for public.phase_test_results
create policy "phase_test_results_select_own"
  on public.phase_test_results for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "phase_test_results_insert_own"
  on public.phase_test_results for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "phase_test_results_update_own"
  on public.phase_test_results for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "phase_test_results_delete_own"
  on public.phase_test_results for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Policies for public.hold_logs
create policy "hold_logs_select_own"
  on public.hold_logs for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Explicitly allow insert/update/delete for own logs
create policy "hold_logs_insert_own"
  on public.hold_logs for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "hold_logs_update_own"
  on public.hold_logs for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "hold_logs_delete_own"
  on public.hold_logs for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- =========================================================================
-- TRIGGER: Automatically create profiles and user_progression on user signup
-- Security Definer with search_path = '' ensures safe privileged execution.
-- =========================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (
    id,
    full_name,
    terms_accepted_at,
    created_at
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    case
      when (new.raw_user_meta_data->>'terms_accepted')::boolean is true then now()
      else null
    end,
    now()
  )
  on conflict (id) do nothing;

  insert into public.user_progression (
    user_id,
    current_unlocked_day,
    current_phase,
    current_streak
  )
  values (
    new.id,
    1,
    1,
    0
  )
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
