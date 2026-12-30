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
  const blur = w < 350 ? 5 : w < 480 ? 2.5 : 1;
  el.style.cssText =
    'width:' +
    w +
    'px;height:' +
    w * 0.4 +
    'px;top:' +
    (4 + Math.random() * 46) +
    '%;--blur:' +
    blur +
    'px;animation-duration:' +
    (70 + Math.random() * 90) +
    's;animation-delay:' +
    -Math.random() * 120 +
    's';
  cloudsEl.appendChild(el);
}
let birdsOn = false;
export function setScene(scene, daytime = false) {
  document.body.dataset.scene = scene;
  birdsOn = !!daytime && ['clear-day', 'partly-day', 'clear-dusk', 'cloudy-day', 'overcast'].includes(scene);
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
const bLet = $('birds'),
  bctx = bLet ? bLet.getContext('2d') : null;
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
  if (bLet) {
    bLet.width = W2 * d;
    bLet.height = H2 * d;
    bLet.style.width = W2 + 'px';
    bLet.style.height = H2 + 'px';
    bctx.setTransform(d, 0, 0, d, 0, 0);
  }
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
/* Daytime birds: a small flock crosses the sky on its own front canvas,
   fading in/out at the edges, with gentle wing flap and per-bird depth.
   Enabled by setScene() for fair day scenes; RM disables. */
let flock = null;
let nextFlockAt = 0;
let birdsFade = 0;
function spawnFlock() {
  const dir = Math.random() < 0.22 ? -1 : 1;
  const n = 6 + Math.floor(Math.random() * 4);
  const birds = [];
  for (let i = 0; i < n; i++) {
    birds.push({
      dx: -i * (20 + Math.random() * 12) * (i % 2 ? 1 : 0.6),
      dy: (i % 2 ? 11 : -6) + Math.random() * 8,
      s: 0.85 + Math.random() * 0.75,
      ph: Math.random() * 6.28,
      a: 0.52 + Math.random() * 0.24
    });
  }
  flock = {
    dir,
    x: dir === 1 ? -70 : W2 + 70,
    y: H2 * (0.07 + Math.random() * 0.34),
    speed: 1.0 + Math.random() * 0.7,
    birds
  };
}
function drawBirds(t) {
  if (!bctx) return;
  birdsFade += ((birdsOn ? 1 : 0) - birdsFade) * 0.02;
  if (birdsFade < 0.02) {
    flock = null;
    return;
  }
  if (!flock) {
    if (t < nextFlockAt) return;
    spawnFlock();
  }
  flock.x += flock.speed * flock.dir;
  let minBx = Infinity,
    maxBx = -Infinity;
  const pos = flock.birds.map((b) => {
    const bx = flock.x + b.dx * flock.dir;
    minBx = Math.min(minBx, bx);
    maxBx = Math.max(maxBx, bx);
    return [bx, flock.y + b.dy + Math.sin(t / 750 + b.ph) * 2.2];
  });
  const edge = Math.max(0, Math.min(1, (minBx + 40) / 180, (W2 + 40 - maxBx) / 180));
  const fade = birdsFade * edge;
  bctx.lineCap = 'round';
  flock.birds.forEach((b, i) => {
    const [bx, by] = pos[i];
    if (bx < -30 || bx > W2 + 30) return;
    const flap = Math.sin(t / 175 + b.ph);
    const wHalf = 11 * b.s;
    bctx.strokeStyle = 'rgba(18,26,40,' + (b.a * fade).toFixed(3) + ')';
    bctx.lineWidth = Math.max(1.2, 2.1 * b.s);
    bctx.beginPath();
    bctx.moveTo(bx - wHalf, by - flap * 3.4 * b.s);
    bctx.quadraticCurveTo(bx - wHalf * 0.35, by - 1.1 * b.s, bx, by);
    bctx.quadraticCurveTo(bx + wHalf * 0.35, by - 1.1 * b.s, bx + wHalf, by - flap * 3.4 * b.s);
    bctx.stroke();
  });
  const done = flock.dir === 1 ? minBx > W2 + 40 : maxBx < -40;
  if (done) {
    flock = null;
    nextFlockAt = t + 800 + Math.random() * 1700;
  }
}
let lastFxMode = '';
function drawFx(t) {
  requestAnimationFrame(drawFx);
  if (fxMode !== lastFxMode) {
    lastFxMode = fxMode;
    seedFx();
  }
  cx2.clearRect(0, 0, W2, H2);
  if (RM) return;
  if (bctx) bctx.clearRect(0, 0, W2, H2);
  drawBirds(t);
  if (fxMode === 'none' || !parts.length) return;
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
