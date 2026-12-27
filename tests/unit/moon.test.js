import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moonPhaseData, moonName, moonSVG } from '../../js/moon.js';

test('new moon has near-zero illumination', () => {
  // New moon near 2026-12-09 (age ~0 from the 2000-01-06 reference epoch).
  const { p, illum } = moonPhaseData(Date.UTC(2026, 11, 9, 12));
  assert.ok(p < 0.05 || p > 0.95, `phase ${p}`);
  assert.ok(illum < 0.05, `illum ${illum}`);
});

test('full moon is near fully illuminated', () => {
  // Full moon near 2026-12-24.
  const { illum } = moonPhaseData(Date.UTC(2026, 11, 24, 12));
  assert.ok(illum > 0.85, `illum ${illum}`);
});

test('2026-12-27 evening is a waning gibbous, mostly lit', () => {
  const { p, illum } = moonPhaseData(Date.UTC(2026, 11, 27, 18));
  assert.equal(moonName(p), 'Waning gibbous');
  assert.ok(illum > 0.8 && illum < 0.95, `illum ${illum}`);
});

test('phase names at key points', () => {
  assert.equal(moonName(0), 'New moon');
  assert.equal(moonName(0.25), 'First quarter');
  assert.equal(moonName(0.5), 'Full moon');
  assert.equal(moonName(0.75), 'Last quarter');
  assert.equal(moonName(0.1), 'Waxing crescent');
  assert.equal(moonName(0.9), 'Waning crescent');
});

test('moon SVG renders and differs waxing vs waning', () => {
  const wax = moonSVG(Date.UTC(2026, 11, 15, 12));
  const wane = moonSVG(Date.UTC(2026, 11, 27, 18));
  assert.match(wax, /^<svg/);
  assert.notEqual(wax, wane);
});
