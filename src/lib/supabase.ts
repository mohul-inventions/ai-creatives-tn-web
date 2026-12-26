import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

let cleanSupabaseOrigin = '';
if (rawUrl) {
  try {
    cleanSupabaseOrigin = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`).origin;
  } catch {
    cleanSupabaseOrigin = '';
  }
}

export const isSupabaseAuthConfigured = Boolean(cleanSupabaseOrigin && rawAnonKey);

export const supabase: SupabaseClient | null = isSupabaseAuthConfigured
  ? createClient(cleanSupabaseOrigin, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
