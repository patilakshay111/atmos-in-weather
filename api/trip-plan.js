// AI trip planner (Vercel Node Function).
// POST { city, country?, lat, lon, from, to, unit, budget? }
// Fetches the forecast server-side, then asks Groq for a detailed plan in
// prose. GROQ_API_KEY lives only in server env vars — never shipped to the
// browser. Returns 503 until the key is configured; the client then keeps
// its rule-based packing output.
import { validateTripInput, buildTripPrompt } from '../lib/trip-prompt.js';
import { CODE_LABEL } from '../js/weather-codes.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  const apiKey = (process.env.GROQ_API_KEY || '').trim();
  if (!apiKey) return res.status(503).json({ error: 'ai not configured' });

  let body = req.body || {};
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body || '{}');
    } catch (e) {
      body = {};
    }
  }
  const check = validateTripInput(body);
  if (!check.ok) return res.status(400).json({ error: check.error });
  const { city, lat, lon, from, to, unit, budget, days: dayCount } = check.value;
  const country = String(body.country || '').slice(0, 80);

  let forecast;
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max` +
      `&start_date=${from}&end_date=${to}&timezone=auto`;
    const r = await fetch(url);
    if (!r.ok) throw new Error('forecast ' + r.status);
    forecast = await r.json();
  } catch (e) {
    return res.status(502).json({ error: 'forecast unavailable' });
  }

  const days = (forecast.daily?.time || []).map((date, i) => ({
    date,
    label: CODE_LABEL[forecast.daily.weather_code[i]] || 'Weather',
    hi: forecast.daily.temperature_2m_max[i],
    lo: forecast.daily.temperature_2m_min[i],
    rainProb: forecast.daily.precipitation_probability_max?.[i] ?? 0,
    windKmh: Math.round(forecast.daily.wind_speed_10m_max?.[i] ?? 0)
  }));
  if (!days.length) return res.status(502).json({ error: 'no forecast for those dates' });

  const { system, user } = buildTripPrompt({ city, country, from, to, days: dayCount, unit, budget }, days);
  // Groq retires model names over time (the 3.1/3.3 Llama IDs now 404), so
  // discover what is actually available to this key, then fall back to the
  // well-known names. GROQ_MODEL env always wins when set.
  let lastStatus;
  let discovered = [];
  try {
    const mr = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${apiKey}` }
    });
    lastStatus = mr.status;
    if (mr.ok) {
      const mj = await mr.json();
      const ids = (mj.data || []).map((m) => m.id);
      const preferred = [
        'llama-3.3-70b-versatile',
        'openai/gpt-oss-120b',
        'meta-llama/llama-4-scout-17b-16e-instruct',
        'moonshotai/kimi-k2-instruct',
        'llama-3.1-8b-instant',
        'openai/gpt-oss-20b'
      ];
      discovered = preferred.filter((id) => ids.includes(id));
      if (!discovered.length) {
        discovered = ids.filter((id) => /llama|gpt-oss|kimi|qwen/i.test(id)).slice(0, 3);
      }
    }
  } catch (e) {
    lastStatus = 0;
  }
  const models = [
    ...new Set(
      [(process.env.GROQ_MODEL || '').trim(), ...discovered, 'llama-3.3-70b-versatile', 'llama-3.1-8b-instant'].filter(
        Boolean
      )
    )
  ];
  for (const model of models) {
    try {
      const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          temperature: 0.6,
          max_tokens: 3200,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user }
          ]
        })
      });
      lastStatus = r.status;
      if (!r.ok) continue;
      const data = await r.json();
      const plan = data.choices?.[0]?.message?.content?.trim();
      if (plan) return res.status(200).json({ plan, days: days.length, model });
    } catch (e) {
      lastStatus = 0;
    }
  }
  return res.status(502).json({ error: 'ai unavailable', detail: 'groq ' + lastStatus });
}
