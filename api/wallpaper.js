// Live wallpaper feed: redirects to the current-condition card image for
// the requested coordinates. Point any auto-refresh wallpaper app (or an
// <img> tag) at /api/wallpaper?lat=..&lon=.. — it stays current as the
// weather changes. No key needed; Open-Meteo is keyless.
export const config = { runtime: 'edge' };

function ogImage(code, isDay) {
  if ([95, 96, 99].includes(code)) return 'storm';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'rain';
  if (code === 45 || code === 48) return 'fog';
  if (code === 3) return 'cloudy';
  return isDay ? 'clear-day' : 'clear-night';
}

export default async function handler(request) {
  const url = new URL(request.url);
  const lat = parseFloat(url.searchParams.get('lat') || '19.076');
  const lon = parseFloat(url.searchParams.get('lon') || '72.8777');
  let target = 'cloudy';
  try {
    const r = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=weather_code,is_day&timezone=auto`
    );
    if (r.ok) {
      const d = await r.json();
      target = ogImage(d.current.weather_code, Boolean(d.current.is_day));
    }
  } catch (e) {
    /* fall through to the default card */
  }
  const host = request.headers.get('host') || url.host;
  return new Response(null, {
    status: 302,
    headers: {
      Location: `https://${host}/assets/og/${target}.png`,
      // Wallpaper clients re-fetch on their own schedule; keep CDN cache short.
      'Cache-Control': 'public, max-age=900'
    }
  });
}
