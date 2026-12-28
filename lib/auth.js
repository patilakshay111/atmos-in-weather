// Session tokens: hand-rolled HS256 JWT (no deps beyond node:crypto).
// The secret comes from AUTH_SECRET env — never hard-code it.
import { createHmac, timingSafeEqual } from 'node:crypto';

const b64url = (buf) => Buffer.from(buf).toString('base64url');
const SESSION_DAYS = 30;

export function signSession(payload, secret, nowSeconds = Math.floor(Date.now() / 1000)) {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ ...payload, iat: nowSeconds, exp: nowSeconds + SESSION_DAYS * 86400 }));
  const data = `${header}.${body}`;
  const sig = b64url(createHmac('sha256', secret).update(data).digest());
  return `${data}.${sig}`;
}

export function verifySession(token, secret, nowSeconds = Math.floor(Date.now() / 1000)) {
  if (!token || !secret) return null;
  const parts = String(token).split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = b64url(createHmac('sha256', secret).update(`${header}.${body}`).digest());
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch (e) {
    return null;
  }
  if (!payload.exp || payload.exp < nowSeconds) return null;
  return payload;
}

export function sessionCookie(token) {
  return `atmos_session=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 86400}`;
}

export function clearCookie() {
  return 'atmos_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0';
}

export function readSession(req) {
  const secret = (process.env.AUTH_SECRET || '').trim();
  if (!secret) return null;
  const cookie = req.headers?.cookie || '';
  const match = cookie.match(/(?:^|;\s*)atmos_session=([^;]+)/);
  if (!match) return null;
  return verifySession(decodeURIComponent(match[1]), secret);
}
