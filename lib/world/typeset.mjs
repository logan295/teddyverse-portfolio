export const cleanType = (text) =>
  text
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[—–]/g, '-')
    .replace(/→/g, '>')
    .replace(/↗/g, '/')
    .replace(/\s+/g, ' ')
    .trim();
export function wrapType(text, width, fontSize) {
  const limit = Math.max(8, Math.floor(width / (fontSize * 0.601))),
    words = cleanType(text).split(' '),
    lines = [];
  let line = '';
  for (const word of words) {
    let rest = word;
    while (rest.length > limit) {
      if (line) {
        lines.push(line);
        line = '';
      }
      lines.push(rest.slice(0, limit));
      rest = rest.slice(limit);
    }
    if (!rest) continue;
    if ((line ? line.length + 1 : 0) + rest.length > limit) {
      lines.push(line);
      line = rest;
    } else line += (line ? ' ' : '') + rest;
  }
  if (line) lines.push(line);
  return lines;
}
export function plaqueLayout({
  kicker = '',
  title = '',
  body = '',
  footer = '',
  width = 2.1,
  typeScale = 1,
}) {
  const padding = 0.16,
    inner = width - padding * 2,
    fields = [
      ['kicker', kicker, 0.052, 1.3],
      ['title', title, 0.12, 1.23],
      ['body', body, 0.075, 1.42],
      ['footer', footer, 0.052, 1.35],
    ];
  let y = padding;
  const blocks = fields
    .filter(([, text]) => !!text)
    .map(([name, text, baseSize, lineHeight]) => {
      const size = baseSize * typeScale;
      const lines = wrapType(text, inner, size),
        height = lines.length * size * lineHeight,
        block = { name, text: lines.join('\n'), size, lineHeight, y, height };
      y += height + 0.075;
      return block;
    });
  return { width, height: Math.max(0.66, y + padding - 0.075), padding, blocks };
}
