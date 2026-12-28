// POST { subscription, loc, prefs? } — save/update a push subscription.
// DELETE { endpoint } — remove it. Returns 503 until push is configured.
import { pushConfigured, saveSubscription, deleteSubscription } from '../lib/push-store.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  // GET returns the VAPID public key (merged here: the standalone
  // /api/push-public route did not resolve on Vercel, this one does).
  if (req.method === 'GET') {
    const publicKey = process.env.VAPID_PUBLIC_KEY;
    if (!publicKey) return res.status(503).json({ error: 'push not configured' });
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.status(200).json({ publicKey });
  }
  if (!pushConfigured()) return res.status(503).json({ error: 'push not configured' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    if (req.method === 'POST') {
      const { subscription, loc, prefs } = body;
      if (!subscription?.endpoint || !loc || isNaN(loc.lat) || isNaN(loc.lon)) {
        return res.status(400).json({ error: 'subscription and loc {lat, lon, name} required' });
      }
      await saveSubscription(subscription, { lat: loc.lat, lon: loc.lon, name: loc.name || 'Your place' }, prefs || {});
      return res.status(200).json({ ok: true });
    }
    if (req.method === 'DELETE') {
      if (body.endpoint) await deleteSubscription(body.endpoint);
      return res.status(200).json({ ok: true });
    }
    return res.status(405).json({ error: 'method not allowed' });
  } catch (e) {
    return res.status(500).json({ error: 'subscribe failed' });
  }
}
