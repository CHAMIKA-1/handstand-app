# Changelog

All notable changes to this project will be documented in this file.

## [Initial Data] - 2026-10-13

### Added
- `src/data/exercises.json`: Defined 23 calisthenics exercises with animations, coaching cues, and safety instructions.
- `scripts/generate-plan.mjs`: Script to generate the full 182-day 6-phase workout curriculum (`src/data/workoutPlan.json`) and phase definitions (`src/data/phases.json`) strictly following SRS Section 3.8.
- `scripts/validate-plan.mjs`: Standalone validator verifying day continuity, 182-day total length, test day counts, and exercise ID integrity.
- `src/data/workoutPlan.json`: Generated 26-week / 182-day training program.
- `src/data/phases.json`: Phase metadata with benchmark test criteria.
