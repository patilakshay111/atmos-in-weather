// Trip-report PDF renderer on pdf-lib (pure JS, standard fonts only —
// nothing to trace from disk, so it bundles cleanly in Vercel Functions).
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { mdToPdfBlocks } from './pdf-plan.js';

const W = 595;
const H = 842;
const M = 48;
const CW = W - M * 2;
const INK = rgb(0.07, 0.16, 0.28);
const BODY = rgb(0.16, 0.2, 0.27);
const MUTED = rgb(0.42, 0.48, 0.58);
const RULE = rgb(0.8, 0.85, 0.92);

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
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontFor = (isBold) => (isBold ? bold : regular);

  let page = doc.addPage([W, H]);
  let y = H - M;
  const newPage = () => {
    page = doc.addPage([W, H]);
    y = H - M;
  };
  const ensure = (h) => {
    if (y - h < M + 24) newPage();
  };

  // Word-wrap segmented text (strings / {text,bold}) into drawable lines.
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

  function drawTokenLine(line, size, color) {
    let x = M;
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

  function drawTextBlock(segments, size, leading, gapAfter, color) {
    const lines = wrapLines(segments, size, CW);
    for (const line of lines) {
      ensure(leading);
      drawTokenLine(line, size, color);
      y -= leading;
    }
    y -= gapAfter;
  }

  // Title block
  const where = country && country !== city ? `${city}, ${country}` : city;
  page.drawText(pdfSafe(`Trip to ${where}`), { x: M, y, size: 24, font: bold, color: INK });
  y -= 26;
  page.drawText(pdfSafe(`${from} → ${to} · Weather & packing report by Atmos`), {
    x: M,
    y,
    size: 11,
    font: regular,
    color: MUTED
  });
  y -= 22;

  // Forecast table
  const cols = [118, 112, 62, 62, 62, 83];
  const colX = [M];
  for (let i = 0; i < cols.length - 1; i++) colX.push(colX[i] + cols[i]);
  const rowH = 20;
  const drawRow = (cells, isHeader) => {
    ensure(rowH + 4);
    if (isHeader) {
      page.drawRectangle({ x: colX[0], y: y - 15, width: CW, height: rowH, color: rgb(0.86, 0.92, 0.99) });
    }
    let cx = colX[0] + 5;
    cells.forEach((cell, i) => {
      page.drawText(pdfSafe(String(cell)), { x: cx, y, size: 10.5, font: isHeader ? bold : regular, color: INK });
      cx = colX[i + 1] ?? W - M;
    });
    page.drawLine({ start: { x: M, y: y - 5 }, end: { x: M + CW, y: y - 5 }, thickness: 0.5, color: RULE });
    y -= rowH;
  };
  drawRow(['Date', 'Conditions', 'High', 'Low', 'Rain', 'Wind'], true);
  for (const d of days || []) {
    drawRow(
      [
        d.date,
        d.label,
        `${Math.round(d.hi)}${unit}`,
        `${Math.round(d.lo)}${unit}`,
        `${d.rainProb ?? 0}%`,
        `${Math.round(d.windKmh)} km/h`
      ],
      false
    );
  }
  y -= 8;
  if (pack?.length) {
    drawTextBlock([{ text: 'Pack: ', bold: true }, pack.join(' · ')], 11.5, 16, 6, BODY);
  }

  // AI plan (Markdown blocks) or fallback note
  const blocks = plan
    ? mdToPdfBlocks(plan)
    : [{ type: 'p', segments: ['Detailed plan unavailable — weather table and packing list above.'] }];
  for (const block of blocks) {
    if (block.type === 'hr') {
      ensure(14);
      page.drawLine({ start: { x: M, y }, end: { x: M + CW, y }, thickness: 0.7, color: RULE });
      y -= 14;
    } else if (block.type === 'h2' || block.type === 'h3') {
      const size = block.type === 'h2' ? 16 : 13;
      ensure(size + 16);
      y -= 6;
      drawTextBlock(block.segments, size, size + 5, 4, INK);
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

  // Footer page numbers (stamped after all pages exist)
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    const label = pdfSafe(`Atmos · ${where} · page ${i + 1} of ${pages.length}`);
    const w = regular.widthOfTextAtSize(label, 8);
    p.drawText(label, { x: (W - w) / 2, y: 28, size: 8, font: regular, color: MUTED });
  });

  return doc.save();
}
