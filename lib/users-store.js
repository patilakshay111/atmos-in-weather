// Signed-up users in Upstash (same store as push subscriptions).
import { kvCommand, kvConfigured } from './push-store.js';

export { kvConfigured };

export async function countUsers() {
  const n = await kvCommand('hlen', 'users');
  return Number(n || 0);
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
