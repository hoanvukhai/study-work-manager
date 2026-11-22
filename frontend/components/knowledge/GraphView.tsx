'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { forceLayout, Point } from '@/lib/graph-layout';
import type { GraphEdge, GraphNode } from '@/lib/knowledge-api';
import styles from './Knowledge.module.css';

export const TYPE_COLOR: Record<string, string> = {
  TASK: '#1a73e8',
  NOTE: '#e37400',
  EVENT: '#188038',
  REFERENCE: '#9334e6',
};

interface Props {
  nodes: GraphNode[];
  edges: GraphEdge[];
  selectedId?: string | null;
  highlightIds?: Set<string>;
  onSelect: (id: string) => void;
  /** Chế độ Nối (QD-57): điểm đầu đang chọn (vòng xanh, đường nét đứt theo con trỏ). */
  connectFrom?: string | null;
  /** Có thì bấm được vào đường (chế độ Nối: bỏ liên kết). */
  onEdgeClick?: (edge: GraphEdge) => void;
  /** Bấm vào chỗ trống (không kéo). */
  onBackgroundClick?: () => void;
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
const TYPE_LABEL: Record<string, string> = { NOTE: 'Ghi chú', TASK: 'Việc', EVENT: 'Sự kiện', REFERENCE: 'Tài liệu' };

/**
 * Hình của một mục (QD-58): việc là ô vuông bo góc, mục khác là chấm tròn. Khác cả hình lẫn màu, không chỉ dựa vào màu.
 * `r`: bán kính chấm; ô vuông nhỏ hơn chút cho cùng độ đậm.
 */
function NodeShape({ type, r, ...rest }: { type: string; r: number } & React.SVGAttributes<SVGElement>) {
  if (type === 'TASK') {
    const s = r * 0.9;
    return <rect x={-s} y={-s} width={s * 2} height={s * 2} rx={s * 0.3} {...rest} />;
  }
  return <circle r={r} {...rest} />;
}

/** Phóng/dịch để toàn bộ nút nằm vừa khung nhìn (chừa lề cho nhãn). */
function fitView(points: Map<string, Point>, box: Box): { x: number; y: number; k: number } {
  if (points.size === 0) return { x: 0, y: 0, k: 1 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  points.forEach((p) => {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  });
  const pad = 70;
  const w = Math.max(maxX - minX, 1);
  const h = Math.max(maxY - minY, 1);
  const k = Math.max(0.3, Math.min(1.6, (box.w - pad * 2) / w, (box.h - pad * 2) / h));
  return { k, x: box.w / 2 - ((minX + maxX) / 2) * k, y: box.h / 2 - ((minY + maxY) / 2) * k };
}

function trim(text: string, max = 22): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export default function GraphView({ nodes, edges, selectedId, highlightIds, onSelect, connectFrom, onEdgeClick, onBackgroundClick }: Props) {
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
  const [positions, setPositions] = useState<Map<string, Point>>(new Map());
  const [hoverEdge, setHoverEdge] = useState<string | null>(null);
  /** Con trỏ (toạ độ bản đồ) để vẽ đường nét đứt từ điểm đầu khi đang nối. */
  const [pointer, setPointer] = useState<Point | null>(null);
  useEffect(() => setPointer(null), [connectFrom]);

  // Tính lại bố cục khi tập nút đổi. Chỉ thêm / bớt đường (nối trên bản đồ) thì giữ nguyên chỗ các chấm, không nhảy.
  const nodeSig = useMemo(() => nodes.map((n) => n.id).join('|'), [nodes]);
  const laidOutFor = useRef<string | null>(null);
  useEffect(() => {
    if (!measured || laidOutFor.current === nodeSig) return;
    laidOutFor.current = nodeSig;
    const layout = forceLayout(nodes.map((n) => n.id), edges, { width: measured.w, height: measured.h });
    setPositions(layout);
    setView(fitView(layout, measured));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeSig, measured]);

  const degree = useMemo(() => {
    const d = new Map<string, number>();
    for (const e of edges) {
      d.set(e.from, (d.get(e.from) ?? 0) + 1);
      d.set(e.to, (d.get(e.to) ?? 0) + 1);
    }
    return d;
  }, [edges]);

  // Chuyển toạ độ màn hình → toạ độ bản đồ (trước phép dịch, phóng của `view`)
  const toWorld = (clientX: number, clientY: number) => {
    const p = clientToBox(svgRef.current!, box, clientX, clientY);
    return { x: (p.x - view.x) / view.k, y: (p.y - view.y) / view.k };
  };

  // Cuộn chuột để phóng to/thu nhỏ quanh con trỏ (cần listener không-passive để chặn cuộn trang)
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const { x: sx, y: sy } = clientToBox(svg, boxRef.current, e.clientX, e.clientY);
      setView((v) => {
        const k = Math.min(4, Math.max(0.3, v.k * (e.deltaY < 0 ? 1.12 : 1 / 1.12)));
        const wx = (sx - v.x) / v.k;
        const wy = (sy - v.y) / v.k;
        return { k, x: sx - wx * k, y: sy - wy * k };
      });
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, []);

  // Kéo nền để dịch chuyển; kéo nút để di chuyển nút
  const drag = useRef<{ kind: 'pan' | 'node'; id?: string; sx: number; sy: number; moved: boolean; vx: number; vy: number } | null>(null);

  const onBackgroundDown = (e: React.PointerEvent) => {
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    drag.current = { kind: 'pan', sx: e.clientX, sy: e.clientY, moved: false, vx: view.x, vy: view.y };
  };
  const onNodeDown = (e: React.PointerEvent, id: string) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    drag.current = { kind: 'node', id, sx: e.clientX, sy: e.clientY, moved: false, vx: 0, vy: 0 };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (connectFrom && !d) setPointer(toWorld(e.clientX, e.clientY));
    if (!d) return;
    const dxs = e.clientX - d.sx;
    const dys = e.clientY - d.sy;
    if (Math.abs(dxs) + Math.abs(dys) > 3) d.moved = true;
    if (!d.moved) return;
    if (d.kind === 'pan') {
      const { s } = clientToBox(svgRef.current!, box, e.clientX, e.clientY);
      setView((v) => ({ ...v, x: d.vx + dxs / s, y: d.vy + dys / s }));
    } else if (d.id) {
      const p = toWorld(e.clientX, e.clientY);
      setPositions((prev) => new Map(prev).set(d.id!, p));
    }
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d && d.kind === 'node' && !d.moved && d.id) onSelect(d.id);
    else if (d && d.kind === 'pan' && !d.moved) onBackgroundClick?.();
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

  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const typesShown = useMemo(() => ['NOTE', 'TASK', 'EVENT', 'REFERENCE'].filter((t) => nodes.some((n) => n.type === t)), [nodes]);
  const hasHighlight = !!highlightIds && highlightIds.size > 0;
  const showAllLabels = view.k >= 0.9 || nodes.length <= 40;

  return (
    <div ref={wrapRef} style={{ position: 'relative', width: '100%', height: '100%' }}>
    <button type="button" className={styles.fitBtn} onClick={() => setView(fitView(positions, box))}>
      Căn lại
    </button>
    <svg
      ref={svgRef}
      className={styles.svg}
      viewBox={`0 0 ${box.w} ${box.h}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Bản đồ"
      onPointerMove={onMove}
      onPointerUp={onUp}
    >
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--text-secondary)" />
        </marker>
      </defs>
      <rect x={0} y={0} width={box.w} height={box.h} fill="transparent" onPointerDown={onBackgroundDown} style={{ cursor: 'grab' }} />
      <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
        {edges.map((e) => {
          const a = positions.get(e.from);
          const b = positions.get(e.to);
          if (!a || !b) return null;
          const dim = hasHighlight && !(highlightIds!.has(e.from) && highlightIds!.has(e.to));
          // Mũi tên chỉ còn cho Mốc → việc (PARENT_OF); «Đang chờ» đã bỏ (QD-48)
          const hasArrow = e.relationType === 'PARENT_OF';
          const end = hasArrow ? endAt(a.x, a.y, b.x, b.y, e.to) : b;
          const hot = !!onEdgeClick && hoverEdge === e.id;
          return (
            <g key={e.id}>
              <line
                x1={a.x}
                y1={a.y}
                x2={end.x}
                y2={end.y}
                stroke={hot ? 'var(--danger)' : 'var(--text-secondary)'}
                strokeWidth={hot ? 2.4 : e.relationType === 'PARENT_OF' ? 2.4 : 1.2}
                strokeDasharray={e.auto ? '2 3' : undefined}
                markerEnd={hasArrow ? 'url(#arrow)' : undefined}
                opacity={hot ? 1 : dim ? 0.08 : 0.55}
                style={{ pointerEvents: 'none' }}
              />
              {onEdgeClick && (
                // Vùng bấm rộng, trong suốt: bấm để bỏ liên kết
                <line
                  data-edge-id={e.id}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="transparent"
                  strokeWidth={14 / view.k}
                  style={{ cursor: 'pointer' }}
                  onPointerEnter={() => setHoverEdge(e.id)}
                  onPointerLeave={() => setHoverEdge((h) => (h === e.id ? null : h))}
                  onPointerDown={(ev) => ev.stopPropagation()}
                  onClick={() => onEdgeClick(e)}
                >
                  <title>Bấm để bỏ liên kết</title>
                </line>
              )}
            </g>
          );
        })}
        {connectFrom && pointer && positions.get(connectFrom) && (
          <line
            x1={positions.get(connectFrom)!.x}
            y1={positions.get(connectFrom)!.y}
            x2={pointer.x}
            y2={pointer.y}
            stroke="var(--primary-blue)"
            strokeWidth={2 / view.k}
            strokeDasharray="6 5"
            style={{ pointerEvents: 'none' }}
          />
        )}
        {nodes.map((n) => {
          const p = positions.get(n.id);
          if (!p) return null;
          const deg = degree.get(n.id) ?? 0;
          const r = 7 + Math.min(8, deg * 1.5);
          const selected = n.id === selectedId;
          const dim = hasHighlight && !highlightIds!.has(n.id);
          const showLabel = showAllLabels || selected || hoverId === n.id || (hasHighlight && highlightIds!.has(n.id));
          return (
            <g
              key={n.id}
              data-node-title={n.title}
              data-node-type={n.type}
              transform={`translate(${p.x} ${p.y})`}
              opacity={dim ? 0.15 : 1}
              style={{ cursor: 'pointer' }}
              onPointerDown={(ev) => onNodeDown(ev, n.id)}
              onPointerEnter={() => setHoverId(n.id)}
              onPointerLeave={() => setHoverId((h) => (h === n.id ? null : h))}
            >
              <title>{n.title}</title>
              {connectFrom === n.id && <NodeShape type={n.type} r={r + 5} fill="none" stroke="var(--primary-blue)" strokeWidth={3} data-connect-from="true" />}
              <NodeShape
                type={n.type}
                r={r}
                data-node-shape="true"
                fill={TYPE_COLOR[n.type] ?? '#888'}
                stroke={selected ? 'var(--text-primary)' : 'var(--surface)'}
                strokeWidth={selected ? 3 : 2}
                opacity={n.status === 'DONE' || n.status === 'CANCELLED' ? 0.45 : 1}
              />
              {showLabel && (
                <text y={r + 13} textAnchor="middle" className={styles.nodeLabel}>
                  {trim(nodeById.get(n.id)!.title)}
                </text>
              )}
            </g>
          );
        })}
      </g>
    </svg>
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
