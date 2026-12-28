// Pure Markdown -> block conversion for trip plans (unit-tested, no I/O).
// Blocks: { type: 'h2'|'h3', segments } | { type: 'p', segments }
//       | { type: 'ul', items: segments[][] } | { type: 'hr' }
// Segments are strings and { text, bold } runs from **bold** parsing.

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

export function mdToPdfBlocks(md) {
  const blocks = [];
  let list = null;
  const flushList = () => {
    if (list) {
      blocks.push({ type: 'ul', items: list });
      list = null;
    }
  };
  for (const raw of String(md || '').split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (/^---+$/.test(line)) {
      flushList();
      blocks.push({ type: 'hr' });
      continue;
    }
    const h = line.match(/^(#{2,3})\s+(.*)$/);
    if (h) {
      flushList();
      blocks.push({ type: h[1].length === 2 ? 'h2' : 'h3', segments: boldSegments(h[2]) });
      continue;
    }
    const li = line.match(/^[-*]\s+(.*)$/);
    if (li) {
      if (!list) list = [];
      list.push(boldSegments(li[1]));
      continue;
    }
    flushList();
    blocks.push({ type: 'p', segments: boldSegments(line) });
  }
  flushList();
  return blocks;
}
