// Server-side PDF generation for trip reports (pdfmake, pure JS).
// POST { city, country, from, to, unit, plan, days[], pack[] }
//   -> application/pdf attachment. No external services or keys needed.
import { createRequire } from 'node:module';
import { buildTripPdfDoc } from '../lib/pdf-plan.js';

const require = createRequire(import.meta.url);
const pdfmake = require('pdfmake');
const Roboto = require('pdfmake/fonts/Roboto');
pdfmake.addFonts(Roboto);
pdfmake.setUrlAccessPolicy(() => false);
// Fonts are read from pdfmake's own package dir — allow only that prefix.
pdfmake.setLocalAccessPolicy((p) => String(p).replace(/\\/g, '/').includes('pdfmake/fonts'));

const str = (v, max) => String(v ?? '').slice(0, max);
const num = (v, fallback = 0) => (Number.isFinite(Number(v)) ? Number(v) : fallback);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  let body = req.body || {};
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body || '{}');
    } catch (e) {
      body = {};
    }
  }
  const city = str(body.city, 80).trim();
  const from = str(body.from, 10);
  const to = str(body.to, 10);
  if (city.length < 2 || !/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
    return res.status(400).json({ error: 'city and valid from/to dates required' });
  }
  const days = (Array.isArray(body.days) ? body.days : []).slice(0, 14).map((d) => ({
    date: str(d?.date, 10),
    label: str(d?.label, 40),
    hi: num(d?.hi),
    lo: num(d?.lo),
    rainProb: Math.min(100, Math.max(0, num(d?.rainProb))),
    windKmh: Math.max(0, num(d?.windKmh))
  }));
  const pack = (Array.isArray(body.pack) ? body.pack : [])
    .slice(0, 20)
    .map((p) => str(p, 80))
    .filter(Boolean);
  const plan = str(body.plan, 12000);
  const unit = body.unit === '°F' || body.unit === 'F' ? '°F' : '°C';

  try {
    const dd = buildTripPdfDoc({ city, country: str(body.country, 80), from, to, unit, plan, days, pack });
    const buf = await pdfmake.createPdf(dd).getBuffer();
    const slug =
      city
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'trip';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="atmos-trip-${slug}.pdf"`);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).send(buf);
  } catch (e) {
    return res.status(502).json({ error: 'pdf generation failed' });
  }
}
