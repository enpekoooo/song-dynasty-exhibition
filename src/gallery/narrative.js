// Preserve the original text and reading order when distributing it across surfaces.
export function splitNarrative(text, count) {
  if (!Number.isInteger(count) || count < 1) throw new RangeError('Invalid surface count');
  const chars = Array.from(text || '');
  const parts = [];
  const punctuation = /[。！？；\n.!?]/u;
  let start = 0;
  for (let i = 0; i < count - 1; i++) {
    const remaining = chars.length - start;
    const target = start + Math.ceil(remaining / (count - i));
    const radius = Math.floor((target - start) * .18);
    let end = target;
    for (let d = 0; d <= radius; d++) {
      const candidates = d ? [target + d, target - d] : [target];
      const match = candidates.find(n => n > start && n < chars.length && punctuation.test(chars[n - 1]));
      if (match !== undefined) { end = match; break; }
    }
    parts.push(chars.slice(start, end).join(''));
    start = end;
  }
  parts.push(chars.slice(start).join(''));
  return parts;
}
