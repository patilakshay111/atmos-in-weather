// Severe-weather push dispatcher.
// Triggered by Vercel Cron (daily on the free Hobby plan — see vercel.json)
// or externally every ~30 min (pass ?secret=CRON_SECRET or x-cron-secret).
import webpush from 'web-push';
import { pushConfigured, loadSubscriptions, deleteSubscriptionByKey, subKey } from '../lib/push-store.js';

const SEVERE = {
  65: 'Heavy rain',
  82: 'Violent showers',
  75: 'Heavy snow',
  95: 'Thunderstorm',
  96: 'Thunderstorm with hail',
  99: 'Thunderstorm with hail'
};

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const provided = req.headers['x-cron-secret'] || new URL(req.url, 'http://localhost').searchParams.get('secret');
    if (provided !== secret) return res.status(401).json({ error: 'unauthorized' });
  }
  if (!pushConfigured()) return res.status(503).json({ error: 'push not configured' });

  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:atmos@localhost',
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );

  const subs = await loadSubscriptions();
  const byLoc = new Map();
  for (const s of subs) {
    const k = `${s.loc.lat},${s.loc.lon}`;
    if (!byLoc.has(k)) byLoc.set(k, s.loc);
  }
  const weatherByLoc = new Map();
  for (const [k, loc] of byLoc) {
    try {
      const r = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,weather_code,apparent_temperature&timezone=auto`
      );
      if (r.ok) weatherByLoc.set(k, await r.json());
    } catch (e) {
      /* try next location */
    }
  }

  let sent = 0,
    pruned = 0;
  for (const s of subs) {
    const w = weatherByLoc.get(`${s.loc.lat},${s.loc.lon}`);
    const code = w?.current?.weather_code;
    if (code == null || !SEVERE[code]) continue;
    const payload = JSON.stringify({
      title: `Atmos — ${s.loc.name || 'Severe weather'}`,
      body: `${SEVERE[code]} · ${Math.round(w.current.temperature_2m)}°C now. Open Atmos for details.`
    });
    try {
      await webpush.sendNotification(s.subscription, payload);
      sent++;
    } catch (e) {
      if (e.statusCode === 410 || e.statusCode === 404) {
        await deleteSubscriptionByKey(subKey(s.subscription.endpoint));
        pruned++;
      }
    }
  }
  return res.status(200).json({ checked: subs.length, locations: byLoc.size, sent, pruned });
}
