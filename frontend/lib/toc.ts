/** Mục lục của ghi chú (G-4): các dòng tiêu đề `#`…`###` trong Markdown, bỏ qua dòng trong khối mã. */
export interface TocItem {
  level: 1 | 2 | 3;
  text: string;
  /** Thứ tự trong số các tiêu đề của ghi chú, khớp thứ tự các thẻ h1–h3 của trình soạn. */
  index: number;
}

export function extractToc(markdown: string): TocItem[] {
  const out: TocItem[] = [];
  let fence: string | null = null;
  for (const line of markdown.split('\n')) {
    const f = /^\s*(```+|~~~+)/.exec(line);
    if (f) {
      if (fence === null) fence = f[1][0];
      else if (f[1][0] === fence) fence = null;
      continue;
    }
    if (fence !== null) continue;
    const m = /^(#{1,3})[ \t]+(.+?)[ \t#]*$/.exec(line);
    if (m) out.push({ level: m[1].length as 1 | 2 | 3, text: m[2].replace(/[*_`~]/g, '').trim(), index: out.length });
  }
  return out;
}
