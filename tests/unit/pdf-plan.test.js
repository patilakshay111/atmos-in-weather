import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boldSegments, mdToPdfBlocks } from '../../lib/pdf-plan.js';
import { renderTripPdf, pdfSafe } from '../../lib/pdf-render.js';

test('pdfSafe maps exotic spaces/hyphens without merging words', () => {
  assert.equal(pdfSafe('15\u202Fminutes'), '15 minutes');
  assert.equal(pdfSafe('winter\u2011packed'), 'winter-packed');
  assert.equal(pdfSafe('5\u20136°C'), '5-6°C');
  assert.equal(pdfSafe('Day 1 \u2013 29\u202FDecember'), 'Day 1 - 29 December');
});

test('boldSegments splits markdown bold', () => {
  assert.deepEqual(boldSegments('arrive at **Berlin** today'), [
    'arrive at ',
    { text: 'Berlin', bold: true },
    ' today'
  ]);
  assert.deepEqual(boldSegments('plain'), ['plain']);
});

test('mdToPdfBlocks maps headings, bullets and paragraphs', () => {
  const blocks = mdToPdfBlocks(
    'Intro paragraph.\n\n## Day 1\nDo things.\n\n- pack layers\n- umbrella\n\n### Evening\nMore text.'
  );
  assert.deepEqual(
    blocks.map((b) => b.type),
    ['p', 'h2', 'p', 'ul', 'h3', 'p']
  );
  assert.equal(blocks[3].items.length, 2);
});

test('renderTripPdf produces a valid PDF with title and table content', async () => {
  const buf = await renderTripPdf({
    city: 'Berlin',
    country: 'Germany',
    from: '2026-12-29',
    to: '2026-12-30',
    unit: '°C',
    plan: '## Day 1\nArrive and settle in.',
    days: [
      { date: '2026-12-29', label: 'Light rain', hi: 8, lo: 5, rainProb: 80, windKmh: 20 },
      { date: '2026-12-30', label: 'Clear sky', hi: 9, lo: 4, rainProb: 10, windKmh: 12 }
    ],
    pack: ['Umbrella / rain jacket']
  });
  assert.equal(Buffer.from(buf.slice(0, 5)).toString(), '%PDF-');
  assert.ok(buf.length > 1000, `pdf bytes ${buf.length}`);
});
