# Project: 6 Month in Handstand and Health (PWA)
Read SRS.md and this file at the start of EVERY task.

## Stack (do not change without asking)
- React (JavaScript, JSX) + Vite, Tailwind CSS, lucide-react, Supabase (@supabase/supabase-js), vite-plugin-pwa (Workbox).
- Dark theme: zinc backgrounds, neon green and cyan accents. Mobile-first (design at 390px width), one-handed use.

## Working rules
- One task at a time. Do only what the current prompt asks. If something is unclear, ask before coding.
- Show an implementation plan first. Keep components small (under about 200 lines), organised by feature in src/features/<name>/.
- After every task: run npm run build and npm run lint, fix all errors, then report: files created or changed, how to test, known limitations.
- Append a short entry to CHANGELOG.md after every task.
- No new dependencies without telling me why.
- If a task needs a database change, create a new numbered file in supabase/migrations/ and tell me to run it. Never edit an already-applied migration.

## Security rules
- Never put secrets in code. Use .env with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY only. Keep .env in .gitignore and maintain .env.example.
- Never use or ask for the Supabase service_role key.
- Every table has Row Level Security enabled, with policies based on auth.uid().
- Do not store health data in localStorage. The offline sync queue uses IndexedDB.

## Domain rules
- All training content comes from src/data (workoutPlan.json, phases.json, exercises.json). Never hard-code exercises inside components.
- Safety text must stay visible: onboarding disclaimer, stop if you feel sharp pain, bail-out lessons before any freestanding practice.
- Be honest in UI copy: the goal is a freestanding handstand hold (target 5 to 10 seconds) in about 6 months; results vary between people.
