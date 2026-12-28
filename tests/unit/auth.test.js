import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signSession, verifySession } from '../../lib/auth.js';

const SECRET = 'test-secret';

test('session roundtrip preserves payload', () => {
  const token = signSession({ sub: '123', email: 'a@b.com', name: 'A B' }, SECRET, 1000);
  const payload = verifySession(token, SECRET, 2000);
  assert.equal(payload.sub, '123');
  assert.equal(payload.email, 'a@b.com');
  assert.equal(payload.name, 'A B');
});

test('tampered or wrong-secret tokens are rejected', () => {
  const token = signSession({ sub: '123' }, SECRET, 1000);
  assert.equal(verifySession(token, 'other-secret', 2000), null);
  assert.equal(verifySession(token.slice(0, -2) + 'xx', SECRET, 2000), null);
  assert.equal(verifySession('not-a-token', SECRET, 2000), null);
  assert.equal(verifySession('', SECRET, 2000), null);
});

test('expired sessions are rejected', () => {
  const token = signSession({ sub: '123' }, SECRET, 1000);
  assert.equal(verifySession(token, SECRET, 1000 + 31 * 86400), null);
  assert.ok(verifySession(token, SECRET, 1000 + 29 * 86400));
});
