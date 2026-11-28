# Changelog

All notable changes to this project will be documented in this file.

## [2.0.0] - 2026-11-28

### Added
- **Rest Timer `+15s` Extension:** Added a cyan `+15s` pill button next to rest interval controls in `ActiveWorkoutTimer.jsx`, adding 15s to remaining rest while smoothly expanding the interval progress bar total without overflow.
- **Peripheral Visual 3-2-1 Flash Alert:** Added synchronized neon-green/cyan glowing borders and pulse-flash overlays (`timer-flash-work` / `timer-flash-rest` in `src/index.css`) during the final 3 seconds of both work holds and rest intervals so countdown endings remain clearly visible even when muted.
- **Backtrack & Redo with Strict Forward Lock:** Added `highestReachedIndex` tracking (`useActiveWorkoutController.js`, `activeSessionEngine.js`), a collapsible `CompletedStepsDrawer.jsx` selector with future-step locking (`Lock`), `Redo Exercise` trigger in `WorkoutCuesPanel.jsx`, clean 2D SVG animation resets (`animResetKey`), and quick `Resume Step` navigation back to furthest progress without affecting `current_unlocked_day`.
- **Post-Workout Check-in & Wrist Log:** Added `PostWorkoutCheckinForm.jsx` inside `SessionCompleteCard.jsx` (1-tap `Easy`/`Just Right`/`Hard` difficulty, `No Pain`/`Mild Tightness`/`Sore` wrist comfort, optional note) backed by LocalStorage + future Supabase sync (`localStore.js`, `trackingRepo.js`), plus check-in history in `HealthScreen.jsx` (`CheckinHistoryCard.jsx`).
- **Freestanding Handstand Hold Stopwatch & PB Graph:** Added a top segmented switcher (`Training Plan` | `Freestanding Hold`) in `WorkoutScreen.jsx`, launching `FreestandingHoldView.jsx` & `FreestandingStopwatchCard.jsx` with a 5-second visual/audio prep countdown (`5-4-3-2-1` beeps + border flash), auto-started `00.0s` precision count-up stopwatch, oversized `Stop Hold` button, Save/Discard prompt with automatic `New Personal Best (PB)` detection, and a dark-mode SVG line graph + summary stat cards (`FreestandingProgressChart.jsx`, `freestandingEngine.js`).
- **Custom Brand Logo & PWA App Assets:** Created minimalist geometric inverted-handstand athletic brand logo (`BrandLogo.jsx`, `AppSplash.jsx`, `#0A0F14` + `#22C55E` + `#06B6D4`) and regenerated padded PWA/iOS icons (`favicon.svg`, `pwa-icon.svg`, `pwa-192x192.png`, `pwa-512x512.png`, `apple-touch-icon.png`), displayed across Login, App Header, Loading Splash, and Profile About section.
- **Commercial Pro UI & Tab Overhauls:** Upgraded glassmorphic dark obsidian surfaces (`src/index.css`, `AppShell.jsx`, `BottomTabBar.jsx`), added `pb-nav-safe` mobile safe-area clearance, added inline exercise previews & freestanding quick launch to `TodayCard.jsx`, upgraded `RoadmapScreen.jsx` with live 6-month milestone progress bars and completed-day check-in inspection (`RoadmapPhaseCard.jsx`), and upgraded `HealthScreen.jsx` with interactive BMI/BMR editor (`HealthMetricsCard.jsx`) + 26-week Consistency Heatmap (`ConsistencyHeatmapCard.jsx`).
- **Supabase Cloud Sync & Protected `/admin` Dashboard:** Enabled automatic Supabase auth/PostgreSQL sync whenever valid `.env` keys exist (keeping automatic LocalStorage offline fallback), authored idempotent RLS schema `supabase/admin_setup.sql` (`profiles`, `workout_sessions`, `post_workout_checkins`, `freestanding_holds`), and added protected `/admin` Dashboard (`AdminDashboardScreen.jsx`, `AdminKpiGrid.jsx`, `AdminUsersTable.jsx`, `AdminUserDrawer.jsx`, `adminCsv.js`) gated strictly by `VITE_ADMIN_EMAIL` / `profiles.role = 'admin'`.
- **Mobile PWA Install & SW Refresh UX:** Configured standalone `#0A0F14` manifest in `vite.config.js`, added `PWAInstallBanner.jsx` + `IOSInstallModal` for Android Chrome (`beforeinstallprompt`) & iOS Safari, hidden cleanly when installed, plus `SWUpdateToast.jsx` for seamless Service Worker updates.

## [1.0.0] - 2026-11-28

### Added
- Offline Web Audio API cue synthesizer (`audioCues.js`, `useWorkoutAudio.js`) producing synthesized distinct 3-2-1 countdown beeps, "Go!" work chime on interval and session start (`playStartCue`), rest transition chime, and resolved C-major completion chord, with iOS Safari/Android Chrome gesture unlock (`ctx.resume()` + silent 1-sample buffer) and persisted Sound On/Off toggle in `ActiveWorkoutHeader.jsx`.
- Screen Wake Lock hook (`useWakeLock.js`) keeping mobile screens awake during active training, re-acquiring on tab visibility change, and releasing cleanly on pause, exit, or completion (fails silently if unsupported).
- SPA hosting routing files: `public/_redirects` for Netlify and `vercel.json` for Vercel.

### Removed
- Removed Three.js (`three`) dependency and 3D viewer modules (`Workout3DViewer.jsx`, `src/features/workout/three/`, `src/data/exercise3DPoses.json`) to keep the mobile PWA bundle fast and lightweight, retaining the 2D SVG Pro Athletic Silhouette Form Guide as the sole exercise visualizer.

## [0.8.0] - 2026-11-28

### Added
- Installed `three` for real-time interactive 3D exercise demonstrations using pure Three.js and `OrbitControls` with full WebGL lifecycle management (`ResizeObserver`, geometry/material disposal) and safe automatic fallback to the 2D SVG Pro Athlete Guide if WebGL is unavailable.
- Sculpted articulated 3D mannequin rig (`athleteRig.js`, `rigParts.js`) built from smooth `CapsuleGeometry`, contoured torso/pelvis, glowing cyan/neon-green joint accents, mathematical floor grounding (`Box3` contact at `Y = 0`), and dynamic emissive target-muscle highlighting (`wrists`, `forearms`, `shoulders`, `core`, `glutes`, `thighs`, `back`).
- 3D Studio Gym stage (`studioStage.js`) featuring 3-point lighting, soft shadows, dark training mat with grid floor, semi-transparent vertical 3D wall for wall-based skills, and a toggleable alignment laser guide.
- Full 3D biomechanical pose library (`src/data/exercise3DPoses.json` + `poseCatalog.js`) covering all 23 curriculum exercises with smooth cosine `ease-in-out` keyframe interpolation.
- Interactive 3D overlay controls (`Workout3DControls.jsx`): 360° touch/mouse orbit & pinch/scroll zoom, `Side`/`Front`/`3/4`/`Reset` camera presets, `0.5x / 1x` playback speed toggle, alignment laser toggle, and `3D / 2D` view switcher synced to active/paused/rest timer states (frozen animation with working orbit on pause; `0.6x` preview on rest).
- Extended `activeSession.test.jsx` to verify 3D poses for all 23 exercises, hierarchical rig parenting, `Y = 0` grounding precision, controls rendering, and WebGL fallback safety.

### Changed
- Updated `ExerciseMedia.jsx` and `ActiveWorkoutScreen.jsx` to render `Workout3DViewer` seamlessly without resetting WebGL contexts between exercises.

## [0.7.0] - 2026-11-28

### Added
- Pro Athletic Silhouette vector animation system (`ProAthleteAnimation.jsx`, `ProAthleteStage.jsx`, `silhouetteGeometry.js`) replacing stick-figure lines with layered tapered anatomical body segments, distinct front/back limb shading, rounded head, neck, hands, and feet.
- Minimalist dark studio stage with perspective training mat, horizon glow, and architectural vertical grid wall planes for wall-based exercises.
- Dynamic target muscle radial glow highlights (`wrists`, `shoulders`, `core`, `glutes`, `back`), dashed alignment cues (`bodyLine`, `lowBackFloor`, `wristStack`, `hipBridge`), and curved directional motion arrows.
- CSS keyframe animations in `src/index.css` synced with timer state (`animationPlayState: paused` on pause, normal speed during active work, slow-motion preview with soft breathing-cadence ring during rest intervals).

### Changed
- Upgraded `src/data/exerciseAnimations.json` with `260x150` viewBox biomechanical keyframes, independent far-side limb paths for asymmetric drills, micro-breathing hold poses, muscle targets, alignment guides, and motion arcs across all 23 exercises.
- Updated `ExerciseMedia.jsx` and `activeSession.test.jsx` for the Pro Athletic Silhouette system and removed obsolete `StickFigureAnimation.jsx`.

## [0.6.0] - 2026-11-28

### Added
- Dedicated Active Workout Session screen (`ActiveWorkoutScreen.jsx` at `/day/:dayNumber/active`) with live countdown timer, rest intervals between sets/exercises, coaching cues & safety panel (`WorkoutCuesPanel.jsx`), and session completion summary (`SessionCompleteCard.jsx`).
- Active workout step engine (`activeSessionEngine.js`) expanding `workoutPlan.json` blocks into sequential active set and rest steps with `MM:SS` formatting.
- Countdown timer controls (`ActiveWorkoutTimer.jsx`) featuring Start/Pause, Reset, and Skip/Next controls.
- Exercise demonstration media abstraction (`ExerciseMedia.jsx`) supporting `<video key={exercise.id} autoPlay loop muted playsInline>`, GIF images, and side-view keyframe-driven stick-figure SVG animations (`StickFigureAnimation.jsx` powered by `src/data/exerciseAnimations.json`) for all 23 curriculum exercises, with clean visual fallback on media load failure.
- Added `completeTrainingDay` to `useProgression.js` to log completed exercises into `workout_logs` and advance daily progression & streaks upon finishing a session.
- Added unit and SSR render tests in `src/features/workout/activeSession.test.jsx`.

### Changed
- Wired `Start Workout` / `Replay Workout` buttons on `DayDetailScreen.jsx` to launch `/day/:dayNumber/active`, replacing the disabled placeholder button.
- Configured `AppShell.jsx` to use distraction-free minimal layout on `/day/:dayNumber/active`.

## [0.5.2] - 2026-11-28

### Changed
- Added explicit `VITE_ENABLE_SUPABASE=false` flag in `.env` and `.env.example`, and gated `isSupabaseConfigured` in `src/lib/supabaseClient.js` on `VITE_ENABLE_SUPABASE === 'true'` so Local Storage Authentication mode is forced by default until Supabase is explicitly enabled.
- Restricted PWA Service Worker registration in `src/main.jsx` to production (`import.meta.env.PROD`), and actively unregistered stale service workers and cleared caches during dev mode (`vite.config.js` `devOptions.enabled: false`).

## [0.5.1] - 2026-11-28

### Added
- LocalStorage Authentication service (`src/lib/localAuth.js`) providing local sign up, sign in, sign out, and session persistence.
- LocalStorage Data Store (`src/lib/localStore.js`) supporting profiles, user progression, workout logs, phase test results, and body metrics.
- Profile repository (`src/features/profile/profileRepo.js`) encapsulating profile lookups, updates, and initial body metrics.
- Unit tests (`src/features/auth/localAuth.test.js`) verifying local authentication, password validation, and store queries.

### Changed
- Configured automatic fallback to LocalStorage mode in `AuthProvider` and `progressionRepo` whenever Supabase credentials are missing, placeholder, or unreachable (`Failed to fetch` / network errors).
- Updated `OnboardingScreen` to persist profile details and body metrics via `updateProfile` and `recordBodyMetric`.
- Updated `LoginScreen` and `AuthNotice` to show clear Local Storage authentication indicators when remote Supabase is unavailable.
- Kept Supabase cloud integration intact so valid Supabase credentials plugged into `.env` will connect seamlessly.

## [0.5.0] - 2026-11-02

### Removed
- Removed 'Continue as Guest (Offline Mode)' option and callback (`continueAsGuest`).
- Removed `isGuest` state, guest session storage keys (`handstand_guest_mode`), and all 'Guest Athlete' / offline guest mode references across the application.
- Removed guest bypasses in route protection.

### Changed
- Enforced authentication across all application screens except `/login`, `/reset-password`, `/terms`, and `/privacy`.
- Updated `ProtectedRoute` to redirect all signed-out users to `/login`, preserving the requested route in navigation state (`location.state.from`).
- Enhanced `LoginScreen` to return authenticated users to their requested page (or `/` default) following successful sign-in.
- On the Profile tab:
  - Replaced the 'Guest Athlete' card with the signed-in user's name, email, current phase and day (sourced from `useProgression()`), and metric badges.
  - Replaced the 'Account Login / Supabase Auth' link row with a direct 'Sign Out' action button.
- Updated `AuthNotice` text when Supabase is not configured to remove guest mode references.
- Added comprehensive authentication guard tests (`authGuards.test.jsx`) and updated `App.test.jsx`.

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

