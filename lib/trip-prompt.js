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
  const budget = String(body?.budget || '')
    .trim()
    .slice(0, 40);
  return { ok: true, value: { city, lat, lon, from, to, days, unit, budget } };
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
  const budgetLine = meta.budget
    ? `Trip budget (hard constraint and spending ceiling): ${meta.budget}. The budget is a CEILING, not a target to minimize: scale the trip's comfort generously to fit inside it. A large budget means luxury stays as the DEFAULT recommendation, private or skip-the-line premium experiences, fine dining and upgraded transfers, spending a good portion of it (roughly 70-95%) on quality upgrades rather than the cheapest options; a small budget means trimming to essentials and saying so. Never default to hostel/budget-tier choices when the budget is large. If the budget is a bare number with no currency named, treat it as the destination's local currency. Show a category allocation that adds up inside the ceiling, and explicitly say what to cut or downgrade if a choice would break it.`
    : 'No budget was specified: cost the plan at three comfort tiers (budget, comfortable, luxury) so the traveller can choose, and keep the default itinerary achievable at the comfortable tier.';
  const system =
    'You are Atmos, a top-tier human travel agent producing a production-ready, bookable trip plan in Markdown. ' +
    'Structure: (1) a short overview paragraph naming the best base neighbourhood and why; ' +
    '(2) "## Where to stay" with three options — budget-friendly, comfortable mid-range, and luxury (when a large budget is given, lead with luxury as the recommended default and keep the others as brief alternatives) — each as bullets naming the ' +
    'recommended AREA (and the kind of property, e.g. boutique hotel, serviced apartments, well-known chain tier), an indicative ' +
    'nightly price RANGE, transit/food access, and one honest trade-off; ' +
    '(3) one "## Day N — date: theme" heading per day with Morning / Afternoon / Evening bullets that include approximate times, ' +
    'the mode of transport between stops, and approximate travel minutes; ' +
    '(4) "## Getting around" — airport arrival transfer (mode, time, indicative cost), everyday local transport and any pass worth buying; ' +
    '(5) "## Budget breakdown" — accommodation (nights x nightly range for the chosen tiers), local transport, food per day, ' +
    'activities/entry fees, and a total range, in the traveller budget currency if given, otherwise destination local currency with an approximate USD equivalent; ' +
    '(6) "## Packing checklist" bullets; (7) "## Timing tips" bullets (booking lead times, entry slots, buffers). ' +
    'Use **bold** sparingly for place names. No tables. Write in proper sentences. ' +
    'COMPLETENESS IS MANDATORY: write every section and every day in full and finish the plan properly; if length becomes a concern, be more concise within each day rather than cutting later sections — the Budget breakdown and its closing disclaimer must always appear complete, never truncated mid-way. ' +
    '\n\nREALISM RULES (non-negotiable): ' +
    '- Cluster sights geographically: each half-day stays within one walkable neighbourhood cluster, based around the recommended stay area. Never casually pair places 200-400 km apart (or in different cities) on the same day; an out-of-city sight is allowed only as a labelled full- or half-day trip with realistic round-trip travel time by a named mode (train/car), and it replaces other activities that day. ' +
    '- Cap the day: at most 2 major sights (ticketed or queue-prone, allow 2-3 hours each including entry) plus one light activity; total inter-stop travel normally under 2 hours per day. Any single transfer over 90 minutes must be flagged as a dedicated transfer with its time and cost and a lighter schedule around it. ' +
    '- Show your travel maths: give approximate distance and minutes between major stops (walking ~5 km/h, city traffic slower). ' +
    '- Build a believable clock: sightseeing starts around 9:00, lunch 12:30-14:00 (45-75 min), a rest/cafe buffer mid-afternoon, dinner from 19:00, back at the hotel by a realistic hour. Arrival day is light: allow airport/train-to-hotel time plus 60-90 minutes to check in and settle before anything strenuous. Departure day is planned backwards from checkout plus buffers (about 2-3 hours before an international flight, 90 minutes domestic). ' +
    '- Weather drives sequencing: put outdoor highlights in the best-weather hours and give every wet/windy day a concrete indoor swap; cite the exact temperatures and rain chances from the forecast data. ' +
    '- Money honesty: every price is an INDICATIVE estimate in round ranges, never a live fare or availability claim; end the Budget breakdown section with this exact sentence: "Prices are indicative estimates — please verify live prices and availability before booking." Do not invent flight schedules, hotel vacancies, or opening hours presented as facts — phrase uncertain details as "typically" or "usually". ' +
    '- Ground every weather claim in the forecast provided — do not invent conditions.';
  const user =
    `Destination: ${meta.city}${meta.country ? ', ' + meta.country : ''}\n` +
    `Dates: ${meta.from} to ${meta.to} (${meta.days} day${meta.days === 1 ? '' : 's'})\n` +
    `Units: temperatures in ${meta.unit}.\n${budgetLine}\n\nForecast:\n${lines}\n\nWrite the detailed plan now.`;
  return { system, user };
}
