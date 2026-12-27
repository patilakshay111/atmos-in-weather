import { moonSVG, moonPhaseData, moonName } from './moon.js';
import { t } from './i18n.js';
const $ = (id) => document.getElementById(id);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Sky engine ---------- */
const cloudsEl = $('clouds');
for (let i = 0; i < 7; i++) {
  const el = document.createElement('div');
  el.className = 'cloud' + (i % 3 === 0 ? ' dark' : '');
  const w = 260 + Math.random() * 340;
  el.style.cssText =
    'width:' +
    w +
    'px;height:' +
    w * 0.32 +
    'px;top:' +
    (4 + Math.random() * 46) +
    '%;animation-duration:' +
    (70 + Math.random() * 90) +
    's;animation-delay:' +
    -Math.random() * 120 +
    's';
  cloudsEl.appendChild(el);
}
export function setScene(scene) {
  $('sky').className = 'sky sky-' + scene;
  const scrimOp = {
    'clear-day': 1,
    'clear-dusk': 0.85,
    'partly-day': 1,
    'clear-night': 0.35,
    'partly-night': 0.45,
    'cloudy-day': 0.7,
    'cloudy-night': 0.4,
    overcast: 0.65,
    fog: 0.6,
    rain: 0.75,
    snow: 1,
    thunder: 0.7,
    drizzle: 0.8
  };
  $('scrim').style.opacity = scrimOp[scene] != null ? scrimOp[scene] : 0.7;
  const orb = $('orb');
  orb.className =
    'orb ' +
    (scene === 'clear-day' || scene === 'partly-day' ? 'orb-sun' : scene === 'clear-dusk' ? 'orb-low' : 'orb-dim');
  if (scene.includes('night') && !scene.includes('cloudy')) {
    orb.className = 'orb orb-moon';
    orb.innerHTML = moonSVG();
    const md = moonPhaseData();
    if ($('moonName')) {
      $('moonName').textContent = t('Moon') + ' · ' + moonName(md.p);
      $('moonInfo').textContent = Math.round(md.illum * 100) + '% lit';
    }
  } else {
    orb.innerHTML = '';
  }
  const cloudy = [
    'partly-day',
    'partly-night',
    'cloudy-day',
    'cloudy-night',
    'overcast',
    'rain',
    'snow',
    'thunder',
    'drizzle',
    'fog'
  ].includes(scene);
  cloudsEl.querySelectorAll('.cloud').forEach((el, i) => {
    el.style.opacity = cloudy || scene === 'clear-dusk' ? Math.min(0.85, 0.35 + i * 0.08) : 0;
  });
  const fog = scene === 'fog';
  $('fog1').style.opacity = fog ? 1 : 0;
  $('fog2').style.opacity = fog ? 0.8 : 0;
  fxMode =
    scene === 'rain' || scene === 'thunder'
      ? 'rain'
      : scene === 'drizzle'
        ? 'drizzle'
        : scene === 'snow'
          ? 'snow'
          : scene === 'clear-night' || scene === 'partly-night'
            ? 'stars'
            : 'none';
  if (scene !== 'thunder') stopLightning();
  else startLightning();
  document.body.style.background =
    {
      'clear-day': '#2f7fd0',
      'clear-night': '#060b1e',
      'clear-dusk': '#2b3a67',
      'partly-day': '#3a86c8',
      'partly-night': '#0a1430',
      overcast: '#6d7f8f',
      fog: '#93a5b3',
      rain: '#2e4a66',
      snow: '#7e9cb8',
      thunder: '#1d2b3f',
      drizzle: '#4a6b88'
    }[scene] || '#2f7fd0';
}
/* canvas particles */
const cv = $('fx'),
  cx2 = cv.getContext('2d');
let fxMode = 'none',
  parts = [],
  W2,
  H2;
function sizeFx() {
  const d = Math.min(devicePixelRatio || 1, 1.75);
  W2 = innerWidth;
  H2 = innerHeight;
  cv.width = W2 * d;
  cv.height = H2 * d;
  cv.style.width = W2 + 'px';
  cv.style.height = H2 + 'px';
  cx2.setTransform(d, 0, 0, d, 0, 0);
  seedFx();
}
function seedFx() {
  parts = [];
  const n =
    fxMode === 'rain' ? 170 : fxMode === 'drizzle' ? 70 : fxMode === 'snow' ? 150 : fxMode === 'stars' ? 170 : 0;
  for (let i = 0; i < n; i++)
    parts.push({
      x: Math.random() * W2,
      y: Math.random() * H2,
      r: 0.7 + Math.random() * 2.2,
      s: 0.4 + Math.random(),
      o: Math.random() * 6.28,
      tw: Math.random() * 6.28
    });
}
let lastFxMode = '';
function drawFx(t) {
  requestAnimationFrame(drawFx);
  if (fxMode !== lastFxMode) {
    lastFxMode = fxMode;
    seedFx();
  }
  cx2.clearRect(0, 0, W2, H2);
  if (RM || fxMode === 'none' || !parts.length) return;
  if (fxMode === 'rain' || fxMode === 'drizzle') {
    cx2.strokeStyle = 'rgba(205,228,250,.55)';
    cx2.lineWidth = 1.1;
    cx2.beginPath();
    parts.forEach((p) => {
      const len = fxMode === 'rain' ? 16 + p.s * 8 : 7 + p.s * 4;
      p.y += 9 * p.s;
      p.x += 1.6;
      cx2.moveTo(p.x, p.y);
      cx2.lineTo(p.x - 2.4, p.y + len);
      if (p.y > H2) {
        p.y = -20;
        p.x = Math.random() * (W2 + 100);
      }
    });
    cx2.stroke();
  } else if (fxMode === 'snow') {
    cx2.fillStyle = 'rgba(255,255,255,.9)';
    parts.forEach((p) => {
      p.y += p.s * 1.5;
      p.x += Math.sin(t / 900 + p.o) * 0.6;
      cx2.beginPath();
      cx2.arc(p.x, p.y, p.r, 0, 6.29);
      cx2.fill();
      if (p.y > H2) {
        p.y = -10;
        p.x = Math.random() * W2;
      }
    });
  } else if (fxMode === 'stars') {
    parts.forEach((p) => {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(t / 1400 + p.tw));
      cx2.fillStyle = 'rgba(255,255,255,' + a + ')';
      cx2.beginPath();
      cx2.arc(p.x, p.y, p.r * 0.75, 0, 6.29);
      cx2.fill();
    });
  }
}
addEventListener('resize', sizeFx);
sizeFx();
requestAnimationFrame(drawFx);
/* lightning */
let boltTimer = null;
function startLightning() {
  if (boltTimer || RM) return;
  const flash = $('flash');
  const strike = () => {
    flash.style.transition = 'none';
    flash.style.opacity = 0.75;
    setTimeout(() => {
      flash.style.transition = 'opacity .5s';
      flash.style.opacity = 0;
    }, 70);
    setTimeout(() => {
      flash.style.opacity = 0.4;
      setTimeout(() => (flash.style.opacity = 0), 90);
    }, 180);
    boltTimer = setTimeout(strike, 3500 + Math.random() * 6000);
  };
  boltTimer = setTimeout(strike, 800);
}
function stopLightning() {
  if (boltTimer) {
    clearTimeout(boltTimer);
    boltTimer = null;
  }
  $('flash').style.opacity = 0;
}
