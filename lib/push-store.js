// Push-subscription storage on Upstash Redis (REST API, free tier).
// Configure by connecting Vercel KV / Upstash to the project — it injects
// UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN automatically.
import { createHash } from 'node:crypto';

const base = () => process.env.UPSTASH_REDIS_REST_URL;
const token = () => process.env.UPSTASH_REDIS_REST_TOKEN;

export function pushConfigured() {
  return Boolean(base() && token() && process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

async function redis(cmd, ...args) {
  const path = [cmd, ...args].map(encodeURIComponent).join('/');
  const res = await fetch(`${base()}/${path}`, {
    headers: { Authorization: `Bearer ${token()}` }
  });
  if (!res.ok) throw new Error('kv: ' + res.status);
  const json = await res.json();
  return json.result;
}

export function subKey(endpoint) {
  return createHash('sha256').update(endpoint).digest('hex');
}

export async function saveSubscription(subscription, loc) {
  const key = subKey(subscription.endpoint);
  const value = JSON.stringify({ subscription, loc, updatedAt: Date.now() });
  await redis('hset', 'push:subs', key, value);
  await redis('sadd', 'push:index', key);
  return key;
}

export async function loadSubscriptions() {
  const vals = (await redis('hvals', 'push:subs')) || [];
  return vals
    .map((v) => {
      try {
        return JSON.parse(v);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

export async function deleteSubscriptionByKey(key) {
  await redis('hdel', 'push:subs', key);
  await redis('srem', 'push:index', key);
}

export async function deleteSubscription(endpoint) {
  return deleteSubscriptionByKey(subKey(endpoint));
}
