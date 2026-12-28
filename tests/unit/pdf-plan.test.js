import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boldSegments, mdToPdfContent, buildTripPdfDoc } from '../../lib/pdf-plan.js';

test('boldSegments splits markdown bold', () => {
  assert.deepEqual(boldSegments('arrive at **Berlin** today'), [
    'arrive at ',
    { text: 'Berlin', bold: true },
    ' today'
  ]);
  assert.deepEqual(boldSegments('plain'), ['plain']);
});

test('mdToPdfContent maps headings, bullets and paragraphs', () => {
  const content = mdToPdfContent(
    'Intro paragraph.\n\n## Day 1\nDo things.\n\n- pack layers\n- umbrella\n\n### Evening\nMore text.'
  );
  const kinds = content.map((c) => (c.ul ? 'ul' : c.style || 'text'));
  assert.deepEqual(kinds, ['body', 'h2', 'body', 'ul', 'h3', 'body']);
  assert.equal(content[3].ul.length, 2);
});

test('buildTripPdfDoc has title, day table rows and pack line', () => {
  const dd = buildTripPdfDoc({
    city: 'Berlin',
    country: 'Germany',
    from: '2026-12-29',
    to: '2026-12-30',
    unit: '°C',
    plan: '## Day 1\nArrive.',
    days: [
      { date: '2026-12-29', label: 'Light rain', hi: 8, lo: 5, rainProb: 80, windKmh: 20 },
      { date: '2026-12-30', label: 'Clear sky', hi: 9, lo: 4, rainProb: 10, windKmh: 12 }
    ],
    pack: ['Umbrella / rain jacket']
  });
  assert.match(dd.content[0].text, /Trip to Berlin, Germany/);
  const table = dd.content.find((c) => c.table);
  assert.equal(table.table.body.length, 3); // header + 2 days
  assert.match(table.table.body[1][2], /8°C/);
  assert.ok(dd.content.some((c) => Array.isArray(c.text) && c.text.some((s) => s.text === 'Pack: ')));
});
