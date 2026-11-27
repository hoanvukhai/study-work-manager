'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Circle,
  Diamond,
  Download,
  Maximize2,
  MousePointer2,
  Pencil,
  Redo2,
  Square,
  StickyNote,
  Trash2,
  Type,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BOARD_COLORS,
  nextShapeId,
  parseWhiteboard,
  penPathD,
  serializeWhiteboard,
  whiteboardToSvg,
  type ShapeKind,
  type WhiteboardDoc,
  type WhiteboardShape,
} from '@/lib/whiteboard';
import { downloadText, noteFileName } from '@/lib/note-export';
import styles from './WhiteboardEditor.module.css';

type Tool = 'select' | ShapeKind;

const TOOLS: { id: Tool; label: string; icon: React.ReactNode }[] = [
  { id: 'select', label: 'Chọn', icon: <MousePointer2 size={14} /> },
  { id: 'rect', label: 'Khối', icon: <Square size={14} /> },
  { id: 'diamond', label: 'Điều kiện', icon: <Diamond size={14} /> },
  { id: 'ellipse', label: 'Tròn', icon: <Circle size={14} /> },
  { id: 'sticky', label: 'Giấy nhớ', icon: <StickyNote size={14} /> },
  { id: 'text', label: 'Chữ', icon: <Type size={14} /> },
  { id: 'arrow', label: 'Mũi tên', icon: <ArrowRight size={14} /> },
  { id: 'pen', label: 'Vẽ tay', icon: <Pencil size={14} /> },
];

interface Props {
  value: string;
  title: string;
  onChange: (serialized: string) => void;
  /** Đồng bộ trạng thái Hoàn tác/Làm lại lên thanh trên của trang soạn thảo. */
  onHistoryChange?: (history: { canUndo: boolean; canRedo: boolean; undo: () => void; redo: () => void }) => void;
}

/** Bảng vẽ tự do & Lưu đồ (Whiteboard #2): vẽ khối, lưu đồ, giấy nhớ, mũi tên, vẽ tay, sửa chữ trực tiếp, xuất SVG. */
export default function WhiteboardEditor({ value, title, onChange, onHistoryChange }: Props) {
  const [doc, setDoc] = useState<WhiteboardDoc>(() => parseWhiteboard(value));
  const [tool, setTool] = useState<Tool>('select');
  const [color, setColor] = useState<string>(BOARD_COLORS[0]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');
  const [past, setPast] = useState<WhiteboardDoc[]>([]);
  const [future, setFuture] = useState<WhiteboardDoc[]>([]);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);

  const stageRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pinchActiveRef = useRef(false);
  const cameraRef = useRef({ x: 0, y: 0, zoom: 1 });
  cameraRef.current = { x: pan.x, y: pan.y, zoom };
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const actionRef = useRef<
    | { type: 'pan'; startX: number; startY: number; panX: number; panY: number }
    | { type: 'move'; id: string; startX: number; startY: number; orig: WhiteboardShape; moved: boolean }
    | { type: 'draw'; shape: WhiteboardShape; startX: number; startY: number }
    | null
  >(null);
  const [previewShape, setPreviewShape] = useState<WhiteboardShape | null>(null);

  const commit = useCallback((next: WhiteboardDoc, pushHistory = true) => {
    setDoc((cur) => {
      if (pushHistory) {
        setPast((p) => [...p.slice(-39), cur]);
        setFuture([]);
      }
      return next;
    });
    onChangeRef.current(serializeWhiteboard(next));
  }, []);

  useEffect(() => {
    if (editingId) {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
    }
  }, [editingId]);

  const toWorld = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: (clientX - rect.left - pan.x) / zoom, y: (clientY - rect.top - pan.y) / zoom };
  };

  const commitEdit = useCallback(() => {
    if (!editingId) return;
    const text = draftText.trim();
    commit({ ...doc, shapes: doc.shapes.map((s) => (s.id === editingId ? { ...s, text } : s)) });
    setEditingId(null);
  }, [editingId, draftText, doc, commit]);

  const handleDelete = useCallback(() => {
    if (!selectedId) return;
    commit({ ...doc, shapes: doc.shapes.filter((s) => s.id !== selectedId) });
    setSelectedId(null);
    setEditingId(null);
  }, [selectedId, doc, commit]);

  const handleUndo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const prev = p[p.length - 1];
      setFuture((f) => [doc, ...f.slice(0, 39)]);
      setDoc(prev);
      onChangeRef.current(serializeWhiteboard(prev));
      return p.slice(0, -1);
    });
  }, [doc]);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setPast((p) => [...p.slice(-39), doc]);
      setDoc(next);
      onChangeRef.current(serializeWhiteboard(next));
      return f.slice(1);
    });
  }, [doc]);

  const fitView = useCallback(() => {
    const el = stageRef.current;
    if (!el || doc.shapes.length === 0) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const s of doc.shapes) {
      if (s.kind === 'pen' && s.points?.length) {
        for (const [px, py] of s.points) {
          minX = Math.min(minX, px);
          minY = Math.min(minY, py);
          maxX = Math.max(maxX, px);
          maxY = Math.max(maxY, py);
        }
      } else if (s.kind === 'arrow') {
        const x2 = s.x2 ?? s.x + s.w;
        const y2 = s.y2 ?? s.y + s.h;
        minX = Math.min(minX, s.x, x2);
        minY = Math.min(minY, s.y, y2);
        maxX = Math.max(maxX, s.x, x2);
        maxY = Math.max(maxY, s.y, y2);
      } else {
        minX = Math.min(minX, s.x);
        minY = Math.min(minY, s.y);
        maxX = Math.max(maxX, s.x + s.w);
        maxY = Math.max(maxY, s.y + s.h);
      }
    }
    if (!Number.isFinite(minX)) return;
    const rect = el.getBoundingClientRect();
    const bw = Math.max(120, maxX - minX);
    const bh = Math.max(80, maxY - minY);
    const z = Number(Math.max(0.45, Math.min(1.15, Math.min((rect.width - 64) / bw, (rect.height - 64) / bh))).toFixed(2));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    setZoom(z);
    setPan({ x: Math.round(rect.width / 2 - cx * z), y: Math.round(rect.height / 2 - cy * z) });
  }, [doc.shapes]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const cur = cameraRef.current;
      if (e.ctrlKey || e.metaKey) {
        const rect = el.getBoundingClientRect();
        const factor = Math.exp(-e.deltaY * 0.0018);
        const nextZ = Number(Math.max(0.4, Math.min(2, cur.zoom * factor)).toFixed(2));
        if (nextZ === cur.zoom) return;
        const wx = (e.clientX - rect.left - cur.x) / cur.zoom;
        const wy = (e.clientY - rect.top - cur.y) / cur.zoom;
        setZoom(nextZ);
        setPan({ x: e.clientX - rect.left - wx * nextZ, y: e.clientY - rect.top - wy * nextZ });
        return;
      }
      const dx = e.shiftKey && e.deltaX === 0 ? e.deltaY : e.deltaX;
      const dy = e.shiftKey && e.deltaX === 0 ? 0 : e.deltaY;
      setPan({ x: cur.x - dx, y: cur.y - dy });
    };

    let pinch: { startDist: number; origZoom: number; wx: number; wy: number } | null = null;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        pinchActiveRef.current = true;
        actionRef.current = null;
        setPreviewShape(null);
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        if (dist < 8) return;
        const rect = el.getBoundingClientRect();
        const mx = (t1.clientX + t2.clientX) / 2 - rect.left;
        const my = (t1.clientY + t2.clientY) / 2 - rect.top;
        const cur = cameraRef.current;
        pinch = { startDist: dist, origZoom: cur.zoom, wx: (mx - cur.x) / cur.zoom, wy: (my - cur.y) / cur.zoom };
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinch) {
        e.preventDefault();
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        const rect = el.getBoundingClientRect();
        const mx = (t1.clientX + t2.clientX) / 2 - rect.left;
        const my = (t1.clientY + t2.clientY) / 2 - rect.top;
        const nextZ = Number(Math.max(0.4, Math.min(2, pinch.origZoom * (dist / pinch.startDist))).toFixed(2));
        setZoom(nextZ);
        setPan({ x: mx - pinch.wx * nextZ, y: my - pinch.wy * nextZ });
      }
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        pinch = null;
        if (e.touches.length === 0) pinchActiveRef.current = false;
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('touchcancel', onTouchEnd);
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
    };
  }, []);

  const onStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pinchActiveRef.current) return;
    if (editingId) commitEdit();
    const targetShapeId = (e.target as HTMLElement).closest<HTMLElement>('[data-shape-id]')?.dataset.shapeId;

    if (tool === 'select') {
      if (targetShapeId) {
        const orig = doc.shapes.find((s) => s.id === targetShapeId);
        if (!orig) return;
        setSelectedId(orig.id);
        const pt = toWorld(e.clientX, e.clientY);
        actionRef.current = { type: 'move', id: orig.id, startX: pt.x, startY: pt.y, orig, moved: false };
      } else {
        setSelectedId(null);
        actionRef.current = { type: 'pan', startX: e.clientX, startY: e.clientY, panX: pan.x, panY: pan.y };
      }
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    const pt = toWorld(e.clientX, e.clientY);
    const id = nextShapeId();
    const base: WhiteboardShape =
      tool === 'pen'
        ? { id, kind: 'pen', x: pt.x, y: pt.y, w: 0, h: 0, points: [[pt.x, pt.y]], color }
        : tool === 'arrow'
          ? { id, kind: 'arrow', x: pt.x, y: pt.y, w: 0, h: 0, x2: pt.x, y2: pt.y, color }
          : tool === 'text'
            ? { id, kind: 'text', x: pt.x, y: pt.y, w: 160, h: 36, text: 'Văn bản', color }
            : {
                id,
                kind: tool,
                x: pt.x,
                y: pt.y,
                w: 0,
                h: 0,
                text: tool === 'sticky' ? 'Ghi chú dán' : tool === 'diamond' ? 'Điều kiện' : 'Khối mới',
                color: tool === 'sticky' ? '#f59e0b' : color,
              };
    actionRef.current = { type: 'draw', shape: base, startX: pt.x, startY: pt.y };
    setPreviewShape(base);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pinchActiveRef.current) return;
    const act = actionRef.current;
    if (!act) return;
    if (act.type === 'pan') {
      setPan({ x: act.panX + (e.clientX - act.startX), y: act.panY + (e.clientY - act.startY) });
      return;
    }
    const pt = toWorld(e.clientX, e.clientY);
    if (act.type === 'move') {
      const dx = pt.x - act.startX;
      const dy = pt.y - act.startY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) act.moved = true;
      const o = act.orig;
      const updated: WhiteboardShape =
        o.kind === 'arrow'
          ? { ...o, x: o.x + dx, y: o.y + dy, x2: (o.x2 ?? o.x + o.w) + dx, y2: (o.y2 ?? o.y + o.h) + dy }
          : o.kind === 'pen' && o.points
            ? { ...o, x: o.x + dx, y: o.y + dy, points: o.points.map(([px, py]) => [px + dx, py + dy]) }
            : { ...o, x: o.x + dx, y: o.y + dy };
      setDoc((cur) => ({ ...cur, shapes: cur.shapes.map((s) => (s.id === act.id ? updated : s)) }));
      return;
    }
    if (act.type === 'draw') {
      const s = act.shape;
      if (s.kind === 'pen') {
        act.shape = { ...s, points: [...(s.points ?? []), [pt.x, pt.y]] };
      } else if (s.kind === 'arrow') {
        act.shape = { ...s, x2: pt.x, y2: pt.y, w: pt.x - s.x, h: pt.y - s.y };
      } else {
        const x = Math.min(act.startX, pt.x);
        const y = Math.min(act.startY, pt.y);
        act.shape = { ...s, x, y, w: Math.abs(pt.x - act.startX), h: Math.abs(pt.y - act.startY) };
      }
      setPreviewShape(act.shape);
    }
  };

  const onStagePointerUp = () => {
    const act = actionRef.current;
    actionRef.current = null;
    if (!act) return;
    if (act.type === 'move' && act.moved) {
      setPast((p) => [...p.slice(-39), { ...doc, shapes: doc.shapes.map((s) => (s.id === act.id ? act.orig : s)) }]);
      setFuture([]);
      onChangeRef.current(serializeWhiteboard(doc));
      return;
    }
    if (act.type === 'draw') {
      let final = act.shape;
      setPreviewShape(null);
      if (final.kind === 'pen') {
        if ((final.points?.length ?? 0) < 2) return;
      } else if (final.kind === 'arrow') {
        const dx = (final.x2 ?? final.x) - final.x;
        const dy = (final.y2 ?? final.y) - final.y;
        if (Math.hypot(dx, dy) < 12) final = { ...final, x2: final.x + 120, y2: final.y, w: 120, h: 0 };
      } else {
        if (final.w < 24 || final.h < 20) {
          final = {
            ...final,
            w: final.kind === 'sticky' ? 160 : final.kind === 'text' ? 160 : 160,
            h: final.kind === 'sticky' ? 120 : final.kind === 'text' ? 36 : final.kind === 'diamond' ? 96 : 68,
          };
        }
      }
      const next: WhiteboardDoc = { ...doc, shapes: [...doc.shapes, final] };
      commit(next);
      setSelectedId(final.id);
      if (final.kind !== 'pen' && final.kind !== 'arrow') {
        setTool('select');
      }
    }
  };

  const historyCbRef = useRef(onHistoryChange);
  historyCbRef.current = onHistoryChange;
  useEffect(() => {
    historyCbRef.current?.({
      canUndo: past.length > 0,
      canRedo: future.length > 0,
      undo: handleUndo,
      redo: handleRedo,
    });
  }, [past.length, future.length, handleUndo, handleRedo]);

  const onStageKeyDown = (e: React.KeyboardEvent) => {
    if (editingId) return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
      e.preventDefault();
      handleDelete();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) handleRedo();
      else handleUndo();
    } else if (e.ctrlKey && !e.metaKey && !e.shiftKey && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      handleRedo();
    }
  };

  const applyColor = (c: string) => {
    setColor(c);
    if (selectedId) {
      commit({ ...doc, shapes: doc.shapes.map((s) => (s.id === selectedId ? { ...s, color: c } : s)) });
    }
  };

  const allShapes = previewShape ? [...doc.shapes, previewShape] : doc.shapes;

  return (
    <section className={styles.wrap} aria-label="Bảng vẽ tự do">
      <div className={styles.toolbar}>
        <div className={styles.toolGroup} role="group" aria-label="Công cụ vẽ">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`${styles.toolBtn} ${tool === t.id ? styles.toolBtnActive : ''}`}
              aria-pressed={tool === t.id}
              onClick={() => setTool(t.id)}
              title={t.label}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div className={styles.toolGroup}>
          <div className={styles.swatches} role="group" aria-label="Màu nét">
            {BOARD_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`${styles.swatch} ${color === c ? styles.swatchActive : ''}`}
                style={{ background: c }}
                aria-label={`Chọn màu ${c}`}
                onClick={() => applyColor(c)}
              />
            ))}
          </div>
          {!onHistoryChange && (
            <>
              <span className={styles.sep} aria-hidden="true" />
              <button type="button" className={`${styles.toolBtn} ${styles.iconBtn}`} onClick={handleUndo} disabled={past.length === 0} title="Hoàn tác" aria-label="Hoàn tác">
                <Undo2 size={14} />
              </button>
              <button type="button" className={`${styles.toolBtn} ${styles.iconBtn}`} onClick={handleRedo} disabled={future.length === 0} title="Làm lại" aria-label="Làm lại">
                <Redo2 size={14} />
              </button>
            </>
          )}
          <button
            type="button"
            className={`${styles.toolBtn} ${styles.iconBtn} ${styles.toolBtnDanger}`}
            onClick={handleDelete}
            disabled={!selectedId}
            title="Xoá hình đang chọn (Delete)"
            aria-label="Xoá hình"
          >
            <Trash2 size={14} />
          </button>
          <span className={styles.sep} aria-hidden="true" />
          <button type="button" className={`${styles.toolBtn} ${styles.iconBtn}`} onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.15).toFixed(2))))} aria-label="Thu nhỏ">
            <ZoomOut size={14} />
          </button>
          <span className={styles.zoomLabel}>{Math.round(zoom * 100)}%</span>
          <button type="button" className={`${styles.toolBtn} ${styles.iconBtn}`} onClick={() => setZoom((z) => Math.min(2, Number((z + 0.15).toFixed(2))))} aria-label="Phóng to">
            <ZoomIn size={14} />
          </button>
          <button type="button" className={`${styles.toolBtn} ${styles.iconBtn}`} onClick={fitView} title="Căn vừa khung" aria-label="Căn vừa khung">
            <Maximize2 size={14} />
          </button>
          <button
            type="button"
            className={styles.toolBtn}
            onClick={() => downloadText(noteFileName(title || 'bang-ve').replace(/\.md$/, '.svg'), whiteboardToSvg(doc))}
            title="Tải ảnh SVG"
          >
            <Download size={14} aria-hidden="true" /> SVG
          </button>
        </div>
      </div>

      <div
        ref={stageRef}
        tabIndex={0}
        className={`${styles.stage} ${tool === 'select' ? styles.stageGrab : styles.stageDraw}`}
        onPointerDown={onStagePointerDown}
        onPointerMove={onStagePointerMove}
        onPointerUp={onStagePointerUp}
        onPointerCancel={onStagePointerUp}
        onKeyDown={onStageKeyDown}
      >
        <svg className={styles.svg}>
          <defs>
            <marker id="wb-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" />
            </marker>
          </defs>
          <g transform={`translate(${pan.x} ${pan.y}) scale(${zoom})`}>
            {allShapes.map((s) => {
              const sel = s.id === selectedId;
              const isEdit = s.id === editingId;
              const cx = s.x + s.w / 2;
              const cy = s.y + s.h / 2;
              const dbl = () => {
                if (s.kind === 'pen' || s.kind === 'arrow') return;
                setSelectedId(s.id);
                setEditingId(s.id);
                setDraftText(s.text ?? '');
              };

              if (s.kind === 'pen') {
                return (
                  <path
                    key={s.id}
                    data-shape-id={s.id}
                    d={penPathD(s.points ?? [])}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={sel ? 3.5 : 2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ cursor: 'pointer' }}
                  />
                );
              }
              if (s.kind === 'arrow') {
                const x2 = s.x2 ?? s.x + s.w;
                const y2 = s.y2 ?? s.y + s.h;
                return (
                  <g key={s.id} data-shape-id={s.id} style={{ color: s.color, cursor: 'pointer' }}>
                    <line x1={s.x} y1={s.y} x2={x2} y2={y2} stroke="transparent" strokeWidth={14} />
                    <line x1={s.x} y1={s.y} x2={x2} y2={y2} stroke={s.color} strokeWidth={sel ? 3.2 : 2.2} markerEnd="url(#wb-head)" />
                  </g>
                );
              }

              return (
                <g key={s.id} data-shape-id={s.id} onDoubleClick={dbl} style={{ cursor: tool === 'select' ? 'move' : 'crosshair' }}>
                  {s.kind === 'rect' && (
                    <rect
                      x={s.x}
                      y={s.y}
                      width={s.w}
                      height={s.h}
                      rx={10}
                      className={styles.shapeSurface}
                      stroke={s.color}
                      strokeWidth={sel ? 2.6 : 1.8}
                    />
                  )}
                  {s.kind === 'diamond' && (
                    <polygon
                      points={`${cx},${s.y} ${s.x + s.w},${cy} ${cx},${s.y + s.h} ${s.x},${cy}`}
                      className={styles.shapeSurface}
                      stroke={s.color}
                      strokeWidth={sel ? 2.6 : 1.8}
                      strokeLinejoin="round"
                    />
                  )}
                  {s.kind === 'ellipse' && (
                    <ellipse cx={cx} cy={cy} rx={s.w / 2} ry={s.h / 2} className={styles.shapeSurface} stroke={s.color} strokeWidth={sel ? 2.6 : 1.8} />
                  )}
                  {s.kind === 'sticky' && (
                    <rect
                      x={s.x}
                      y={s.y}
                      width={s.w}
                      height={s.h}
                      rx={8}
                      className={styles.stickySurface}
                      stroke={sel ? 'var(--primary-blue)' : '#f59e0b'}
                      strokeWidth={sel ? 2.4 : 1.5}
                    />
                  )}
                  {sel && s.kind !== 'sticky' && (
                    <rect
                      x={s.x - 4}
                      y={s.y - 4}
                      width={s.w + 8}
                      height={s.h + 8}
                      rx={12}
                      fill="none"
                      stroke="var(--primary-blue)"
                      strokeWidth={1.5}
                      strokeDasharray="4 3"
                    />
                  )}
                  {isEdit ? (
                    <foreignObject x={s.x + 4} y={s.y + 4} width={Math.max(40, s.w - 8)} height={Math.max(28, s.h - 8)}>
                      <input
                        ref={inputRef}
                        className={`${styles.shapeTextInput} ${s.kind === 'sticky' ? styles.stickyTextInput : ''}`}
                        value={draftText}
                        aria-label="Nội dung hình"
                        onChange={(e) => setDraftText(e.target.value)}
                        onBlur={commitEdit}
                        onKeyDown={(e) => {
                          e.stopPropagation();
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            commitEdit();
                          } else if (e.key === 'Escape') {
                            setEditingId(null);
                          }
                        }}
                      />
                    </foreignObject>
                  ) : (
                    s.text && (
                      <text
                        x={cx}
                        y={cy + 4}
                        textAnchor="middle"
                        fontSize={s.kind === 'text' ? 15 : 13}
                        fontWeight={600}
                        className={s.kind === 'sticky' ? styles.stickyText : undefined}
                        fill={s.kind === 'text' ? s.color : s.kind === 'sticky' ? undefined : 'var(--text-primary)'}
                        style={{ pointerEvents: 'none' }}
                      >
                        {s.text}
                      </text>
                    )
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      <div className={styles.hintBar}>
        <div className={styles.hintKeys}>
          <span>Chọn công cụ rồi bấm/kéo trên nền để vẽ</span>
          <span>
            <kbd>Nhấp đúp</kbd> sửa chữ trong khối
          </span>
          <span>
            <kbd>Delete</kbd> xoá hình
          </span>
        </div>
        <span>{doc.shapes.length} hình</span>
      </div>
    </section>
  );
}
