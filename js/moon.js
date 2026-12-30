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
    '<defs>' +
    '<radialGradient id="mg" cx="38%" cy="34%" r="82%"><stop offset="0%" stop-color="#ffffff"/><stop offset="38%" stop-color="#f2f4f8"/><stop offset="72%" stop-color="#d9e1ec"/><stop offset="100%" stop-color="#9db1c8"/></radialGradient>' +
    '<filter id="msoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.1"/></filter>' +
    '<clipPath id="mclip"><circle cx="50" cy="50" r="48"/></clipPath>' +
    '</defs>' +
    '<g clip-path="url(#mclip)">' +
    '<circle cx="50" cy="50" r="48" fill="#54657f" opacity=".45"/>' +
    '<circle cx="50" cy="50" r="48" fill="url(#mg)"/>' +
    '<g filter="url(#msoft)" fill="rgba(102,118,140,.20)">' +
    '<ellipse cx="37" cy="38" rx="14" ry="9" transform="rotate(-24 37 38)"/>' +
    '<ellipse cx="61" cy="29" rx="10" ry="7" transform="rotate(18 61 29)"/>' +
    '<ellipse cx="56" cy="64" rx="12" ry="8" transform="rotate(-12 56 64)"/>' +
    '<ellipse cx="32" cy="66" rx="8" ry="6"/></g>' +
    '<circle cx="36" cy="38" r="7" fill="rgba(104,118,142,.20)"/>' +
    '<circle cx="63" cy="56" r="5.5" fill="rgba(104,118,142,.17)"/>' +
    '<circle cx="52" cy="27" r="3.6" fill="rgba(104,118,142,.18)"/>' +
    '<circle cx="29" cy="61" r="4.4" fill="rgba(104,118,142,.15)"/>' +
    '<circle cx="70" cy="40" r="3" fill="rgba(104,118,142,.16)"/>' +
    '<circle cx="44" cy="74" r="3.4" fill="rgba(104,118,142,.14)"/>' +
    '<circle cx="58" cy="46" r="2.4" fill="rgba(255,255,255,.35)"/>' +
    '<circle cx="33" cy="52" r="2" fill="rgba(255,255,255,.3)"/>' +
    '<path d="' +
    shadow +
    '" fill="rgba(6,10,24,.86)" filter="url(#msoft)"/>' +
    '</g>' +
    '<circle cx="50" cy="50" r="47.4" fill="none" stroke="rgba(215,230,250,.3)" stroke-width=".8"/></svg>'
  );
}
