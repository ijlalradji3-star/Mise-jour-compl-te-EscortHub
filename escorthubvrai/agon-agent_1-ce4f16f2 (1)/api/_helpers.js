import supabase from './db-client.js';

export function applyCors(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }
  return false;
}

export async function getAuthUser(req) {
  const raw = req.headers.authorization || '';
  const token = raw.startsWith('Bearer ') ? raw.slice(7).trim() : raw.trim();
  if (!token) return null;
  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data || !data.user) return null;
    return data.user;
  } catch {
    return null;
  }
}

export async function getProfileRow(user) {
  if (!user) return null;
  const { data } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  return data || null;
}

export async function getAdminEmails() {
  const { data } = await supabase
    .from('settings')
    .select('value')
    .eq('key', 'admin_emails')
    .maybeSingle();
  return String((data && data.value) || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export async function isAdminUser(user) {
  if (!user) return false;
  const profile = await getProfileRow(user);
  if (profile && profile.role === 'admin') return true;
  const admins = await getAdminEmails();
  return admins.includes(String(user.email || '').toLowerCase());
}

/**
 * Returns the profile row for the authenticated user, creating it on first login.
 * The role is resolved from the `admin_emails` setting so a demo administrator
 * is promoted automatically without any manual database edit.
 */
export async function ensureProfile(user) {
  if (!user) return null;
  const existing = await getProfileRow(user);
  if (existing) {
    if (existing.email !== user.email) {
      const { data } = await supabase
        .from('profiles')
        .update({ email: user.email })
        .eq('id', user.id)
        .select()
        .single();
      return data || existing;
    }
    return existing;
  }

  const admins = await getAdminEmails();
  const role = admins.includes(String(user.email || '').toLowerCase()) ? 'admin' : 'user';
  const baseUsername = String(user.user_metadata && user.user_metadata.username
    ? user.user_metadata.username
    : String(user.email || 'membre').split('@')[0])
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .slice(0, 28) || 'membre';

  const payload = {
    id: user.id,
    email: user.email,
    full_name:
      (user.user_metadata && (user.user_metadata.full_name || user.user_metadata.name)) ||
      String(user.email || '').split('@')[0],
    username: baseUsername,
    role,
  };

  const { data, error } = await supabase.from('profiles').insert(payload).select().single();
  if (!error) return data;

  // Username already taken -> retry with a suffix.
  const retry = { ...payload, username: `${baseUsername}_${Math.floor(Math.random() * 9000 + 1000)}` };
  const { data: fallback, error: err2 } = await supabase
    .from('profiles')
    .insert(retry)
    .select()
    .single();
  if (!err2) return fallback;
  return null;
}
