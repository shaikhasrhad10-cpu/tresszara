import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

// True only when both keys were provided at build time.
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// Placeholder values keep the app from crashing on load when keys are missing.
// main.tsx shows a clear setup message in that case instead of a blank page.
export const supabase = createClient(
  supabaseUrl || 'https://missing-config.invalid',
  supabaseAnonKey || 'missing-anon-key',
);
