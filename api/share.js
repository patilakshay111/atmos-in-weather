// Share-link unfurler (Vercel Edge Function).
// Humans are instantly redirected to the app; crawlers (WhatsApp/X/Facebook/
// LinkedIn) read the OG meta tags, including a per-condition preview image.
export const config = { runtime: 'edge' };

const LABELS = {
  0: 'Clear sky',
  1: 'Mostly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Foggy',
  51: 'Drizzle',
  53: 'Drizzle',
  55: 'Drizzle',
  56: 'Drizzle',
  57: 'Drizzle',
  61: 'Light rain',
  63: 'Rain',
  65: 'Heavy rain',
  66: 'Freezing rain',
  67: 'Freezing rain',
  71: 'Light snow',
  73: 'Snow',
  75: 'Heavy snow',
  77: 'Snow',
  80: 'Showers',
  81: 'Showers',
  82: 'Heavy showers',
  85: 'Snow showers',
  86: 'Snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with hail',
  99: 'Thunderstorm with hail'
};

function ogImage(code, isDay) {
  if ([95, 96, 99].includes(code)) return 'storm';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'rain';
  if (code === 45 || code === 48) return 'fog';
  if (code === 3) return 'cloudy';
  return isDay ? 'clear-day' : 'clear-night';
}

const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );

export default function handler(request) {
  const url = new URL(request.url);
  const p = url.searchParams;
  const name = p.get('name') || 'this place';
  const temp = p.get('temp') || '';
  const unit = p.get('unit') || '°C';
  const code = parseInt(p.get('code') || '0', 10);
  const isDay = p.get('isDay') === '1';
  const host = request.headers.get('host') || url.host;
  const base = `https://${host}`;
  const cond = LABELS[code] || 'Weather';
  const tempStr = temp ? ` ${temp}${unit}` : '';
  const title = `${name}${tempStr} · ${cond} — Atmos`;
  const desc = `${cond}${temp ? `, ${temp}${unit}` : ''} in ${name}. Hourly, 7-day, UV, wind and air quality — live on Atmos.`;
  const appUrl = `${base}/?${new URLSearchParams({ lat: p.get('lat') || '', lon: p.get('lon') || '', name }).toString()}`;
  const img = `${base}/assets/og/${ogImage(code, isDay)}.png`;
  const html =
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title>` +
    `<meta name="description" content="${esc(desc)}">` +
    `<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}">` +
    `<meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${esc(img)}">` +
    `<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">` +
    `<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}">` +
    `<meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(img)}">` +
    `<link rel="canonical" href="${esc(appUrl)}">` +
    `<meta http-equiv="refresh" content="0;url=${esc(appUrl)}"></head>` +
    `<body><p>Redirecting to Atmos for ${esc(name)}…</p>` +
    `<script>location.replace(${JSON.stringify(appUrl)})</script></body></html>`;
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' }
  });
}
