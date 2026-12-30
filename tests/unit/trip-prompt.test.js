import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateTripInput, buildTripPrompt } from '../../lib/trip-prompt.js';

test('validateTripInput accepts a normal request', () => {
  const r = validateTripInput({
    city: 'Berlin',
    lat: 52.52,
    lon: 13.41,
    from: '2026-12-28',
    to: '2026-12-30',
    unit: '°C'
  });
  assert.equal(r.ok, true);
  assert.equal(r.value.days, 3);
  assert.equal(r.value.unit, '°C');
});

test('validateTripInput rejects bad input', () => {
  assert.equal(validateTripInput({ city: 'X', lat: 1, lon: 2, from: '2026-12-28', to: '2026-12-28' }).ok, false);
  assert.equal(validateTripInput({ city: 'Berlin', lat: 999, lon: 2, from: '2026-12-28', to: '2026-12-28' }).ok, false);
  assert.equal(validateTripInput({ city: 'Berlin', lat: 1, lon: 2, from: '2026-12-30', to: '2026-12-28' }).ok, false);
  assert.equal(validateTripInput({ city: 'Berlin', lat: 1, lon: 2, from: '2026-12-01', to: '2026-12-20' }).ok, false);
});

test('validateTripInput sanitizes the optional budget', () => {
  const base = { city: 'Berlin', lat: 52.52, lon: 13.41, from: '2026-12-28', to: '2026-12-30' };
  assert.equal(validateTripInput({ ...base, budget: '  $1,500  ' }).value.budget, '$1,500');
  assert.equal(validateTripInput(base).value.budget, '');
  assert.ok(validateTripInput({ ...base, budget: 'x'.repeat(100) }).value.budget.length <= 40);
});

test('buildTripPrompt enforces realistic pacing, stays and budget costing', () => {
  const { system, user } = buildTripPrompt(
    {
      city: 'Berlin',
      country: 'Germany',
      from: '2026-12-28',
      to: '2026-12-30',
      days: 3,
      unit: '°C',
      budget: '₹50,000'
    },
    [{ date: '2026-12-28', label: 'Light rain', hi: 8, lo: 5, rainProb: 80, windKmh: 12 }]
  );
  assert.match(system, /Where to stay/);
  assert.match(system, /Budget breakdown/);
  assert.match(system, /200-400 km/);
  assert.match(system, /under 2 hours per day/i);
  assert.match(system, /INDICATIVE/);
  assert.match(user, /hard constraint.*₹50,000/s);
  assert.match(user, /CEILING, not a target to minimize/);
  assert.match(user, /bare number with no currency/i);
  assert.match(system, /COMPLETENESS IS MANDATORY/);
  assert.match(system, /lead with luxury as the recommended default/);
  assert.match(system, /verify live prices and availability before booking/);
});

test('buildTripPrompt grounds the model in the forecast and converts units', () => {
  const { system, user } = buildTripPrompt(
    { city: 'Berlin', country: 'Germany', from: '2026-12-28', to: '2026-12-29', days: 2, unit: '°F' },
    [
      { date: '2026-12-28', label: 'Light rain', hi: 30, lo: 20, rainProb: 80, windKmh: 12 },
      { date: '2026-12-29', label: 'Clear sky', hi: 28, lo: 18, rainProb: 10, windKmh: 8 }
    ]
  );
  assert.match(system, /do not invent/i);
  assert.match(user, /Berlin, Germany/);
  assert.match(user, /86°F/); // 30°C -> 86°F
  assert.match(user, /rain chance 80%/);
});
