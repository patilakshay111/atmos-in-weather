// Bundle budget: the initial payload (HTML + JS modules + shell assets)
// must stay lean. Leaflet is lazy-loaded by the radar, so it must NOT
// appear in index.html — that is asserted here.
import { readFileSync, readdirSync, statSync } from 'node:fs';

const BUDGET_BYTES = 400 * 1024;
const files = [
  'index.html',
  'sw.js',
  'assets/site.webmanifest',
  ...readdirSync('js')
    .filter((f) => f.endsWith('.js'))
    .map((f) => 'js/' + f)
];

let total = 0;
for (const f of files) {
  const size = statSync(f).size;
  total += size;
  console.log(`${(size / 1024).toFixed(1).padStart(8)} KB  ${f}`);
}
console.log(`${(total / 1024).toFixed(1).padStart(8)} KB  TOTAL (budget ${BUDGET_BYTES / 1024} KB)`);

const html = readFileSync('index.html', 'utf8');
if (/leaflet@/.test(html)) {
  console.error('FAIL: Leaflet must be lazy-loaded, not referenced from index.html');
  process.exit(1);
}
if (total > BUDGET_BYTES) {
  console.error(`FAIL: initial payload ${total} bytes exceeds budget ${BUDGET_BYTES}`);
  process.exit(1);
}
console.log('Budget OK');
