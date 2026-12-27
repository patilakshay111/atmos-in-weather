/* ---------- WMO icons (inline SVG, Lucide-style stroke) ---------- */
export function icon(code, isDay, size) {
  const s = size || 24,
    c = 'currentColor';
  const sun =
    '<circle cx="12" cy="12" r="4.2" fill="' +
    c +
    '" stroke="none"/><path d="M12 2v2.2M12 19.8V22M2 12h2.2M19.8 12H22M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M19.4 4.6l-1.6 1.6M6.2 17.8l-1.6 1.6"/>';
  const moon = '<path d="M20 13.2A8.5 8.5 0 1 1 10.8 4a7 7 0 0 0 9.2 9.2Z"/>';
  const base =
    '<path d="M17.5 19a4.5 4.5 0 0 0 .4-8.98A7 7 0 0 0 4.6 13 4 4 0 0 0 6 20.9Z" fill="rgba(255,255,255,.18)"/>';
  const small = sun
    .replace('cx="12" cy="12" r="4.2"', 'cx="8" cy="6.5" r="2.4"')
    .replace(
      /<path d="M12[^/]*\/>/,
      '<path d="M8 1.6v1.5M8 9.9v1.5M3.1 6.5H4.6M11.4 6.5h1.5M4.5 3l1.1 1.1M10.4 8.9l1.1 1.1"/>'
    );
  const smallMoon = '<path d="M15.5 1.8a4.6 4.6 0 1 0 5.2 6.4A5.6 5.6 0 0 1 15.5 1.8Z"/>';
  const drops = '<path d="M8 16v3M12.5 16.5v3M17 16v3"/>';
  let inner = '';
  if (code === 0) inner = isDay ? sun : moon;
  else if (code === 1)
    inner =
      (isDay ? small : smallMoon) +
      '<path d="M7 20.5h13.5a3.5 3.5 0 0 0 .3-6.97A5.5 5.5 0 0 0 10.7 16 3.2 3.2 0 0 0 11.2 22Z" fill="rgba(255,255,255,.18)"/>';
  else if (code === 2) inner = (isDay ? small : smallMoon) + base;
  else if (code === 3)
    inner =
      '<path d="M6 15a4 4 0 1 1 .6-7.96A6 6 0 0 1 18.3 9 3.5 3.5 0 0 1 17.5 16H6Z" fill="rgba(255,255,255,.18)"/>';
  else if (code === 45 || code === 48) inner = '<path d="M6 9h12M4 13h16M6 17h12"/>';
  else if ([51, 53, 55, 56, 57].includes(code)) inner = base + '<path d="M9 16.5v2M13 17v2M17 16.5v2"/>';
  else if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) inner = base + drops;
  else if ([71, 73, 75, 77, 85, 86].includes(code))
    inner = base.replace('M17.5 19', 'M17.5 17.5') + '<path d="M9 19.5h.01M13 20h.01M17 19.5h.01"/>';
  else if ([95, 96, 99].includes(code)) inner = base + '<path d="M12.5 16.5 10 20.5h3l-2 3.5" stroke="#FFD36B"/>';
  else inner = base;
  return (
    '<svg width="' +
    s +
    '" height="' +
    s +
    '" viewBox="0 0 24 24" fill="none" stroke="' +
    c +
    '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    inner +
    '</svg>'
  );
}
