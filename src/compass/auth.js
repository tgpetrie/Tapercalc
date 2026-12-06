/**
 * auth.js — accounts and the cloud copy of a route.
 *
 * The URL and publishable key are meant to be public; what protects each
 * person's record is row-level security on the `routes` table (one row per
 * user, readable and writable only by that user).
 */
import { createClient } from '@supabase/supabase-js';

function configuredClient() {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim();
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
    || import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) return null;
  try {
    const endpoint = new URL(url);
    const localHttp = endpoint.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(endpoint.hostname);
    if (endpoint.protocol !== 'https:' && !localHttp) return null;
    if (!key.startsWith('sb_publishable_')) {
      const payload = key.split('.')[1];
      if (!payload || JSON.parse(atob(payload.replaceAll('-', '+').replaceAll('_', '/'))).role !== 'anon') return null;
    }
    return createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      global: {
        fetch: (input, init) => fetch(input, {
          ...init,
          signal: AbortSignal.any([AbortSignal.timeout(8000), ...(init?.signal ? [init.signal] : [])]),
        }),
      },
    });
  } catch {
    return null;
  }
}

const supabase = configuredClient();
export const cloudAvailable = Boolean(supabase);

function client() {
  if (!supabase) throw new Error('Cloud accounts are unavailable on this deployment.');
  return supabase;
}

const here = () => new URL(import.meta.env.BASE_URL, window.location.origin).href;

export async function getSession() {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

/** Calls back with (event, session). Returns an unsubscribe function. */
export function onAuthChange(cb) {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((event, session) => cb(event, session));
  return () => data.subscription.unsubscribe();
}

export async function signUp(email, password) {
  const { data, error } = await client().auth.signUp({
    email, password, options: { emailRedirectTo: here() },
  });
  if (error) throw error;
  // No session means the email has to be confirmed first.
  return { needsConfirmation: !data.session };
}

export async function signIn(email, password) {
  const { error } = await client().auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signOut() {
  const { error } = await client().auth.signOut({ scope: 'local' });
  if (error) throw error;
}

export async function sendReset(email) {
  const { error } = await client().auth.resetPasswordForEmail(email, { redirectTo: here() });
  if (error) throw error;
}

export async function setNewPassword(password) {
  const { error } = await client().auth.updateUser({ password });
  if (error) throw error;
}

/** The saved route for this user, or null if they haven't made one yet. */
export async function loadCloudState(userId) {
  const { data, error } = await client()
    .from('routes').select('state').eq('user_id', userId).maybeSingle().retry(false);
  if (error) throw error;
  return data ? data.state : null;
}

export async function saveSharedSnapshot(userId, state) {
  const { error } = await client()
    .from('routes')
    .upsert({ user_id: userId, state, updated_at: new Date().toISOString() });
  if (error) throw error;
}

export async function deleteCloudState(userId) {
  const { error } = await client().rpc('erase_compass_workspace', { p_user_id: userId });
  if (error) throw error;
}

export async function listCloudProfiles(userId) {
  const profiles = [];
  const pageSize = 50;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await client().from('compass_profiles')
      .select('profile_id, revision, state').eq('user_id', userId).order('profile_id')
      .range(offset, offset + pageSize - 1).retry(false);
    if (error) throw error;
    profiles.push(...data);
    if (data.length < pageSize) return profiles;
  }
}

export async function saveCloudProfile(userId, profileId, revision, state) {
  const { error } = await client().from('compass_profiles')
    .upsert({ user_id: userId, profile_id: profileId, revision, state });
  if (error) throw error;
}

/** The trusted-person link for this user, or null. */
export async function getShare(userId) {
  const { data, error } = await client()
    .from('share_links').select('token, include_notes').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function createShare(userId, includeNotes) {
  const { data, error } = await client()
    .from('share_links').insert({ user_id: userId, include_notes: includeNotes })
    .select('token, include_notes').single();
  if (error) throw error;
  return data;
}

export async function deleteShare(userId) {
  const { error } = await client().from('share_links').delete().eq('user_id', userId);
  if (error) throw error;
}

/** What a trusted person is allowed to see, by token. */
export async function loadSharedSummary(token) {
  if (!cloudAvailable) return null;
  const { data, error } = await client().rpc('get_compass_shared_summary', { p_token: token });
  if (error) throw error;
  return data;
}

/** Plain-language errors, never raw codes. */
export function friendly(err) {
  const m = String(err?.message || err || '').toLowerCase();
  if (m.includes('invalid login')) return 'That email and password don’t match.';
  if (m.includes('already registered') || m.includes('already been registered'))
    return 'There’s already an account with that email. Try signing in.';
  if (m.includes('password') && m.includes('characters')) return 'Use at least 8 characters for the password.';
  if (m.includes('email not confirmed')) return 'Please confirm your email first — check your inbox for the link.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Too many tries just now. Wait a minute and try again.';
  if (/fetch|network|timeout|timed out/.test(m)) return 'Couldn’t reach the server. Check your connection and try again.';
  return 'Something went wrong. Please try again.';
}
