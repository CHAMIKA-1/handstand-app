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
