# Changelog

All notable changes to this project will be documented in this file.

## [Initial Data] - 2026-10-13

### Added
- `src/data/exercises.json`: Defined 23 calisthenics exercises with animations, coaching cues, and safety instructions.
- `scripts/generate-plan.mjs`: Script to generate the full 182-day 6-phase workout curriculum (`src/data/workoutPlan.json`) and phase definitions (`src/data/phases.json`) strictly following SRS Section 3.8.
- `scripts/validate-plan.mjs`: Standalone validator verifying day continuity, 182-day total length, test day counts, and exercise ID integrity.
- `src/data/workoutPlan.json`: Generated 26-week / 182-day training program.
- `src/data/phases.json`: Phase metadata with benchmark test criteria.

## [0.1.0] - 2026-10-13

### Added
- Vite + React SPA scaffolding in root directory preserving all existing data and scripts.
- Dark theme styling with Tailwind CSS: `zinc-950` background, `zinc-900` card surfaces, `zinc-800` borders, `neon` green accent (`#39FF14`), and `cyan` secondary accent.
- Mobile-first `AppShell` layout with 44px+ touch targets, mobile notch/bottom safe-area padding (`pb-safe`), and bottom tab navigation (Workout, Roadmap, Health, Profile) powered by Lucide React.
- Route placeholders: `WorkoutScreen` (`/`), `RoadmapScreen` (`/roadmap`), `HealthScreen` (`/health`), `ProfileScreen` (`/profile`), and `LoginScreen` (`/login`).
- Progressive Web App (PWA) integration via `vite-plugin-pwa` with `registerType: 'autoUpdate'`, standalone manifest ('6 Month Handstand' / 'Handstand'), and app shell precaching.
- High-resolution vector & raster PWA icons: 192x192, 512x512, apple touch icon, and SVG favicon.
- `usePWAInstall` hook listening to `beforeinstallprompt` with standalone detection, wired to an interactive 'Install App' button on Profile screen.
- Vitest test suite (`src/App.test.jsx`) and ESLint 9 configuration.
- Configuration templates: `.env.example`, `.gitignore`, and `README.md`.
- Added `generate:plan` and `validate:plan` npm scripts.

## [0.4.0] - 2026-11-02

### Added
- Workout tab screen suite:
  - Removed all hard-coded placeholder routine items; training content, exercises, set counts, and durations dynamically load from `workoutPlan.json` and `exercises.json`.
  - Current phase header (`PhaseHeader.jsx`) showing phase title, weeks/days span, and milestone test targets from `phases.json`.
  - 26-week collapsible list (`WeekAccordion.jsx` and `DayListItem.jsx`) with the current week expanded by default and day states: locked (disabled/greyed out), unlocked, completed (check mark), rest, and test.
  - 'Today' hero card (`TodayCard.jsx`) showing day title, estimated duration, exercise count, streak with flame icon, and primary action buttons.
  - Rest day completion flow with 'Rest day done' button recording `exercise_id = 'rest'` to `workout_logs` and advancing streak and progression via `progressionRepo.js`.
  - Day routine detail screen (`DayDetailScreen.jsx` at `/day/:dayNumber`) displaying structured blocks (`DayBlockItem.jsx`) with warm-up, skill, strength, and cool-down sections.
  - Phase Test screen (`PhaseTestScreen.jsx` and `PhaseTestOutcome.jsx` at `/phase-test/:phase`) calculating pass/fail against `phases.json`, saving to `phase_test_results`, and displaying the exact date & time the retest becomes available on failure with 48h cooldown enforcement.
  - New user placement test flow (`PlacementScreen.jsx` and `PlacementCompleteStep.jsx` at `/placement`) letting experienced athletes test out of Phase 1 and Phase 2 with a strict maximum starting phase of 3 (preserving Phase 5 bail-out safety curriculum).
  - Pure placement evaluation logic (`placement.js`) and Vitest test suite (`placement.test.js`) with 9 unit tests.
  - Progression React hook (`useProgression.js`) orchestrating repository reads, rest day completion, benchmark submissions, and placement updates.


### Added
- Pure progression engine in `src/features/progression/progression.js` implementing SRS 3.2 rules:
  - Sequential day progression with local calendar day unlocking (`REQUIRE_NEXT_LOCAL_DAY`), local midnight unlocking, and day statuses (`completed`, `unlocked`, `locked`).
  - Rest day completion logic with streak continuation.
  - Phase gate constraints preventing unlocking next phase days when preceding phase test criteria are failed/unmet.
  - 48-hour retest cooldown rule (`canRetestPhase`).
  - Safe replay rules: replaying earlier days never lowers `current_unlocked_day` or `current_phase`.
  - Streak tracking: maintains streak if completion gap is <= 2 calendar days, resets on 3-day gaps, and prevents duplicate increments on identical days.
- Progression database repository in `src/features/progression/progressionRepo.js`:
  - Dedicated Supabase interface for `user_progression`, `workout_logs` (upserts with `rest` exercise_id on rest days), and `phase_test_results`.
  - Small, composable async functions tailored for offline sync wrapping in Prompt 9.
- Vitest unit tests in `src/features/progression/progression.test.js` (26 test cases) and `src/features/progression/progressionRepo.test.js` (7 test cases).

## [0.2.0] - 2026-10-13

### Added
- Database migration `supabase/migrations/001_init.sql` defining 6 tables: `profiles`, `user_progression`, `body_metrics`, `workout_logs`, `phase_test_results`, and `hold_logs` with cascading deletes, indexes, and full Row Level Security (RLS) policies bound to `auth.uid()`.
- PostgreSQL security definer trigger `on_auth_user_created` (`public.handle_new_user`) auto-provisioning `profiles` and `user_progression` on `auth.users` insert.
- Supabase JS client (`src/lib/supabaseClient.js`) initialized from environment variables with graceful fallback and session persistence.
- React Auth context architecture (`AuthContext.js`, `AuthProvider.jsx`, `useAuth.js`) supporting `signUp`, `signIn`, `signOut`, `resetPassword`, `updatePassword`, profile fetching, and session persistence.
- Route protection wrapper (`ProtectedRoute.jsx`) enforcing authentication and initial onboarding completion for training screens.
- Authentication screens:
  - `LoginScreen.jsx` with sign-in and sign-up toggle, Terms & Privacy checkbox, and forgot password link.
  - `ResetPasswordScreen.jsx` with email recovery request and password update handling.
  - `OnboardingScreen.jsx` collecting personal metrics (height, weight, age, gender), minimum age enforcement (`MIN_AGE = 16`), 5-question health screening with medical clearance notice, and safety disclaimer acceptance (`v1.0`).
  - Legal placeholder screens `TermsScreen.jsx` (`/terms`) and `PrivacyScreen.jsx` (`/privacy`).
- Manual RLS verification test suite in `docs/rls-test.md` covering unauthenticated access, self-service CRUD, cross-user read/write isolation, and cascading deletions.
- Vitest smoke test coverage for Supabase client, auth constants, and auth screen exports.

