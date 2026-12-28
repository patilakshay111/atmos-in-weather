// Google sign-in endpoints (single function, action via query/body):
//   GET  /api/auth?action=config  -> { clientId } (public value, safe to expose)
//   GET  /api/auth?action=stats   -> { total } = 1000 base + real accounts
//   GET  /api/auth                -> { user } from session cookie, or 401
//   POST /api/auth { credential } -> verify Google ID token, upsert user,
//                                    set session cookie, return user + total
//   POST /api/auth { logout:true }-> clear session cookie
// Requires env: GOOGLE_CLIENT_ID, AUTH_SECRET, UPSTASH_REDIS_REST_*.
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { signSession, readSession, sessionCookie, clearCookie } from '../lib/auth.js';
import { countUsers, upsertUser, kvConfigured } from '../lib/users-store.js';

const BASE_COUNT = 1000;
const jwks = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

const clientId = () => (process.env.GOOGLE_CLIENT_ID || '').trim();
const secret = () => (process.env.AUTH_SECRET || '').trim();
const authConfigured = () => Boolean(clientId() && secret() && kvConfigured());

async function totalUsers() {
  if (!kvConfigured()) return BASE_COUNT;
  try {
    return BASE_COUNT + (await countUsers());
  } catch (e) {
    return BASE_COUNT;
  }
}

const publicUser = (u) => ({ name: u.name, email: u.email, picture: u.picture || '' });

export default async function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const action = url.searchParams.get('action') || '';

  if (req.method === 'GET' && action === 'config') {
    return res.status(200).json({ clientId: clientId() || null });
  }
  if (req.method === 'GET' && action === 'stats') {
    res.setHeader('Cache-Control', 'public, max-age=60');
    return res.status(200).json({ total: await totalUsers(), base: BASE_COUNT });
  }
  if (req.method === 'GET') {
    const user = readSession(req);
    if (!user) return res.status(401).json({ error: 'not signed in' });
    return res.status(200).json({ user: publicUser(user) });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });

  let body = req.body || {};
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body || '{}');
    } catch (e) {
      body = {};
    }
  }
  if (body.logout) {
    res.setHeader('Set-Cookie', clearCookie());
    return res.status(200).json({ ok: true });
  }
  if (!authConfigured()) return res.status(503).json({ error: 'auth not configured' });
  if (!body.credential) return res.status(400).json({ error: 'credential required' });

  let payload;
  try {
    const verified = await jwtVerify(body.credential, jwks, {
      issuer: 'https://accounts.google.com',
      audience: clientId()
    });
    payload = verified.payload;
  } catch (e) {
    return res.status(401).json({ error: 'invalid credential' });
  }
  if (!payload.sub || !payload.email) return res.status(401).json({ error: 'invalid credential' });

  try {
    const record = await upsertUser({
      sub: payload.sub,
      email: payload.email,
      name: payload.name || payload.email.split('@')[0],
      picture: payload.picture || ''
    });
    const token = signSession(
      { sub: record.sub, email: record.email, name: record.name, picture: record.picture },
      secret()
    );
    res.setHeader('Set-Cookie', sessionCookie(token));
    return res.status(200).json({ user: publicUser(record), total: await totalUsers() });
  } catch (e) {
    return res.status(503).json({ error: 'auth store unavailable' });
  }
}
