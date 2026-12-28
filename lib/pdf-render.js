// Trip-report PDF renderer on pdf-lib (pure JS, standard fonts only —
// nothing to trace from disk, so it bundles cleanly in Vercel Functions).
// Design (per sample reference): full-black cover page with the Atmos
// logo and two-tone title, monospace (Courier) body type,
// burnt-orange accent, eyebrow + rule headings, dark/peach callout
// boxes with orange left bar, dark-header forecast table, and a
// centered brand footer with page number.
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { mdToPdfBlocks } from './pdf-plan.js';
import { LOGO_PNG_BASE64 } from './logo-icon.js';

const W = 595;
const H = 842;
const M = 60;
const CW = W - M * 2;
const TOP = H - 64;
const BOTTOM = 64;
const INK = rgb(0.09, 0.09, 0.09);
const BODY = rgb(0.16, 0.16, 0.16);
const MUTED = rgb(0.45, 0.44, 0.42);
const ORANGE = rgb(0.77, 0.42, 0.16);
const BLACK = rgb(0, 0, 0);
const WHITE = rgb(1, 1, 1);
const CREAM = rgb(0.985, 0.96, 0.92);
const LIGHT_BG = rgb(0.98, 0.93, 0.86);
const DARK_BOX = rgb(0.15, 0.12, 0.1);
const TAN = rgb(0.84, 0.76, 0.66);
const LINK_BLUE = rgb(0.25, 0.4, 0.75);
const COVER_SUB = rgb(0.72, 0.72, 0.7);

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

export async function renderTripPdf({ city, country, from, to, unit, plan, days, pack }) {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Courier);
  const bold = await doc.embedFont(StandardFonts.CourierBold);
  const logoPng = await doc.embedPng(Buffer.from(LOGO_PNG_BASE64, 'base64'));
  const fontFor = (isBold) => (isBold ? bold : regular);
  const where = country && country !== city ? `${city}, ${country}` : city;
  doc.setTitle(pdfSafe(`Trip to ${where} - Atmos weather & packing report`));
  doc.setAuthor('Atmos');
  doc.setCreator('Atmos');
  doc.setProducer('Atmos (pdf-lib)');

  let page = doc.addPage([W, H]);
  let y = TOP;
  const newPage = () => {
    page = doc.addPage([W, H]);
    y = TOP;
  };
  const ensure = (h) => {
    if (y - h < BOTTOM) newPage();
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

  function drawSpaced(text, x, yy, size, font, color, spacing) {
    let cx = x;
    pdfSafe(text)
      .split('')
      .forEach((ch) => {
        page.drawText(ch, { x: cx, y: yy, size, font, color });
        cx += font.widthOfTextAtSize(ch, size) + spacing;
      });
    return cx - x - spacing;
  }

  function spacedWidth(text, size, font, spacing) {
    const s = pdfSafe(text);
    if (!s.length) return 0;
    return font.widthOfTextAtSize(s, size) + spacing * (s.length - 1);
  }

  function drawCenteredSpaced(text, yy, size, font, color, spacing) {
    const w = spacedWidth(text, size, font, spacing);
    drawSpaced(text, (W - w) / 2, yy, size, font, color, spacing);
  }

  function drawCentered(text, yy, size, font, color) {
    const s = pdfSafe(text);
    const w = font.widthOfTextAtSize(s, size);
    page.drawText(s, { x: (W - w) / 2, y: yy, size, font, color });
  }

  function fitSize(text, maxWidth, start, min, font) {
    let size = start;
    while (size > min && font.widthOfTextAtSize(pdfSafe(text), size) > maxWidth) size -= 1;
    return size;
  }

  // ---- Cover page: black field, crescent mark, two-tone title ----
  const CX = W / 2;
  page.drawRectangle({ x: 18, y: 18, width: W - 36, height: H - 36, color: BLACK });
  page.drawImage(logoPng, { x: CX - 36, y: H - 272 - 36, width: 72, height: 72 });
  drawCenteredSpaced('ATMOS', H - 322, 13, bold, WHITE, 6);
  const distinct = country && country !== city;
  const line1 = distinct ? `Trip to ${city},` : `Trip to ${city}`;
  const line2 = distinct ? country : `${from} -> ${to}`;
  const s1 = fitSize(line1, CW - 30, 27, 15, bold);
  const s2 = fitSize(line2, CW - 30, distinct ? 27 : 20, 12, bold);
  drawCentered(line1, H - 374, s1, bold, ORANGE);
  drawCentered(line2, H - 374 - s1 - 10, s2, bold, WHITE);
  const ruleY = H - 374 - s1 - 10 - s2 - 16;
  page.drawLine({ start: { x: CX - 160, y: ruleY }, end: { x: CX + 160, y: ruleY }, thickness: 1.6, color: ORANGE });
  drawCentered(distinct ? `${from} -> ${to}` : 'Weather & packing report', ruleY - 26, 11, regular, COVER_SUB);
  drawCentered('Weather & packing report by Atmos', ruleY - 44, 11, regular, COVER_SUB);
  drawCenteredSpaced('ATMOS | LIVING-SKY WEATHER', H - 552, 10, bold, WHITE, 1.5);
  drawCentered('atmos-in-weather.vercel.app', H - 574, 10.5, bold, ORANGE);
  newPage();

  // ---- Forecast section header (eyebrow / heading / orange rule) ----
  drawSpaced('THE FORECAST', M, y, 11, bold, ORANGE, 2.5);
  y -= 28;
  const headSize = fitSize(where, CW, 21, 13, bold);
  page.drawText(pdfSafe(where), { x: M, y, size: headSize, font: bold, color: INK });
  y -= 12;
  page.drawLine({ start: { x: M, y }, end: { x: M + CW, y }, thickness: 1.4, color: ORANGE });
  y -= 26;
  const dayList = days || [];
  drawTextBlock(
    [`Weather and packing report for ${from} to ${to} (${dayList.length}-day outlook).`],
    10.5,
    16,
    12,
    BODY
  );

  // ---- Forecast table: dark header, cream zebra rows, tan rules ----
  const cols = [110, 120, 55, 55, 55, 80];
  const colX = [M];
  for (let i = 0; i < cols.length - 1; i++) colX.push(colX[i] + cols[i]);
  const tableTop = y + 10;
  const drawRow = (cells, isHeader, rowIndex = 0) => {
    ensure(32);
    const rectY = y - 16;
    if (isHeader) {
      page.drawRectangle({ x: M, y: rectY, width: CW, height: 26, color: rgb(0.13, 0.11, 0.09) });
    } else if (rowIndex % 2 === 1) {
      page.drawRectangle({ x: M, y: rectY, width: CW, height: 26, color: CREAM });
    }
    let cx = colX[0] + 6;
    cells.forEach((cell, i) => {
      page.drawText(pdfSafe(String(cell)), {
        x: cx,
        y,
        size: 10,
        font: isHeader || i === 0 ? bold : regular,
        color: isHeader ? WHITE : INK
      });
      cx = colX[i + 1] ?? W - M;
    });
    for (let i = 1; i < colX.length; i++) {
      page.drawLine({
        start: { x: colX[i], y: rectY + 26 },
        end: { x: colX[i], y: rectY },
        thickness: 0.5,
        color: TAN
      });
    }
    page.drawLine({
      start: { x: M, y: rectY },
      end: { x: M + CW, y: rectY },
      thickness: isHeader ? 0.8 : 0.5,
      color: TAN
    });
    y -= 26;
  };
  drawRow(['DATE', 'CONDITIONS', 'HIGH', 'LOW', 'RAIN', 'WIND'], true);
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
    borderColor: TAN,
    borderWidth: 0.9
  });
  y -= 22;

  // ---- Callouts: peach "at a glance" + dark "pack" box ----
  const maxHi = dayList.length ? Math.max(...dayList.map((d) => d.hi)) : null;
  const minLo = dayList.length ? Math.min(...dayList.map((d) => d.lo)) : null;
  const maxWind = dayList.length ? Math.max(...dayList.map((d) => d.windKmh)) : null;
  const rainDays = dayList.filter((d) => (d.rainProb ?? 0) >= 40).length;
  if (dayList.length) {
    const text =
      `Warmest high ${Math.round(maxHi)}${unit}, coldest low ${Math.round(minLo)}${unit}, ` +
      `${rainDays} of ${dayList.length} days with rain likely, and winds up to ${Math.round(maxWind)} km/h.`;
    const lines = wrapLines([text], 10.5, CW - 36);
    const boxH = 46 + lines.length * 16;
    ensure(boxH + 12);
    const top = y + 10;
    page.drawRectangle({ x: M, y: top - boxH, width: CW, height: boxH, color: LIGHT_BG });
    page.drawRectangle({ x: M, y: top - boxH, width: 5, height: boxH, color: ORANGE });
    drawSpaced('AT A GLANCE', M + 18, top - 22, 10.5, bold, ORANGE, 1.5);
    y = top - 42;
    for (const line of lines) {
      drawTokenLine(line, 10.5, INK, M + 18);
      y -= 16;
    }
    y -= 26;
  }
  if (pack?.length) {
    const itemLines = pack.map((item) => wrapLines([item], 10.5, CW - 54));
    const totalLines = itemLines.reduce((n, l) => n + l.length, 0);
    const boxH = 46 + totalLines * 16;
    ensure(boxH + 12);
    const top = y + 10;
    page.drawRectangle({ x: M, y: top - boxH, width: CW, height: boxH, color: DARK_BOX });
    page.drawRectangle({ x: M, y: top - boxH, width: 5, height: boxH, color: ORANGE });
    drawSpaced('PACK FOR THIS TRIP', M + 18, top - 22, 10.5, bold, ORANGE, 1.5);
    y = top - 42;
    for (const lines of itemLines) {
      lines.forEach((line, li) => {
        if (li === 0) page.drawText('>', { x: M + 18, y, size: 10.5, font: bold, color: ORANGE });
        drawTokenLine(line, 10.5, WHITE, M + 36);
        y -= 16;
      });
    }
    y -= 30;
  }

  // ---- AI plan blocks ----
  const blocks = plan
    ? mdToPdfBlocks(plan)
    : [{ type: 'p', segments: ['Detailed plan unavailable - weather table and packing list above.'] }];
  for (const block of blocks) {
    if (block.type === 'hr') {
      ensure(20);
      page.drawLine({ start: { x: M, y }, end: { x: M + CW, y }, thickness: 0.8, color: TAN });
      y -= 20;
    } else if (block.type === 'h2') {
      ensure(58);
      y -= 6;
      const lines = wrapLines(block.segments, 17, CW);
      for (const line of lines) {
        ensure(24);
        drawTokenLine(line, 17, INK);
        y -= 23;
      }
      page.drawLine({ start: { x: M, y: y + 4 }, end: { x: M + CW, y: y + 4 }, thickness: 1.4, color: ORANGE });
      y -= 20;
    } else if (block.type === 'h3') {
      const plain = pdfSafe(block.segments.map((s) => (typeof s === 'string' ? s : s.text)).join('')).toUpperCase();
      ensure(38);
      y -= 4;
      if (spacedWidth(plain, 11, bold, 1) <= CW) {
        drawSpaced(plain, M, y, 11, bold, ORANGE, 1);
        y -= 22;
      } else {
        drawTextBlock(block.segments, 11.5, 16, 8, ORANGE);
      }
    } else if (block.type === 'ul') {
      for (const item of block.items) {
        const lines = wrapLines(item, 10.5, CW - 18);
        lines.forEach((line, li) => {
          ensure(17);
          if (li === 0) page.drawText('>', { x: M, y, size: 10.5, font: bold, color: ORANGE });
          drawTokenLine(line, 10.5, BODY, M + 18);
          y -= 16;
        });
        y -= 3;
      }
      y -= 6;
    } else {
      // A lone all-bold lead-in paragraph (common AI-plan style) reads as a
      // subheading: render it larger with breathing room around it.
      const plainP = block.segments.map((s) => (typeof s === 'string' ? s : s.text)).join('');
      const allBold = block.segments.length > 0 && block.segments.every((s) => typeof s === 'object' && s.bold);
      if (allBold && plainP.trim().length > 0 && plainP.trim().length <= 72) {
        ensure(34);
        y -= 4;
        const lines = wrapLines(block.segments, 13, CW);
        for (const line of lines) {
          ensure(20);
          drawTokenLine(line, 13, INK);
          y -= 19;
        }
        y -= 10;
      } else {
        drawTextBlock(block.segments, 10.5, 16.5, 9, BODY);
      }
    }
  }

  // ---- Footer: rule + centered brand/link + page number (cover skips) ----
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    if (i === 0) return;
    p.drawLine({ start: { x: M, y: 46 }, end: { x: W - M, y: 46 }, thickness: 0.7, color: TAN });
    const s1 = 'ATMOS  |  TRIP REPORT    ';
    const s2 = 'atmos-in-weather.vercel.app';
    const w1 = regular.widthOfTextAtSize(s1, 7.5);
    const w2 = regular.widthOfTextAtSize(s2, 7.5);
    let x = (W - w1 - w2) / 2;
    p.drawText(s1, { x, y: 34, size: 7.5, font: regular, color: MUTED });
    x += w1;
    p.drawText(s2, { x, y: 34, size: 7.5, font: regular, color: LINK_BLUE });
    p.drawLine({ start: { x, y: 32.5 }, end: { x: x + w2, y: 32.5 }, thickness: 0.6, color: LINK_BLUE });
    const num = String(i + 1);
    p.drawText(num, { x: W - M - regular.widthOfTextAtSize(num, 8), y: 34, size: 8, font: regular, color: MUTED });
  });

  return doc.save();
}
