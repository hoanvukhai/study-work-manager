import React from 'react';
import type { StepItem } from './steps';
import { fold } from './text';

function buildFoldMap(src: string) {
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

  return { folded, mapStart, mapEnd };
}

/**
 * Tìm bước con khớp từ khoá (không phân biệt hoa/thường và dấu tiếng Việt) để hiện dòng trích dẫn `↳ Bước: …`.
 * Nếu từ khoá nằm sâu ở cuối một bước dài, tự động cắt đầu câu với dấu `…` để chữ tô vàng luôn lộ diện trên thẻ hẹp.
 */
export function findMatchedStepSummary(
  steps: StepItem[] | null | undefined,
  rawQuery: string,
): { snippet: string; extraCount: number } | null {
  const needle = fold(rawQuery.trim());
  if (!needle || !steps?.length) return null;

  const matched = steps.filter((s) => s.text && fold(s.text).includes(needle));
  if (matched.length === 0) return null;

  const firstRaw = matched[0].text.normalize('NFC').replace(/\s+/g, ' ').trim();
  const { folded, mapStart } = buildFoldMap(firstRaw);
  const hit = folded.indexOf(needle);
  if (hit === -1) return { snippet: firstRaw, extraCount: matched.length - 1 };

  const origFrom = mapStart[hit];
  if (origFrom <= 26) {
    return { snippet: firstRaw, extraCount: matched.length - 1 };
  }

  let cut = Math.max(0, origFrom - 14);
  const spaceIdx = firstRaw.indexOf(' ', cut);
  if (spaceIdx !== -1 && spaceIdx < origFrom) {
    cut = spaceIdx + 1;
  }
  return {
    snippet: `…${firstRaw.slice(cut)}`,
    extraCount: matched.length - 1,
  };
}

/**
 * Tô sáng mọi đoạn trùng khớp không phân biệt hoa/thường và không phân biệt dấu tiếng Việt.
 * Ví dụ: `text = "Viết báo cáo Chương 4"`, `rawQuery = "bao cao"` → tô sáng đúng chữ «báo cáo».
 */
export function renderHighlightedText(text: string, rawQuery: string, markClassName: string): React.ReactNode {
  const needle = fold(rawQuery.trim());
  if (!needle || !text) return text;

  const src = text.normalize('NFC');
  const { folded, mapStart, mapEnd } = buildFoldMap(src);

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
