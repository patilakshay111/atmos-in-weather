// Pure Markdown -> pdfmake content conversion + trip PDF doc builder.
// No I/O here (unit-tested); api/trip-pdf.js does the rendering.

export function boldSegments(text) {
  const out = [];
  const re = /\*\*(.+?)\*\*/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push({ text: m[1], bold: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out.length ? out : [text];
}

export function mdToPdfContent(md) {
  const content = [];
  let list = null;
  const flushList = () => {
    if (list) {
      content.push({ ul: list });
      list = null;
    }
  };
  for (const raw of String(md || '').split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (/^---+$/.test(line)) {
      flushList();
      content.push({
        canvas: [{ type: 'line', x1: 0, y1: 2, x2: 515, y2: 2, lineWidth: 0.7, lineColor: '#cccccc' }],
        margin: [0, 8, 0, 8]
      });
      continue;
    }
    const h = line.match(/^(#{2,3})\s+(.*)$/);
    if (h) {
      flushList();
      content.push({ text: boldSegments(h[2]), style: h[1].length === 2 ? 'h2' : 'h3' });
      continue;
    }
    const li = line.match(/^[-*]\s+(.*)$/);
    if (li) {
      if (!list) list = [];
      list.push(boldSegments(li[1]));
      continue;
    }
    flushList();
    content.push({ text: boldSegments(line), style: 'body', margin: [0, 0, 0, 8] });
  }
  flushList();
  return content;
}

export function buildTripPdfDoc({ city, country, from, to, unit, plan, days, pack }) {
  const where = country ? `${city}, ${country}` : city;
  const dayRows = [
    [
      { text: 'Date', bold: true },
      { text: 'Conditions', bold: true },
      { text: 'High', bold: true },
      { text: 'Low', bold: true },
      { text: 'Rain', bold: true },
      { text: 'Wind', bold: true }
    ]
  ];
  for (const d of days || []) {
    dayRows.push([
      String(d.date || ''),
      String(d.label || ''),
      `${Math.round(d.hi)}${unit}`,
      `${Math.round(d.lo)}${unit}`,
      `${d.rainProb ?? 0}%`,
      `${Math.round(d.windKmh)} km/h`
    ]);
  }
  const content = [
    { text: `Trip to ${where}`, style: 'title' },
    { text: `${from} → ${to} · Weather & packing report by Atmos`, style: 'subtitle' },
    {
      table: { headerRows: 1, widths: ['*', '*', 'auto', 'auto', 'auto', 'auto'], body: dayRows },
      layout: {
        fillColor: (row) => (row === 0 ? '#dceafb' : null),
        hLineWidth: () => 0.5,
        hLineColor: () => '#b9c9dc',
        vLineWidth: () => 0.3,
        vLineColor: () => '#d5e0ec'
      },
      margin: [0, 0, 0, 10]
    }
  ];
  if (pack?.length) {
    content.push({ text: [{ text: 'Pack: ', bold: true }, pack.join(' · ')], style: 'pack' });
  }
  content.push(
    ...(plan
      ? mdToPdfContent(plan)
      : [{ text: 'Detailed plan unavailable — weather table and packing list above.', style: 'body' }])
  );

  return {
    content,
    pageMargins: [40, 40, 40, 48],
    header: {
      text: 'ATMOS — WEATHER, BEAUTIFULLY ALIVE',
      fontSize: 8,
      color: '#8a97a8',
      margin: [40, 18, 40, 0]
    },
    footer: (currentPage, pageCount) => ({
      text: `${where} · page ${currentPage} of ${pageCount}`,
      alignment: 'center',
      fontSize: 8,
      color: '#8a97a8',
      margin: [0, 10, 0, 0]
    }),
    styles: {
      title: { fontSize: 24, bold: true, color: '#12365a', margin: [0, 0, 0, 4] },
      subtitle: { fontSize: 11, color: '#5b6b7f', margin: [0, 0, 0, 16] },
      h2: { fontSize: 16, bold: true, color: '#12365a', margin: [0, 14, 0, 6] },
      h3: { fontSize: 13, bold: true, color: '#12365a', margin: [0, 10, 0, 4] },
      body: { fontSize: 11, leadingFactor: 1.35 },
      pack: { fontSize: 11.5, margin: [0, 0, 0, 10] }
    },
    defaultStyle: { font: 'Roboto', fontSize: 11, lineHeight: 1.35 }
  };
}
