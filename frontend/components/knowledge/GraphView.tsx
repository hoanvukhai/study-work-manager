'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ExternalLink } from 'lucide-react';
import { forceLayout, Point } from '@/lib/graph-layout';
import { formatDue } from '@/lib/datetime';
import { resourceLabel } from '@/lib/link-source';
import type { GraphEdge, GraphNode } from '@/lib/knowledge-api';
import { safeHref } from '@/lib/safe-url';
import styles from './Knowledge.module.css';

export const TYPE_COLOR: Record<string, string> = {
  TASK: '#1a73e8',
  NOTE: '#e37400',
  LINK: '#0891b2',
  DIAGRAM: '#db2777',
  EVENT: '#188038',
  // Bộ thẻ của khu Học tập (QD-66)
  DECK: '#8430ce',
};

/** Khoá hiển thị trên Bản đồ: phân biệt Ghi chú chữ (NOTE), Liên kết (LINK) và Sơ đồ (DIAGRAM). */
export function nodeVisualKey(type: string, kind?: 'link' | 'diagram' | null): string {
  if (type === 'NOTE' && kind === 'diagram') return 'DIAGRAM';
  if (type === 'NOTE' && kind === 'link') return 'LINK';
  return type;
}

/** Vì sao vị trí đổi (QD-59): mục mới tự đặt, chấm vừa kéo, hoặc bấm «Xếp lại». */
export type PlaceReason = 'auto' | 'drag' | 'relayout';

interface Props {
  /** Mọi mục của bản đồ, kể cả đang ẩn vì lọc: mục nào cũng có chỗ, lọc chỉ ẩn hiện nên các chấm không nhảy (QD-59). */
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
  /** Mục đang chọn (QD-65): vòng xanh; nó và các mục nối với nó rõ, phần còn lại mờ. */
  selectedId?: string | null;
  /** Mục khớp ô tìm: rõ, phần còn lại mờ. */
  highlightIds?: Set<string>;
  onSelect: (id: string) => void;
  /** Đổi `focusSignal` thì đưa `focusId` vào giữa khung (chọn từ ô tìm, từ danh sách liên kết). */
  focusId?: string | null;
  focusSignal?: number;
  /** Bấm vào chỗ trống (không kéo). */
  onBackgroundClick?: () => void;
  /** Chế độ hiển thị: `dots` (mạng chấm tổng quan) hoặc `cards` (bảng thẻ trực quan kiểu Obsidian Canvas). */
  displayMode?: 'dots' | 'cards';
  /** Đánh dấu xong / mở lại việc trực tiếp trên khối thẻ ở chế độ Bảng thẻ. */
  onToggleTaskDone?: (node: GraphNode) => void;
  /** Nhấp đúp khối thẻ để mở nhanh mục. */
  onOpenNode?: (node: GraphNode) => void;
}

/** Cỡ khung vẽ khi chưa đo được khung (vd đang ẩn). Đo được thì khung vẽ khớp đúng cỡ khung: 1 đơn vị = 1 điểm ảnh. */
const DEFAULT_BOX: Box = { w: 1000, h: 700 };
interface Box {
  w: number;
  h: number;
}

/**
 * Toạ độ màn hình → toạ độ khung vẽ (viewBox). Thường khung vẽ khớp cỡ khung nên chỉ là trừ góc trên trái; vẫn tính
 * phần lề của `meet` (hình thu đều, đặt giữa) cho đúng cả lúc khung vừa đổi cỡ mà khung vẽ chưa kịp đổi theo.
 * `s`: số điểm ảnh của một đơn vị vẽ.
 */
function clientToBox(svg: SVGSVGElement, box: Box, clientX: number, clientY: number) {
  const rect = svg.getBoundingClientRect();
  const s = Math.min(rect.width / box.w, rect.height / box.h) || 1;
  return {
    x: (clientX - rect.left - (rect.width - box.w * s) / 2) / s,
    y: (clientY - rect.top - (rect.height - box.h * s) / 2) / s,
    s,
  };
}

/** Tên loại mục trong chú giải. */
const TYPE_LABEL: Record<string, string> = {
  NOTE: 'Ghi chú',
  LINK: 'Liên kết web',
  DIAGRAM: 'Sơ đồ',
  TASK: 'Việc',
  EVENT: 'Sự kiện',
  DECK: 'Bộ thẻ',
};

/**
 * Hình của một mục: ghi chú chấm tròn, liên kết vòng tròn lồng, sơ đồ ngũ giác/bát giác, việc ô vuông bo góc,
 * sự kiện hình thoi, bộ thẻ lục giác. Khác cả hình lẫn màu, không chỉ dựa vào màu.
 */
function NodeShape({ type, r, ...rest }: { type: string; r: number } & React.SVGAttributes<SVGElement>) {
  if (type === 'TASK') {
    const s = r * 0.9;
    return <rect x={-s} y={-s} width={s * 2} height={s * 2} rx={s * 0.3} {...rest} />;
  }
  if (type === 'EVENT') {
    const d = r * 1.2;
    return <path d={`M0 ${-d} L${d} 0 L0 ${d} L${-d} 0 Z`} strokeLinejoin="round" {...rest} />;
  }
  if (type === 'DECK') {
    const h = r * 1.1;
    const v = h * 0.866;
    return <path d={`M${h} 0 L${h / 2} ${v} L${-h / 2} ${v} L${-h} 0 L${-h / 2} ${-v} L${h / 2} ${-v} Z`} strokeLinejoin="round" {...rest} />;
  }
  if (type === 'DIAGRAM') {
    const k = r * 1.12;
    const pts = Array.from({ length: 5 }, (_, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      return `${(Math.cos(a) * k).toFixed(2)} ${(Math.sin(a) * k).toFixed(2)}`;
    }).join(' L');
    return <path d={`M${pts} Z`} strokeLinejoin="round" {...rest} />;
  }
  if (type === 'LINK') {
    const rx = r * 1.22;
    const ry = r * 0.86;
    return <rect x={-rx} y={-ry} width={rx * 2} height={ry * 2} rx={ry} {...rest} />;
  }
  return <circle r={r} {...rest} />;
}

/**
 * Giới hạn phóng (QD-60). Ở 100%: chữ nhãn 12 điểm ảnh, chấm bán kính 7–15.
 * - Tối đa 300% (chữ 36, chấm tới 45): đủ đọc nhãn, tách chấm dính nhau; to hơn chỉ còn thấy vài chấm.
 * - Tối thiểu 30% (chấm còn 2–4,5, vẫn thấy hình bản đồ); bản đồ rộng hơn khung ở 30% (vd xếp trên máy tính, mở trên
 *   điện thoại) thì thấp hơn, tới mức vừa khung, để luôn xem được toàn bộ.
 * - Dưới 60% chữ còn dưới 7 điểm ảnh: ẩn nhãn, rê chuột mới hiện (hiện đúng cỡ 12).
 */
const MAX_ZOOM = 3;
const MIN_ZOOM = 0.3;
const LABEL_ZOOM = 0.6;
/** Lề chừa cho nhãn khi căn vừa khung. */
const FIT_PAD = 70;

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

/** Mức phóng để các điểm (hoặc khối thẻ 224×108) vừa khung, chưa giới hạn. */
function fitScale(points: Point[], box: Box, cards = false): number {
  const b = bounds(points);
  if (!b) return 1;
  const padX = cards ? 132 : FIT_PAD;
  const padY = cards ? 76 : FIT_PAD;
  const spanX = Math.max(b.maxX - b.minX + (cards ? 240 : 0), 1);
  const spanY = Math.max(b.maxY - b.minY + (cards ? 124 : 0), 1);
  return Math.min((box.w - padX * 2) / spanX, (box.h - padY * 2) / spanY);
}

/** Mức thu nhỏ tối thiểu: 30%, hoặc thấp hơn nếu 30% chưa vừa khung. */
function minZoomFor(points: Point[], box: Box, cards = false): number {
  return Math.max(0.02, Math.min(MIN_ZOOM, fitScale(points, box, cards)));
}

/** Phóng/dịch để các điểm hoặc khối thẻ nằm vừa khung nhìn; «Căn lại» phóng to nhất 160% (chấm) / 110% (thẻ). */
function fitView(points: Point[], box: Box, cards = false): { x: number; y: number; k: number } {
  const b = bounds(points);
  if (!b) return { x: 0, y: 0, k: 1 };
  const maxK = cards ? 1.1 : 1.6;
  const k = Math.max(minZoomFor(points, box, cards), Math.min(maxK, fitScale(points, box, cards)));
  return { k, x: box.w / 2 - ((b.minX + b.maxX) / 2) * k, y: box.h / 2 - ((b.minY + b.maxY) / 2) * k };
}

/**
 * Giới hạn kéo nền (QD-60): giữa khung luôn nằm trong vùng bản đồ (vùng bao các chấm, nới thêm 1/4 khung mỗi phía),
 * nên kéo tới đâu cũng còn thấy bản đồ, không trôi mất.
 */
function clampView(v: { x: number; y: number; k: number }, points: Point[], box: Box) {
  const b = bounds(points);
  if (!b) return v;
  const x = Math.min(box.w * 0.75 - b.minX * v.k, Math.max(box.w * 0.25 - b.maxX * v.k, v.x));
  const y = Math.min(box.h * 0.75 - b.minY * v.k, Math.max(box.h * 0.25 - b.maxY * v.k, v.y));
  return x === v.x && y === v.y ? v : { ...v, x, y };
}

function trim(text: string, max = 22): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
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
  displayMode = 'dots',
  onToggleTaskDone,
  onOpenNode,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  // Khung vẽ khớp đúng cỡ khung trên màn hình (QD-58): chuột, kéo, phóng to bám đúng chỗ, bản đồ dùng hết bề ngang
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
      // Khung đổi cỡ (thu phóng cửa sổ…): giữ phần đang xem ở giữa
      if (prev) setView((v) => ({ ...v, x: v.x + (next.w - prev.w) / 2, y: v.y + (next.h - prev.h) / 2 }));
      setMeasured(next);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [hoverId, setHoverId] = useState<string | null>(null);
  /** Chấm đang kéo: vị trí tạm, thả tay mới lưu (QD-59). */
  const [dragPos, setDragPos] = useState<{ id: string; p: Point } | null>(null);
  const posOf = (id: string) => (dragPos && dragPos.id === id ? dragPos.p : positions.get(id));

  const shown = useMemo(() => (visibleIds ? nodes.filter((n) => visibleIds.has(n.id)) : nodes), [nodes, visibleIds]);
  const shownEdges = useMemo(() => (visibleIds ? edges.filter((e) => visibleIds.has(e.from) && visibleIds.has(e.to)) : edges), [edges, visibleIds]);
  const shownPoints = () => shown.map((n) => posOf(n.id)).filter((p): p is Point => !!p);
  /** Các chấm đang hiện (cho giới hạn phóng, kéo trong trình nghe cuộn chỉ gắn một lần). */
  const pointsRef = useRef<Point[]>([]);
  pointsRef.current = shownPoints();

  // Mục chưa có chỗ: tự đặt quanh các mục đã có chỗ (chưa mục nào có: xếp cả bản đồ theo cỡ khung), rồi báo lên để lưu.
  // Xếp cả mục đang ẩn vì lọc, nên bật tắt lọc không làm các chấm nhảy.
  const nodeSig = useMemo(() => nodes.map((n) => n.id).join('|'), [nodes]);
  const placedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!measured) return;
    const missing = nodes.filter((n) => !positions.has(n.id));
    if (missing.length === 0) return;
    const sig = missing.map((n) => n.id).join('|');
    if (placedFor.current === sig) return; // đã báo, đang chờ nơi gọi cập nhật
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

  // Căn cho vừa khung một lần, khi mọi chấm đang hiện đã có chỗ; sau đó giữ nguyên (thêm mục, bật tắt lọc không làm khung nhảy)
  const fitted = useRef(false);
  useEffect(() => {
    if (!measured || fitted.current || shown.length === 0) return;
    if (shown.some((n) => !positions.has(n.id))) return;
    fitted.current = true;
    setView(fitView(shown.map((n) => positions.get(n.id)!), measured));
  }, [measured, positions, shown]);
  // Nơi gọi xin căn lại (vd sau khi hoàn tác «Xếp lại», hoặc vừa mở khung bên phải ở chế độ nối)
  useEffect(() => {
    if (!fitSignal) return;
    const pts = shownPoints();
    if (pts.length === 0) return;
    const el = wrapRef.current;
    const bx = el && el.clientWidth > 0 && el.clientHeight > 0 ? { w: Math.round(el.clientWidth), h: Math.round(el.clientHeight) } : boxRef.current;
    setView(fitView(pts, bx));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitSignal]);

  // Đưa một mục vào giữa khung (chọn từ ô tìm, từ danh sách liên kết): phóng ít nhất 100% cho đọc được nhãn
  useEffect(() => {
    if (!focusSignal || !focusId) return;
    const p = positions.get(focusId);
    if (!p) return;
    const bx = boxRef.current;
    setView((v) => {
      const k = Math.min(MAX_ZOOM, Math.max(v.k, 1));
      return clampView({ k, x: bx.w / 2 - p.x * k, y: bx.h / 2 - p.y * k }, pointsRef.current, bx);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusSignal]);

  // Mục đang chọn luôn nằm trong khung (vd khung bên phải vừa mở làm bản đồ hẹp lại): dịch vừa đủ, không phóng
  useEffect(() => {
    if (!selectedId || !measured) return;
    const p = positions.get(selectedId);
    if (!p) return;
    const m = 60;
    setView((v) => {
      const sx = v.x + p.x * v.k;
      const sy = v.y + p.y * v.k;
      const dx = sx < m ? m - sx : sx > measured.w - m ? measured.w - m - sx : 0;
      const dy = sy < m ? m - sy : sy > measured.h - m ? measured.h - m - sy : 0;
      return dx || dy ? { ...v, x: v.x + dx, y: v.y + dy } : v;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, measured]);

  /** Mục đang chọn và các mục nối với nó (rõ); còn lại mờ. */
  const focusSet = useMemo(() => {
    if (!selectedId) return null;
    const set = new Set([selectedId]);
    for (const e of shownEdges) {
      if (e.from === selectedId) set.add(e.to);
      if (e.to === selectedId) set.add(e.from);
    }
    return set;
  }, [selectedId, shownEdges]);

  const degree = useMemo(() => {
    const d = new Map<string, number>();
    for (const e of shownEdges) {
      d.set(e.from, (d.get(e.from) ?? 0) + 1);
      d.set(e.to, (d.get(e.to) ?? 0) + 1);
    }
    return d;
  }, [shownEdges]);

  // Chuyển toạ độ màn hình → toạ độ bản đồ (trước phép dịch, phóng của `view`)
  const toWorld = (clientX: number, clientY: number) => {
    const p = clientToBox(svgRef.current!, box, clientX, clientY);
    return { x: (p.x - view.x) / view.k, y: (p.y - view.y) / view.k };
  };

  /** Phóng quanh một điểm của khung vẽ, trong giới hạn (QD-60). */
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

  // Cuộn chuột để phóng to/thu nhỏ quanh con trỏ (cần listener không-passive để chặn cuộn trang).
  // Phóng theo độ dài lần cuộn (như d3): con lăn khoảng 15% một nấc, bàn di chuột laptop mượt; chụm hai ngón (ctrl) nhanh hơn.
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

  // Kéo nền để dịch chuyển; hai ngón trên nền để chụm/mở phóng quanh điểm giữa (BD-1); kéo nút để di chuyển nút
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
      // Chỉ thả trong khung đang thấy, cách mép 20 điểm ảnh (QD-60): không lỡ tay đưa chấm ra ngoài
      const m = 20;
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

  /** «Xếp lại»: tự xếp cả bản đồ (cả mục đang ẩn) theo cỡ khung; nơi gọi lưu và cho hoàn tác. */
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

  const radiusOf = (id: string) => 7 + Math.min(8, (degree.get(id) ?? 0) * 1.5);
  /** Cạnh có mũi tên dừng ở mép nút đích (không chui vào dưới hình tròn của nút). */
  const endAt = (x1: number, y1: number, x2: number, y2: number, targetId: string) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const cut = radiusOf(targetId) + 3;
    return { x: x2 - (dx / len) * cut, y: y2 - (dy / len) * cut };
  };

  const typesShown = useMemo(
    () => ['NOTE', 'LINK', 'DIAGRAM', 'TASK', 'EVENT', 'DECK'].filter((t) => shown.some((n) => nodeVisualKey(n.type, n.kind) === t)),
    [shown],
  );
  const hasHighlight = !!highlightIds && highlightIds.size > 0;
  const showAllLabels = view.k >= LABEL_ZOOM && (view.k >= 0.9 || shown.length <= 40);
  /** Nhãn hiện khi rê chuột lúc thu nhỏ dưới 60%: phóng chữ lên để trên màn hình vẫn cỡ 12. */
  const labelBoost = view.k < LABEL_ZOOM ? 1 / view.k : 1;
  const isCards = displayMode === 'cards';
  const prevModeRef = useRef(displayMode);
  useEffect(() => {
    if (prevModeRef.current === displayMode) return;
    prevModeRef.current = displayMode;
    setView(fitView(shownPoints(), boxRef.current, displayMode === 'cards'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayMode]);

  const lo = minZoomFor(pointsRef.current, box, isCards);
  const hostOf = (raw?: string | null) => {
    if (!raw) return '';
    try {
      return new URL(raw).hostname.replace(/^www\./, '');
    } catch {
      return raw;
    }
  };

  return (
    <div ref={wrapRef} className={`${styles.canvasInner} ${isCards ? styles.canvasCardsBg : styles.canvasDotsBg}`}>
    <div className={styles.mapTools}>
      <button type="button" className={styles.fitBtn} onClick={relayout} title="Tự xếp lại cả bản đồ (có Hoàn tác)">
        Xếp lại
      </button>
      <button type="button" className={styles.fitBtn} onClick={() => setView(fitView(shownPoints(), box, isCards))} title="Đưa cả bản đồ vào vừa khung">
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
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--text-secondary)" />
        </marker>
      </defs>
      <rect x={0} y={0} width={box.w} height={box.h} fill="transparent" onPointerDown={onBackgroundDown} style={{ cursor: 'grab' }} />
      <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
        {shownEdges.map((e) => {
          const a = posOf(e.from);
          const b = posOf(e.to);
          if (!a || !b) return null;
          const dim =
            (hasHighlight && !(highlightIds!.has(e.from) && highlightIds!.has(e.to))) || (!!selectedId && e.from !== selectedId && e.to !== selectedId);
          const hot = !!selectedId && (e.from === selectedId || e.to === selectedId);
          if (isCards) {
            const mx = (a.x + b.x) / 2;
            const d = `M ${a.x} ${a.y} C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}`;
            return (
              <path
                key={e.id}
                d={d}
                fill="none"
                stroke={hot ? 'var(--primary-blue)' : 'var(--text-secondary)'}
                strokeWidth={hot ? 2.6 : 1.5}
                strokeDasharray={e.auto ? '3 4' : undefined}
                opacity={hot ? 0.92 : dim ? 0.1 : 0.52}
                style={{ pointerEvents: 'none' }}
              />
            );
          }
          return (
            <line
              key={e.id}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={hot ? 'var(--primary-blue)' : 'var(--text-secondary)'}
              strokeWidth={hot ? 2.4 : 1.2}
              strokeDasharray={e.auto ? '2 3' : undefined}
              opacity={hot ? 0.9 : dim ? 0.08 : 0.55}
              style={{ pointerEvents: 'none' }}
            />
          );
        })}
        {shown.map((n) => {
          const p = posOf(n.id);
          if (!p) return null;
          const deg = degree.get(n.id) ?? 0;
          const r = 7 + Math.min(8, deg * 1.5);
          const selected = n.id === selectedId;
          const dim = (hasHighlight && !highlightIds!.has(n.id)) || (!!focusSet && !focusSet.has(n.id));
          const showLabel =
            showAllLabels || selected || hoverId === n.id || (hasHighlight && highlightIds!.has(n.id)) || (!!focusSet && focusSet.has(n.id));
          const visual = nodeVisualKey(n.type, n.kind);
          const accent = TYPE_COLOR[visual] ?? '#888';

          if (isCards) {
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
                    : n.kind === 'link'
                      ? n.excerpt || hostOf(n.url) || 'Liên kết ngoài'
                      : n.excerpt || (n.kind === 'diagram' ? 'Sơ đồ tư duy' : 'Chưa có nội dung…');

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
                onPointerEnter={() => setHoverId(n.id)}
                onPointerLeave={() => setHoverId((h) => (h === n.id ? null : h))}
              >
                <foreignObject x={-112} y={-54} width={224} height={108} style={{ overflow: 'visible' }}>
                  <div className={`${styles.mapCard} ${selected ? styles.mapCardSelected : ''} ${done ? styles.mapCardDone : ''}`}>
                    <div className={styles.mapCardStripe} style={{ background: accent }} />
                    <div className={styles.mapCardInner}>
                      <div className={styles.mapCardHead}>
                        <span className={styles.mapCardType} style={{ color: accent }}>
                          {n.kind === 'link' ? resourceLabel(n.url) : (TYPE_LABEL[visual] ?? visual)}
                        </span>
                        {n.kind === 'link' && n.url ? (
                          <a
                            href={safeHref(n.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.mapCardOpen}
                            title="Mở liên kết"
                            aria-label={`Mở liên kết «${n.title}»`}
                          >
                            <ExternalLink size={11} />
                          </a>
                        ) : (
                          <button
                            type="button"
                            className={styles.mapCardOpen}
                            title="Mở mục"
                            aria-label={`Mở «${n.title}»`}
                            onClick={() => onOpenNode?.(n)}
                          >
                            <ExternalLink size={11} />
                          </button>
                        )}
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
          }

          return (
            <g
              key={n.id}
              data-node-title={n.title}
              data-node-type={n.type}
              data-node-kind={n.kind ?? undefined}
              data-selected={selected || undefined}
              transform={`translate(${p.x} ${p.y})`}
              opacity={dim ? 0.15 : 1}
              style={{ cursor: 'pointer' }}
              onPointerDown={(ev) => onNodeDown(ev, n.id)}
              onPointerEnter={() => setHoverId(n.id)}
              onPointerLeave={() => setHoverId((h) => (h === n.id ? null : h))}
            >
              <title>{n.title}</title>
              {selected && <NodeShape type={visual} r={r + 5} fill="none" stroke="var(--primary-blue)" strokeWidth={3} />}
              <NodeShape
                type={visual}
                r={r}
                data-node-shape="true"
                fill={accent}
                stroke="var(--map-canvas-bg, var(--surface))"
                strokeWidth={2}
                opacity={n.status === 'DONE' || n.status === 'CANCELLED' ? 0.45 : 1}
              />
              {showLabel && (
                <text
                  y={r + 13 * labelBoost}
                  textAnchor="middle"
                  className={styles.nodeLabel}
                  style={labelBoost > 1 ? { fontSize: 12 * labelBoost, strokeWidth: 3 * labelBoost } : undefined}
                >
                  {trim(n.title)}
                </text>
              )}
            </g>
          );
        })}
      </g>
    </svg>
    <div className={styles.zoomTools} role="group" aria-label="Phóng to, thu nhỏ">
      <button type="button" className={styles.zoomBtn} aria-label="Thu nhỏ" title="Thu nhỏ" disabled={view.k <= lo + 1e-3} onClick={() => zoomAt(box.w / 2, box.h / 2, 1 / 1.25)}>
        −
      </button>
      <span className={styles.zoomPct} aria-label="Mức phóng">{Math.round(view.k * 100)}%</span>
      <button type="button" className={styles.zoomBtn} aria-label="Phóng to" title="Phóng to" disabled={view.k >= MAX_ZOOM - 1e-3} onClick={() => zoomAt(box.w / 2, box.h / 2, 1.25)}>
        ＋
      </button>
    </div>
    <div className={styles.legend} aria-label="Chú giải">
      {typesShown.map((t) => (
        <span key={t}>
          <svg width="12" height="12" viewBox="-6 -6 12 12" aria-hidden="true">
            <NodeShape type={t} r={5} fill={TYPE_COLOR[t] ?? '#888'} />
          </svg>
          {TYPE_LABEL[t] ?? t}
        </span>
      ))}
      <span><i style={{ background: 'var(--text-secondary)', opacity: 0.6 }} /> Liên kết</span>
    </div>
    </div>
  );
}
