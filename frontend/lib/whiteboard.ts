/**
 * Mô hình dữ liệu và xuất ảnh cho Bảng vẽ tự do & Lưu đồ (Whiteboard #2).
 * Lưu gọn dưới dạng JSON trong `object.body` của mục NOTE có `metadata: { kind: 'diagram', diagramType: 'whiteboard' }`.
 */
export type ShapeKind = 'rect' | 'diamond' | 'ellipse' | 'sticky' | 'text' | 'arrow' | 'pen';

export interface WhiteboardShape {
  id: string;
  kind: ShapeKind;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Điểm đích (cho mũi tên `arrow`). */
  x2?: number;
  y2?: number;
  /** Danh sách toạ độ nét vẽ tay `pen`. */
  points?: [number, number][];
  text?: string;
  color: string;
}

export interface WhiteboardDoc {
  v: 1;
  shapes: WhiteboardShape[];
}

export const BOARD_COLORS = ['#1a73e8', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#334155'] as const;

let wbSeq = 0;
export function nextShapeId(): string {
  wbSeq += 1;
  return `s_${Date.now().toString(36)}_${wbSeq.toString(36)}`;
}

export function createDefaultWhiteboard(): WhiteboardDoc {
  return {
    v: 1,
    shapes: [
      { id: nextShapeId(), kind: 'rect', x: 80, y: 120, w: 170, h: 72, text: 'Bước 1: Bắt đầu', color: BOARD_COLORS[0] },
      { id: nextShapeId(), kind: 'arrow', x: 250, y: 156, w: 70, h: 0, x2: 330, y2: 156, color: BOARD_COLORS[5] },
      { id: nextShapeId(), kind: 'diamond', x: 330, y: 106, w: 170, h: 100, text: 'Điều kiện?', color: BOARD_COLORS[2] },
      { id: nextShapeId(), kind: 'arrow', x: 500, y: 156, w: 70, h: 0, x2: 580, y2: 156, color: BOARD_COLORS[5] },
      { id: nextShapeId(), kind: 'rect', x: 580, y: 120, w: 170, h: 72, text: 'Hoàn thành', color: BOARD_COLORS[1] },
    ],
  };
}

export function parseWhiteboard(raw: string | null | undefined): WhiteboardDoc {
  if (!raw?.trim()) return createDefaultWhiteboard();
  try {
    const parsed = JSON.parse(raw) as Partial<WhiteboardDoc>;
    if (!parsed || !Array.isArray(parsed.shapes)) return createDefaultWhiteboard();
    const shapes: WhiteboardShape[] = parsed.shapes
      .filter((s): s is WhiteboardShape => !!s && typeof s === 'object' && typeof s.id === 'string' && typeof s.kind === 'string')
      .map((s) => ({
        id: s.id,
        kind: s.kind,
        x: Number(s.x) || 0,
        y: Number(s.y) || 0,
        w: Number(s.w) || 120,
        h: Number(s.h) || 60,
        ...(s.x2 !== undefined ? { x2: Number(s.x2) } : {}),
        ...(s.y2 !== undefined ? { y2: Number(s.y2) } : {}),
        ...(Array.isArray(s.points) ? { points: s.points } : {}),
        ...(typeof s.text === 'string' ? { text: s.text } : {}),
        color: typeof s.color === 'string' && s.color ? s.color : BOARD_COLORS[0],
      }));
    return { v: 1, shapes };
  } catch {
    return createDefaultWhiteboard();
  }
}

export function serializeWhiteboard(doc: WhiteboardDoc): string {
  return JSON.stringify(doc);
}

export function whiteboardPlainText(doc: WhiteboardDoc): string {
  return doc.shapes
    .map((s) => s.text?.trim() ?? '')
    .filter(Boolean)
    .join('\n');
}

export function whiteboardToMarkdown(doc: WhiteboardDoc, title: string): string {
  const lines = [`# ${title || 'Bảng vẽ tự do'}`, ''];
  for (const s of doc.shapes) {
    if (s.text?.trim()) lines.push(`- ${s.text.trim()}`);
  }
  return lines.join('\n');
}

export function penPathD(points: [number, number][]): string {
  if (points.length === 0) return '';
  return points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
}

const escXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function whiteboardToSvg(doc: WhiteboardDoc): string {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const expand = (x: number, y: number) => {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  };
  for (const s of doc.shapes) {
    if (s.kind === 'arrow') {
      expand(s.x, s.y);
      expand(s.x2 ?? s.x + s.w, s.y2 ?? s.y + s.h);
    } else if (s.kind === 'pen' && s.points?.length) {
      for (const [px, py] of s.points) expand(px, py);
    } else {
      expand(s.x, s.y);
      expand(s.x + s.w, s.y + s.h);
    }
  }
  if (!Number.isFinite(minX)) {
    minX = 0;
    minY = 0;
    maxX = 800;
    maxY = 500;
  }
  const pad = 40;
  const vx = minX - pad;
  const vy = minY - pad;
  const vw = Math.max(400, maxX - minX + pad * 2);
  const vh = Math.max(300, maxY - minY + pad * 2);

  const els = doc.shapes
    .map((s) => {
      if (s.kind === 'pen' && s.points?.length) {
        return `<path d="${penPathD(s.points)}" fill="none" stroke="${escXml(s.color)}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />`;
      }
      if (s.kind === 'arrow') {
        const x2 = s.x2 ?? s.x + s.w;
        const y2 = s.y2 ?? s.y + s.h;
        return `<line x1="${s.x}" y1="${s.y}" x2="${x2}" y2="${y2}" stroke="${escXml(s.color)}" stroke-width="2.2" marker-end="url(#wb-arrow)" />`;
      }
      const cx = s.x + s.w / 2;
      const cy = s.y + s.h / 2;
      const label = s.text?.trim()
        ? `<text x="${cx}" y="${cy + 5}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="#1f2937">${escXml(s.text.trim())}</text>`
        : '';
      if (s.kind === 'diamond') {
        return `<g><polygon points="${cx},${s.y} ${s.x + s.w},${cy} ${cx},${s.y + s.h} ${s.x},${cy}" fill="#ffffff" stroke="${escXml(s.color)}" stroke-width="2" />${label}</g>`;
      }
      if (s.kind === 'ellipse') {
        return `<g><ellipse cx="${cx}" cy="${cy}" rx="${s.w / 2}" ry="${s.h / 2}" fill="#ffffff" stroke="${escXml(s.color)}" stroke-width="2" />${label}</g>`;
      }
      if (s.kind === 'sticky') {
        return `<g><rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="8" fill="#fef3c7" stroke="#f59e0b" stroke-width="1.5" />${label}</g>`;
      }
      if (s.kind === 'text') {
        return `<text x="${s.x + 8}" y="${s.y + 22}" font-family="system-ui, sans-serif" font-size="15" font-weight="600" fill="${escXml(s.color)}">${escXml(s.text?.trim() || 'Văn bản')}</text>`;
      }
      return `<g><rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="10" fill="#ffffff" stroke="${escXml(s.color)}" stroke-width="2" />${label}</g>`;
    })
    .join('\n  ');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" width="${Math.round(vw)}" height="${Math.round(vh)}" style="background:#f8fafc">
  <defs><marker id="wb-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#334155" /></marker></defs>
  ${els}
</svg>`;
}
