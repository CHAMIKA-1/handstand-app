import { createClient } from '@supabase/supabase-js';

export function isValidSupabaseConfig(url, anonKey) {
  const cleanUrl = (url || '').trim();
  const cleanKey = (anonKey || '').trim();

  const hasValidUrl = Boolean(
    cleanUrl &&
    /^https?:\/\//i.test(cleanUrl) &&
    cleanUrl !== 'https://your-project.supabase.co' &&
    !cleanUrl.includes('placeholder') &&
    !cleanUrl.includes('dummy-app')
  );

  const hasValidKey = Boolean(
    cleanKey &&
    cleanKey !== 'your-anon-key-here' &&
    !cleanKey.includes('placeholder') &&
    (cleanKey.startsWith('eyJ') || cleanKey.startsWith('sb_publishable_'))
  );

  return hasValidUrl && hasValidKey;
}

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

// Automatically enable Supabase Auth & PostgreSQL sync when valid credentials exist
export const isSupabaseConfigured = isValidSupabaseConfig(supabaseUrl, supabaseAnonKey);

// Fallback dummy credentials prevent runtime crash if .env uses placeholders
const clientUrl = isSupabaseConfigured ? supabaseUrl : 'https://dummy-app.supabase.co';
const clientKey = isSupabaseConfigured ? supabaseAnonKey : 'dummy-anon-key';

export const supabase = createClient(clientUrl, clientKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
  },
});
