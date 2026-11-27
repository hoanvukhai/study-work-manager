import React from 'react';
import { fold } from './text';

/**
 * Tô sáng mọi đoạn trùng khớp không phân biệt hoa/thường và không phân biệt dấu tiếng Việt.
 * Ví dụ: `text = "Viết báo cáo Chương 4"`, `rawQuery = "bao cao"` → tô sáng đúng chữ «báo cáo».
 */
export function renderHighlightedText(text: string, rawQuery: string, markClassName: string): React.ReactNode {
  const needle = fold(rawQuery.trim());
  if (!needle || !text) return text;

  const src = text.normalize('NFC');
  let folded = '';
  const mapStart: number[] = [];
  const mapEnd: number[] = [];

  for (let i = 0; i < src.length; ) {
    const cp = src.codePointAt(i)!;
    const ch = String.fromCodePoint(cp);
    const nextIdx = i + ch.length;
    const f = fold(ch);
    for (let k = 0; k < f.length; k++) {
      folded += f[k];
      mapStart.push(i);
      mapEnd.push(nextIdx);
    }
    i = nextIdx;
  }

  if (!folded) return text;

  const ranges: [number, number][] = [];
  let pos = 0;
  while (pos <= folded.length - needle.length) {
    const hit = folded.indexOf(needle, pos);
    if (hit === -1) break;
    const origFrom = mapStart[hit];
    const origTo = mapEnd[hit + needle.length - 1];
    if (ranges.length > 0 && origFrom <= ranges[ranges.length - 1][1]) {
      ranges[ranges.length - 1][1] = Math.max(ranges[ranges.length - 1][1], origTo);
    } else {
      ranges.push([origFrom, origTo]);
    }
    pos = hit + Math.max(1, needle.length);
  }

  if (ranges.length === 0) return text;

  const parts: React.ReactNode[] = [];
  let cursor = 0;
  ranges.forEach(([from, to], idx) => {
    if (from > cursor) parts.push(src.slice(cursor, from));
    parts.push(
      <mark key={idx} className={markClassName}>
        {src.slice(from, to)}
      </mark>,
    );
    cursor = to;
  });
  if (cursor < src.length) parts.push(src.slice(cursor));
  return parts;
}
