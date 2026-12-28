// Signed-up users in Upstash (same store as push subscriptions).
import { kvCommand, kvConfigured } from './push-store.js';

export { kvConfigured };

export async function countUsers() {
  const n = await kvCommand('hlen', 'users');
  return Number(n || 0);
}

export async function getUserRecord(sub) {
  if (!kvConfigured()) return null;
  const raw = await kvCommand('hget', 'users', sub);
  return raw ? JSON.parse(raw) : null;
}

/** Merge alert preferences into the user record (preserves other fields). */
export async function saveUserPrefs(sub, prefs) {
  const record = await getUserRecord(sub);
  if (!record) throw new Error('user-not-found');
  record.prefs = prefs;
  record.updatedAt = Date.now();
  await kvCommand('hset', 'users', sub, JSON.stringify(record));
  return record;
}

export async function upsertUser(profile) {
  const existingRaw = await kvCommand('hget', 'users', profile.sub);
  const existing = existingRaw ? JSON.parse(existingRaw) : null;
  const record = {
    sub: profile.sub,
    email: profile.email || '',
    name: profile.name || 'Atmos user',
    picture: profile.picture || '',
    createdAt: existing?.createdAt || Date.now(),
    lastLogin: Date.now()
  };
  await kvCommand('hset', 'users', profile.sub, JSON.stringify(record));
  return record;
}
