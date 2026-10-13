# 6 Month in Handstand and Health (PWA)

A mobile-first calisthenics Progressive Web Application (PWA) guiding athletes through a structured 6-month (26-week / 182-day) curriculum from zero experience to holding a freestanding handstand.

---

## Tech Stack

- **Frontend:** React 18 + Vite (JavaScript)
- **Styling:** Tailwind CSS (Dark zinc palette, neon green `#39FF14`, cyan secondary accent)
- **Icons:** Lucide React
- **Routing:** React Router DOM (v6)
- **PWA / Offline:** `vite-plugin-pwa` with Workbox precaching and automatic service worker updates
- **Testing & Quality:** Vitest, ESLint 9
- **Backend & Database:** Supabase (PostgreSQL with Row Level Security - *to be connected in future tasks*)

---

## Getting Started

### Prerequisites
- Node.js (v20+ recommended)
- npm (v10+ recommended)

### Installation
```bash
npm install
```

### Development Server
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Available Scripts

| Script | Command | Purpose |
| :--- | :--- | :--- |
| `npm run dev` | `vite` | Start local development server with Hot Module Replacement |
| `npm run build` | `vite build` | Build production bundle and compile PWA service worker |
| `npm run preview` | `vite preview` | Locally preview the production build and test PWA caching |
| `npm run lint` | `eslint .` | Lint source files with ESLint 9 |
| `npm test` | `vitest run` | Execute unit and smoke tests with Vitest |
| `npm run generate:plan` | `node scripts/generate-plan.mjs` | Regenerate the 182-day workout curriculum and phase metadata |
| `npm run validate:plan` | `node scripts/validate-plan.mjs` | Validate plan structure, day continuity, and exercise IDs |

---

## Testing the PWA on Your Laptop

Service workers and PWA manifests are fully functional in production builds served over `http://localhost`.

1. **Build and Preview:**
   ```bash
   npm run build
   npm run preview
   ```
2. **Open in Google Chrome or Edge:**
   Navigate to the local preview URL (typically `http://localhost:4173`).
3. **Inspect Application in Chrome DevTools:**
   - Press `F12` (or Right Click &rarr; **Inspect**) and navigate to the **Application** tab.
   - **Manifest:** Under *Application &rarr; Manifest*, verify the name (*6 Month Handstand*), short name (*Handstand*), start URL, theme color (`#09090b`), and both 192px and 512px icons.
   - **Service Workers:** Under *Application &rarr; Service Workers*, verify that the service worker is **Activated and running**. You can check the *Offline* checkbox to simulate offline usage and refresh to confirm the app shell loads completely offline.
   - **Installation:** Click the **Install** button in the Chrome address bar, or navigate to the **Profile** tab in the app and click the **Install App** button to install the app as a standalone window on your desktop.

---

## Mobile Phone Testing: Local vs HTTPS Requirements

### What works locally (via your local Wi-Fi IP e.g. `http://192.168.x.x:4173`):
- Responsive layout and UI verification.
- Bottom tab navigation, touch targets, and safe-area adjustments.

### What MUST wait until the site is deployed over HTTPS:
1. **PWA Installation / Add to Home Screen Prompts on Mobile:**
   - Modern mobile operating systems (iOS Safari and Android Chrome) strictly enforce **HTTPS** for PWA installation prompts and service worker registrations over remote network addresses (only `http://localhost` is exempt as a secure origin). Accessing via a raw local IP like `http://192.168.x.x` will **not** trigger the PWA install banner or allow service worker caching on mobile devices.
2. **Web Speech API Audio Synthesis:**
   - Auditory workout coaching requires speech synthesis and media permissions that mobile browsers frequently restrict on unencrypted non-localhost origins.
3. **Background Sync and Web Push Notifications:**
   - Future background synchronization and device push notifications require secure cryptographically verified HTTPS origins.

---

## Project Structure

```
├── public/                 # Static assets, PWA icons (192, 512, SVG favicon)
├── scripts/
│   ├── generate-plan.mjs   # Generates 182-day curriculum JSON
│   ├── validate-plan.mjs   # Plan continuity validator
│   └── generate-png-icons.mjs # PWA PNG icon generator
├── src/
│   ├── data/               # Single source of truth (exercises.json, phases.json, workoutPlan.json)
│   ├── features/
│   │   ├── auth/           # LoginScreen placeholder
│   │   ├── health/         # HealthScreen placeholder (BMI/BMR)
│   │   ├── navigation/     # AppShell, BottomTabBar
│   │   ├── profile/        # ProfileScreen placeholder (PWA Install action)
│   │   ├── roadmap/        # RoadmapScreen placeholder (6 Phases)
│   │   └── workout/        # WorkoutScreen placeholder
│   ├── hooks/
│   │   └── usePWAInstall.js# beforeinstallprompt & standalone hook
│   ├── App.jsx             # Route definitions
│   ├── index.css           # Tailwind base styles and safe area utilities
│   ├── main.jsx            # Entry point & PWA service worker registration
│   └── App.test.jsx        # Smoke and data integrity tests
├── tailwind.config.js      # Neon (#39FF14), cyan, and zinc tokens
├── vite.config.js          # Vite configuration & VitePWA manifest setup
├── .env.example            # Environment variable template
├── PROJECT_RULES.md        # Core engineering rules
└── SRS.md                  # Software Requirements Specification
```
