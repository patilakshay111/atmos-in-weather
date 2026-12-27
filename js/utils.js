// Pure helpers: storage, unit conversion, meteorological derived values.
// Everything here is side-effect free (except `store`) and unit-tested.

export const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem(k);
      return v ? JSON.parse(v) : d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      /* storage unavailable */
    }
  }
};

export function toTemp(c, unit) {
  return unit === 'C' ? Math.round(c) : Math.round((c * 9) / 5 + 32);
}

export function fmtHour(iso) {
  const d = new Date(iso);
  let h = d.getHours();
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return h + ' ' + ap;
}

export function cardinal(d) {
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round((((d % 360) + 360) % 360) / 45) % 8];
}

// Magnus formula dew point (°C) from temperature and relative humidity %.
export function dewPoint(t, rh) {
  const a = 17.27,
    b = 237.7;
  const al = Math.log(rh / 100) + (a * t) / (b + t);
  return (b * al) / (a - al);
}

export function uvMeta(uv) {
  if (uv == null) return ['—', ''];
  if (uv <= 2) return ['Low', 'No protection needed.'];
  if (uv <= 5) return ['Moderate', 'Seek shade at midday, wear sunscreen.'];
  if (uv <= 7) return ['High', 'Sunscreen and a hat are a must today.'];
  if (uv <= 10) return ['Very high', 'Avoid midday sun; SPF 50 recommended.'];
  return ['Extreme', 'Stay out of direct sun 10am–4pm.'];
}

export function aqiMeta(a) {
  if (a == null) return ['—', '', ''];
  if (a <= 50) return ['Good', '#4ADE80', 'Air is clean — a great day to be outside.'];
  if (a <= 100) return ['Moderate', '#FACC15', 'Acceptable. Sensitive people should watch for symptoms.'];
  if (a <= 150) return ['Unhealthy for sensitive groups', '#FB923C', 'Sensitive groups: shorten outdoor exertion.'];
  if (a <= 200) return ['Unhealthy', '#F87171', 'Everyone may feel effects. Limit prolonged outdoor effort.'];
  if (a <= 300) return ['Very unhealthy', '#C084FC', 'Avoid outdoor exertion; keep windows closed.'];
  return ['Hazardous', '#E879F9', 'Health alert — stay indoors if possible.'];
}

/**
 * Civil twilight (sun 6° below horizon) bracketing sunrise/sunset.
 * Solar-noon symmetry is assumed, so twilight extends the daylight arc by
 * the ratio of hour angles. Returns { dawn, dusk } Dates, or null near
 * the poles where the geometry degenerates.
 */
export function civilTwilight(sunrise, sunset, latDeg) {
  const rad = Math.PI / 180;
  const doy = Math.floor(
    (Date.UTC(sunrise.getFullYear(), sunrise.getMonth(), sunrise.getDate()) - Date.UTC(sunrise.getFullYear(), 0, 0)) /
      86400000
  );
  const decl = -23.44 * Math.cos((2 * Math.PI * (doy + 10)) / 365) * rad;
  const phi = latDeg * rad;
  const clamp = (v) => Math.min(1, Math.max(-1, v));
  const H0 = Math.acos(clamp(-Math.tan(phi) * Math.tan(decl)));
  const H6 = Math.acos(clamp((Math.sin(-6 * rad) - Math.sin(phi) * Math.sin(decl)) / (Math.cos(phi) * Math.cos(decl))));
  if (!isFinite(H0) || !isFinite(H6) || H0 < 0.05) return null;
  const noonMs = (sunrise.getTime() + sunset.getTime()) / 2;
  const halfMs = (sunset.getTime() - sunrise.getTime()) / 2;
  const civilHalf = halfMs * (H6 / H0);
  return { dawn: new Date(noonMs - civilHalf), dusk: new Date(noonMs + civilHalf) };
}
