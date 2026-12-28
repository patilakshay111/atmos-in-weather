// Smart-alert dispatcher.
// Triggered hourly by an external pinger (recommended) and once daily by
// Vercel Cron (free Hobby schedule). Pass ?secret=CRON_SECRET or the
// x-cron-secret header when CRON_SECRET is set.
// Checks per subscription: rain start/stop, morning brief, UV rise, commute.
import { createRequire } from 'node:module';
const webpush = createRequire(import.meta.url)('web-push');
import { pushConfigured, loadSubscriptions, updateRecord, deleteSubscriptionByKey, subKey } from '../lib/push-store.js';
import { rainTransition, isMorningBriefDue, isUvAlertDue, isCommuteDue } from '../lib/alert-logic.js';

const LABELS = {
  0: 'Clear sky',
  1: 'Mostly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Foggy',
  51: 'Drizzle',
  53: 'Drizzle',
  55: 'Drizzle',
  61: 'Light rain',
  63: 'Rain',
  65: 'Heavy rain',
  66: 'Freezing rain',
  67: 'Freezing rain',
  71: 'Light snow',
  73: 'Snow',
  75: 'Heavy snow',
  77: 'Snow',
  80: 'Light showers',
  81: 'Showers',
  82: 'Violent showers',
  85: 'Snow showers',
  86: 'Snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with hail',
  99: 'Thunderstorm with hail'
};
const SEVERE = new Set([65, 82, 75, 95, 96, 99]);
const FORECAST =
  'current=temperature_2m,apparent_temperature,weather_code,precipitation' +
  '&hourly=temperature_2m,weather_code,precipitation_probability,uv_index' +
  '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
  '&forecast_days=2&timezone=auto';

function tzNow(tz) {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: tz,
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date());
    const m = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    return { dateStr: `${m.year}-${m.month}-${m.day}`, hour: Number(m.hour) % 24, minute: Number(m.minute) };
  } catch (e) {
    const now = new Date();
    return { dateStr: now.toISOString().slice(0, 10), hour: now.getUTCHours(), minute: now.getUTCMinutes() };
  }
}

async function fetchWx(loc) {
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&${FORECAST}`);
  if (!r.ok) return null;
  return r.json();
}

function hourIndex(wx) {
  const now = wx.current.time;
  const idx = wx.hourly.time.findIndex((t) => t >= now);
  return idx < 0 ? 0 : idx;
}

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
  const wxCache = new Map();
  const getWx = async (locLike) => {
    const k = `${locLike.lat},${locLike.lon}`;
    if (!wxCache.has(k))
      wxCache.set(
        k,
        fetchWx(locLike).catch(() => null)
      );
    return wxCache.get(k);
  };

  let sent = 0,
    pruned = 0;
  for (const rec of subs) {
    const prefs = rec.prefs || {};
    const tz = prefs.tz || 'UTC';
    const { dateStr, hour, minute } = tzNow(tz);
    const wx = await getWx(rec.loc);
    if (!wx) continue;
    const idx = hourIndex(wx);
    const probs = (wx.hourly.precipitation_probability || []).slice(idx, idx + 4);
    const uvs = (wx.hourly.uv_index || []).slice(idx, idx + 3);
    const notes = [];

    // Severe weather (unchanged core behaviour)
    if (SEVERE.has(wx.current.weather_code)) {
      notes.push(`${LABELS[wx.current.weather_code] || 'Severe weather'} in ${rec.loc.name || 'your area'} now.`);
    }
    // Rain start / stop (dedupe: at most once per 3h per subscription)
    if (prefs.rain !== false) {
      const tr = rainTransition(wx.current.weather_code, probs);
      if (tr && Date.now() - (rec.lastRainAt || 0) > 3 * 3600 * 1000) {
        notes.push(
          tr === 'starting' ? 'Rain starting soon — take an umbrella.' : 'Rain easing soon — safe to head out.'
        );
        rec.lastRainAt = Date.now();
      }
    }
    // Morning brief
    if (isMorningBriefDue(prefs, dateStr, hour, minute, rec.lastMorningDate)) {
      const hi = Math.round(wx.daily.temperature_2m_max[0]);
      const lo = Math.round(wx.daily.temperature_2m_min[0]);
      const peak = Math.max(...(wx.daily.precipitation_probability_max || [0]));
      notes.push(
        `Today in ${rec.loc.name || 'your area'}: ${lo}–${hi}°C, rain chance up to ${peak}%. ${LABELS[wx.current.weather_code] || ''} now.`
      );
      rec.lastMorningDate = dateStr;
    }
    // UV rising
    if (isUvAlertDue(prefs, uvs[0], uvs.slice(1), rec.lastUvDate, dateStr)) {
      notes.push(`UV climbing to ${Math.round(Math.max(...uvs.slice(1)))} soon — sunscreen recommended.`);
      rec.lastUvDate = dateStr;
    }
    // Commute brief (weather now at home, next hour at work)
    if (isCommuteDue(prefs, hour, minute, rec.lastCommuteDate, dateStr) && prefs.work) {
      const wwx = await getWx(prefs.work);
      const workCond = wwx ? LABELS[wwx.current.weather_code] || '—' : '—';
      notes.push(
        `Leave time: ${LABELS[wx.current.weather_code] || '—'} at home, ${workCond} at ${prefs.work.name || 'work'} on arrival.`
      );
      rec.lastCommuteDate = dateStr;
    }

    if (!notes.length) continue;
    try {
      await webpush.sendNotification(
        rec.subscription,
        JSON.stringify({
          title: `Atmos — ${rec.loc.name || 'alert'}`,
          body: notes.join(' ')
        })
      );
      sent++;
      await updateRecord(rec);
    } catch (e) {
      if (e.statusCode === 410 || e.statusCode === 404) {
        await deleteSubscriptionByKey(subKey(rec.subscription.endpoint));
        pruned++;
      }
    }
  }
  return res.status(200).json({ checked: subs.length, locations: wxCache.size, sent, pruned });
}
