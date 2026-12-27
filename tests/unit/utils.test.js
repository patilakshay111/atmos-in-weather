import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toTemp, cardinal, dewPoint, uvMeta, aqiMeta, fmtHour, civilTwilight } from '../../js/utils.js';

test('toTemp converts C and F, meeting at -40', () => {
  assert.equal(toTemp(0, 'C'), 0);
  assert.equal(toTemp(100, 'F'), 212);
  assert.equal(toTemp(-40, 'C'), -40);
  assert.equal(toTemp(-40, 'F'), -40);
  assert.equal(toTemp(22.4, 'C'), 22);
});

test('cardinal directions', () => {
  assert.equal(cardinal(0), 'N');
  assert.equal(cardinal(45), 'NE');
  assert.equal(cardinal(90), 'E');
  assert.equal(cardinal(180), 'S');
  assert.equal(cardinal(270), 'W');
  assert.equal(cardinal(359), 'N');
  assert.equal(cardinal(-90), 'W');
});

test('dewPoint: saturated air equals temperature', () => {
  assert.ok(Math.abs(dewPoint(20, 100) - 20) < 0.1);
  assert.ok(Math.abs(dewPoint(30, 50) - 18.4) < 0.3);
});

test('uvMeta boundaries', () => {
  assert.deepEqual(uvMeta(null), ['—', '']);
  assert.equal(uvMeta(2)[0], 'Low');
  assert.equal(uvMeta(5)[0], 'Moderate');
  assert.equal(uvMeta(7)[0], 'High');
  assert.equal(uvMeta(10)[0], 'Very high');
  assert.equal(uvMeta(11)[0], 'Extreme');
});

test('aqiMeta categories and null', () => {
  assert.equal(aqiMeta(null)[0], '—');
  assert.equal(aqiMeta(40)[0], 'Good');
  assert.equal(aqiMeta(75)[0], 'Moderate');
  assert.equal(aqiMeta(140)[0], 'Unhealthy for sensitive groups');
  assert.equal(aqiMeta(250)[0], 'Very unhealthy');
  assert.equal(aqiMeta(350)[0], 'Hazardous');
});

test('fmtHour formats 12h times', () => {
  assert.match(fmtHour('2026-12-27T14:00:00'), /^2\s*PM$/);
  assert.match(fmtHour('2026-12-27T00:00:00'), /^12\s*AM$/);
  assert.match(fmtHour('2026-12-27T12:00:00'), /^12\s*PM$/);
});

test('civilTwilight brackets sunrise/sunset at the equator (equinox)', () => {
  // Equinox: sun crosses 6° below horizon ~24 min before sunrise.
  const sunrise = new Date(2026, 2, 20, 6, 0);
  const sunset = new Date(2026, 2, 20, 18, 0);
  const tw = civilTwilight(sunrise, sunset, 0);
  assert.ok(tw, 'twilight computed');
  const beforeMin = (sunrise - tw.dawn) / 60000;
  const afterMin = (tw.dusk - sunset) / 60000;
  assert.ok(beforeMin > 14 && beforeMin < 36, `dawn ${beforeMin} min before sunrise`);
  assert.ok(afterMin > 14 && afterMin < 36, `dusk ${afterMin} min after sunset`);
});
