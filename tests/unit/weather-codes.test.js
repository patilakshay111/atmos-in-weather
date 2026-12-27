import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CODE_LABEL, sceneFor } from '../../js/weather-codes.js';

test('WMO labels cover the main codes', () => {
  assert.equal(CODE_LABEL[0], 'Clear sky');
  assert.equal(CODE_LABEL[61], 'Light rain');
  assert.equal(CODE_LABEL[95], 'Thunderstorm');
});

test('sceneFor maps codes to sky scenes', () => {
  assert.equal(sceneFor(0, true, 10), 'clear-day');
  assert.equal(sceneFor(0, true, 19), 'clear-dusk');
  assert.equal(sceneFor(0, true, 3), 'clear-dusk');
  assert.equal(sceneFor(0, false, 23), 'clear-night');
  assert.equal(sceneFor(1, false, 23), 'partly-night');
  assert.equal(sceneFor(2, true, 12), 'partly-day');
  assert.equal(sceneFor(3, true, 12), 'overcast');
  assert.equal(sceneFor(45, true, 8), 'fog');
  assert.equal(sceneFor(53, false, 22), 'drizzle');
  assert.equal(sceneFor(63, true, 12), 'rain');
  assert.equal(sceneFor(82, false, 22), 'rain');
  assert.equal(sceneFor(73, true, 9), 'snow');
  assert.equal(sceneFor(86, false, 22), 'snow');
  assert.equal(sceneFor(95, false, 22), 'thunder');
  assert.equal(sceneFor(99, true, 12), 'thunder');
});
