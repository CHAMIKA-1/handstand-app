/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        neon: {
          DEFAULT: '#39FF14',
          hover: '#32e012',
          glow: 'rgba(57, 255, 20, 0.25)',
        },
        cyan: {
          DEFAULT: '#06b6d4',
          glow: 'rgba(6, 182, 212, 0.25)',
        },
        // Semantic theme tokens
        app: {
          bg: '#09090b',     // zinc-950
          card: '#18181b',   // zinc-900
          border: '#27272a', // zinc-800
          muted: '#a1a1aa',  // zinc-400
        },
      },
      minHeight: {
        touch: '44px',
      },
      minWidth: {
        touch: '44px',
      },
    },
  },
  plugins: [],
};
