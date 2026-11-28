-- ============================================================================
-- 6 Month Handstand — Version 2.0 Cloud Sync & Admin Dashboard SQL Setup
-- Safe & idempotent: runs cleanly on a fresh project OR existing 001_init schema.
-- Run in Supabase Dashboard -> SQL Editor -> New Query.
-- ============================================================================

-- 1. PROFILES TABLE (extends schema cleanly for email, role & body metrics)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'athlete' check (role in ('athlete', 'admin')),
  height_cm numeric,
  weight_kg numeric check (weight_kg is null or weight_kg > 0),
  age int,
  gender text,
  disclaimer_accepted_at timestamptz,
  terms_accepted_at timestamptz,
  disclaimer_version text,
  screening_completed_at timestamptz,
  screening_flag boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists role text not null default 'athlete';
alter table public.profiles add column if not exists updated_at timestamptz default now();

-- 2. USER PROGRESSION TABLE
create table if not exists public.user_progression (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  current_unlocked_day int not null default 1,
  current_phase int not null default 1,
  current_streak int not null default 0,
  last_completed_on date,
  updated_at timestamptz default now()
);

alter table public.user_progression add column if not exists updated_at timestamptz default now();

-- 3. WORKOUT SESSIONS TABLE (session-level summary log for progress & admin reporting)
create table if not exists public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  day_number int not null,
  phase int not null default 1,
  exercise_ids jsonb not null default '[]'::jsonb,
  blocks_completed int not null default 0,
  streak_after int not null default 1,
  completed_at timestamptz not null default now(),
  completed_on date not null default current_date,
  constraint workout_sessions_user_day_unique unique (user_id, day_number)
);

-- 4. POST-WORKOUT CHECKINS TABLE (difficulty rating & wrist comfort log)
create table if not exists public.post_workout_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  day_number int not null,
  session_date date not null default current_date,
  difficulty text not null check (difficulty in ('Easy', 'Just Right', 'Hard')),
  wrist_comfort text not null check (wrist_comfort in ('No Pain', 'Mild Tightness', 'Sore')),
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. FREESTANDING HOLDS TABLE (stopwatch attempts & PB progression)
create table if not exists public.freestanding_holds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  duration_ms int not null check (duration_ms >= 0),
  duration_sec numeric not null check (duration_sec >= 0),
  logged_date date not null default current_date,
  created_at timestamptz not null default now()
);

-- 6. SUPPORTING TABLES FROM 001_init (if running on a brand-new Supabase project)
create table if not exists public.body_metrics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  weight_kg numeric not null check (weight_kg > 0),
  measured_on date not null default current_date
);

create table if not exists public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  day_number int not null,
  exercise_id text not null,
  completed_at timestamptz not null default now(),
  completed_on date not null default current_date,
  constraint workout_logs_user_day_exercise_unique unique (user_id, day_number, exercise_id)
);

create table if not exists public.phase_test_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  phase int not null,
  test_id text not null,
  value numeric not null,
  passed boolean not null,
  taken_at timestamptz not null default now()
);

-- ============================================================================
-- INDEXES
-- ============================================================================
create index if not exists idx_workout_sessions_user_day on public.workout_sessions (user_id, completed_on desc);
create index if not exists idx_checkins_user_created on public.post_workout_checkins (user_id, created_at desc);
create index if not exists idx_checkins_wrist on public.post_workout_checkins (wrist_comfort, created_at desc);
create index if not exists idx_freestanding_user_created on public.freestanding_holds (user_id, created_at desc);

-- ============================================================================
-- ADMIN ROLE & JWT HELPERS (Security Definer prevents RLS self-recursion)
-- Pre-configured for admin email '28.ict.1.ncoet@gmail.com' (or any profile with role = 'admin')
-- ============================================================================
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (
    lower(coalesce(auth.jwt() ->> 'email', '')) = lower('28.ict.1.ncoet@gmail.com')
    or exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.role = 'admin'
    )
  );
$$;

create or replace function public.get_my_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select role from public.profiles where id = auth.uid()),
    'athlete'
  );
$$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Regular users: SELECT / INSERT / UPDATE own rows only.
-- Admin users: Full SELECT access across all users' rows.
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.user_progression enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.post_workout_checkins enable row level security;
alter table public.freestanding_holds enable row level security;
alter table public.body_metrics enable row level security;
alter table public.workout_logs enable row level security;
alter table public.phase_test_results enable row level security;

-- PROFILES
drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id or public.is_admin());

create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id and coalesce(role, 'athlete') = 'athlete');

create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id and role = public.get_my_role());

-- USER PROGRESSION
drop policy if exists "user_progression_select_own" on public.user_progression;
drop policy if exists "user_progression_insert_own" on public.user_progression;
drop policy if exists "user_progression_update_own" on public.user_progression;
create policy "user_progression_select_own_or_admin"
  on public.user_progression for select to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());

create policy "user_progression_insert_own"
  on public.user_progression for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "user_progression_update_own"
  on public.user_progression for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- WORKOUT SESSIONS
drop policy if exists "workout_sessions_select_own_or_admin" on public.workout_sessions;
drop policy if exists "workout_sessions_insert_own" on public.workout_sessions;
drop policy if exists "workout_sessions_update_own" on public.workout_sessions;
create policy "workout_sessions_select_own_or_admin"
  on public.workout_sessions for select to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());

create policy "workout_sessions_insert_own"
  on public.workout_sessions for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "workout_sessions_update_own"
  on public.workout_sessions for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- POST-WORKOUT CHECKINS
drop policy if exists "post_workout_checkins_select_own_or_admin" on public.post_workout_checkins;
drop policy if exists "post_workout_checkins_insert_own" on public.post_workout_checkins;
drop policy if exists "post_workout_checkins_update_own" on public.post_workout_checkins;
create policy "post_workout_checkins_select_own_or_admin"
  on public.post_workout_checkins for select to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());

create policy "post_workout_checkins_insert_own"
  on public.post_workout_checkins for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "post_workout_checkins_update_own"
  on public.post_workout_checkins for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- FREESTANDING HOLDS
drop policy if exists "freestanding_holds_select_own_or_admin" on public.freestanding_holds;
drop policy if exists "freestanding_holds_insert_own" on public.freestanding_holds;
drop policy if exists "freestanding_holds_update_own" on public.freestanding_holds;
create policy "freestanding_holds_select_own_or_admin"
  on public.freestanding_holds for select to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());

create policy "freestanding_holds_insert_own"
  on public.freestanding_holds for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "freestanding_holds_update_own"
  on public.freestanding_holds for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- BODY METRICS, WORKOUT LOGS & PHASE TEST RESULTS (Allow Admin read access)
drop policy if exists "body_metrics_select_own" on public.body_metrics;
drop policy if exists "body_metrics_insert_own" on public.body_metrics;
drop policy if exists "body_metrics_update_own" on public.body_metrics;
create policy "body_metrics_select_own_or_admin"
  on public.body_metrics for select to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());
create policy "body_metrics_insert_own"
  on public.body_metrics for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "body_metrics_update_own"
  on public.body_metrics for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "workout_logs_select_own" on public.workout_logs;
drop policy if exists "workout_logs_insert_own" on public.workout_logs;
drop policy if exists "workout_logs_update_own" on public.workout_logs;
create policy "workout_logs_select_own_or_admin"
  on public.workout_logs for select to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());
create policy "workout_logs_insert_own"
  on public.workout_logs for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "workout_logs_update_own"
  on public.workout_logs for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "phase_test_results_select_own" on public.phase_test_results;
drop policy if exists "phase_test_results_insert_own" on public.phase_test_results;
drop policy if exists "phase_test_results_update_own" on public.phase_test_results;
create policy "phase_test_results_select_own_or_admin"
  on public.phase_test_results for select to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());
create policy "phase_test_results_insert_own"
  on public.phase_test_results for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "phase_test_results_update_own"
  on public.phase_test_results for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ============================================================================
-- TRIGGER & BACKFILL: Ensure auth.users always populates profiles.email + role
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (
    id,
    email,
    full_name,
    role,
    terms_accepted_at,
    created_at,
    updated_at
  )
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'athlete',
    case
      when (new.raw_user_meta_data->>'terms_accepted')::boolean is true then now()
      else null
    end,
    now(),
    now()
  )
  on conflict (id) do update
    set email = excluded.email,
        updated_at = now();

  insert into public.user_progression (
    user_id,
    current_unlocked_day,
    current_phase,
    current_streak
  )
  values (new.id, 1, 1, 0)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill existing auth.users into public.profiles cleanly
insert into public.profiles (id, email, full_name, created_at, updated_at)
select
  u.id,
  u.email,
  coalesce(u.raw_user_meta_data->>'full_name', ''),
  coalesce(u.created_at, now()),
  now()
from auth.users u
on conflict (id) do update
  set email = coalesce(public.profiles.email, excluded.email),
      updated_at = now();

insert into public.user_progression (user_id, current_unlocked_day, current_phase, current_streak)
select u.id, 1, 1, 0
from auth.users u
on conflict (user_id) do nothing;
