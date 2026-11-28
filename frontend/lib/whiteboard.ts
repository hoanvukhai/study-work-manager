/**
 * Mô hình dữ liệu, định tuyến mũi tên thông minh (Smart Connector) và xuất SVG cho Bảng vẽ tự do & Lưu đồ (Whiteboard).
 * Lưu gọn dưới dạng JSON trong `object.body` của mục NOTE có `metadata: { kind: 'diagram', diagramType: 'whiteboard' }`.
 * Tương thích ngược 100% với mọi bảng vẽ v1 cũ.
 */
export type ShapeKind = 'rect' | 'diamond' | 'ellipse' | 'sticky' | 'text' | 'arrow' | 'pen';
export type AnchorSide = 'top' | 'right' | 'bottom' | 'left';
export type ArrowCurve = 'straight' | 'curved' | 'elbow';
export type ArrowHeads = 'end' | 'both' | 'none';
export type ShapeFill = 'surface' | 'tinted' | 'none';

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
  /** Gắn thông minh đầu/cuối mũi tên vào khối (kéo khối thì mũi tên tự bám theo). */
  fromId?: string;
  fromSide?: AnchorSide;
  toId?: string;
  toSide?: AnchorSide;
  /** Kiểu đường mũi tên: thẳng, cong mượt, hoặc gấp khúc vuông góc chuẩn lưu đồ. */
  curve?: ArrowCurve;
  /** Kiểu đầu đường nối: 1 chiều (`end`, mặc định), 2 chiều (`both`), hoặc đường nối không mũi tên (`none`). */
  heads?: ArrowHeads;
  /** Kiểu nền cho khối: bề mặt trắng/tối, nền dịu theo màu viền, hoặc trong suốt (khoanh vùng). */
  fill?: ShapeFill;
  /** Viền / nét đứt (rất tiện để khoanh nhóm module kiến trúc hoặc luồng phụ). */
  dashed?: boolean;
  /** Danh sách toạ độ nét vẽ tay `pen`. */
  points?: [number, number][];
  text?: string;
  color: string;
}

export interface WhiteboardDoc {
  v: 1;
  shapes: WhiteboardShape[];
}

export const BOARD_COLORS = [
  '#3b82f6', // Xanh dương
  '#10b981', // Xanh lá
  '#f59e0b', // Vàng cam
  '#8b5cf6', // Tím
  '#ec4899', // Hồng
  '#ef4444', // Đỏ
  '#06b6d4', // Ngọc lam
  '#475569', // Xám đá
] as const;

let wbSeq = 0;
export function nextShapeId(): string {
  wbSeq += 1;
  return `s_${Date.now().toString(36)}_${wbSeq.toString(36)}`;
}

export function createDefaultWhiteboard(): WhiteboardDoc {
  const s1 = nextShapeId();
  const s2 = nextShapeId();
  const s3 = nextShapeId();
  return {
    v: 1,
    shapes: [
      { id: s1, kind: 'rect', x: 80, y: 120, w: 170, h: 72, text: 'Bước 1: Bắt đầu', color: BOARD_COLORS[0], fill: 'tinted' },
      {
        id: nextShapeId(),
        kind: 'arrow',
        x: 250,
        y: 156,
        w: 80,
        h: 0,
        x2: 330,
        y2: 156,
        fromId: s1,
        fromSide: 'right',
        toId: s2,
        toSide: 'left',
        curve: 'curved',
        color: BOARD_COLORS[7],
      },
      { id: s2, kind: 'diamond', x: 330, y: 106, w: 170, h: 100, text: 'Điều kiện?', color: BOARD_COLORS[2], fill: 'tinted' },
      {
        id: nextShapeId(),
        kind: 'arrow',
        x: 500,
        y: 156,
        w: 80,
        h: 0,
        x2: 580,
        y2: 156,
        fromId: s2,
        fromSide: 'right',
        toId: s3,
        toSide: 'left',
        curve: 'curved',
        text: 'Đúng',
        color: BOARD_COLORS[7],
      },
      { id: s3, kind: 'rect', x: 580, y: 120, w: 170, h: 72, text: 'Hoàn thành', color: BOARD_COLORS[1], fill: 'tinted' },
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
        ...(typeof s.fromId === 'string' ? { fromId: s.fromId } : {}),
        ...(s.fromSide ? { fromSide: s.fromSide } : {}),
        ...(typeof s.toId === 'string' ? { toId: s.toId } : {}),
        ...(s.toSide ? { toSide: s.toSide } : {}),
        ...(s.curve ? { curve: s.curve } : {}),
        ...(s.heads === 'end' || s.heads === 'both' || s.heads === 'none' ? { heads: s.heads } : {}),
        ...(s.fill ? { fill: s.fill } : {}),
        ...(s.dashed ? { dashed: true } : {}),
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

// ---------- Hình học: điểm neo, mũi tên thông minh, làm mượt nét bút ----------

export function isBlockShape(s: WhiteboardShape): boolean {
  return s.kind === 'rect' || s.kind === 'diamond' || s.kind === 'ellipse' || s.kind === 'sticky' || s.kind === 'text';
}

export function anchorPoint(s: WhiteboardShape, side: AnchorSide): { x: number; y: number } {
  const cx = s.x + s.w / 2;
  const cy = s.y + s.h / 2;
  if (side === 'top') return { x: cx, y: s.y };
  if (side === 'bottom') return { x: cx, y: s.y + s.h };
  if (side === 'left') return { x: s.x, y: cy };
  return { x: s.x + s.w, y: cy };
}

export function allAnchors(s: WhiteboardShape): { side: AnchorSide; x: number; y: number }[] {
  return (['top', 'right', 'bottom', 'left'] as const).map((side) => ({ side, ...anchorPoint(s, side) }));
}

export function findNearestAnchor(
  shapes: WhiteboardShape[],
  x: number,
  y: number,
  excludeId?: string,
  maxDist = 28,
): { shapeId: string; side: AnchorSide; x: number; y: number } | null {
  let best: { shapeId: string; side: AnchorSide; x: number; y: number; dist: number } | null = null;
  for (const s of shapes) {
    if (!isBlockShape(s) || s.id === excludeId) continue;
    for (const a of allAnchors(s)) {
      const dist = Math.hypot(a.x - x, a.y - y);
      if (dist <= maxDist && (!best || dist < best.dist)) {
        best = { shapeId: s.id, side: a.side, x: a.x, y: a.y, dist };
      }
    }
  }
  return best ? { shapeId: best.shapeId, side: best.side, x: best.x, y: best.y } : null;
}

const SIDE_DIR: Record<AnchorSide, { x: number; y: number }> = {
  top: { x: 0, y: -1 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export function resolveArrowEndpoints(
  arrow: WhiteboardShape,
  byId: Map<string, WhiteboardShape>,
): { x1: number; y1: number; x2: number; y2: number; fromSide?: AnchorSide; toSide?: AnchorSide } {
  const fromShape = arrow.fromId ? byId.get(arrow.fromId) : undefined;
  const toShape = arrow.toId ? byId.get(arrow.toId) : undefined;
  const p1 = fromShape && arrow.fromSide ? anchorPoint(fromShape, arrow.fromSide) : { x: arrow.x, y: arrow.y };
  const p2 = toShape && arrow.toSide ? anchorPoint(toShape, arrow.toSide) : { x: arrow.x2 ?? arrow.x + arrow.w, y: arrow.y2 ?? arrow.y + arrow.h };
  return {
    x1: p1.x,
    y1: p1.y,
    x2: p2.x,
    y2: p2.y,
    fromSide: fromShape ? arrow.fromSide : undefined,
    toSide: toShape ? arrow.toSide : undefined,
  };
}

export function arrowPathInfo(
  arrow: WhiteboardShape,
  byId: Map<string, WhiteboardShape>,
): { d: string; midX: number; midY: number; x1: number; y1: number; x2: number; y2: number } {
  const { x1, y1, x2, y2, fromSide, toSide } = resolveArrowEndpoints(arrow, byId);
  const mode: ArrowCurve = arrow.curve ?? 'straight';

  if (mode === 'curved') {
    const dist = Math.max(36, Math.min(140, Math.hypot(x2 - x1, y2 - y1) * 0.4));
    const d1 = fromSide ? SIDE_DIR[fromSide] : { x: Math.sign(x2 - x1) || 1, y: 0 };
    const d2 = toSide ? SIDE_DIR[toSide] : { x: Math.sign(x1 - x2) || -1, y: 0 };
    const c1x = x1 + d1.x * dist;
    const c1y = y1 + d1.y * dist;
    const c2x = x2 + d2.x * dist;
    const c2y = y2 + d2.y * dist;
    const midX = 0.125 * x1 + 0.375 * c1x + 0.375 * c2x + 0.125 * x2;
    const midY = 0.125 * y1 + 0.375 * c1y + 0.375 * c2y + 0.125 * y2;
    return { d: `M ${x1} ${y1} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${x2} ${y2}`, midX, midY, x1, y1, x2, y2 };
  }

  if (mode === 'elbow') {
    const horiz = fromSide === 'left' || fromSide === 'right' || (!fromSide && Math.abs(x2 - x1) >= Math.abs(y2 - y1));
    if (horiz) {
      const mx = (x1 + x2) / 2;
      return {
        d: `M ${x1} ${y1} L ${mx} ${y1} L ${mx} ${y2} L ${x2} ${y2}`,
        midX: mx,
        midY: (y1 + y2) / 2,
        x1,
        y1,
        x2,
        y2,
      };
    }
    const my = (y1 + y2) / 2;
    return {
      d: `M ${x1} ${y1} L ${x1} ${my} L ${x2} ${my} L ${x2} ${y2}`,
      midX: (x1 + x2) / 2,
      midY: my,
      x1,
      y1,
      x2,
      y2,
    };
  }

  return {
    d: `M ${x1} ${y1} L ${x2} ${y2}`,
    midX: (x1 + x2) / 2,
    midY: (y1 + y2) / 2,
    x1,
    y1,
    x2,
    y2,
  };
}

/** Rút gọn điểm thừa cho nét vẽ tay (giữ hình dáng, giảm ~65% kích thước JSON). */
export function simplifyPoints(points: [number, number][], minDist = 2.5): [number, number][] {
  if (points.length <= 2) return points;
  const out: [number, number][] = [points[0]];
  let last = points[0];
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) >= minDist) {
      out.push(p);
      last = p;
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** Vẽ nét bút mượt bằng đường cong bậc hai (Quadratic Bezier). */
export function penPathD(points: [number, number][]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  if (points.length === 2) {
    return `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)} L ${points[1][0].toFixed(1)} ${points[1][1].toFixed(1)}`;
  }
  let d = `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const xc = ((points[i][0] + points[i + 1][0]) / 2).toFixed(1);
    const yc = ((points[i][1] + points[i + 1][1]) / 2).toFixed(1);
    d += ` Q ${points[i][0].toFixed(1)} ${points[i][1].toFixed(1)} ${xc} ${yc}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
  return d;
}

export function shapeBounds(
  s: WhiteboardShape,
  byId: Map<string, WhiteboardShape>,
): { minX: number; minY: number; maxX: number; maxY: number } {
  if (s.kind === 'arrow') {
    const { x1, y1, x2, y2 } = resolveArrowEndpoints(s, byId);
    return { minX: Math.min(x1, x2), minY: Math.min(y1, y2), maxX: Math.max(x1, x2), maxY: Math.max(y1, y2) };
  }
  if (s.kind === 'pen' && s.points?.length) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const [px, py] of s.points) {
      minX = Math.min(minX, px);
      minY = Math.min(minY, py);
      maxX = Math.max(maxX, px);
      maxY = Math.max(maxY, py);
    }
    return { minX, minY, maxX, maxY };
  }
  return { minX: s.x, minY: s.y, maxX: s.x + s.w, maxY: s.y + s.h };
}

/** Màu nền dịu (pastel) tương ứng với màu viền cho khối và giấy nhớ. */
export function tintedBg(hex: string, dark = false): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return dark ? 'rgba(59,130,246,0.16)' : 'rgba(59,130,246,0.10)';
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${dark ? 0.18 : 0.11})`;
}

export function wrapShapeLines(text: string, maxWidthPx: number, fontSize = 13): string[] {
  const maxChars = Math.max(6, Math.floor((maxWidthPx - 20) / (fontSize * 0.56)));
  const out: string[] = [];
  for (const para of text.replace(/\r\n?/g, '\n').split('\n')) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let line = '';
    for (const w of words) {
      if (!line) line = w;
      else if (line.length + 1 + w.length <= maxChars) line = `${line} ${w}`;
      else {
        out.push(line);
        line = w;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

const escXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function whiteboardToSvg(doc: WhiteboardDoc): string {
  const byId = new Map(doc.shapes.map((s) => [s.id, s]));
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const s of doc.shapes) {
    const b = shapeBounds(s, byId);
    minX = Math.min(minX, b.minX);
    minY = Math.min(minY, b.minY);
    maxX = Math.max(maxX, b.maxX);
    maxY = Math.max(maxY, b.maxY);
  }
  if (!Number.isFinite(minX)) {
    minX = 0;
    minY = 0;
    maxX = 800;
    maxY = 500;
  }
  const pad = 44;
  const vx = minX - pad;
  const vy = minY - pad;
  const vw = Math.max(400, maxX - minX + pad * 2);
  const vh = Math.max(300, maxY - minY + pad * 2);

  const els = doc.shapes
    .map((s) => {
      const dash = s.dashed ? ' stroke-dasharray="6 4"' : '';
      if (s.kind === 'pen' && s.points?.length) {
        return `<path d="${penPathD(s.points)}" fill="none" stroke="${escXml(s.color)}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />`;
      }
      if (s.kind === 'arrow') {
        const info = arrowPathInfo(s, byId);
        const heads: ArrowHeads = s.heads ?? 'end';
        const mStart = heads === 'both' ? ' marker-start="url(#wb-arrow)"' : '';
        const mEnd = heads === 'end' || heads === 'both' ? ' marker-end="url(#wb-arrow)"' : '';
        const label = s.text?.trim()
          ? `<rect x="${info.midX - 28}" y="${info.midY - 11}" width="56" height="22" rx="6" fill="#ffffff" stroke="#e2e8f0" stroke-width="1" /><text x="${info.midX}" y="${info.midY + 4}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#334155">${escXml(s.text.trim())}</text>`
          : '';
        return `<g><path d="${info.d}" fill="none" stroke="${escXml(s.color)}" stroke-width="2.2"${dash}${mStart}${mEnd} />${label}</g>`;
      }
      const cx = s.x + s.w / 2;
      const cy = s.y + s.h / 2;
      const fontSize = s.kind === 'text' ? 15 : 13;
      const lines = s.text?.trim() ? wrapShapeLines(s.text.trim(), s.kind === 'diamond' ? s.w * 0.68 : s.w, fontSize) : [];
      const lineH = fontSize + 5;
      const startY = cy - ((lines.length - 1) * lineH) / 2 + 4;
      const textFill = s.kind === 'text' ? s.color : s.kind === 'sticky' ? '#78350f' : '#1f2937';
      const label =
        lines.length > 0
          ? `<text text-anchor="middle" font-family="system-ui, sans-serif" font-size="${fontSize}" font-weight="600" fill="${escXml(textFill)}">${lines
              .map((l, i) => `<tspan x="${cx}" y="${(startY + i * lineH).toFixed(1)}">${escXml(l)}</tspan>`)
              .join('')}</text>`
          : '';

      const fillCol = s.fill === 'none' ? 'none' : s.fill === 'tinted' ? tintedBg(s.color) : '#ffffff';
      if (s.kind === 'diamond') {
        return `<g><polygon points="${cx},${s.y} ${s.x + s.w},${cy} ${cx},${s.y + s.h} ${s.x},${cy}" fill="${fillCol}" stroke="${escXml(s.color)}" stroke-width="2"${dash} />${label}</g>`;
      }
      if (s.kind === 'ellipse') {
        return `<g><ellipse cx="${cx}" cy="${cy}" rx="${s.w / 2}" ry="${s.h / 2}" fill="${fillCol}" stroke="${escXml(s.color)}" stroke-width="2"${dash} />${label}</g>`;
      }
      if (s.kind === 'sticky') {
        return `<g><rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="10" fill="${tintedBg(s.color)}" stroke="${escXml(s.color)}" stroke-width="1.5" />${label}</g>`;
      }
      if (s.kind === 'text') {
        return label;
      }
      return `<g><rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="10" fill="${fillCol}" stroke="${escXml(s.color)}" stroke-width="2"${dash} />${label}</g>`;
    })
    .join('\n  ');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" width="${Math.round(vw)}" height="${Math.round(vh)}" style="background:#f8fafc">
  <defs><marker id="wb-arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="context-stroke" /></marker></defs>
  ${els}
</svg>`;
}
