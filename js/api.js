// Network layer: Open-Meteo (forecast / air quality), geocoding helpers.
// All endpoints are keyless and CORS-open; verified from browser origins.

export async function fetchJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

const FORECAST_PARAMS =
  'current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m' +
  '&hourly=temperature_2m,weather_code,is_day,precipitation_probability,relative_humidity_2m,visibility,uv_index' +
  '&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,sunshine_duration,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max' +
  '&timezone=auto&forecast_days=10';

/** Full forecast + air quality for a coordinate. Air quality is best-effort. */
export async function fetchWeatherAll(lat, lon) {
  const fc = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&${FORECAST_PARAMS}`;
  const aq = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi,european_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide&timezone=auto`;
  const [w, a] = await Promise.all([fetchJSON(fc), fetchJSON(aq).catch(() => null)]);
  return [w, a];
}

/** Lightweight current-conditions query (compare view). */
export async function fetchCurrent(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,weather_code,is_day&timezone=auto`;
  const d = await fetchJSON(url);
  return d.current;
}

/** Yesterday's high temperature (for the "warmer than yesterday" pill). */
export async function fetchYesterdayMax(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max&past_days=1&timezone=auto`;
  const d = await fetchJSON(url);
  return d.daily.temperature_2m_max[0];
}

export function reverseName(lat, lon) {
  // NOTE: api.bigdatacloud.net 307-redirects to api-bdc.io — both hosts must
  // be in the CSP connect-src (see vercel.json) or the browser blocks it.
  const coords = `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;
  return fetchJSON(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`
  )
    .then((d) => ({
      name: d.city || d.locality || d.principalSubdivision || d.countryName || coords,
      region: d.principalSubdivision || '',
      country: d.countryName || ''
    }))
    .catch(() => ({ name: coords, region: '', country: '' }));
}

export function ipFallback() {
  return fetchJSON('https://ipapi.co/json/')
    .then((d) => ({
      name: d.city || 'Current location',
      region: d.region || '',
      country: d.country_name || '',
      lat: parseFloat(d.latitude),
      lon: parseFloat(d.longitude)
    }))
    .catch(() => null);
}
