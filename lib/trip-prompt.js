// Pure helpers for the AI trip planner endpoint (unit-tested, no I/O).

export function validateTripInput(body) {
  const city = String(body?.city || '').trim();
  const lat = Number(body?.lat);
  const lon = Number(body?.lon);
  const from = String(body?.from || '');
  const to = String(body?.to || '');
  if (city.length < 2 || city.length > 80) return { ok: false, error: 'city required (2–80 chars)' };
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
    return { ok: false, error: 'invalid coordinates' };
  }
  const t0 = Date.parse(from + 'T12:00:00Z');
  const t1 = Date.parse(to + 'T12:00:00Z');
  if (Number.isNaN(t0) || Number.isNaN(t1) || t1 < t0) return { ok: false, error: 'invalid date range' };
  const days = Math.round((t1 - t0) / 86400000) + 1;
  if (days > 14) return { ok: false, error: 'trip too long (max 14 days)' };
  const unit = body?.unit === '°F' || body?.unit === 'F' ? '°F' : '°C';
  return { ok: true, value: { city, lat, lon, from, to, days, unit } };
}

/**
 * Build chat messages for the trip-plan model.
 * days: [{ date, label, hi, lo, rainProb, windKmh }] with temperatures in °C.
 * Conversion to the display unit happens in the prompt text itself.
 */
export function buildTripPrompt(meta, days) {
  const conv = (c) => (meta.unit === '°F' ? Math.round((c * 9) / 5 + 32) : Math.round(c));
  const lines = days
    .map(
      (d) =>
        `- ${d.date}: ${d.label}, high ${conv(d.hi)}${meta.unit}, low ${conv(d.lo)}${meta.unit}, rain chance ${d.rainProb ?? 0}%, wind ${d.windKmh} km/h`
    )
    .join('\n');
  const system =
    'You are the Atmos trip planner. Write a detailed, practical trip plan in Markdown: ' +
    'start with a short overview paragraph, then use ## headings for each day (e.g. "## Day 1 — 28 December: Arrival"), ' +
    'short paragraphs in proper sentences plus a few "-" bullets per day where useful, then "## Packing checklist" with bullets, ' +
    'and "## Timing tips" with bullets. Use **bold** sparingly for place names. No tables. ' +
    'Ground every weather claim in the forecast provided — do not invent conditions. ' +
    'Be specific with temperatures and rain chances from the data.';
  const user =
    `Destination: ${meta.city}${meta.country ? ', ' + meta.country : ''}\n` +
    `Dates: ${meta.from} to ${meta.to} (${meta.days} day${meta.days === 1 ? '' : 's'})\n` +
    `Units: temperatures in ${meta.unit}.\n\nForecast:\n${lines}\n\nWrite the detailed plan now.`;
  return { system, user };
}
