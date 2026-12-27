import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rainTransition, isMorningBriefDue, isUvAlertDue, isCommuteDue } from '../../lib/alert-logic.js';

test('rain starting: dry now, wet within 2h', () => {
  assert.equal(rainTransition(0, [10, 40, 70, 80]), 'starting');
  assert.equal(rainTransition(2, [20, 65, 30]), 'starting');
});

test('rain stopping: raining now, dry within 2h', () => {
  assert.equal(rainTransition(61, [80, 40, 10]), 'stopping');
  assert.equal(rainTransition(0, [60, 20, 10]), 'stopping');
});

test('no transition when steady', () => {
  assert.equal(rainTransition(0, [10, 20, 10]), null);
  assert.equal(rainTransition(63, [90, 80, 70]), null);
  assert.equal(rainTransition(61, [80]), null);
});

test('morning brief due in wake hour, once per day', () => {
  const prefs = { morning: true, wake: '07:00' };
  assert.equal(isMorningBriefDue(prefs, '2026-12-28', 7, 0, ''), true);
  assert.equal(isMorningBriefDue(prefs, '2026-12-28', 7, 45, ''), true);
  assert.equal(isMorningBriefDue(prefs, '2026-12-28', 7, 30, '2026-12-28'), false);
  assert.equal(isMorningBriefDue(prefs, '2026-12-28', 8, 0, ''), false);
  assert.equal(isMorningBriefDue({ morning: false, wake: '07:00' }, '2026-12-28', 7, 0, ''), false);
});

test('uv alert due when UV will reach high soon, once per day', () => {
  assert.equal(isUvAlertDue({}, 3, [5, 7], '', '2026-12-28'), true);
  assert.equal(isUvAlertDue({}, 3, [4, 5], '', '2026-12-28'), false);
  assert.equal(isUvAlertDue({}, 8, [9], '', '2026-12-28'), false);
  assert.equal(isUvAlertDue({ uv: false }, 3, [7], '', '2026-12-28'), false);
  assert.equal(isUvAlertDue({}, 3, [7], '2026-12-28', '2026-12-28'), false);
});

test('commute due at leave time, once per day', () => {
  const prefs = { leave: '18:15' };
  assert.equal(isCommuteDue(prefs, 18, 20, '', '2026-12-28'), true);
  assert.equal(isCommuteDue(prefs, 18, 20, '2026-12-28', '2026-12-28'), false);
  assert.equal(isCommuteDue(prefs, 19, 0, '', '2026-12-28'), false);
  assert.equal(isCommuteDue({}, 18, 15, '', '2026-12-28'), false);
});
