'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ExternalLink } from 'lucide-react';
import { forceLayout, Point } from '@/lib/graph-layout';
import { formatDue } from '@/lib/datetime';
import { resourceLabel } from '@/lib/link-source';
import type { GraphEdge, GraphNode } from '@/lib/knowledge-api';
import styles from './Knowledge.module.css';

export const TYPE_COLOR: Record<string, string> = {
  TASK: '#1a73e8',
  NOTE: '#e37400',
  LINK: '#0891b2',
  DIAGRAM: '#db2777',
  EVENT: '#188038',
  DECK: '#8430ce',
};

/** Khoá hiển thị trên Bản đồ: phân biệt Ghi chú (NOTE, kể cả có nguồn) và Sơ đồ (DIAGRAM). */
export function nodeVisualKey(type: string, kind?: 'link' | 'diagram' | null): string {
  if (type === 'NOTE' && kind === 'diagram') return 'DIAGRAM';
  return type;
}

/** Vì sao vị trí đổi (QD-59): mục mới tự đặt, thẻ vừa kéo, hoặc bấm «Xếp lại». */
export type PlaceReason = 'auto' | 'drag' | 'relayout';

interface Props {
  /** Mọi mục của bản đồ, kể cả đang ẩn vì lọc: mục nào cũng có chỗ, lọc chỉ ẩn hiện nên các thẻ không nhảy (QD-59). */
  nodes: GraphNode[];
  /** Mọi liên kết giữa các mục trên (vẽ khi cả hai đầu đang hiện). */
  edges: GraphEdge[];
  /** Mục đang hiện. Không truyền: hiện hết. */
  visibleIds?: Set<string>;
  /** Vị trí đã lưu (QD-59). Mục chưa có thì tự đặt quanh các mục đã có chỗ, rồi báo qua `onPlace` để lưu. */
  positions: Map<string, Point>;
  /** Vị trí mới cần lưu; «Xếp lại» kèm vị trí cũ để hoàn tác. */
  onPlace: (changes: Map<string, Point>, reason: PlaceReason, previous?: Map<string, Point>) => void;
  /** Đổi số này thì căn lại cho vừa khung (vd sau khi hoàn tác «Xếp lại»). */
  fitSignal?: number;
  /** Mục đang chọn (QD-65): viền xanh nổi bật; nó và các mục nối với nó rõ, phần còn lại mờ. */
  selectedId?: string | null;
  /** Mục khớp ô tìm: rõ, phần còn lại mờ. */
  highlightIds?: Set<string>;
  onSelect: (id: string) => void;
  /** Đổi `focusSignal` thì đưa `focusId` vào giữa khung (chọn từ ô tìm, từ danh sách liên kết). */
  focusId?: string | null;
  focusSignal?: number;
  /** Bấm vào chỗ trống (không kéo). */
  onBackgroundClick?: () => void;
  /** Đánh dấu xong / mở lại việc trực tiếp trên khối thẻ. */
  onToggleTaskDone?: (node: GraphNode) => void;
  /** Nhấp đúp hoặc bấm biểu tượng mở trên khối thẻ để mở nhanh mục. */
  onOpenNode?: (node: GraphNode) => void;
}

const DEFAULT_BOX: Box = { w: 1000, h: 700 };
interface Box {
  w: number;
  h: number;
}

function clientToBox(svg: SVGSVGElement, box: Box, clientX: number, clientY: number) {
  const rect = svg.getBoundingClientRect();
  const s = Math.min(rect.width / box.w, rect.height / box.h) || 1;
  return {
    x: (clientX - rect.left - (rect.width - box.w * s) / 2) / s,
    y: (clientY - rect.top - (rect.height - box.h * s) / 2) / s,
    s,
  };
}

const TYPE_LABEL: Record<string, string> = {
  NOTE: 'Ghi chú',
  LINK: 'Liên kết web',
  DIAGRAM: 'Sơ đồ',
  TASK: 'Việc',
  EVENT: 'Sự kiện',
  DECK: 'Bộ thẻ',
};

const MAX_ZOOM = 3;
const MIN_ZOOM = 0.3;

function bounds(points: Point[]) {
  if (points.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  return { minX, minY, maxX, maxY };
}

/** Mức phóng để toàn bộ các khối thẻ 224×108 vừa khung nhìn. */
function fitScale(points: Point[], box: Box): number {
  const b = bounds(points);
  if (!b) return 1;
  const padX = 132;
  const padY = 76;
  const spanX = Math.max(b.maxX - b.minX + 240, 1);
  const spanY = Math.max(b.maxY - b.minY + 124, 1);
  return Math.min((box.w - padX * 2) / spanX, (box.h - padY * 2) / spanY);
}

/** Mức thu nhỏ tối thiểu: 30%, hoặc thấp hơn nếu 30% chưa chứa hết toàn bộ bảng thẻ. */
function minZoomFor(points: Point[], box: Box): number {
  return Math.max(0.05, Math.min(MIN_ZOOM, fitScale(points, box)));
}

/** Phóng/dịch để các khối thẻ nằm vừa khung nhìn (tối đa 110% khi tự căn vừa khung). */
function fitView(points: Point[], box: Box): { x: number; y: number; k: number } {
  const b = bounds(points);
  if (!b) return { x: 0, y: 0, k: 1 };
  const k = Math.max(minZoomFor(points, box), Math.min(1.1, fitScale(points, box)));
  return { k, x: box.w / 2 - ((b.minX + b.maxX) / 2) * k, y: box.h / 2 - ((b.minY + b.maxY) / 2) * k };
}

/** Giới hạn kéo nền (QD-60): giữ tâm khung nằm trong vùng bao bản đồ để không bao giờ trôi mất thẻ. */
function clampView(v: { x: number; y: number; k: number }, points: Point[], box: Box) {
  const b = bounds(points);
  if (!b) return v;
  const x = Math.min(box.w * 0.75 - b.minX * v.k, Math.max(box.w * 0.25 - b.maxX * v.k, v.x));
  const y = Math.min(box.h * 0.75 - b.minY * v.k, Math.max(box.h * 0.25 - b.maxY * v.k, v.y));
  return x === v.x && y === v.y ? v : { ...v, x, y };
}

export default function GraphView({
  nodes,
  edges,
  visibleIds,
  positions,
  onPlace,
  fitSignal,
  selectedId,
  highlightIds,
  onSelect,
  focusId,
  focusSignal,
  onBackgroundClick,
  onToggleTaskDone,
  onOpenNode,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const [measured, setMeasured] = useState<Box | null>(null);
  const box = measured ?? DEFAULT_BOX;
  const boxRef = useRef(box);
  boxRef.current = box;

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    let last: Box | null = null;
    const measure = () => {
      const next = { w: Math.round(el.clientWidth) || DEFAULT_BOX.w, h: Math.round(el.clientHeight) || DEFAULT_BOX.h };
      if (last && last.w === next.w && last.h === next.h) return;
      const prev = last;
      last = next;
      if (prev) setView((v) => ({ ...v, x: v.x + (next.w - prev.w) / 2, y: v.y + (next.h - prev.h) / 2 }));
      setMeasured(next);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const [dragPos, setDragPos] = useState<{ id: string; p: Point } | null>(null);
  const posOf = (id: string) => (dragPos && dragPos.id === id ? dragPos.p : positions.get(id));

  const shown = useMemo(() => (visibleIds ? nodes.filter((n) => visibleIds.has(n.id)) : nodes), [nodes, visibleIds]);
  const shownEdges = useMemo(() => (visibleIds ? edges.filter((e) => visibleIds.has(e.from) && visibleIds.has(e.to)) : edges), [edges, visibleIds]);
  const shownPoints = () => shown.map((n) => posOf(n.id)).filter((p): p is Point => !!p);
  const pointsRef = useRef<Point[]>([]);
  pointsRef.current = shownPoints();

  const nodeSig = useMemo(() => nodes.map((n) => n.id).join('|'), [nodes]);
  const placedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!measured) return;
    const missing = nodes.filter((n) => !positions.has(n.id));
    if (missing.length === 0) return;
    const sig = missing.map((n) => n.id).join('|');
    if (placedFor.current === sig) return;
    placedFor.current = sig;
    const fixed = new Map<string, Point>();
    for (const n of nodes) {
      const p = positions.get(n.id);
      if (p) fixed.set(n.id, p);
    }
    const layout = forceLayout(
      nodes.map((n) => n.id),
      edges,
      { width: measured.w, height: measured.h, fixed },
    );
    onPlace(new Map(missing.map((n) => [n.id, layout.get(n.id)!])), 'auto');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeSig, measured, positions]);

  const fitted = useRef(false);
  useEffect(() => {
    if (!measured || fitted.current || shown.length === 0) return;
    if (shown.some((n) => !positions.has(n.id))) return;
    fitted.current = true;
    setView(fitView(shown.map((n) => positions.get(n.id)!), measured));
  }, [measured, positions, shown]);

  useEffect(() => {
    if (!fitSignal) return;
    const pts = shownPoints();
    if (pts.length === 0) return;
    const el = wrapRef.current;
    const bx = el && el.clientWidth > 0 && el.clientHeight > 0 ? { w: Math.round(el.clientWidth), h: Math.round(el.clientHeight) } : boxRef.current;
    setView(fitView(pts, bx));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitSignal]);

  useEffect(() => {
    if (!focusSignal || !focusId) return;
    const p = positions.get(focusId);
    if (!p) return;
    const bx = boxRef.current;
    setView((v) => {
      const k = Math.min(MAX_ZOOM, Math.max(v.k, 0.95));
      return clampView({ k, x: bx.w / 2 - p.x * k, y: bx.h / 2 - p.y * k }, pointsRef.current, bx);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusSignal]);

  useEffect(() => {
    if (!selectedId || !measured) return;
    const p = positions.get(selectedId);
    if (!p) return;
    const m = 80;
    setView((v) => {
      const sx = v.x + p.x * v.k;
      const sy = v.y + p.y * v.k;
      const dx = sx < m ? m - sx : sx > measured.w - m ? measured.w - m - sx : 0;
      const dy = sy < m ? m - sy : sy > measured.h - m ? measured.h - m - sy : 0;
      return dx || dy ? { ...v, x: v.x + dx, y: v.y + dy } : v;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, measured]);

  const focusSet = useMemo(() => {
    if (!selectedId) return null;
    const set = new Set([selectedId]);
    for (const e of shownEdges) {
      if (e.from === selectedId) set.add(e.to);
      if (e.to === selectedId) set.add(e.from);
    }
    return set;
  }, [selectedId, shownEdges]);

  const toWorld = (clientX: number, clientY: number) => {
    const p = clientToBox(svgRef.current!, box, clientX, clientY);
    return { x: (p.x - view.x) / view.k, y: (p.y - view.y) / view.k };
  };

  const zoomAt = useCallback((sx: number, sy: number, factor: number) => {
    const pts = pointsRef.current;
    const bx = boxRef.current;
    const lo = minZoomFor(pts, bx);
    setView((v) => {
      const k = Math.min(MAX_ZOOM, Math.max(lo, v.k * factor));
      const wx = (sx - v.x) / v.k;
      const wy = (sy - v.y) / v.k;
      return clampView({ k, x: sx - wx * k, y: sy - wy * k }, pts, bx);
    });
  }, []);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const { x: sx, y: sy } = clientToBox(svg, boxRef.current, e.clientX, e.clientY);
      const delta = -e.deltaY * (e.deltaMode === 1 ? 0.05 : e.deltaMode ? 1 : 0.002) * (e.ctrlKey ? 10 : 1);
      zoomAt(sx, sy, Math.pow(2, Math.max(-1, Math.min(1, delta))));
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  const drag = useRef<{ kind: 'pan' | 'node'; id?: string; sx: number; sy: number; moved: boolean; vx: number; vy: number; p?: Point } | null>(null);
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchDist = useRef<number | null>(null);

  const onBackgroundDown = (e: React.PointerEvent) => {
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      drag.current = null;
      const [a, b] = Array.from(pointers.current.values());
      pinchDist.current = Math.hypot(b.x - a.x, b.y - a.y);
      return;
    }
    if (pointers.current.size === 1) {
      pinchDist.current = null;
      drag.current = { kind: 'pan', sx: e.clientX, sy: e.clientY, moved: false, vx: view.x, vy: view.y };
    }
  };
  const onNodeDown = (e: React.PointerEvent, id: string) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    drag.current = { kind: 'node', id, sx: e.clientX, sy: e.clientY, moved: false, vx: 0, vy: 0 };
  };
  const onMove = (e: React.PointerEvent) => {
    if (pointers.current.has(e.pointerId)) {
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (pointers.current.size === 2 && svgRef.current) {
      const [a, b] = Array.from(pointers.current.values());
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      if (pinchDist.current && pinchDist.current > 0 && dist > 0) {
        const mid = clientToBox(svgRef.current, boxRef.current, (a.x + b.x) / 2, (a.y + b.y) / 2);
        zoomAt(mid.x, mid.y, dist / pinchDist.current);
      }
      pinchDist.current = dist;
      return;
    }
    if (pinchDist.current !== null) return;
    const d = drag.current;
    if (!d) return;
    const dxs = e.clientX - d.sx;
    const dys = e.clientY - d.sy;
    if (Math.abs(dxs) + Math.abs(dys) > 3) d.moved = true;
    if (!d.moved) return;
    if (d.kind === 'pan') {
      const { s } = clientToBox(svgRef.current!, box, e.clientX, e.clientY);
      setView((v) => clampView({ ...v, x: d.vx + dxs / s, y: d.vy + dys / s }, pointsRef.current, box));
    } else if (d.id) {
      const m = 28;
      const w = toWorld(e.clientX, e.clientY);
      d.p = {
        x: Math.min((box.w - m - view.x) / view.k, Math.max((m - view.x) / view.k, w.x)),
        y: Math.min((box.h - m - view.y) / view.k, Math.max((m - view.y) / view.k, w.y)),
      };
      setDragPos({ id: d.id, p: d.p });
    }
  };
  const onUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pinchDist.current !== null) {
      if (pointers.current.size < 2) {
        pinchDist.current = null;
        drag.current = null;
      }
      return;
    }
    const d = drag.current;
    drag.current = null;
    if (d && d.kind === 'node' && d.id) {
      if (!d.moved) onSelect(d.id);
      else if (d.p) onPlace(new Map([[d.id, d.p]]), 'drag');
      setDragPos(null);
    } else if (d && d.kind === 'pan' && !d.moved) onBackgroundClick?.();
  };

  const relayout = () => {
    const layout = forceLayout(
      nodes.map((n) => n.id),
      edges,
      { width: box.w, height: box.h },
    );
    const previous = new Map<string, Point>();
    for (const n of nodes) {
      const p = positions.get(n.id);
      if (p) previous.set(n.id, p);
    }
    onPlace(layout, 'relayout', previous);
    setView(fitView(shown.map((n) => layout.get(n.id)).filter((p): p is Point => !!p), box));
  };

  const hasHighlight = !!highlightIds && highlightIds.size > 0;
  const lo = minZoomFor(pointsRef.current, box);
  const hostOf = (raw?: string | null) => {
    if (!raw) return '';
    try {
      return new URL(raw).hostname.replace(/^www\./, '');
    } catch {
      return raw;
    }
  };

  return (
    <div ref={wrapRef} className={`${styles.canvasInner} ${styles.canvasCardsBg}`}>
      <div className={styles.mapTools}>
        <button type="button" className={styles.fitBtn} onClick={relayout} title="Tự xếp lại các thẻ trên bản đồ (có Hoàn tác)">
          Xếp lại
        </button>
        <button type="button" className={styles.fitBtn} onClick={() => setView(fitView(shownPoints(), box))} title="Đưa cả bản đồ vào vừa khung">
          Căn lại
        </button>
      </div>
      <svg
        ref={svgRef}
        className={styles.svg}
        viewBox={`0 0 ${box.w} ${box.h}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Bản đồ"
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <rect x={0} y={0} width={box.w} height={box.h} fill="transparent" onPointerDown={onBackgroundDown} style={{ cursor: 'grab' }} />
        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
          {shownEdges.map((e) => {
            const a = posOf(e.from);
            const b = posOf(e.to);
            if (!a || !b) return null;
            const dim =
              (hasHighlight && !(highlightIds!.has(e.from) && highlightIds!.has(e.to))) ||
              (!!selectedId && e.from !== selectedId && e.to !== selectedId);
            const hot = !!selectedId && (e.from === selectedId || e.to === selectedId);
            const mx = (a.x + b.x) / 2;
            const d = `M ${a.x} ${a.y} C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}`;
            return (
              <path
                key={e.id}
                d={d}
                fill="none"
                stroke={hot ? 'var(--primary-blue)' : 'var(--text-secondary)'}
                strokeWidth={hot ? 2.6 : 1.6}
                strokeDasharray={e.auto ? '3 4' : undefined}
                opacity={hot ? 0.92 : dim ? 0.1 : 0.55}
                style={{ pointerEvents: 'none' }}
              />
            );
          })}
          {shown.map((n) => {
            const p = posOf(n.id);
            if (!p) return null;
            const selected = n.id === selectedId;
            const dim = (hasHighlight && !highlightIds!.has(n.id)) || (!!focusSet && !focusSet.has(n.id));
            const visual = nodeVisualKey(n.type, n.kind);
            const accent = TYPE_COLOR[visual] ?? '#888';
            const done = n.status === 'DONE';
            const cardSub =
              n.type === 'TASK'
                ? done
                  ? 'Đã hoàn thành'
                  : n.dueDate
                    ? `Hạn ${formatDue(n.dueDate)}`
                    : 'Chưa có hạn'
                : n.type === 'EVENT'
                  ? n.startAt
                    ? formatDue(n.startAt)
                    : 'Sự kiện'
                  : n.type === 'DECK'
                    ? 'Bộ thẻ ôn tập'
                    : n.kind === 'diagram'
                      ? n.excerpt || 'Sơ đồ trực quan'
                      : n.excerpt || hostOf(n.url) || 'Chưa có nội dung…';

            return (
              <g
                key={n.id}
                data-node-title={n.title}
                data-node-type={n.type}
                data-node-kind={n.kind ?? undefined}
                data-selected={selected || undefined}
                transform={`translate(${p.x} ${p.y})`}
                opacity={dim ? 0.18 : 1}
                onPointerDown={(ev) => {
                  if ((ev.target as HTMLElement).closest('button, a')) return;
                  onNodeDown(ev, n.id);
                }}
                onDoubleClick={(ev) => {
                  ev.stopPropagation();
                  onOpenNode?.(n);
                }}
              >
                <foreignObject x={-112} y={-54} width={224} height={108} style={{ overflow: 'visible' }}>
                  <div
                    data-node-shape="true"
                    className={`${styles.mapCard} ${selected ? styles.mapCardSelected : ''} ${done ? styles.mapCardDone : ''}`}
                  >
                    <div className={styles.mapCardStripe} style={{ background: accent }} />
                    <div className={styles.mapCardInner}>
                      <div className={styles.mapCardHead}>
                        <span className={styles.mapCardType} style={{ color: accent }}>
                          {n.type === 'NOTE' && n.kind !== 'diagram' && n.url
                            ? `Ghi chú · ${resourceLabel(n.url)}${(n.sourceCount ?? 1) > 1 ? ` +${(n.sourceCount ?? 1) - 1}` : ''}`
                            : (TYPE_LABEL[visual] ?? visual)}
                        </span>
                        <button
                          type="button"
                          className={styles.mapCardOpen}
                          title="Mở mục"
                          aria-label={`Mở «${n.title}»`}
                          onClick={() => onOpenNode?.(n)}
                        >
                          <ExternalLink size={11} />
                        </button>
                      </div>
                      <div className={styles.mapCardTitleRow}>
                        {n.type === 'TASK' && onToggleTaskDone && (
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={done}
                            aria-label={done ? `Mở lại «${n.title}»` : `Đánh dấu xong «${n.title}»`}
                            className={`${styles.mapCardCheck} ${done ? styles.mapCardCheckDone : ''}`}
                            onClick={() => onToggleTaskDone(n)}
                          >
                            {done && <Check size={10} strokeWidth={3} />}
                          </button>
                        )}
                        <div className={styles.mapCardTitle}>{n.title}</div>
                      </div>
                      <div className={styles.mapCardBody}>{cardSub}</div>
                    </div>
                  </div>
                </foreignObject>
              </g>
            );
          })}
        </g>
      </svg>
      <div className={styles.zoomTools} role="group" aria-label="Phóng to, thu nhỏ">
        <button
          type="button"
          className={styles.zoomBtn}
          aria-label="Thu nhỏ"
          title="Thu nhỏ"
          disabled={view.k <= lo + 1e-3}
          onClick={() => zoomAt(box.w / 2, box.h / 2, 1 / 1.25)}
        >
          −
        </button>
        <span className={styles.zoomPct} aria-label="Mức phóng">{Math.round(view.k * 100)}%</span>
        <button
          type="button"
          className={styles.zoomBtn}
          aria-label="Phóng to"
          title="Phóng to"
          disabled={view.k >= MAX_ZOOM - 1e-3}
          onClick={() => zoomAt(box.w / 2, box.h / 2, 1.25)}
        >
          ＋
        </button>
      </div>
    </div>
  );
}
