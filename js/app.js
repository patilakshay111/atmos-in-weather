import { store, fmtHour, dewPoint, uvMeta, aqiMeta, cardinal, civilTwilight } from './utils.js';
import { icon } from './icons.js';
import { CODE_LABEL, sceneFor } from './weather-codes.js';
import { moonPhaseData, moonName } from './moon.js';
import { setScene } from './sky.js';
import { fetchJSON, fetchWeatherAll, fetchCurrent, fetchYesterdayMax, reverseName, ipFallback } from './api.js';
import { t, applyI18n, setLang, getLang } from './i18n.js';
const $ = (id) => document.getElementById(id);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

let unit = store.get('atmos-unit', 'C');
let windUnit = store.get('atmos-wind', 'metric');
let loc = store.get('atmos-loc', null);
let W = null,
  AQ = null;
const DEFAULT = { name: 'Mumbai', region: 'Maharashtra', country: 'India', lat: 19.076, lon: 72.8777 };
const fT = (c) => (unit === 'C' ? Math.round(c) : Math.round((c * 9) / 5 + 32));
const tSuf = () => (unit === 'C' ? '°C' : '°F');
function fWind(kmh) {
  if (windUnit === 'metric') return { v: Math.round(kmh), u: 'km/h' };
  return { v: Math.round(kmh * 0.621371), u: 'mph' };
}

/* ---------- helpers ---------- */
function toast(msg, retry) {
  $('toastText').textContent = msg;
  $('toastBtn').style.display = retry ? '' : 'none';
  $('toast').classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => $('toast').classList.remove('show'), 7000);
}
$('toastBtn').onclick = () => {
  $('toast').classList.remove('show');
  loadWeather(true);
};

/* ---------- fetching ---------- */
async function loadWeather(manual) {
  if (!loc) return;
  $('refreshIcon').classList.toggle('spin', true);
  const key = loc.lat.toFixed(3) + ',' + loc.lon.toFixed(3);
  try {
    const [w, a] = await fetchWeatherAll(loc.lat, loc.lon);
    W = w;
    AQ = a;
    store.set('atmos-cache-' + key, { w, a, t: Date.now() });
    store.set('atmos-loc', loc);
    render();
    $('updatedAt').textContent = 'Updated ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    if (manual) toast('Weather refreshed for ' + loc.name, true);
  } catch (e) {
    const cache = store.get('atmos-cache-' + key, null);
    if (cache) {
      W = cache.w;
      AQ = cache.a;
      render();
      $('updatedAt').textContent =
        'Offline — showing last data from ' +
        new Date(cache.t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    }
    toast('Could not reach the weather service. Check your connection.', true);
  } finally {
    $('refreshIcon').classList.remove('spin');
  }
}

/* ---------- render ---------- */
function render() {
  if (!W) return;
  const c = W.current,
    isDay = !!c.is_day,
    code = c.weather_code;
  // Morning birds window: from just before sunrise to ~3.5h after it,
  // in location-local wall-clock minutes (frame-independent).
  const minsOfDay = (dt) => dt.getHours() * 60 + dt.getMinutes();
  const sinceSunrise = minsOfDay(localFromTZ().ts) - minsOfDay(new Date(W.daily.sunrise[0]));
  const morning = sinceSunrise >= -15 && sinceSunrise <= 210;
  setScene(sceneFor(code, isDay, localFromTZ().ts.getHours()), morning);
  $('locName').textContent = loc.name;
  $('locSub').textContent = [loc.region, loc.country].filter(Boolean).join(', ') || W.timezone.replace('_', ' ');
  $('footCoord').textContent = loc.lat.toFixed(2) + '° , ' + loc.lon.toFixed(2) + '° · ' + W.timezone.replace('_', ' ');
  $('bigTemp').textContent = fT(c.temperature_2m);
  $('bigDeg').textContent = tSuf();
  $('condIcon').innerHTML = icon(code, isDay, 34);
  $('condText').textContent = CODE_LABEL[code] || '—';
  const feelsD = c.apparent_temperature - c.temperature_2m;
  $('feelsText').textContent =
    'Feels like ' +
    fT(c.apparent_temperature) +
    tSuf() +
    (Math.abs(feelsD) >= 1 ? ' (' + (feelsD > 0 ? 'warmer' : 'cooler') + ' than the actual temperature)' : '');
  const d = W.daily;
  const chip = (inner) => '<span class="chip">' + inner + '</span>';
  const icoS =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 17V5M6 11l6-6 6 6M4 21h16"/></svg>';
  const icoS2 =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 7V17M6 13l6 6 6-6M4 3h16"/></svg>';
  $('hlChips').innerHTML =
    chip(
      icoS.replace('M12 17V5M6 11l6-6 6 6', 'M12 19V6M6.5 11.5 12 6l5.5 5.5') +
        'H ' +
        fT(d.temperature_2m_max[0]) +
        tSuf()
    ) +
    chip(icoS2 + 'L ' + fT(d.temperature_2m_min[0]) + tSuf()) +
    chip(
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3s6 6.4 6 10.5a6 6 0 1 1-12 0C6 9.4 12 3 12 3Z"/></svg>Humidity ' +
        Math.round(c.relative_humidity_2m) +
        '%'
    ) +
    chip(
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3v12"/><circle cx="12" cy="12" r="9"/><path d="m16 8-3 4"/></svg>' +
        (windUnit === 'metric' ? Math.round(c.pressure_msl) + ' hPa' : (c.pressure_msl * 0.02953).toFixed(2) + ' inHg')
    );
  const yestChip = document.createElement('span');
  yestChip.className = 'chip';
  yestChip.textContent = '… yesterday';
  $('hlChips').appendChild(yestChip);
  fillYesterday(yestChip);
  /* alert */
  const severe = [65, 82, 75, 95, 96, 99].includes(code);
  $('alertBox').classList.toggle('show', severe);
  if (severe)
    $('alertText').textContent =
      code >= 95
        ? 'Thunderstorm in progress — stay indoors and avoid open areas.'
        : [65, 82].includes(code)
          ? 'Heavy rain now — watch for local flooding and slippery roads.'
          : 'Heavy snow now — allow extra travel time and dress in warm layers.';
  /* sun */
  const sr = new Date(d.sunrise[0]),
    ss = new Date(d.sunset[0]);
  const fmtT = (dt) => dt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  $('sunriseT').textContent = fmtT(sr);
  $('sunsetT').textContent = fmtT(ss);
  const mins = Math.round((ss - sr) / 60000);
  $('dayLen').textContent = Math.floor(mins / 60) + 'h ' + (mins % 60) + 'm';
  const mdNow = moonPhaseData();
  $('moonName').textContent = t('Moon') + ' · ' + moonName(mdNow.p);
  $('moonInfo').textContent = Math.round(mdNow.illum * 100) + '% lit';
  const nowL = localNow();
  const fracRaw = (nowL - sr) / (ss - sr);
  const frac = Math.min(1, Math.max(0, fracRaw));
  const ang = Math.PI * (1 - frac),
    cxp = 160 + 144 * Math.cos(ang),
    cyp = 132 - 118 * Math.sin(ang);
  const sunDown = fracRaw < 0 || fracRaw > 1;
  $('sunDot').setAttribute('transform', 'translate(' + cxp + ' ' + (sunDown ? 146 : cyp) + ')');
  $('sunDot').setAttribute('opacity', sunDown ? '0.35' : '1');
  $('arcDone').setAttribute('d', fracRaw <= 0 ? '' : 'M16 132 A144 118 0 0 1 ' + cxp.toFixed(1) + ' ' + cyp.toFixed(1));
  updateClock();
  renderHourly();
  renderDaily();
  renderDetails();
  renderAQI();
  renderInsight();
  renderActivities();
  renderPlaces();
  updateFavBtn();
  renderAstronomy();
  initRadar();
  renderCompare();
  maybeNotify();
  syncPushLoc();
  document.querySelectorAll('.reveal').forEach((el, i) => setTimeout(() => el.classList.add('in'), 40 * i));
}
function localNow() {
  /* current wall time at the location, as a Date in local-parse terms */
  try {
    return new Date(new Date().toLocaleString('en-US', { timeZone: W.timezone }));
  } catch (e) {
    return new Date();
  }
}
let clockTimer = null;
function updateClock() {
  if (clockTimer) clearInterval(clockTimer);
  const tick = () => {
    const s = localFromTZ();
    $('localClock').textContent =
      s.ts.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }) +
      ' · ' +
      s.ts.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' });
  };
  tick();
  clockTimer = setInterval(tick, 1000);
}
function localFromTZ() {
  try {
    const ts = new Date(new Date().toLocaleString('en-US', { timeZone: W.timezone }));
    return { ts };
  } catch (e) {
    return { ts: new Date() };
  }
}

/* hourly chart */
function hourIndex() {
  const now = W.current.time; // "2026-12-27T23:00"
  let idx = W.hourly.time.findIndex((t) => t >= now);
  return idx < 0 ? 0 : idx;
}
function smoothPath(pts) {
  if (pts.length < 2) return '';
  let d = 'M' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1);
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i],
      p1 = pts[i],
      p2 = pts[i + 1],
      p3 = pts[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6,
      c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6,
      c2y = p2.y - (p3.y - p1.y) / 6;
    d +=
      ' C' +
      c1x.toFixed(1) +
      ' ' +
      c1y.toFixed(1) +
      ' ' +
      c2x.toFixed(1) +
      ' ' +
      c2y.toFixed(1) +
      ' ' +
      p2.x.toFixed(1) +
      ' ' +
      p2.y.toFixed(1);
  }
  return d;
}
function renderHourly() {
  const H = W.hourly,
    start = hourIndex(),
    N = 24;
  const temps = [],
    probs = [],
    codes = [],
    days = [];
  for (let i = start; i < start + N && i < H.time.length; i++) {
    temps.push(H.temperature_2m[i]);
    probs.push(H.precipitation_probability?.[i] || 0);
    codes.push(H.weather_code[i]);
    days.push(!!H.is_day[i]);
  }
  const minT = Math.min(...temps) - 1.5,
    maxT = Math.max(...temps) + 1.5;
  const Wd = innerWidth < 640 ? 620 : 1000,
    pad = 54,
    base = 196,
    top = 34;
  const X = (i) => pad + (i * (Wd - pad * 2)) / (temps.length - 1 || 1);
  const Y = (t) => base - ((t - minT) / (maxT - minT)) * (base - top);
  const pts = temps.map((t, i) => ({ x: X(i), y: Y(t) }));
  let s =
    '<defs><linearGradient id="areaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(255,210,107,.45)"/><stop offset="1" stop-color="rgba(255,210,107,0)"/></linearGradient></defs>';
  /* precipitation bars */
  probs.forEach((p, i) => {
    const h = (p / 100) * 52;
    s +=
      '<rect x="' +
      (X(i) - 9).toFixed(1) +
      '" y="' +
      (base - h).toFixed(1) +
      '" width="18" height="' +
      h.toFixed(1) +
      '" rx="5" fill="rgba(125,211,252,' +
      (0.35 + (p / 100) * 0.6).toFixed(2) +
      ')"/>';
  });
  s +=
    '<line x1="' +
    pad +
    '" y1="' +
    base +
    '" x2="' +
    (Wd - pad) +
    '" y2="' +
    base +
    '" stroke="rgba(255,255,255,.3)" stroke-width="1"/>';
  s +=
    '<path d="' +
    smoothPath(pts) +
    ' L' +
    pts[pts.length - 1].x +
    ' ' +
    base +
    ' L' +
    pts[0].x +
    ' ' +
    base +
    ' Z" fill="url(#areaG)"/>';
  s += '<path d="' + smoothPath(pts) + '" fill="none" stroke="#FFD36B" stroke-width="3.5" stroke-linecap="round"/>';
  temps.forEach((t, i) => {
    const sel = i === 0;
    const visParts = [];
    if (i % 3 === 0 || sel) visParts.push(fT(t));
    if (i % 4 === 0) visParts.push(fmtHour(H.time[start + i]));
    const ptLabel =
      visParts.length === 0 ? ' aria-label="' + fmtHour(H.time[start + i]) + ' ' + fT(t) + tSuf() + '"' : '';
    s += '<g class="hpt" data-i="' + i + '" tabindex="0" role="button"' + ptLabel + ' style="cursor:pointer">';
    s +=
      '<circle cx="' +
      X(i) +
      '" cy="' +
      Y(t) +
      '" r="' +
      (sel ? 8 : 5) +
      '" fill="' +
      (sel ? '#FFD36B' : '#1b3a5c') +
      '" stroke="#fff" stroke-width="2.5"/>';
    if (i % 3 === 0 || sel)
      s +=
        '<text x="' +
        X(i) +
        '" y="' +
        (Y(t) - 16) +
        '" text-anchor="middle" font-size="17" font-weight="700" fill="#fff">' +
        fT(t) +
        '</text>';
    if (i % 4 === 0)
      s +=
        '<text x="' +
        X(i) +
        '" y="' +
        (base + 24) +
        '" text-anchor="middle" font-size="15" font-weight="600" fill="rgba(255,255,255,.65)">' +
        fmtHour(H.time[start + i]) +
        '</text>';
    s += '</g>';
  });
  $('hourChart').setAttribute('viewBox', '0 0 ' + Wd + ' 230');
  $('hourChart').innerHTML = s;
  /* strip */
  $('hourStrip').innerHTML = temps
    .map((t, i) => {
      const p = probs[i];
      return (
        '<button class="hcell' +
        (i === 0 ? ' sel' : '') +
        '" data-i="' +
        i +
        '">' +
        '<div class="t">' +
        (i === 0 ? 'Now' : fmtHour(H.time[start + i])) +
        '</div>' +
        icon(codes[i], days[i], 24) +
        '<div class="tp">' +
        fT(t) +
        '°</div><div class="pp' +
        (p > 0 ? '' : ' none') +
        '">' +
        (p > 0 ? p + '% precip' : '—') +
        '</div></button>'
      );
    })
    .join('');
  const show = (i) => {
    const gi = start + i,
      t = temps[i];
    document.querySelectorAll('.hcell').forEach((el, j) => el.classList.toggle('sel', j === i));
    $('inspector').innerHTML =
      '<b>' +
      (i === 0 ? 'Now · ' : fmtHour(H.time[gi])) +
      '</b> ' +
      fT(t) +
      tSuf() +
      ' · ' +
      (CODE_LABEL[codes[i]] || '') +
      ' · Precip ' +
      probs[i] +
      '% · Humidity ' +
      Math.round(H.relative_humidity_2m[gi]) +
      '%' +
      (H.uv_index && days[i] ? ' · UV ' + Math.round(H.uv_index[gi]) : '');
  };
  $('hourStrip')
    .querySelectorAll('.hcell')
    .forEach((el) => {
      el.addEventListener('click', () => show(+el.dataset.i));
      el.addEventListener('mouseenter', () => show(+el.dataset.i));
    });
  $('hourChart')
    .querySelectorAll('.hpt')
    .forEach((el) => {
      el.addEventListener('click', () => show(+el.dataset.i));
      el.addEventListener('mouseenter', () => show(+el.dataset.i));
      el.addEventListener('focus', () => show(+el.dataset.i));
    });
  show(0);
}

/* re-render hourly chart when crossing the mobile breakpoint */
let wasMobile = innerWidth < 640,
  rzT = null;
addEventListener('resize', () => {
  clearTimeout(rzT);
  rzT = setTimeout(() => {
    const m = innerWidth < 640;
    if (m !== wasMobile) {
      wasMobile = m;
      if (W) renderHourly();
    }
  }, 200);
});

/* daily */
function renderDaily() {
  const raw = W.daily,
    d = { time: raw.time.slice(0, 7) };
  [
    'weather_code',
    'temperature_2m_max',
    'temperature_2m_min',
    'sunrise',
    'sunset',
    'uv_index_max',
    'precipitation_sum',
    'precipitation_probability_max',
    'wind_speed_10m_max'
  ].forEach((k) => {
    d[k] = (raw[k] || []).slice(0, 7);
  });
  let wMin = Infinity,
    wMax = -Infinity;
  d.temperature_2m_min.forEach((v) => (wMin = Math.min(wMin, v)));
  d.temperature_2m_max.forEach((v) => (wMax = Math.max(wMax, v)));
  const span = wMax - wMin || 1;
  $('dailyList').innerHTML = d.time
    .map((iso, i) => {
      const dt = new Date(iso + 'T12:00:00');
      const name = i === 0 ? 'Today' : dt.toLocaleDateString([], { weekday: 'long' });
      const left = (((d.temperature_2m_min[i] - wMin) / span) * 100).toFixed(1);
      const width = Math.max(4, ((d.temperature_2m_max[i] - d.temperature_2m_min[i]) / span) * 100).toFixed(1);
      const pp = d.precipitation_probability_max?.[i];
      return (
        '<div>' +
        '<button class="dayrow" data-i="' +
        i +
        '" aria-expanded="false" aria-describedby="dailyHint">' +
        '<span class="dn">' +
        name +
        '<small>' +
        dt.toLocaleDateString([], { month: 'short', day: 'numeric' }) +
        '</small></span>' +
        '<span aria-hidden="true">' +
        icon(d.weather_code[i], true) +
        '</span>' +
        '<span class="dpp' +
        (pp > 0 ? '' : ' none') +
        '">' +
        (pp > 0 ? pp + '% rain' : 'Dry') +
        '</span>' +
        '<span class="rangetrack"><span class="rangebar" style="left:' +
        left +
        '%;width:' +
        width +
        '%"></span></span>' +
        '<span class="rangetemps"><span class="lo">' +
        fT(d.temperature_2m_min[i]) +
        '°</span><span>' +
        fT(d.temperature_2m_max[i]) +
        '°</span></span>' +
        '</button>' +
        '<div class="daydetail" id="dd-' +
        i +
        '"><div class="dgrid">' +
        '<span>Condition<b>' +
        (CODE_LABEL[d.weather_code[i]] || '—') +
        '</b></span>' +
        '<span>Sunrise<b>' +
        new Date(d.sunrise[i]).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) +
        '</b>→ ' +
        new Date(d.sunset[i]).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) +
        '</span>' +
        '<span>UV max<b>' +
        (d.uv_index_max?.[i] != null
          ? Math.round(d.uv_index_max[i]) + ' (' + uvMeta(d.uv_index_max[i])[0] + ')'
          : '—') +
        '</b></span>' +
        '<span>Rain total<b>' +
        (d.precipitation_sum?.[i] != null ? d.precipitation_sum[i].toFixed(1) + ' mm' : '—') +
        '</b></span>' +
        '<span>Wind max<b>' +
        (() => {
          const w = fWind(d.wind_speed_10m_max[i]);
          return w.v + ' ' + w.u;
        })() +
        '</b></span>' +
        '</div></div></div>'
      );
    })
    .join('');
  $('dailyList')
    .querySelectorAll('.dayrow')
    .forEach((btn) => {
      btn.addEventListener('click', () => {
        const panel = $('dd-' + btn.dataset.i),
          open = panel.classList.toggle('open');
        btn.setAttribute('aria-expanded', open);
      });
    });
}

/* details */
function currentHourVal(key) {
  const H = W.hourly;
  if (!H || !H[key]) return null;
  const idx = hourIndex();
  return H[key][idx];
}
function renderDetails() {
  const c = W.current;
  $('dFeels').textContent = fT(c.apparent_temperature) + tSuf();
  const dd = c.apparent_temperature - c.temperature_2m;
  $('dFeelsSub').textContent =
    Math.abs(dd) < 1
      ? 'Feels the same as the actual temperature.'
      : dd > 0
        ? 'Humidity is making it feel warmer than it is.'
        : 'Wind is making it feel cooler than it is.';
  const rh = Math.round(c.relative_humidity_2m);
  $('humVal').textContent = rh + '%';
  $('humRing').style.transition = 'stroke-dashoffset 1s cubic-bezier(.22,1,.36,1)';
  $('humRing').style.strokeDashoffset = 201 * (1 - rh / 100);
  $('humSub').innerHTML =
    'Dew point <b style="color:#fff">' +
    fT(dewPoint(c.temperature_2m, rh)) +
    tSuf() +
    '</b><br>' +
    (rh >= 70
      ? 'Air feels heavy and muggy.'
      : rh >= 50
        ? 'Comfortable moisture level.'
        : rh >= 30
          ? 'Slightly dry — hydrate.'
          : 'Very dry air. Moisturise and drink water.');
  const w = fWind(c.wind_speed_10m),
    g = fWind(c.wind_gusts_10m);
  $('windVal').textContent = w.v + ' ' + w.u;
  $('windSub').innerHTML =
    'from <b style="color:#fff">' +
    cardinal(c.wind_direction_10m) +
    '</b> · gusts ' +
    g.v +
    ' ' +
    g.u +
    '<br>' +
    (c.wind_gusts_10m > 50 ? 'Gusty — secure loose objects.' : 'Steady breeze.');
  $('needle').setAttribute('transform', 'rotate(' + c.wind_direction_10m + ' 38 38)');
  const p = Math.round(c.pressure_msl);
  $('presVal').textContent = windUnit === 'metric' ? p + ' hPa' : (c.pressure_msl * 0.02953).toFixed(2) + ' inHg';
  $('windUnitBtn').textContent = windUnit === 'metric' ? 'km/h' : 'mph';
  $('windUnitBtn').setAttribute('aria-label', $('windUnitBtn').textContent + ' — toggle wind and pressure units');
  const pf = Math.min(100, Math.max(0, ((p - 980) / (1050 - 980)) * 100));
  $('presFill').style.width = pf + '%';
  $('presDot').style.left = pf + '%';
  $('presSub').textContent =
    p >= 1022
      ? 'High pressure — settled, fair weather likely.'
      : p <= 1000
        ? 'Low pressure — unsettled weather approaching.'
        : 'Normal pressure for the season.';
  const uv = currentHourVal('uv_index');
  const [uvL, uvAdv] = uvMeta(uv);
  $('uvVal').textContent = uv == null ? '—' : Math.round(uv) + ' · ' + uvL;
  const uf = uv == null ? 0 : Math.min(100, (uv / 11) * 100);
  $('uvFill').style.width = uf + '%';
  $('uvDot').style.left = uf + '%';
  const uvMax = W.daily.uv_index_max?.[0];
  $('uvSub').textContent =
    (uvAdv || '') + (uvMax != null ? ' Peak today: ' + Math.round(uvMax) + ' (' + uvMeta(uvMax)[0] + ').' : '');
  const vis = currentHourVal('visibility');
  if (vis != null) {
    const km = vis / 1000;
    $('visVal').textContent = km >= 10 ? '10+ km' : km.toFixed(1) + ' km';
    $('visSub').textContent =
      km >= 20
        ? 'Crystal clear views.'
        : km >= 10
          ? 'Good visibility.'
          : km >= 4
            ? 'Moderate — haze or fog patches.'
            : 'Poor visibility — drive with care, lights on.';
  } else {
    $('visVal').textContent = '—';
    $('visSub').textContent = 'Visibility reading unavailable.';
  }
  $('cloudVal').textContent = Math.round(c.cloud_cover) + '%';
  $('cloudSub').textContent =
    c.cloud_cover < 15
      ? 'Mostly clear sky. Beautiful for stargazing tonight.'
      : c.cloud_cover < 50
        ? 'Scattered clouds drifting by.'
        : c.cloud_cover < 85
          ? 'Mostly cloudy.'
          : 'Fully overcast — a grey blanket overhead.';
  $('precVal').textContent =
    windUnit === 'metric' ? c.precipitation.toFixed(1) + ' mm' : (c.precipitation / 25.4).toFixed(2) + ' in';
  const nextP = W.hourly.precipitation_probability?.[hourIndex() + 1];
  $('precSub').textContent = 'In the last 15 min.' + (nextP != null ? ' Next hour rain chance: ' + nextP + '%.' : '');
}

/* AQI */
function renderAQI() {
  const card = $('aqiCard');
  if (!AQ || !AQ.current || AQ.current.us_aqi == null) {
    card.style.display = 'none';
    return;
  }
  card.style.display = '';
  const a = Math.round(AQ.current.us_aqi),
    [cat, col, adv] = aqiMeta(a);
  $('aqiVal').textContent = a;
  $('aqiVal').style.color = col;
  $('aqiCat').textContent = cat;
  const pct = Math.min(100, (a / 300) * 100);
  $('aqiFill').style.width = pct + '%';
  $('aqiDot').style.left = pct + '%';
  $('aqiAdvice').textContent = adv;
  const rows = [
    ['PM2.5', AQ.current.pm2_5, 'µg/m³', 250],
    ['PM10', AQ.current.pm10, 'µg/m³', 350],
    ['NO₂', AQ.current.nitrogen_dioxide, 'µg/m³', 200],
    ['CO', AQ.current.carbon_monoxide, 'µg/m³', 10000]
  ];
  $('aqiBars').innerHTML = rows
    .filter((r) => r[1] != null)
    .map((r) => {
      const pct2 = Math.min(100, (r[1] / r[3]) * 100);
      const col2 = r[1] / r[3] > 0.6 ? '#F87171' : r[1] / r[3] > 0.3 ? '#FBBF24' : '#4ADE80';
      return (
        '<div class="bar-row"><span class="bl">' +
        r[0] +
        '</span><span class="btrack"><span class="bfill" style="display:block;width:' +
        pct2 +
        '%;background:' +
        col2 +
        '"></span></span><span class="bv">' +
        (r[0] === 'CO' ? r[1].toFixed(0) : Math.round(r[1])) +
        ' ' +
        r[2] +
        '</span></div>'
      );
    })
    .join('');
}

/* insight + activities */
function renderInsight() {
  const c = W.current,
    t = c.temperature_2m,
    code = c.weather_code;
  const rainSoon = [...W.hourly.precipitation_probability.slice(hourIndex(), hourIndex() + 6)].some((p) => p >= 50);
  let txt,
    tag = '';
  if (code >= 95) {
    txt =
      'A thunderstorm is overhead right now. Lightning can strike up to 16 km away — stay indoors until 30 minutes after the last thunder.';
    tag = 'Storm advice';
  } else if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    txt =
      'Rain is falling now (' +
      c.precipitation.toFixed(1) +
      ' mm in the last 15 min). Carry an umbrella, expect wet roads, and give yourself extra travel time.';
    tag = 'Rain mode on';
  } else if ([51, 53, 55].includes(code)) {
    txt = 'Light drizzle — barely noticeable, but pavements will be slick. A light jacket with a hood covers it.';
    tag = 'Drizzle';
  } else if ([71, 73, 75].includes(code)) {
    txt = 'Snow is falling. Dress in insulated layers, watch for icy patches, and check transport before heading out.';
    tag = 'Snow day';
  } else if (code === 45 || code === 48) {
    txt = 'Fog is reducing visibility this morning. Use fog lights, increase following distance, and allow extra time.';
    tag = 'Fog warning';
  } else if (t >= 32) {
    txt =
      'It is hot — ' +
      fT(t) +
      tSuf() +
      ' with a feels-like of ' +
      fT(c.apparent_temperature) +
      tSuf() +
      '. Hydrate often, seek shade between 11am and 3pm, and never leave anyone in a parked car.';
    tag = 'Heat advice';
  } else if (t < 2) {
    txt =
      'Bitterly cold at ' +
      fT(t) +
      tSuf() +
      '. Wind chill makes it feel like ' +
      fT(c.apparent_temperature) +
      tSuf() +
      '. Layer up, cover exposed skin, and watch for ice.';
    tag = 'Cold snap';
  } else if (rainSoon) {
    txt =
      'Dry right now, but rain is likely within the next few hours. If you are heading out this afternoon, take an umbrella just in case.';
    tag = 'Rain incoming';
  } else if (code <= 1 && !!c.is_day) {
    txt =
      'Clear skies and ' +
      fT(t) +
      tSuf() +
      ' — a beautiful window to be outside. ' +
      (W.daily.uv_index_max?.[0] >= 6
        ? 'UV peaks at ' + Math.round(W.daily.uv_index_max[0]) + ' today, so sunscreen is worth it.'
        : 'Enjoy it while it lasts.');
  } else if (code <= 1 && !c.is_day) {
    txt = 'A crystal-clear night at ' + fT(t) + tSuf() + '. Excellent stargazing conditions — look up after 9pm.';
    tag = 'Stargazing night';
  } else {
    txt =
      (CODE_LABEL[code] || '—') +
      ' kind of day at ' +
      fT(t) +
      tSuf() +
      '. ' +
      (c.wind_speed_10m > 30 ? 'It is breezy — hold onto your hat.' : 'Comfortable conditions overall.');
  }
  if (!tag) tag = 'Live analysis';
  $('insightText').textContent = txt;
  $('insightTag').textContent = tag;
}
function verdictFor(kind) {
  const c = W.current,
    t = c.temperature_2m,
    code = c.weather_code;
  const wet = [61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code);
  const storm = code >= 95,
    snow = [71, 73, 75, 77, 85, 86].includes(code);
  const uv = currentHourVal('uv_index') || 0;
  const aqi = AQ?.current?.us_aqi || 0;
  if (kind === 'run') {
    if (storm) return ['avoid', 'Lightning risk'];
    if (wet) return ['caution', 'Wet & slippery'];
    if (t > 32 || uv >= 8) return ['caution', 'Heat — run early'];
    if (aqi > 150) return ['caution', 'Poor air — shorten'];
    if (snow) return ['caution', 'Snow underfoot'];
    return ['good', 'Great conditions'];
  }
  if (kind === 'cycle') {
    if (storm) return ['avoid', 'Lightning risk'];
    if (wet) return ['caution', 'Slippery roads'];
    if (c.wind_gusts_10m > 55) return ['caution', 'Strong gusts'];
    if (aqi > 150) return ['caution', 'Poor air'];
    return ['good', 'Smooth ride'];
  }
  if (kind === 'out') {
    if (storm || snow) return ['avoid', 'Stay indoors'];
    if (wet) return ['avoid', 'Rain now'];
    if (t > 34) return ['caution', 'Too hot midday'];
    if (uv >= 8) return ['caution', 'High UV — shade & SPF'];
    return ['good', 'Perfect outside'];
  }
  if (kind === 'stars') {
    if (code >= 95 || wet || snow) return ['avoid', 'Clouded out'];
    if (code <= 1 && !c.is_day) return ['good', 'Clear night sky'];
    if (code <= 2) return ['caution', 'Partly cloudy'];
    return ['avoid', 'Overcast'];
  }
  return ['good', ''];
}
function renderActivities() {
  const defs = [
    [
      'run',
      'Run',
      '<path d="M13 4a2 2 0 1 1 0 .01M8 21l3-4-2.5-1.5L9 12l3-1.5L13.5 8 16 9.5M11 13l-1.5 4L7 21M15 7l3 1 2 3"/>'
    ],
    [
      'cycle',
      'Cycle',
      '<circle cx="6" cy="17" r="3.5"/><circle cx="18" cy="17" r="3.5"/><path d="M6 17 10 9h5l3 8M10 9 8.5 5.5H6M15 9l-1.5-4H11"/>'
    ],
    ['out', 'Outdoors', '<path d="M12 21 4 18V9l8-6 8 6v9l-8 3Z"/><path d="M12 21v-8"/>'],
    [
      'stars',
      'Stargazing',
      '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z"/>'
    ]
  ];
  $('activities').innerHTML = defs
    .map((d) => {
      const [v, label] = verdictFor(d[0]);
      return (
        '<span class="act"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
        d[2] +
        '</svg>' +
        d[1] +
        '<span class="verdict v-' +
        v +
        '">' +
        label +
        '</span></span>'
      );
    })
    .join('');
  const c = W.current;
  $('activitiesNote').textContent =
    'Based on right now: ' +
    CODE_LABEL[c.weather_code] +
    ', ' +
    fT(c.temperature_2m) +
    tSuf() +
    ', wind ' +
    fWind(c.wind_speed_10m).v +
    ' ' +
    fWind(c.wind_speed_10m).u +
    (AQ?.current?.us_aqi != null ? ', AQI ' + Math.round(AQ.current.us_aqi) : '') +
    '.';
}

/* ---------- places: recents & favourites ---------- */
function samePlace(a, b) {
  return Math.abs(a.lat - b.lat) < 0.01 && Math.abs(a.lon - b.lon) < 0.01;
}
function renderPlaces() {
  const recents = store.get('atmos-recents', []).filter((r) => !samePlace(r, loc));
  const favs = store.get('atmos-favs', []);
  let html = '';
  if (favs.length)
    html +=
      '<span class="lbl">Saved</span>' +
      favs
        .map(
          (f, i) =>
            '<span class="placechip"><button data-fav="' +
            i +
            '" aria-label="Open ' +
            f.name +
            '" style="color:#fff;font-size:13px;font-weight:600">' +
            f.name +
            '</button><button data-unfav="' +
            i +
            '" aria-label="Remove ' +
            f.name +
            '">×</button></span>'
        )
        .join('');
  if (recents.length)
    html +=
      (favs.length ? '' : '<span class="lbl">Recent</span>') +
      recents
        .map(
          (f, i) =>
            '<span class="placechip"><button data-rec="' +
            i +
            '" aria-label="Open ' +
            f.name +
            '" style="color:#fff;font-size:13px;font-weight:600">' +
            f.name +
            '</button><button data-unrec="' +
            i +
            '" aria-label="Remove ' +
            f.name +
            '">×</button></span>'
        )
        .join('');
  $('placeLine').innerHTML = html;
  $('placeLine')
    .querySelectorAll('[data-fav]')
    .forEach((b) => (b.onclick = () => goPlace(favs[+b.dataset.fav])));
  $('placeLine')
    .querySelectorAll('[data-rec]')
    .forEach((b) => (b.onclick = () => goPlace(recents[+b.dataset.rec])));
  $('placeLine')
    .querySelectorAll('[data-unfav]')
    .forEach(
      (b) =>
        (b.onclick = () => {
          const a = store.get('atmos-favs', []);
          a.splice(+b.dataset.unfav, 1);
          store.set('atmos-favs', a);
          syncPlacesToServer();
          renderPlaces();
        })
    );
  $('placeLine')
    .querySelectorAll('[data-unrec]')
    .forEach(
      (b) =>
        (b.onclick = () => {
          const a = store.get('atmos-recents', []);
          a.splice(+b.dataset.unrec, 1);
          store.set('atmos-recents', a);
          syncPlacesToServer();
          renderPlaces();
        })
    );
}
function pushRecent(p) {
  let a = store.get('atmos-recents', []).filter((r) => !samePlace(r, p));
  a.unshift(p);
  store.set('atmos-recents', a.slice(0, 5));
  syncPlacesToServer();
}
function updateFavBtn() {
  const favs = store.get('atmos-favs', []);
  const on = favs.some((f) => samePlace(f, loc));
  $('favBtn').classList.toggle('on', on);
  $('favBtn').setAttribute('aria-pressed', on);
}
$('favBtn').onclick = () => {
  let favs = store.get('atmos-favs', []);
  if (favs.some((f) => samePlace(f, loc))) favs = favs.filter((f) => !samePlace(f, loc));
  else favs.unshift({ name: loc.name, region: loc.region, country: loc.country, lat: loc.lat, lon: loc.lon });
  store.set('atmos-favs', favs);
  syncPlacesToServer();
  updateFavBtn();
  renderPlaces();
  toast(
    favs.some((f) => samePlace(f, loc)) ? 'Saved ' + loc.name + ' to your places.' : 'Removed ' + loc.name + '.',
    false
  );
};
function goPlace(p) {
  loc = { name: p.name, region: p.region || '', country: p.country || '', lat: p.lat, lon: p.lon };
  pushRecent(loc);
  hideResults();
  const u = new URL(location.href);
  u.searchParams.set('lat', loc.lat);
  u.searchParams.set('lon', loc.lon);
  u.searchParams.set('name', loc.name);
  history.replaceState(null, '', u);
  loadWeather(false);
}

/* ---------- search ---------- */
const searchEl = $('search'),
  resultsEl = $('results');
let searchTimer = null,
  searchItems = [],
  activeIdx = -1;
function hideResults() {
  resultsEl.classList.remove('open');
  searchEl.setAttribute('aria-expanded', 'false');
  activeIdx = -1;
}
async function doSearch(q) {
  if (q.trim().length < 2) {
    hideResults();
    return;
  }
  try {
    const d = await fetchJSON(
      'https://geocoding-api.open-meteo.com/v1/search?name=' +
        encodeURIComponent(q) +
        '&count=6&language=en&format=json'
    );
    searchItems = (d.results || []).map((r) => ({
      name: r.name,
      region: r.admin1 || '',
      country: r.country || '',
      lat: r.latitude,
      lon: r.longitude
    }));
    if (!searchItems.length) {
      resultsEl.innerHTML =
        '<div class="result" aria-disabled="true"><span>No places found for “' + q + '”</span></div>';
      resultsEl.classList.add('open');
      return;
    }
    resultsEl.innerHTML = searchItems
      .map(
        (r, i) =>
          '<button class="result' +
          (i === activeIdx ? ' active' : '') +
          '" role="option" data-i="' +
          i +
          '"><svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 22s7-5.1 7-11a7 7 0 1 0-14 0c0 5.9 7 11 7 11Zm0-8.5A2.5 2.5 0 1 1 12 8.5a2.5 2.5 0 0 1 0 5Z"/></svg><span><b>' +
          r.name +
          '</b><br><span>' +
          [r.region, r.country].filter(Boolean).join(', ') +
          '</span></span>' +
          (i === 0 ? '<span class="pin">TOP MATCH</span>' : '') +
          '</button>'
      )
      .join('');
    resultsEl.classList.add('open');
    searchEl.setAttribute('aria-expanded', 'true');
    resultsEl.querySelectorAll('.result').forEach((el) => {
      el.addEventListener('click', () => goPlace(searchItems[+el.dataset.i]));
      el.addEventListener('mouseenter', () => {
        activeIdx = +el.dataset.i;
        paintActive();
      });
    });
  } catch (e) {
    toast('City search is unavailable right now.', true);
  }
}
function paintActive() {
  resultsEl.querySelectorAll('.result').forEach((el, i) => el.classList.toggle('active', i === activeIdx));
}
searchEl.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => doSearch(searchEl.value), 250);
});
searchEl.addEventListener('focus', () => {
  if (searchEl.value.trim().length >= 2) doSearch(searchEl.value);
});
searchEl.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    activeIdx = Math.min(searchItems.length - 1, activeIdx + 1);
    paintActive();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    activeIdx = Math.max(0, activeIdx - 1);
    paintActive();
  } else if (e.key === 'Enter') {
    const it = searchItems[activeIdx >= 0 ? activeIdx : 0];
    if (it) goPlace(it);
  } else if (e.key === 'Escape') hideResults();
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('.searchwrap')) hideResults();
  if (!e.target.closest('.trip-searchwrap')) hideTripResults();
});
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && document.activeElement !== searchEl && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
    e.preventDefault();
    searchEl.focus();
  }
});

/* ---------- location ---------- */
function tryGeolocation(ms) {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error('unsupported'));
    const t = setTimeout(() => rej(new Error('timeout')), ms || 8000);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        clearTimeout(t);
        res(p.coords);
      },
      (e) => {
        clearTimeout(t);
        rej(e);
      },
      { timeout: ms || 8000, maximumAge: 300000 }
    );
  });
}
async function autoLocate(manual) {
  $('loadmsg').textContent = 'Asking your browser for location…';
  try {
    const c = await tryGeolocation();
    const named = await reverseName(c.latitude, c.longitude);
    loc = { name: named.name, region: named.region, country: named.country, lat: c.latitude, lon: c.longitude };
    $('banner').classList.remove('show');
    pushRecent(loc);
    return true;
  } catch (e) {
    $('loadmsg').textContent = 'Browser location unavailable — estimating from your connection…';
    const ip = await ipFallback();
    if (ip && isFinite(ip.lat)) {
      loc = ip;
      $('banner').classList.remove('show');
      if (manual) toast('Using approximate location from your connection: ' + ip.name, false);
      return true;
    }
    loc = Object.assign({}, DEFAULT);
    $('bannerText').textContent =
      'Couldn’t find your location automatically, so Atmos is showing ' +
      DEFAULT.name +
      '. Search for your city above, or tap “My location” and allow access.';
    $('banner').classList.add('show');
    return false;
  }
}
$('myLocBtn').onclick = async () => {
  toast('Finding you…', false);
  await autoLocate(true);
  loadWeather(false);
};
$('bannerBtn').onclick = async () => {
  await autoLocate(true);
  loadWeather(false);
};

/* units + refresh + share */
function paintUnits() {
  $('btnC').classList.toggle('on', unit === 'C');
  $('btnC').setAttribute('aria-pressed', unit === 'C');
  $('btnF').classList.toggle('on', unit === 'F');
  $('btnF').setAttribute('aria-pressed', unit === 'F');
}
$('btnC').onclick = () => {
  unit = 'C';
  store.set('atmos-unit', unit);
  syncPlacesToServer();
  paintUnits();
  if (W) render();
};
$('btnF').onclick = () => {
  unit = 'F';
  store.set('atmos-unit', unit);
  syncPlacesToServer();
  paintUnits();
  if (W) render();
};
$('refreshBtn').onclick = () => loadWeather(true);
$('shareBtn').onclick = async () => {
  if (!W) return;
  const c = W.current;
  const text =
    loc.name + ': ' + fT(c.temperature_2m) + tSuf() + ', ' + (CODE_LABEL[c.weather_code] || '') + ' — via Atmos';
  const url =
    location.origin +
    '/s?' +
    new URLSearchParams({
      lat: loc.lat,
      lon: loc.lon,
      name: loc.name,
      temp: fT(c.temperature_2m),
      unit: tSuf(),
      code: c.weather_code,
      isDay: c.is_day
    }).toString();
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Atmos weather', text, url });
      return;
    } catch (e) {}
  }
  try {
    await navigator.clipboard.writeText(text + ' ' + url);
    toast('Summary copied — paste it anywhere to share.', false);
  } catch (e) {
    toast(text, false);
  }
};
setInterval(
  () => {
    if (W) loadWeather(false);
  },
  15 * 60 * 1000
);

/* ---------- yesterday comparison + wind unit toggle ---------- */
const yestCache = new Map();
async function fillYesterday(chipEl) {
  const myLoc = loc;
  const k = myLoc.lat.toFixed(3) + ',' + myLoc.lon.toFixed(3);
  try {
    if (!yestCache.has(k)) yestCache.set(k, fetchYesterdayMax(myLoc.lat, myLoc.lon));
    const yMax = await yestCache.get(k);
    if (!chipEl.isConnected || loc !== myLoc) return;
    const diff = Math.round(W.daily.temperature_2m_max[0] - yMax);
    chipEl.textContent =
      diff > 0 ? diff + '° warmer than yesterday' : diff < 0 ? -diff + '° cooler than yesterday' : 'Same as yesterday';
  } catch (e) {
    chipEl.textContent = '— yesterday';
  }
}
$('windUnitBtn').onclick = () => {
  windUnit = windUnit === 'metric' ? 'imperial' : 'metric';
  store.set('atmos-wind', windUnit);
  syncPlacesToServer();
  if (W) render();
};

/* ---------- astronomy rows ---------- */
function renderAstronomy() {
  const d = W.daily;
  const sr = new Date(d.sunrise[0]),
    ss = new Date(d.sunset[0]);
  const tw = civilTwilight(sr, ss, loc.lat);
  const fmtT = (dt) => dt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  $('civilT').textContent = tw ? fmtT(tw.dawn) + ' → ' + fmtT(tw.dusk) : '—';
  const sd = d.sunshine_duration?.[0];
  $('sunshineT').textContent = sd != null ? Math.floor(sd / 3600) + 'h ' + Math.round((sd % 3600) / 60) + 'm' : '—';
}

/* ---------- rain radar (Leaflet + RainViewer, free) ---------- */
let radarMap = null,
  radarLayer = null,
  radarMarker = null,
  radarFrames = [],
  radarIdx = 0,
  radarPlaying = true,
  radarStarted = false,
  radarKey = '';
function radarStep() {
  if (!radarMap || !radarFrames.length) return;
  const f = radarFrames[radarIdx % radarFrames.length];
  if (radarLayer) radarMap.removeLayer(radarLayer);
  radarLayer = L.tileLayer(f.url, { opacity: 0.75, attribution: 'RainViewer' }).addTo(radarMap);
  $('radarTime').textContent =
    t('Live precipitation') +
    ' · ' +
    new Date(f.time * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  radarIdx++;
}
async function loadRadarFrames() {
  try {
    const data = await fetchJSON('https://api.rainviewer.com/public/weather-maps.json');
    radarFrames = [...(data.radar.past || []), ...(data.radar.nowcast || [])].map((f) => ({
      time: f.time,
      url: `https://tilecache.rainviewer.com${f.path}/256/{z}/{x}/{y}/4/1_1.png`
    }));
  } catch (e) {
    radarFrames = [];
  }
  if (!radarFrames.length) {
    $('radarTime').textContent = t('Radar unavailable right now');
    return;
  }
  radarStep();
  if (!radarStarted) {
    radarStarted = true;
    setInterval(() => {
      if (radarPlaying) radarStep();
    }, 800);
  }
}
/* Leaflet (~145 KB) loads lazily the first time the radar card approaches
   the viewport — most visits never pay for it. */
let leafletPromise = null,
  radarObserverStarted = false;
function loadLeaflet() {
  if (typeof L !== 'undefined') return Promise.resolve();
  if (leafletPromise) return leafletPromise;
  leafletPromise = new Promise((resolve, reject) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(css);
    const sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js';
    sc.onload = resolve;
    sc.onerror = reject;
    document.head.appendChild(sc);
  });
  return leafletPromise;
}
async function mapPick(latlng) {
  $('radarTime').textContent = t('Finding place') + '…';
  const named = await reverseName(latlng.lat, latlng.lng);
  goPlace({ name: named.name, region: named.region, country: named.country, lat: latlng.lat, lon: latlng.lng });
}
async function initRadar() {
  if (!loc) return;
  if (typeof L === 'undefined') {
    if (!radarObserverStarted) {
      radarObserverStarted = true;
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((en) => en.isIntersecting)) {
            io.disconnect();
            loadLeaflet()
              .then(() => initRadar())
              .catch(() => {});
          }
        },
        { threshold: 0.12 }
      );
      io.observe($('radarCard'));
    }
    return;
  }
  const key = loc.lat.toFixed(3) + ',' + loc.lon.toFixed(3);
  if (!radarMap) {
    radarMap = L.map('radarMap', { scrollWheelZoom: false, tap: true }).setView([loc.lat, loc.lon], 7);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 10,
      attribution: '© OpenStreetMap contributors'
    }).addTo(radarMap);
    radarMarker = L.marker([loc.lat, loc.lon], {
      icon: L.divIcon({
        className: 'radar-pin-wrap',
        html: '<span class="radar-pin"></span>',
        iconSize: [20, 20],
        iconAnchor: [10, 10]
      })
    })
      .addTo(radarMap)
      .bindPopup(loc.name);
    radarMap.on('click', (e) => mapPick(e.latlng));
    await loadRadarFrames();
  } else if (!radarStarted) {
    await loadRadarFrames();
  }
  if (key !== radarKey) {
    radarMap.setView([loc.lat, loc.lon], 7);
    radarMarker.setLatLng([loc.lat, loc.lon]).setPopupContent(loc.name);
    radarKey = key;
  }
}
function paintRadarBtn() {
  const btn = $('radarPlay');
  btn.setAttribute('aria-pressed', radarPlaying);
  btn.classList.toggle('on', radarPlaying);
  btn.innerHTML = radarPlaying
    ? '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg><span class="bt">' +
      t('Pause') +
      '</span>'
    : '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5Z"/></svg><span class="bt">' +
      t('Animate') +
      '</span>';
}
$('radarPlay').onclick = () => {
  radarPlaying = !radarPlaying;
  paintRadarBtn();
  if (radarPlaying) radarStep();
};
paintRadarBtn();

/* ---------- compare places ---------- */
const cmpCache = new Map();
async function renderCompare() {
  const favs = store.get('atmos-favs', []),
    recents = store.get('atmos-recents', []);
  const places = [],
    seen = new Set();
  for (const p of [loc, ...favs, ...recents]) {
    const k = p.lat.toFixed(2) + ',' + p.lon.toFixed(2);
    if (!seen.has(k)) {
      seen.add(k);
      places.push(p);
    }
    if (places.length >= 4) break;
  }
  if (places.length < 2) {
    $('compareCard').style.display = 'none';
    return;
  }
  $('compareCard').style.display = '';
  const grid = $('compareGrid');
  const esc = (s) => String(s || '').replace(/"/g, '&quot;');
  grid.innerHTML = places
    .map(
      (p) =>
        '<button class="cmp-card" data-lat="' +
        p.lat +
        '" data-lon="' +
        p.lon +
        '" data-name="' +
        esc(p.name) +
        '" data-region="' +
        esc(p.region) +
        '" data-country="' +
        esc(p.country) +
        '"><span class="cmp-name">' +
        p.name +
        (samePlace(p, loc) ? '<span class="here">HERE</span>' : '') +
        '</span><span class="cmp-temp" data-cmp="' +
        p.lat +
        ',' +
        p.lon +
        '">…</span><span class="cmp-cond" data-cmpc="' +
        p.lat +
        ',' +
        p.lon +
        '">loading</span></button>'
    )
    .join('');
  grid.querySelectorAll('.cmp-card').forEach((el) => {
    el.onclick = () =>
      goPlace({
        name: el.dataset.name,
        region: el.dataset.region,
        country: el.dataset.country,
        lat: parseFloat(el.dataset.lat),
        lon: parseFloat(el.dataset.lon)
      });
  });
  for (const p of places) {
    const k = p.lat + ',' + p.lon;
    try {
      if (!cmpCache.has(k)) cmpCache.set(k, fetchCurrent(p.lat, p.lon));
      const c = await cmpCache.get(k);
      const tEl = grid.querySelector('[data-cmp="' + k + '"]'),
        cEl = grid.querySelector('[data-cmpc="' + k + '"]');
      if (!tEl) continue;
      tEl.innerHTML = fT(c.temperature_2m) + tSuf() + ' ' + icon(c.weather_code, !!c.is_day, 22);
      cEl.textContent = (CODE_LABEL[c.weather_code] || '') + ' · feels ' + fT(c.apparent_temperature) + tSuf();
    } catch (e) {
      const cEl = grid.querySelector('[data-cmpc="' + k + '"]');
      if (cEl) cEl.textContent = 'unavailable';
    }
  }
}

/* ---------- severe-weather notifications (in-session; Web Push needs a server) ---------- */
function alertsOn() {
  return 'Notification' in window && Notification.permission === 'granted' && store.get('atmos-alerts-off', '') !== '1';
}
function paintNotify() {
  const on = alertsOn();
  $('notifyBtn').classList.toggle('on', on);
  $('notifyBtn').setAttribute('aria-pressed', on);
  $('notifyBtn').setAttribute('aria-label', on ? 'Turn off severe-weather alerts' : 'Enable severe-weather alerts');
}
function maybeNotify() {
  if (!alertsOn() || !W) return;
  const code = W.current.weather_code;
  if (![65, 82, 75, 95, 96, 99].includes(code)) return;
  const now = new Date();
  const bucket = loc.name + '-' + now.getDate() + '-' + now.getHours();
  if (store.get('atmos-notify-last', '') === bucket) return;
  store.set('atmos-notify-last', bucket);
  try {
    new Notification('Atmos — ' + loc.name, {
      body:
        (CODE_LABEL[code] || 'Severe weather') +
        ' · ' +
        fT(W.current.temperature_2m) +
        tSuf() +
        ' · Open Atmos for details.'
    });
  } catch (e) {}
}
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i);
  return output;
}
async function subscribePush() {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return false;
    const pkRes = await fetch('/api/subscribe').catch(() => null);
    if (!pkRes || !pkRes.ok) return false;
    const { publicKey } = await pkRes.json();
    if (!publicKey) return false;
    const reg = await navigator.serviceWorker.ready;
    const sub =
      (await reg.pushManager.getSubscription()) ||
      (await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey)
      }));
    const r = await fetch('/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: sub,
        loc: { lat: loc.lat, lon: loc.lon, name: loc.name },
        prefs: readPrefsFromUI()
      })
    });
    if (r.ok) {
      store.set('atmos-push-sub', '1');
      store.set('atmos-alerts-off', '');
      return true;
    }
    return false;
  } catch (e) {
    return false;
  }
}
async function syncPushLoc() {
  if (store.get('atmos-push-sub', '') !== '1' || !('serviceWorker' in navigator) || !loc) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (!sub) return;
    await fetch('/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: sub,
        loc: { lat: loc.lat, lon: loc.lon, name: loc.name },
        prefs: readPrefsFromUI()
      })
    });
  } catch (e) {}
}
async function turnOffAlerts() {
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await fetch('/api/subscribe', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: sub.endpoint })
        }).catch(() => {});
        await sub.unsubscribe();
      }
    }
  } catch (e) {}
  store.set('atmos-push-sub', '');
  store.set('atmos-alerts-off', '1');
  paintNotify();
  toast('Alerts are off — you will not receive severe-weather notifications.', false);
}
let lastFocus = null;
function openOffModal() {
  lastFocus = document.activeElement;
  $('offModal').hidden = false;
  $('offCancel').focus();
}
function closeOffModal() {
  $('offModal').hidden = true;
  if (lastFocus) lastFocus.focus();
}
$('offCancel').onclick = closeOffModal;
$('offConfirm').onclick = () => {
  closeOffModal();
  turnOffAlerts();
};
$('offModal').addEventListener('click', (e) => {
  if (e.target === $('offModal')) closeOffModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('offModal').hidden) closeOffModal();
});
$('notifyBtn').onclick = async () => {
  if (!('Notification' in window)) {
    toast('Notifications are not supported in this browser.', false);
    return;
  }
  if (alertsOn()) {
    openOffModal();
    return;
  }
  const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (p !== 'granted') {
    paintNotify();
    toast('Notifications were declined in the browser.', false);
    return;
  }
  store.set('atmos-alerts-off', '');
  paintNotify();
  const pushed = store.get('atmos-push-sub', '') === '1' ? true : await subscribePush();
  toast(
    pushed
      ? 'Alerts on — severe weather will ping this device, even with Atmos closed.'
      : 'Alerts are on — severe-weather alerts will appear while Atmos is open.',
    false
  );
  maybeNotify();
};
$('langSel').onchange = (e) => {
  setLang(e.target.value);
  applyI18n();
  paintRadarBtn();
  syncPlacesToServer();
  if (W) render();
};
paintNotify();

/* ---------- smart-alert preferences ---------- */
let prefsHome = null,
  prefsWork = null;
function readPrefsFromUI() {
  return {
    rain: $('prefRain').checked,
    uv: $('prefUv').checked,
    morning: $('prefMorning').checked,
    wake: $('wakeTime').value || '07:00',
    leave: $('leaveTime').value || '',
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    home: prefsHome,
    work: prefsWork
  };
}
function loadPrefsIntoUI() {
  const p = store.get('atmos-alert-prefs', null);
  if (p) {
    $('prefRain').checked = p.rain !== false;
    $('prefUv').checked = p.uv !== false;
    $('prefMorning').checked = !!p.morning;
    if (p.wake) $('wakeTime').value = p.wake;
    if (p.leave) $('leaveTime').value = p.leave;
    prefsHome = p.home || null;
    prefsWork = p.work || null;
  }
  $('homeName').textContent = prefsHome?.name || '—';
  $('workName').textContent = prefsWork?.name || '—';
  const iso = (d) => d.toISOString().slice(0, 10);
  if (!$('tripFrom').value) $('tripFrom').value = iso(new Date());
  if (!$('tripTo').value) {
    const plus3 = new Date();
    plus3.setDate(plus3.getDate() + 3);
    $('tripTo').value = iso(plus3);
  }
}
async function setPlaceFromSearch(inputId, apply) {
  const q = $(inputId).value.trim();
  if (q.length < 2) return;
  try {
    const g = await fetchJSON(
      'https://geocoding-api.open-meteo.com/v1/search?name=' +
        encodeURIComponent(q) +
        '&count=1&language=en&format=json'
    );
    const r = g.results?.[0];
    if (!r) throw new Error('place-not-found');
    apply({ lat: r.latitude, lon: r.longitude, name: r.name });
  } catch (e) {
    toast('Could not find that place — try another city name.', false);
  }
}
$('setHomeBtn').onclick = () => {
  if (!loc) return;
  prefsHome = { lat: loc.lat, lon: loc.lon, name: loc.name };
  $('homeName').textContent = loc.name;
};
$('setWorkBtn').onclick = () => {
  if (!loc) return;
  prefsWork = { lat: loc.lat, lon: loc.lon, name: loc.name };
  $('workName').textContent = loc.name;
};
$('setHomeSearchBtn').onclick = () =>
  setPlaceFromSearch('homeCity', (p) => {
    prefsHome = p;
    $('homeName').textContent = p.name;
  });
$('setWorkSearchBtn').onclick = () =>
  setPlaceFromSearch('workCity', (p) => {
    prefsWork = p;
    $('workName').textContent = p.name;
  });
$('clearHomeBtn').onclick = () => {
  prefsHome = null;
  $('homeName').textContent = '—';
  $('homeCity').value = '';
};
$('clearWorkBtn').onclick = () => {
  prefsWork = null;
  $('workName').textContent = '—';
  $('workCity').value = '';
};
$('savePrefsBtn').onclick = async () => {
  const prefs = readPrefsFromUI();
  store.set('atmos-alert-prefs', prefs);
  if (currentUser) await savePrefsToServer(prefs);
  if (store.get('atmos-push-sub', '') === '1') await syncPushLoc();
  toast('Alert preferences saved.', false);
};
loadPrefsIntoUI();

/* ---------- trip packing planner ---------- */
function escHtml(s) {
  return String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
}
/* Minimal, safe Markdown rendering for Groq plans: headings, bullets,
   bold, rules and paragraphs. Input is HTML-escaped first. */
function renderTripMd(md) {
  const bold = (s) => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  let html = '',
    inList = false;
  const closeList = () => {
    if (inList) {
      html += '</ul>';
      inList = false;
    }
  };
  for (const raw of escHtml(md).split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (/^---+$/.test(line)) {
      closeList();
      html += '<hr>';
      continue;
    }
    const h = line.match(/^(#{2,3})\s+(.*)$/);
    if (h) {
      closeList();
      const lvl = h[1].length;
      html += `<h${lvl}>` + bold(h[2]) + `</h${lvl}>`;
      continue;
    }
    const li = line.match(/^[-*]\s+(.*)$/);
    if (li) {
      if (!inList) {
        html += '<ul>';
        inList = true;
      }
      html += '<li>' + bold(li[1]) + '</li>';
      continue;
    }
    closeList();
    html += '<p>' + bold(line) + '</p>';
  }
  closeList();
  return html;
}
let lastTripData = null,
  lastTripPlan = '';
async function downloadTripPdf(btn) {
  if (!lastTripData) {
    window.print();
    return;
  }
  const old = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Preparing PDF…';
  try {
    const r = await fetch('/api/trip-pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...lastTripData, plan: lastTripPlan })
    });
    if (!r.ok) throw new Error('pdf failed');
    const blob = await r.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download =
      'atmos-trip-' +
      ((lastTripData.city || 'trip')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'trip') +
      '.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  } catch (e) {
    window.print();
  } finally {
    btn.disabled = false;
    btn.textContent = old;
  }
}
async function loadTripAI(meta) {
  const box = document.getElementById('tripAI');
  if (!box) return;
  box.hidden = false;
  box.innerHTML = '<p class="gaugesub">Writing your detailed plan…</p>';
  try {
    const r = await fetch('/api/trip-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(meta)
    });
    if (!r.ok) throw new Error('ai unavailable');
    const data = await r.json();
    const html = renderTripMd(data.plan);
    lastTripPlan = data.plan;
    box.innerHTML = '<h3 class="trip-ai-h">Your detailed plan</h3>' + html;
  } catch (e) {
    box.hidden = true;
    box.innerHTML = '';
  }
}
/* Trip destination autocomplete (mirrors the main city search) */
let tripPlace = null,
  tripItems = [],
  tripActiveIdx = -1,
  tripSearchTimer = null;
function hideTripResults() {
  $('tripResults').classList.remove('open');
  $('tripCity').setAttribute('aria-expanded', 'false');
  tripActiveIdx = -1;
}
function paintTripActive() {
  $('tripResults')
    .querySelectorAll('.result')
    .forEach((el, i) => el.classList.toggle('active', i === tripActiveIdx));
}
function selectTripPlace(item) {
  const display = item.name + (item.country ? ', ' + item.country : '');
  tripPlace = { display, geo: item };
  $('tripCity').value = display;
  hideTripResults();
}
async function searchTripPlaces(q) {
  if (q.trim().length < 2) {
    hideTripResults();
    return;
  }
  try {
    const g = await fetchJSON(
      'https://geocoding-api.open-meteo.com/v1/search?name=' +
        encodeURIComponent(q) +
        '&count=6&language=en&format=json'
    );
    tripItems = (g.results || []).map((x) => ({
      name: x.name,
      region: x.admin1 || '',
      country: x.country || '',
      latitude: x.latitude,
      longitude: x.longitude
    }));
    const box = $('tripResults');
    if (!tripItems.length) {
      box.innerHTML = '<div class="result" aria-disabled="true"><span>No places found</span></div>';
      box.classList.add('open');
      return;
    }
    box.innerHTML = tripItems
      .map(
        (r, i) =>
          '<button type="button" class="result' +
          (i === tripActiveIdx ? ' active' : '') +
          '" role="option" data-i="' +
          i +
          '"><svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 22s7-5.1 7-11a7 7 0 1 0-14 0c0 5.9 7 11 7 11Zm0-8.5A2.5 2.5 0 1 1 12 8.5a2.5 2.5 0 0 1 0 5Z"/></svg><span><b>' +
          r.name +
          '</b><br><span>' +
          [r.region, r.country].filter(Boolean).join(', ') +
          '</span></span>' +
          (i === 0 ? '<span class="pin">TOP MATCH</span>' : '') +
          '</button>'
      )
      .join('');
    box.classList.add('open');
    $('tripCity').setAttribute('aria-expanded', 'true');
    box.querySelectorAll('.result[data-i]').forEach((el) => {
      el.addEventListener('click', () => selectTripPlace(tripItems[+el.dataset.i]));
      el.addEventListener('mouseenter', () => {
        tripActiveIdx = +el.dataset.i;
        paintTripActive();
      });
    });
  } catch (e) {
    hideTripResults();
  }
}
$('tripCity').addEventListener('input', () => {
  if (tripPlace && $('tripCity').value.trim() !== tripPlace.display) tripPlace = null;
  clearTimeout(tripSearchTimer);
  tripSearchTimer = setTimeout(() => searchTripPlaces($('tripCity').value), 250);
});
$('tripCity').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    tripActiveIdx = Math.min(tripItems.length - 1, tripActiveIdx + 1);
    paintTripActive();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    tripActiveIdx = Math.max(0, tripActiveIdx - 1);
    paintTripActive();
  } else if (e.key === 'Enter') {
    const it = tripItems[tripActiveIdx >= 0 ? tripActiveIdx : 0];
    if (it) {
      e.preventDefault();
      selectTripPlace(it);
    }
  } else if (e.key === 'Escape') hideTripResults();
});
$('tripGenBtn').onclick = async () => {
  const city = $('tripCity').value.trim();
  const from = $('tripFrom').value,
    to = $('tripTo').value;
  const out = $('tripOut');
  if (city.length < 2 || !from || !to) {
    out.textContent = 'Enter a destination and both dates.';
    return;
  }
  out.textContent = 'Planning…';
  try {
    let r = tripPlace && $('tripCity').value.trim() === tripPlace.display ? tripPlace.geo : null;
    if (!r) {
      const g = await fetchJSON(
        'https://geocoding-api.open-meteo.com/v1/search?name=' +
          encodeURIComponent(city) +
          '&count=1&language=en&format=json'
      );
      r = g.results?.[0];
    }
    if (!r) throw new Error('place-not-found');
    const d = await fetchJSON(
      `https://api.open-meteo.com/v1/forecast?latitude=${r.latitude}&longitude=${r.longitude}` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max` +
        `&start_date=${from}&end_date=${to}&timezone=auto`
    );
    const pack = new Set();
    const RAIN_CODES = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82];
    const tripDaysArr = [];
    let cards = '';
    d.daily.time.forEach((isoDay, i) => {
      const code = d.daily.weather_code[i];
      const hi = Math.round(d.daily.temperature_2m_max[i]);
      const lo = Math.round(d.daily.temperature_2m_min[i]);
      const pp = d.daily.precipitation_probability_max?.[i] || 0;
      const wi = Math.round(d.daily.wind_speed_10m_max[i]);
      const dow = new Date(isoDay + 'T12:00:00').toLocaleDateString([], {
        weekday: 'short',
        day: 'numeric',
        month: 'short'
      });
      cards +=
        '<div class="trip-day"><div class="td-name">' +
        dow +
        '</div>' +
        icon(code, true, 26) +
        '<div class="td-temp">' +
        fT(hi) +
        '° / ' +
        fT(lo) +
        '°</div><div class="td-cond">' +
        (CODE_LABEL[code] || '') +
        ' · rain ' +
        pp +
        '% · wind ' +
        wi +
        ' km/h</div></div>';
      tripDaysArr.push({ date: isoDay, label: CODE_LABEL[code] || '', hi, lo, rainProb: pp, windKmh: wi, code });
    });
    // Aggregate packing rules — driven by the trip's overall extremes and
    // day counts, so different trips produce genuinely different lists.
    const maxHi = Math.max(...tripDaysArr.map((d) => d.hi));
    const minLo = Math.min(...tripDaysArr.map((d) => d.lo));
    const maxWind = Math.max(...tripDaysArr.map((d) => d.windKmh));
    const rainDays = tripDaysArr.filter((d) => d.rainProb >= 40 || RAIN_CODES.includes(d.code)).length;
    const snowDays = tripDaysArr.filter((d) => [71, 73, 75, 77, 85, 86].includes(d.code)).length;
    const clearDays = tripDaysArr.filter((d) => [0, 1].includes(d.code)).length;
    if (rainDays >= 1) pack.add('Umbrella / rain jacket');
    if (rainDays >= 2) pack.add('Waterproof walking shoes');
    if (snowDays >= 1) pack.add('Snow boots, gloves & thermal socks');
    if (maxWind >= 30) pack.add('Windbreaker');
    if (minLo <= 5) pack.add('Warm insulated layers');
    if (minLo <= -2) pack.add('Thermal base layer');
    if (maxHi >= 28) pack.add('Light breathable clothes');
    if (maxHi >= 28 && clearDays >= 1) pack.add('Sunscreen + sun hat');
    if (maxHi >= 29 && rainDays === 0) pack.add('Swimwear (warm, dry spell)');
    if (minLo <= 12 && maxHi >= 26) pack.add('A light layer for cool evenings');
    if (!pack.size) pack.add('Comfortable everyday clothes');
    out.innerHTML =
      '<div class="trip-days">' +
      cards +
      '</div><div><b style="color:#fff">Pack:</b> ' +
      [...pack].join(' · ') +
      '</div><div id="tripAI" class="trip-ai" hidden></div><div class="print-toolbar"><button type="button" class="navbtn print-btn">Download / Print PDF</button></div>';
    out.querySelector('.print-btn').onclick = (e) => downloadTripPdf(e.target.closest('.print-btn'));
    lastTripData = {
      city: r.name,
      country: r.country || '',
      from,
      to,
      unit: tSuf(),
      days: tripDaysArr,
      pack: [...pack]
    };
    lastTripPlan = '';
    loadTripAI({
      city: r.name,
      country: r.country || '',
      lat: r.latitude,
      lon: r.longitude,
      from,
      to,
      unit: tSuf(),
      budget: $('tripBudget')?.value.trim() || ''
    });
  } catch (e) {
    out.textContent = 'Could not plan that trip — try another city, or dates within about two weeks.';
  }
};

/* ---------- feature help (ⓘ buttons) ---------- */
const HELP = {
  sun: {
    title: 'Sun path',
    body: 'The arc tracks the sun at this location today: sunrise, sunset, daylight length, civil dawn/dusk (when the sun is 6° below the horizon — bright enough for outdoor activity) and total sunshine hours. The dot is where the sun is right now; after sunset it rests below the horizon.'
  },
  insight: {
    title: 'Atmos insight',
    body: 'A plain-language summary generated from the live conditions: whether to carry an umbrella, heat or cold precautions, fog driving advice, or tonight\u2019s stargazing outlook. It updates on every refresh.'
  },
  hourly: {
    title: 'Next 24 hours',
    body: 'Hover, tap, or tab to any point on the curve for exact values (temperature, condition, rain chance, humidity, UV). The tiles below mirror the chart and scroll sideways. Use \u201c/\u201d to jump to search.'
  },
  radar: {
    title: 'Rain radar',
    body: 'Animated precipitation map (past frames looping to the near-future nowcast). Pause/Animate toggles playback. Click anywhere on the map to load that exact spot\u2019s weather. Scrolling the page over the map still works; use the + / \u2212 buttons to zoom.'
  },
  daily: {
    title: '7-day outlook',
    body: 'Each row shows the day, condition, rain chance and the temperature range bar (positioned against the week\u2019s coldest/warmest values). Tap a day to expand sunrise/sunset, peak UV, rain total and max wind.'
  },
  aqi: {
    title: 'Air quality (US AQI)',
    body: 'US Air Quality Index for this location, with PM2.5, PM10, NO\u2082 and CO levels. Category colors run green \u2192 yellow \u2192 orange \u2192 red \u2192 purple; the advice line tells sensitive groups and outdoor exercisers what to do.'
  },
  outdoors: {
    title: 'Today, outdoors',
    body: 'Live verdicts for running, cycling, general outdoor time and stargazing, computed from right now\u2019s temperature, rain, lightning, wind, UV and air quality \u2014 including why (e.g. \u201cLightning risk\u201d, \u201cPoor air \u2014 shorten\u201d).'
  },
  compare: {
    title: 'Compare places',
    body: 'Side-by-side current conditions for up to four places: the place you are viewing plus your saved (\u2605) and recent searches. Tap any card to switch to it. Star a place in the hero to pin it here permanently.'
  },
  alerts: {
    title: 'Smart alerts',
    body: 'Enable notifications with the bell icon in the top bar, then set your preferences: rain start/stop alerts, a morning brief at your wake time, UV-rise warnings, and a commute brief (set Home + Work and a leave time). Background push works when the server is configured; otherwise alerts fire in-session. Tap the bell again anytime to turn them off (with confirmation).'
  },
  trip: {
    title: 'Trip weather & packing',
    body: 'Type a destination and Trip start/end dates (forecasts run about two weeks ahead), then \u201cPack for this trip\u201d. You get day-by-day weather, a packing list generated from the conditions (rain gear, warmth layers, sun protection, snow boots, windbreaker), and \u2014 when the AI planner is configured \u2014 a detailed day-by-day plan written in full sentences. Use Download / Print PDF to save a clean printable copy of just this report.'
  }
};
let helpReturnFocus = null;
function openHelp(key) {
  const h = HELP[key];
  if (!h) return;
  helpReturnFocus = document.activeElement;
  $('helpTitle').textContent = h.title;
  $('helpBody').textContent = h.body;
  $('helpModal').hidden = false;
  $('helpClose').focus();
}
function closeHelp() {
  $('helpModal').hidden = true;
  if (helpReturnFocus) helpReturnFocus.focus();
}
document.querySelectorAll('[data-help]').forEach((btn) => {
  btn.addEventListener('click', () => openHelp(btn.dataset.help));
});
$('helpClose').onclick = closeHelp;
$('helpModal').addEventListener('click', (e) => {
  if (e.target === $('helpModal')) closeHelp();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('helpModal').hidden) closeHelp();
});

/* ---------- 3D pointer tilt (hero cards, fine pointers only) ---------- */
if (!RM && matchMedia('(pointer:fine)').matches) {
  document.querySelectorAll('.tilt').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(1000px) rotateY(${(px * 7).toFixed(2)}deg) rotateX(${(-py * 7).toFixed(2)}deg)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transform = '';
    });
  });
}

/* ---------- Google sign-in ---------- */
let currentUser = null;
function paintAuth(user, total) {
  currentUser = user || null;
  $('googleBtn').hidden = !!user;
  $('userChip').hidden = !user;
  if (user) {
    $('userAvatar').src = user.picture || '';
    $('userName').textContent = (user.name || '').split(' ')[0];
    $('userEmail').textContent = user.email || '';
  }
  if (total != null) $('userCount').textContent = Number(total).toLocaleString();
  if (user) loadServerPrefs();
}
async function fetchAuth(path) {
  const r = await fetch(path).catch(() => null);
  if (!r || !r.ok) return null;
  return r.json().catch(() => null);
}
function applyPrefsToUI(p) {
  if (!p) return;
  $('prefRain').checked = p.rain !== false;
  $('prefUv').checked = p.uv !== false;
  $('prefMorning').checked = !!p.morning;
  if (p.wake) $('wakeTime').value = p.wake;
  if (p.leave) $('leaveTime').value = p.leave;
  prefsHome = p.home || null;
  prefsWork = p.work || null;
  $('homeName').textContent = prefsHome?.name || '—';
  $('workName').textContent = prefsWork?.name || '—';
  store.set('atmos-alert-prefs', p);
}
async function savePrefsToServer(prefs) {
  if (!currentUser) return;
  try {
    await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefs })
    });
  } catch (e) {}
}
function mergePlaces(serverList, localList) {
  const out = [];
  const seen = new Set();
  for (const p of [...(serverList || []), ...(localList || [])]) {
    const k = p.lat.toFixed(2) + ',' + p.lon.toFixed(2);
    if (!seen.has(k)) {
      seen.add(k);
      out.push(p);
    }
  }
  return out;
}
async function syncPlacesToServer() {
  if (!currentUser) return;
  try {
    await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        places: { recents: store.get('atmos-recents', []), favs: store.get('atmos-favs', []) },
        units: { unit, windUnit, lang: getLang() }
      })
    });
  } catch (e) {}
}
async function loadServerPrefs() {
  if (!currentUser) return;
  const data = await fetchAuth('/api/auth?action=prefs');
  if (!data) return;
  if (data.prefs) {
    applyPrefsToUI(data.prefs);
  } else {
    const local = store.get('atmos-alert-prefs', null);
    if (local) savePrefsToServer(local);
  }
  if (data.places) {
    const recents = mergePlaces(data.places.recents, store.get('atmos-recents', [])).slice(0, 5);
    const favs = mergePlaces(data.places.favs, store.get('atmos-favs', []));
    store.set('atmos-recents', recents);
    store.set('atmos-favs', favs);
    renderPlaces();
    updateFavBtn();
  } else {
    syncPlacesToServer();
  }
  if (data.units) {
    if (data.units.unit) {
      unit = data.units.unit;
      store.set('atmos-unit', unit);
    }
    if (data.units.windUnit) {
      windUnit = data.units.windUnit;
      store.set('atmos-wind', windUnit);
    }
    if (data.units.lang && data.units.lang !== getLang()) {
      setLang(data.units.lang);
      applyI18n();
      paintRadarBtn();
    }
    paintUnits();
    if (W) render();
  }
}
async function initAuth() {
  const stats = await fetchAuth('/api/auth?action=stats');
  if (stats?.total != null) $('userCount').textContent = Number(stats.total).toLocaleString();
  const me = await fetchAuth('/api/auth');
  if (me?.user) paintAuth(me.user, stats?.total);
}
// Full-page OAuth code flow — reliably clickable everywhere (no popup or
// overlay iframe, and no GIS library dependency): navigate straight to
// Google's authorization endpoint; Google redirects back to /api/auth.
$('googleBtn').onclick = async () => {
  const cfg = await fetchAuth('/api/auth?action=config');
  if (!cfg?.clientId) {
    toast('Google sign-in is not available yet.', false);
    return;
  }
  const state = Array.from(crypto.getRandomValues(new Uint8Array(16)))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  sessionStorage.setItem('atmos-oauth-state', state);
  const params = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: location.origin + '/api/auth',
    response_type: 'code',
    scope: 'openid email profile',
    state,
    access_type: 'offline',
    prompt: 'select_account'
  });
  location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + params;
};
$('userChip').onclick = (e) => {
  e.stopPropagation();
  const m = $('userMenu');
  m.hidden = !m.hidden;
  $('userChip').setAttribute('aria-expanded', String(!m.hidden));
};
document.addEventListener('click', (e) => {
  if (!$('authWrap').contains(e.target)) $('userMenu').hidden = true;
});
$('signOutBtn').onclick = async () => {
  try {
    await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ logout: true })
    });
  } catch (e) {}
  $('userMenu').hidden = true;
  paintAuth(null, undefined);
  toast('Signed out.', false);
};
initAuth();

/* ---------- boot ---------- */
(async function boot() {
  /* first-run auto units from locale: US/Liberia/Myanmar use °F & mph */
  if (!store.get('atmos-unit', null)) {
    const rg = (navigator.language || '').split('-')[1] || '';
    unit = ['US', 'LR', 'MM'].includes(rg) ? 'F' : 'C';
    windUnit = rg === 'US' ? 'imperial' : 'metric';
    store.set('atmos-unit', unit);
    store.set('atmos-wind', windUnit);
  }
  paintUnits();
  applyI18n();
  const bootParams = new URLSearchParams(location.search);
  if (bootParams.get('signedin') === '1') {
    sessionStorage.removeItem('atmos-oauth-state');
    setTimeout(() => toast('Welcome to Atmos — signed in with Google.', false), 600);
    history.replaceState(null, '', location.pathname);
  }
  if (bootParams.get('autherror') === '1') {
    setTimeout(() => toast('Google sign-in did not complete. Please try again.', false), 600);
    history.replaceState(null, '', location.pathname);
  }
  const q = new URLSearchParams(location.search);
  if (q.get('lat') && q.get('lon')) {
    loc = {
      name: q.get('name') || 'Shared place',
      region: '',
      country: '',
      lat: parseFloat(q.get('lat')),
      lon: parseFloat(q.get('lon'))
    };
    if (!isFinite(loc.lat)) loc = null;
  }
  if (!loc) {
    /* saved place from last visit, but still try to freshen with real location only on first run */
    const saved = store.get('atmos-loc', null);
    if (saved && saved.lat) {
      loc = saved;
    }
  }
  if (!loc) {
    await autoLocate(false);
  } else if (!q.get('lat')) {
    /* returning visitor: silently freshen location in background */
    tryGeolocation(5000)
      .then(async (c) => {
        const named = await reverseName(c.latitude, c.longitude);
        const fresh = {
          name: named.name,
          region: named.region,
          country: named.country,
          lat: c.latitude,
          lon: c.longitude
        };
        if (!samePlace(fresh, loc)) {
          loc = fresh;
          pushRecent(loc);
          loadWeather(false);
        }
      })
      .catch(() => {});
  }
  await loadWeather(false);
  $('app').style.visibility = 'visible';
  requestAnimationFrame(() => $('loader').classList.add('done'));
  setTimeout(() => $('loader').remove(), 900);
  if ('serviceWorker' in navigator) {
    // PWA self-update: iOS home-screen apps resume from a frozen snapshot
    // (no navigation), so explicitly re-check for a new service worker
    // whenever the app returns to the foreground, and reload once a new
    // worker takes control so the fresh shell actually runs.
    const hadController = !!navigator.serviceWorker.controller;
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || refreshing) return;
      refreshing = true;
      location.reload();
    });
    navigator.serviceWorker
      .register('sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        const check = () => reg.update().catch(() => {});
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') check();
        });
        window.addEventListener('pageshow', check);
        setInterval(check, 30 * 60 * 1000);
      })
      .catch(() => {
        /* offline support is progressive enhancement */
      });
  }
})();
