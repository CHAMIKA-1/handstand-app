Software Requirements Specification (SRS)

Project: 6 Month in Handstand and Health

Developer: Chamika Amanda

Organization: NextGen Tech

Platform: Progressive Web Application (PWA)

Version: 1.1.0

Document Date: October 2026



1\. Introduction

1.1 Purpose of the Document

This document comprehensively specifies the software requirements, system architecture, and feature implementations for the "6 Month in Handstand and Health" mobile-first PWA. It serves as the definitive blueprint for development, future maintenance, and academic or professional evaluation.



1.2 Product Scope

"6 Month in Handstand and Health" is a specialized, gamified calisthenics training platform. It transitions users from zero experience to holding a freestanding handstand over a structured 6-month period. Unlike generic fitness trackers, this application tightly integrates sequential daily progressions, synchronized video form guides, and interactive body metric analytics (BMI/BMR).



1.3 Target Audience

Initially built for localized and personal training tracking, the application's architecture is fully scalable to accommodate a public user base. This includes beginner calisthenics athletes, physical education students, and fitness enthusiasts seeking guided, injury-free progression.



2\. System Architecture \& Technology Stack

The application employs a modern, serverless ecosystem designed for rapid rendering and offline reliability.



Frontend Environment: React.js integrated with Vite for optimized build times and Hot Module Replacement (HMR).



UI/UX Framework: Tailwind CSS implementing a unified dark-theme aesthetic (zinc/neutral dark backgrounds contrasted with neon green/cyan active states).



Iconography: Lucide React for lightweight, scalable vector graphics.



Backend \& Database: Supabase (PostgreSQL) handling user authentication, session state, and persistent data storage.



PWA Core: Vite PWA Plugin utilizing Workbox to generate service workers for aggressive asset caching and offline functionality.



3\. Detailed Functional Requirements

3.1 Authentication \& Security Authorization

Module Scope: Manages user onboarding and data isolation.



Implementation: Email and password authentication via Supabase Auth.



Data Security: Strict Row Level Security (RLS) policies are enforced at the database level. Queries dynamically filter based on auth.uid(), guaranteeing that users can explicitly only fetch, modify, or delete their own health metrics and workout logs.



3.2 Sequential Workout Progression Engine

Module Scope: Governs the user's daily workout journey and prevents skipping fundamental training phases.

Progression Rules:
- Days are numbered 1 to 182 (26 weeks x 7 days). Each day has a type: training, rest, or test.
- Completing day N unlocks day N+1, but a new day cannot unlock before the next local calendar day (a configurable constant).
- A rest day is completed by tapping 'Rest day done' (this writes one workout_logs row with exercise_id = 'rest').
- Phase gates: the first day of the next phase unlocks only after the current phase test is passed. If the test is failed, the user keeps replaying earlier days and may retest after 48 hours. Replaying past days never lowers current_unlocked_day.
- Streak: continues if the gap between two completed days is at most 2 calendar days (local time), otherwise it resets to 0.



3.3 Active Workout Module \& Media Synchronization

Module Scope: The core interface during an active training session.



Media Layer:
- Every exercise has media: { type: 'animation' | 'video' | 'gif', src }.
- 'animation' = a side-view stick-figure SVG animation driven by keyframe JSON. 'video' keeps the existing HTML5 attributes (autoPlay, loop, muted, playsInline) and the key-based remount.
- The workout UI only uses an <ExerciseMedia> component and never a media type directly.



Timer System: Synchronized active sets (e.g., 60 seconds) and rest intervals (e.g., 90 seconds) mapped dynamically to the current exercise.



3.4 Web Speech API Voice Coaching

Module Scope: Provides auditory guidance to eliminate the need for the user to constantly look at the screen.



Implementation: Harnesses the native browser window.speechSynthesis API.



Triggers: Audio cues ("3, 2, 1, Go!", "Halfway there!", "Rest Time") are programmatically triggered by the countdown timer's specific state changes.



3.5 Health \& Body Metrics Analytics

Module Scope: Transforms the app from a workout tracker into a holistic health dashboard.



BMI Engine: Captures current weight, height, and age to calculate the Body Mass Index. Results conditionally render color-coded severity badges (Underweight, Normal, Overweight, Obese).



BMR Engine: Applies the validated Mifflin-St Jeor equation to provide the user with their baseline resting metabolic rate, essential for future diet planning.



3.6 Gamification: Roadmap \& Activity Heatmap

Handstand Roadmap: A dedicated visual tab featuring interconnected nodes representing 6 major physiological milestones (e.g., Wall Plank, Wall Walk, Freestanding Balance). Nodes dynamically illuminate and unlock as total completed workout days accumulate.



GitHub-Style Heatmap: A 26-week (6-month) grid component. It queries the workout\_logs table and visually shades days based on activity (vibrant green for completed sessions, dark slate for inactivity).



3.7 Social Achievement Export

Module Scope: Enhances user retention through social sharing.



Implementation: When a user achieves a milestone (e.g., a 7-day streak or a roadmap level-up), a modal is triggered. The HTML <canvas> API compiles the app logo, the user's current stat, and a stylized background into a single downloadable high-resolution PNG image.



3.8 Training Program (the single source of truth for all content)

The program has 26 weeks in 6 phases. Each week: days 1-5 training, days 6-7 rest. The last week of every phase is a consolidation and test week: days 1-4 are light (one set fewer, minimum 2 sets) and day 5 is the phase test day. Every training day = warmup (wrist_prep) + skill + strength + cooldown (shoulder_stretch, wrist_stretch), about 20 to 30 minutes. For weeks 1-3 of a phase, hold seconds and reps increase in equal steps from the first value to the second value of each range.

- Phase 1 Foundation (weeks 1-4): plank 3 sets 30 to 45 s; hollow_hold 3 sets 20 to 30 s; glute_bridge 3x12; scapular_pushups 3x10. Test: plank >= 60 s and hollow_hold >= 30 s.
- Phase 2 Wall Plank (weeks 5-8): wall_plank 3 sets 20 to 40 s; pike_hold 3 sets 20 to 30 s; pike_pushups 3 x 6 to 8; hollow_rocks 3x10; hollow_hold 3 x 30 s. Test: wall_plank >= 40 s and pike_pushups >= 8 reps.
- Phase 3 Wall Walk (weeks 9-12): wall_walk 4 to 5 reps; chest_to_wall_hold 3 sets 15 to 30 s; wall_shoulder_taps 3 x 8 per side; handstand_shrugs 3x10; hollow_hold 3 x 40 s. Test: chest_to_wall_hold >= 30 s.
- Phase 4 Line and Kick-up (weeks 13-16): chest_to_wall_hold 3 sets 30 to 45 s; toe_pulls 5x5; back_to_wall_kickups 5 to 8 reps; pike_pushups 3 x 8 to 10; hollow_hold 3 x 40 s. Test: chest_to_wall_hold >= 45 s with a straight line and 5 clean back_to_wall_kickups.
- Phase 5 Balance Entry (weeks 17-20): cartwheel_bailout and forward_roll_bailout 3 reps each side every session (learn them in week 17 before any balance work); kickups_away_from_wall 5 to 10 attempts; toe_pulls and heel_pulls 5x5; chest_to_wall_hold 2 x 30 s. Test: 15 s wall balance with heels off the wall and 3 of 3 safe bail-outs.
- Phase 6 Freestanding (weeks 21-26, 6 weeks): freestanding_attempts total practice time 5 to 10 minutes; kickups_away_from_wall; toe_pulls; handstand_shrugs 3x10; hollow_hold 3 x 40 s. Test: freestanding hold >= 5 s in the best of 5 attempts (stretch goal 10 s).

Roadmap nodes = the 6 phases, a node completes when its phase test is passed. Treat all numbers as a starting template that a coach can adjust in the data files.



3.9 Safety

- Onboarding disclaimer: consult a doctor first if you have wrist, shoulder, neck or blood pressure problems.
- Stop on sharp pain.
- Bail-out training before freestanding practice.
- BMI/BMR shown as estimates only.



4\. Non-Functional Requirements

4.1 Progressive Web App (PWA) Offline Capability

Cache-First Strategy: The Workbox service worker intercepts network requests. Static assets (CSS, JS, fonts, icons) and the application shell are served directly from the local browser cache.



Offline Data Queueing: If a user completes a workout without an active internet connection, the offline queue uses IndexedDB instead of localStorage, and all queued writes are idempotent. Upon detecting navigator.onLine === true, the application automatically syncs the queued logs to the Supabase backend.



4.2 Performance \& Responsiveness

Mobile-First Design: The UI is explicitly tailored for standard smartphones, utilizing flexbox and CSS grids to ensure comfortable one-handed navigation during physical activity.



Load Times: Asset bundling via Vite ensures initial First Contentful Paint (FCP) remains under 1.5 seconds.



5\. Database Schema Architecture (Supabase PostgreSQL)

All tables use RLS with auth.uid().

Table: profiles

id (uuid, primary key, references auth.users)



full\_name (text)



height\_cm (numeric)



age (integer)



gender (text)



disclaimer\_accepted\_at (timestamptz)



Table: workout\_logs

id (uuid, primary key)



user\_id (uuid, references profiles.id)



day\_number (integer)



exercise\_id (text)



completed\_at (timestamp with time zone)



completed\_on (date)



Unique constraint on (user_id, day_number, exercise_id); replays upsert.



Table: user\_progression

user\_id (uuid, primary key, references profiles.id)



current\_unlocked\_day (integer, default: 1)



current\_phase (integer, default: 1)



current\_streak (integer, default: 0)



last\_completed\_on (date)



Table: body\_metrics

id (uuid, primary key)



user\_id (uuid, references profiles.id)



weight\_kg (numeric)



measured\_on (date)



Table: phase\_test\_results

id (uuid, primary key)



user\_id (uuid, references profiles.id)



phase (integer)



test\_id (text)



value (numeric)



passed (boolean)



taken\_at (timestamptz)



Table: hold\_logs

id (uuid, primary key)



user\_id (uuid, references profiles.id)



exercise\_id (text)



seconds (integer)



logged\_at (timestamptz)



6\. Future Expansion Roadmap

Following the successful deployment of the core 6-month handstand curriculum, the architecture natively supports the immediate integration of:



Google Sign-In: OAuth authentication option providing streamlined one-tap user sign-in alongside existing Supabase email/password auth.



Sinhala UI: Localization and language switcher supporting native Sinhala translations for localized user demographics.



Private Progress Photos: Secure, private progress photo capture and gallery to visually track posture and alignment over the 6-month journey.



Diet \& Hydration Module: A daily caloric and macro-nutrient tracker directly tied to the existing BMR calculator, alongside a daily water intake logger.



Push Notification Engine: Implementation of the Web Push API to deliver automated daily reminders and streak-protection alerts directly to the user's device lock screen.



Advanced Skill Trees: Expanding the progression roadmap to include elite calisthenics skills such as Muscle-ups, Front Levers, and Planches once the handstand mastery is achieved.

