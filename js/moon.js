/* Real moon phase: synodic cycle from a known new moon (2000-01-06 18:14 UTC) */
export function moonPhaseData(now = Date.now()) {
  const syn = 29.530588853,
    known = Date.UTC(2000, 0, 6, 18, 14);
  const age = ((((now - known) / 86400000) % syn) + syn) % syn;
  const p = age / syn;
  return { p, illum: (1 - Math.cos(2 * Math.PI * p)) / 2 };
}
export function moonName(p) {
  if (p < 0.03 || p > 0.97) return 'New moon';
  if (p < 0.22) return 'Waxing crescent';
  if (p < 0.28) return 'First quarter';
  if (p < 0.47) return 'Waxing gibbous';
  if (p < 0.53) return 'Full moon';
  if (p < 0.72) return 'Waning gibbous';
  if (p < 0.78) return 'Last quarter';
  return 'Waning crescent';
}
export function moonSVG(now) {
  const { p, illum } = moonPhaseData(now);
  const r = 48,
    cos = Math.cos(2 * Math.PI * p);
  const rx = Math.max(0.5, Math.abs(cos) * r).toFixed(1);
  const waxing = p < 0.5;
  const outerSweep = waxing ? 0 : 1;
  const bulgeRight = waxing ? p < 0.25 : p < 0.75;
  const termSweep = bulgeRight ? 0 : 1;
  const shadow = 'M50 2 A48 48 0 0 ' + outerSweep + ' 50 98 A' + rx + ' 48 0 0 ' + termSweep + ' 50 2 Z';
  return (
    '<svg viewBox="0 0 100 100" role="img" aria-label="Moon, ' +
    Math.round(illum * 100) +
    '% illuminated">' +
    '<defs><radialGradient id="mg" cx="38%" cy="34%" r="82%"><stop offset="0%" stop-color="#fdfcf6"/><stop offset="55%" stop-color="#e9edf4"/><stop offset="100%" stop-color="#aebdd2"/></radialGradient></defs>' +
    '<circle cx="50" cy="50" r="48" fill="url(#mg)"/>' +
    '<circle cx="36" cy="38" r="8" fill="rgba(110,124,148,.16)"/><circle cx="62" cy="58" r="6" fill="rgba(110,124,148,.14)"/><circle cx="52" cy="28" r="4" fill="rgba(110,124,148,.15)"/><circle cx="30" cy="62" r="5" fill="rgba(110,124,148,.12)"/>' +
    '<path d="' +
    shadow +
    '" fill="rgba(7,12,26,.84)"/></svg>'
  );
}
