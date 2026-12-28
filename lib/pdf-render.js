// Trip-report PDF renderer on pdf-lib (pure JS, standard fonts only —
// nothing to trace from disk, so it bundles cleanly in Vercel Functions).
// Design: full-bleed navy gradient cover band, amber accent system,
// stat chips, zebra forecast table with condition dots, tinted pack box.
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { mdToPdfBlocks } from './pdf-plan.js';

const W = 595;
const H = 842;
const M = 48;
const CW = W - M * 2;
const INK = rgb(0.06, 0.14, 0.24);
const BODY = rgb(0.2, 0.27, 0.36);
const MUTED = rgb(0.4, 0.46, 0.55);
const BAND_A = rgb(0.05, 0.13, 0.25);
const BAND_B = rgb(0.11, 0.31, 0.47);
const AMBER = rgb(0.96, 0.65, 0.14);
const RULE = rgb(0.78, 0.84, 0.91);
const PANEL = rgb(0.93, 0.96, 0.99);
const PACK_BG = rgb(1, 0.95, 0.86);

// pdf-lib standard fonts are WinAnsi-only: map common Unicode punctuation
// to ASCII equivalents and drop anything else unencodable.
export function pdfSafe(s) {
  return (
    String(s)
      .replace(/[\u00A0\u2000-\u200B\u202F\u205F\u3000\uFEFF]/g, ' ')
      .replace(/[\u2010\u2011]/g, '-')
      .replace(/→/g, '->')
      .replace(/[–—]/g, '-')
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/•/g, '-')
      .replace(/…/g, '...')
      // eslint-disable-next-line no-control-regex -- intentional: keep WinAnsi range only
      .replace(/[^\x00-\xFF]/g, '')
  );
}

function condDotColor(label) {
  const l = String(label || '').toLowerCase();
  if (l.includes('thunder')) return rgb(0.49, 0.23, 0.93);
  if (l.includes('snow')) return rgb(0.5, 0.7, 0.85);
  if (l.includes('rain') || l.includes('shower') || l.includes('drizzle')) return rgb(0.18, 0.51, 0.83);
  if (l.includes('clear') || l.includes('sunny')) return rgb(0.96, 0.65, 0.14);
  if (l.includes('fog')) return rgb(0.72, 0.78, 0.85);
  return rgb(0.58, 0.64, 0.72); // cloudy / overcast
}

export async function renderTripPdf({ city, country, from, to, unit, plan, days, pack }) {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontFor = (isBold) => (isBold ? bold : regular);
  const where = country && country !== city ? `${city}, ${country}` : city;

  let page = doc.addPage([W, H]);
  let y = H - M;
  const newPage = () => {
    page = doc.addPage([W, H]);
    y = H - M;
  };
  const ensure = (h) => {
    if (y - h < M + 24) newPage();
  };

  function wrapLines(segments, size, maxWidth) {
    const tokens = [];
    for (const seg of segments) {
      const text = pdfSafe(typeof seg === 'string' ? seg : seg.text);
      const isBold = typeof seg === 'object' && seg.bold;
      for (const word of text.split(/\s+/).filter(Boolean)) {
        tokens.push({ word, bold: isBold, w: fontFor(isBold).widthOfTextAtSize(word + ' ', size) });
      }
    }
    const lines = [];
    let cur = [];
    let curW = 0;
    for (const tok of tokens) {
      if (cur.length && curW + tok.w > maxWidth) {
        lines.push(cur);
        cur = [];
        curW = 0;
      }
      cur.push(tok);
      curW += tok.w;
    }
    if (cur.length) lines.push(cur);
    return lines;
  }

  function drawTokenLine(line, size, color, x0 = M) {
    let x = x0;
    let run = '';
    let runBold = null;
    const flush = () => {
      if (!run) return;
      const f = fontFor(runBold);
      page.drawText(run, { x, y, size, font: f, color });
      x += f.widthOfTextAtSize(run, size);
      run = '';
    };
    for (const tok of line) {
      if (runBold === null || tok.bold === runBold) {
        run += tok.word + ' ';
        runBold = tok.bold;
      } else {
        flush();
        run = tok.word + ' ';
        runBold = tok.bold;
      }
    }
    flush();
  }

  function drawTextBlock(segments, size, leading, gapAfter, color, x0 = M, maxWidth = CW) {
    const lines = wrapLines(segments, size, maxWidth);
    for (const line of lines) {
      ensure(leading);
      drawTokenLine(line, size, color, x0);
      y -= leading;
    }
    y -= gapAfter;
  }

  // ---- Cover band: full-bleed navy gradient (simulated with strips) ----
  const bandH = 126;
  const bandTop = H;
  const strips = 56;
  for (let i = 0; i < strips; i++) {
    const t = i / (strips - 1);
    const c = rgb(
      BAND_A.red + (BAND_B.red - BAND_A.red) * t,
      BAND_A.green + (BAND_B.green - BAND_A.green) * t,
      BAND_A.blue + (BAND_B.blue - BAND_A.blue) * t
    );
    page.drawRectangle({
      x: 0,
      y: bandTop - ((i + 1) * bandH) / strips,
      width: W,
      height: bandH / strips + 1,
      color: c
    });
  }
  page.drawRectangle({ x: 0, y: bandTop - bandH, width: W, height: 5, color: AMBER });
  page.drawText(pdfSafe(`Trip to ${where}`), { x: M, y: H - 56, size: 27, font: bold, color: rgb(1, 1, 1) });
  page.drawText(pdfSafe(`${from} → ${to}  ·  Weather & packing report by Atmos`), {
    x: M,
    y: H - 82,
    size: 12.5,
    font: regular,
    color: rgb(0.78, 0.86, 0.96)
  });
  y = H - bandH - 30;

  // ---- Stat chips ----
  const dayList = days || [];
  const maxHi = dayList.length ? Math.max(...dayList.map((d) => d.hi)) : null;
  const minLo = dayList.length ? Math.min(...dayList.map((d) => d.lo)) : null;
  const maxWind = dayList.length ? Math.max(...dayList.map((d) => d.windKmh)) : null;
  const rainDays = dayList.filter((d) => (d.rainProb ?? 0) >= 40).length;
  const chips = [
    { label: 'Warmest high', value: maxHi != null ? `${Math.round(maxHi)}${unit}` : '—' },
    { label: 'Coldest low', value: minLo != null ? `${Math.round(minLo)}${unit}` : '—' },
    { label: 'Rainy days', value: dayList.length ? `${rainDays} of ${dayList.length}` : '—' },
    { label: 'Max wind', value: maxWind != null ? `${Math.round(maxWind)} km/h` : '—' }
  ];
  const chipGap = 12;
  const chipW = (CW - chipGap * 3) / 4;
  const chipH = 54;
  ensure(chipH + 10);
  chips.forEach((chip, i) => {
    const x = M + i * (chipW + chipGap);
    page.drawRectangle({
      x,
      y: y - chipH + 16,
      width: chipW,
      height: chipH,
      color: PANEL,
      borderColor: RULE,
      borderWidth: 0.7
    });
    page.drawRectangle({ x, y: y + 13, width: chipW, height: 3, color: AMBER });
    const labelW = regular.widthOfTextAtSize(chip.label.toUpperCase(), 8);
    page.drawText(chip.label.toUpperCase(), {
      x: x + (chipW - labelW) / 2,
      y: y - 16,
      size: 8,
      font: bold,
      color: MUTED
    });
    const valW = bold.widthOfTextAtSize(chip.value, 15);
    page.drawText(chip.value, { x: x + (chipW - valW) / 2, y: y - 30, size: 15, font: bold, color: INK });
  });
  y -= chipH + 18;

  // ---- Forecast table ----
  const cols = [118, 112, 62, 62, 62, 83];
  const colX = [M];
  for (let i = 0; i < cols.length - 1; i++) colX.push(colX[i] + cols[i]);
  const tableTop = y + 10;
  const drawRow = (cells, isHeader, rowIndex = 0) => {
    ensure(32);
    const rectY = y - 16;
    if (isHeader) {
      page.drawRectangle({ x: M, y: rectY, width: CW, height: 26, color: BAND_A });
    } else if (rowIndex % 2 === 1) {
      page.drawRectangle({ x: M, y: rectY, width: CW, height: 26, color: PANEL });
    }
    let cx = colX[0] + 6;
    cells.forEach((cell, i) => {
      const tx = i === 1 && !isHeader ? cx + 16 : cx;
      if (i === 1 && !isHeader) {
        page.drawCircle({ x: cx + 5, y: y + 3.5, size: 4.5, color: condDotColor(cell) });
      }
      page.drawText(pdfSafe(String(cell)), {
        x: tx,
        y,
        size: 10.5,
        font: isHeader ? bold : regular,
        color: isHeader ? rgb(1, 1, 1) : INK
      });
      cx = colX[i + 1] ?? W - M;
    });
    for (let i = 1; i < colX.length; i++) {
      page.drawLine({
        start: { x: colX[i], y: rectY + 26 },
        end: { x: colX[i], y: rectY },
        thickness: 0.4,
        color: isHeader ? rgb(0.35, 0.5, 0.7) : RULE
      });
    }
    page.drawLine({
      start: { x: M, y: rectY },
      end: { x: M + CW, y: rectY },
      thickness: isHeader ? 0.8 : 0.5,
      color: isHeader ? BAND_A : RULE
    });
    y -= 26;
  };
  drawRow(['Date', 'Conditions', 'High', 'Low', 'Rain', 'Wind'], true);
  let dayRowIdx = 0;
  for (const d of dayList) {
    drawRow(
      [
        d.date,
        d.label,
        `${Math.round(d.hi)}${unit}`,
        `${Math.round(d.lo)}${unit}`,
        `${d.rainProb ?? 0}%`,
        `${Math.round(d.windKmh)} km/h`
      ],
      false,
      dayRowIdx++
    );
  }
  page.drawRectangle({
    x: M,
    y: y + 10,
    width: CW,
    height: tableTop - (y + 10),
    borderColor: rgb(0.66, 0.75, 0.85),
    borderWidth: 0.8
  });
  y -= 16;

  // ---- Pack box ----
  if (pack?.length) {
    const segs = [{ text: 'Pack: ', bold: true }, pack.join(' · ')];
    const lines = wrapLines(segs, 11.5, CW - 24);
    const boxH = lines.length * 16 + 20;
    ensure(boxH + 6);
    page.drawRectangle({
      x: M,
      y: y - boxH + 14,
      width: CW,
      height: boxH,
      color: PACK_BG,
      borderColor: rgb(0.92, 0.8, 0.55),
      borderWidth: 0.7
    });
    for (const line of lines) {
      drawTokenLine(line, 11.5, BODY, M + 12);
      y -= 16;
    }
    y -= 24;
  }

  // ---- AI plan blocks ----
  const blocks = plan
    ? mdToPdfBlocks(plan)
    : [{ type: 'p', segments: ['Detailed plan unavailable — weather table and packing list above.'] }];
  for (const block of blocks) {
    if (block.type === 'hr') {
      ensure(16);
      page.drawLine({ start: { x: M, y }, end: { x: M + CW, y }, thickness: 0.7, color: RULE });
      y -= 16;
    } else if (block.type === 'h2' || block.type === 'h3') {
      const size = block.type === 'h2' ? 16 : 13;
      ensure(size + 22);
      y -= 8;
      page.drawRectangle({ x: M, y: y - 4, width: 4, height: 18, color: AMBER });
      drawTextBlock(block.segments, size, size + 5, 6, INK, M + 14, CW - 14);
    } else if (block.type === 'ul') {
      for (const item of block.items) {
        const lines = wrapLines([{ text: '•  ', bold: false }, ...item], 11, CW);
        for (const line of lines) {
          ensure(16);
          drawTokenLine(line, 11, BODY);
          y -= 16;
        }
      }
      y -= 6;
    } else {
      drawTextBlock(block.segments, 11, 16, 8, BODY);
    }
  }

  // ---- Header/footer stamps (cover page skips the running header) ----
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    if (i > 0) {
      p.drawText('A T M O S', { x: M, y: H - 30, size: 8, font: bold, color: MUTED });
      p.drawLine({ start: { x: M, y: H - 38 }, end: { x: W - M, y: H - 38 }, thickness: 0.6, color: RULE });
    }
    const label = pdfSafe(`Atmos · ${where} · page ${i + 1} of ${pages.length}`);
    const w = regular.widthOfTextAtSize(label, 8);
    p.drawText(label, { x: (W - w) / 2, y: 28, size: 8, font: regular, color: MUTED });
  });

  return doc.save();
}
