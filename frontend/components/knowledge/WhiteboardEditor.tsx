'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpToLine,
  ArrowDownToLine,
  CheckSquare,
  Circle,
  Copy,
  Diamond,
  Download,
  Eraser,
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
  allAnchors,
  anchorPoint,
  arrowPathInfo,
  BOARD_COLORS,
  findNearestAnchor,
  isBlockShape,
  nextShapeId,
  parseWhiteboard,
  penPathD,
  resolveArrowEndpoints,
  serializeWhiteboard,
  shapeBounds,
  simplifyPoints,
  tintedBg,
  whiteboardToSvg,
  type AnchorSide,
  type ArrowCurve,
  type ShapeFill,
  type ShapeKind,
  type WhiteboardDoc,
  type WhiteboardShape,
} from '@/lib/whiteboard';
import { downloadText, noteFileName } from '@/lib/note-export';
import styles from './WhiteboardEditor.module.css';

type Tool = 'select' | ShapeKind | 'eraser';
type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

const TOOLS: { id: Tool; label: string; key: string; icon: React.ReactNode }[] = [
  { id: 'select', label: 'Chọn', key: 'V', icon: <MousePointer2 size={14} /> },
  { id: 'rect', label: 'Khối', key: 'R', icon: <Square size={14} /> },
  { id: 'diamond', label: 'Điều kiện', key: 'D', icon: <Diamond size={14} /> },
  { id: 'ellipse', label: 'Tròn', key: 'O', icon: <Circle size={14} /> },
  { id: 'sticky', label: 'Giấy nhớ', key: 'S', icon: <StickyNote size={14} /> },
  { id: 'text', label: 'Chữ', key: 'T', icon: <Type size={14} /> },
  { id: 'arrow', label: 'Mũi tên', key: 'A', icon: <ArrowRight size={14} /> },
  { id: 'pen', label: 'Vẽ tay', key: 'P', icon: <Pencil size={14} /> },
  { id: 'eraser', label: 'Tẩy', key: 'E', icon: <Eraser size={14} /> },
];

const RESIZE_CURSORS: Record<ResizeHandle, string> = {
  nw: 'nwse-resize',
  se: 'nwse-resize',
  ne: 'nesw-resize',
  sw: 'nesw-resize',
  n: 'ns-resize',
  s: 'ns-resize',
  e: 'ew-resize',
  w: 'ew-resize',
};

interface Props {
  value: string;
  title: string;
  onChange: (serialized: string) => void;
  /** Biến một khối hoặc giấy nhớ đang chọn thành Công việc thật trong Không gian. */
  onCreateTaskFromShape?: (text: string) => void;
  /** Đồng bộ trạng thái Hoàn tác/Làm lại lên thanh trên của trang soạn thảo. */
  onHistoryChange?: (history: { canUndo: boolean; canRedo: boolean; undo: () => void; redo: () => void }) => void;
}

type ActionState =
  | { type: 'pan'; startX: number; startY: number; panX: number; panY: number }
  | { type: 'move'; ids: string[]; startX: number; startY: number; origMap: Map<string, WhiteboardShape>; moved: boolean }
  | { type: 'resize'; id: string; handle: ResizeHandle; startX: number; startY: number; orig: WhiteboardShape; moved: boolean }
  | { type: 'arrow-end'; id: string; end: 'start' | 'end'; orig: WhiteboardShape; moved: boolean }
  | { type: 'draw'; shape: WhiteboardShape; startX: number; startY: number }
  | { type: 'marquee'; startX: number; startY: number; curX: number; curY: number }
  | { type: 'erase'; erasedIds: Set<string>; snapshot: WhiteboardDoc };

/**
 * Bảng vẽ tự do & Lưu đồ chuẩn FigJam / Excalidraw:
 * - 8 tay nắm kéo đổi kích thước khối, 2 đầu mũi tên kéo chỉnh tự do.
 * - Mũi tên bám dính thông minh (Smart Connector) vào 4 cạnh khối, kéo từ chấm neo cạnh khối để nối ngay, hỗ trợ thẳng/cong/vuông góc và gõ nhãn Đúng/Sai.
 * - Quét vùng chọn nhiều hình (Marquee) + Shift+Click, nhân bản Ctrl+D, sắp lớp Trước/Sau, nền dịu/nét đứt, làm mượt nét vẽ tay + Tẩy, và Tạo việc từ khối.
 */
export default function WhiteboardEditor({ value, title, onChange, onCreateTaskFromShape, onHistoryChange }: Props) {
  const [doc, setDoc] = useState<WhiteboardDoc>(() => parseWhiteboard(value));
  const [tool, setTool] = useState<Tool>('select');
  const [color, setColor] = useState<string>(BOARD_COLORS[0]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');
  const [past, setPast] = useState<WhiteboardDoc[]>([]);
  const [future, setFuture] = useState<WhiteboardDoc[]>([]);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [spacePan, setSpacePan] = useState(false);
  const [snapPreview, setSnapPreview] = useState<{ x: number; y: number } | null>(null);
  const [marquee, setMarquee] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const pinchActiveRef = useRef(false);
  const cameraRef = useRef({ x: 0, y: 0, zoom: 1 });
  cameraRef.current = { x: pan.x, y: pan.y, zoom };
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const docRef = useRef(doc);
  docRef.current = doc;

  const actionRef = useRef<ActionState | null>(null);
  const [previewShape, setPreviewShape] = useState<WhiteboardShape | null>(null);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const primaryId = selectedIds.length === 1 ? selectedIds[0] : null;
  const primaryShape = useMemo(() => (primaryId ? doc.shapes.find((s) => s.id === primaryId) ?? null : null), [doc.shapes, primaryId]);
  const allShapes = useMemo(() => (previewShape ? [...doc.shapes, previewShape] : doc.shapes), [doc.shapes, previewShape]);
  const shapesById = useMemo(() => new Map(allShapes.map((s) => [s.id, s])), [allShapes]);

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
    const cur = cameraRef.current;
    return { x: (clientX - rect.left - cur.x) / cur.zoom, y: (clientY - rect.top - cur.y) / cur.zoom };
  };

  const commitEdit = useCallback(() => {
    if (!editingId) return;
    const text = draftText.trim();
    const cur = docRef.current.shapes.find((s) => s.id === editingId);
    if (cur && (cur.text ?? '') !== text) {
      commit({ ...docRef.current, shapes: docRef.current.shapes.map((s) => (s.id === editingId ? { ...s, text } : s)) });
    }
    setEditingId(null);
  }, [editingId, draftText, commit]);

  const handleDelete = useCallback(() => {
    if (selectedIds.length === 0) return;
    const delSet = new Set(selectedIds);
    // Khi xoá khối, gỡ liên kết neo ở mũi tên đang nối vào khối đó (giữ nguyên vị trí cuối cùng)
    const nextShapes = docRef.current.shapes
      .filter((s) => !delSet.has(s.id))
      .map((s) => {
        if (s.kind !== 'arrow') return s;
        if ((s.fromId && delSet.has(s.fromId)) || (s.toId && delSet.has(s.toId))) {
          const ep = resolveArrowEndpoints(s, shapesById);
          const clean = { ...s, x: ep.x1, y: ep.y1, x2: ep.x2, y2: ep.y2 };
          if (s.fromId && delSet.has(s.fromId)) {
            delete clean.fromId;
            delete clean.fromSide;
          }
          if (s.toId && delSet.has(s.toId)) {
            delete clean.toId;
            delete clean.toSide;
          }
          return clean;
        }
        return s;
      });
    commit({ ...docRef.current, shapes: nextShapes });
    setSelectedIds([]);
    setEditingId(null);
  }, [selectedIds, shapesById, commit]);

  const handleDuplicate = useCallback(() => {
    if (selectedIds.length === 0) return;
    const idMap = new Map<string, string>();
    const chosen = docRef.current.shapes.filter((s) => selectedSet.has(s.id));
    chosen.forEach((s) => idMap.set(s.id, nextShapeId()));
    const clones: WhiteboardShape[] = chosen.map((s) => {
      const nid = idMap.get(s.id)!;
      if (s.kind === 'pen' && s.points) {
        return { ...s, id: nid, x: s.x + 28, y: s.y + 28, points: s.points.map(([px, py]) => [px + 28, py + 28]) };
      }
      if (s.kind === 'arrow') {
        const nextFrom = s.fromId && idMap.has(s.fromId) ? idMap.get(s.fromId) : undefined;
        const nextTo = s.toId && idMap.has(s.toId) ? idMap.get(s.toId) : undefined;
        return {
          ...s,
          id: nid,
          x: s.x + 28,
          y: s.y + 28,
          x2: (s.x2 ?? s.x + s.w) + 28,
          y2: (s.y2 ?? s.y + s.h) + 28,
          fromId: nextFrom,
          fromSide: nextFrom ? s.fromSide : undefined,
          toId: nextTo,
          toSide: nextTo ? s.toSide : undefined,
        };
      }
      return { ...s, id: nid, x: s.x + 28, y: s.y + 28 };
    });
    commit({ ...docRef.current, shapes: [...docRef.current.shapes, ...clones] });
    setSelectedIds(clones.map((c) => c.id));
  }, [selectedIds.length, selectedSet, commit]);

  const handleLayerOrder = useCallback(
    (dir: 'front' | 'back') => {
      if (selectedIds.length === 0) return;
      const picked = docRef.current.shapes.filter((s) => selectedSet.has(s.id));
      const rest = docRef.current.shapes.filter((s) => !selectedSet.has(s.id));
      commit({ ...docRef.current, shapes: dir === 'front' ? [...rest, ...picked] : [...picked, ...rest] });
    },
    [selectedIds.length, selectedSet, commit],
  );

  const handleUndo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const prev = p[p.length - 1];
      setFuture((f) => [docRef.current, ...f.slice(0, 39)]);
      setDoc(prev);
      onChangeRef.current(serializeWhiteboard(prev));
      return p.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setPast((p) => [...p.slice(-39), docRef.current]);
      setDoc(next);
      onChangeRef.current(serializeWhiteboard(next));
      return f.slice(1);
    });
  }, []);

  const fitView = useCallback(() => {
    const el = stageRef.current;
    if (!el || docRef.current.shapes.length === 0) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    const map = new Map(docRef.current.shapes.map((s) => [s.id, s]));
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const s of docRef.current.shapes) {
      const b = shapeBounds(s, map);
      minX = Math.min(minX, b.minX);
      minY = Math.min(minY, b.minY);
      maxX = Math.max(maxX, b.maxX);
      maxY = Math.max(maxY, b.maxY);
    }
    if (!Number.isFinite(minX)) return;
    const rect = el.getBoundingClientRect();
    const bw = Math.max(120, maxX - minX);
    const bh = Math.max(80, maxY - minY);
    const z = Number(Math.max(0.4, Math.min(1.15, Math.min((rect.width - 72) / bw, (rect.height - 72) / bh))).toFixed(2));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    setZoom(z);
    setPan({ x: Math.round(rect.width / 2 - cx * z), y: Math.round(rect.height / 2 - cy * z) });
  }, []);

  const fittedOnce = useRef(false);
  useEffect(() => {
    if (fittedOnce.current) return;
    fittedOnce.current = true;
    fitView();
  }, [fitView]);

  // Giữ Space để kéo trượt mặt bàn bất kỳ lúc nào
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !editingId) {
        const el = e.target as HTMLElement | null;
        if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
        setSpacePan(true);
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePan(false);
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [editingId]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const cur = cameraRef.current;
      if (e.ctrlKey || e.metaKey) {
        const rect = el.getBoundingClientRect();
        const factor = Math.exp(-e.deltaY * 0.0018);
        const nextZ = Number(Math.max(0.35, Math.min(2.2, cur.zoom * factor)).toFixed(2));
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
        setMarquee(null);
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
        const nextZ = Number(Math.max(0.35, Math.min(2.2, pinch.origZoom * (dist / pinch.startDist))).toFixed(2));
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

  const eraseAtElement = (el: HTMLElement | null) => {
    const sid = el?.closest<HTMLElement>('[data-shape-id]')?.dataset.shapeId;
    if (!sid) return;
    const act = actionRef.current;
    if (act?.type === 'erase' && !act.erasedIds.has(sid)) {
      act.erasedIds.add(sid);
      setDoc((cur) => ({ ...cur, shapes: cur.shapes.filter((s) => s.id !== sid) }));
      setSelectedIds((prev) => prev.filter((id) => id !== sid));
    }
  };

  const onStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pinchActiveRef.current) return;
    if ((e.target as HTMLElement).closest('[data-float-bar="1"]')) return;
    if (editingId) commitEdit();

    // Giữ Space hoặc chuột giữa -> trượt mặt bàn
    if (spacePan || e.button === 1) {
      e.preventDefault();
      actionRef.current = { type: 'pan', startX: e.clientX, startY: e.clientY, panX: pan.x, panY: pan.y };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    const targetEl = e.target as HTMLElement;

    // 1. Công cụ Tẩy (Eraser)
    if (tool === 'eraser') {
      actionRef.current = { type: 'erase', erasedIds: new Set<string>(), snapshot: docRef.current };
      eraseAtElement(targetEl);
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    // 2. Kéo từ chấm neo 4 cạnh khối đang chọn -> tạo mũi tên Smart Connector ngay lập tức (chuẩn FigJam!)
    const anchorEl = targetEl.closest<HTMLElement>('[data-anchor-shape]');
    if (anchorEl) {
      e.stopPropagation();
      const fromId = anchorEl.dataset.anchorShape!;
      const fromSide = anchorEl.dataset.anchorSide as AnchorSide;
      const fromShape = shapesById.get(fromId);
      if (fromShape) {
        const p = anchorPoint(fromShape, fromSide);
        const arrow: WhiteboardShape = {
          id: nextShapeId(),
          kind: 'arrow',
          x: p.x,
          y: p.y,
          w: 0,
          h: 0,
          x2: p.x,
          y2: p.y,
          fromId,
          fromSide,
          curve: 'curved',
          color: BOARD_COLORS[7],
        };
        actionRef.current = { type: 'draw', shape: arrow, startX: p.x, startY: p.y };
        setPreviewShape(arrow);
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
    }

    // 3. Kéo tay nắm Resize (8 góc/cạnh)
    const resizeEl = targetEl.closest<HTMLElement>('[data-resize-handle]');
    if (resizeEl && primaryShape && isBlockShape(primaryShape)) {
      e.stopPropagation();
      const handle = resizeEl.dataset.resizeHandle as ResizeHandle;
      const pt = toWorld(e.clientX, e.clientY);
      actionRef.current = { type: 'resize', id: primaryShape.id, handle, startX: pt.x, startY: pt.y, orig: primaryShape, moved: false };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    // 4. Kéo đầu/cuối mũi tên đang chọn
    const arrowHandleEl = targetEl.closest<HTMLElement>('[data-arrow-handle]');
    if (arrowHandleEl && primaryShape && primaryShape.kind === 'arrow') {
      e.stopPropagation();
      const end = arrowHandleEl.dataset.arrowHandle as 'start' | 'end';
      actionRef.current = { type: 'arrow-end', id: primaryShape.id, end, orig: primaryShape, moved: false };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    const targetShapeId = targetEl.closest<HTMLElement>('[data-shape-id]')?.dataset.shapeId;

    // 5. Công cụ Chọn (Select): chọn 1, Shift+Click chọn nhiều, kéo di chuyển nhóm, kéo nền để quét vùng chọn (Marquee)
    if (tool === 'select') {
      const pt = toWorld(e.clientX, e.clientY);
      if (targetShapeId) {
        const orig = docRef.current.shapes.find((s) => s.id === targetShapeId);
        if (!orig) return;
        let nextSel: string[];
        if (e.shiftKey) {
          nextSel = selectedSet.has(orig.id) ? selectedIds.filter((id) => id !== orig.id) : [...selectedIds, orig.id];
          setSelectedIds(nextSel);
          return;
        }
        nextSel = selectedSet.has(orig.id) ? selectedIds : [orig.id];
        setSelectedIds(nextSel);
        const origMap = new Map<string, WhiteboardShape>();
        for (const s of docRef.current.shapes) {
          if (nextSel.includes(s.id)) origMap.set(s.id, s);
        }
        actionRef.current = { type: 'move', ids: nextSel, startX: pt.x, startY: pt.y, origMap, moved: false };
      } else {
        if (!e.shiftKey) setSelectedIds([]);
        actionRef.current = { type: 'marquee', startX: pt.x, startY: pt.y, curX: pt.x, curY: pt.y };
        setMarquee({ x: pt.x, y: pt.y, w: 0, h: 0 });
      }
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    // 6. Các công cụ vẽ hình / mũi tên / bút
    const pt = toWorld(e.clientX, e.clientY);
    const id = nextShapeId();
    let base: WhiteboardShape;
    if (tool === 'pen') {
      base = { id, kind: 'pen', x: pt.x, y: pt.y, w: 0, h: 0, points: [[pt.x, pt.y]], color };
    } else if (tool === 'arrow') {
      const snap = findNearestAnchor(docRef.current.shapes, pt.x, pt.y);
      const sx = snap ? snap.x : pt.x;
      const sy = snap ? snap.y : pt.y;
      base = {
        id,
        kind: 'arrow',
        x: sx,
        y: sy,
        w: 0,
        h: 0,
        x2: sx,
        y2: sy,
        ...(snap ? { fromId: snap.shapeId, fromSide: snap.side } : {}),
        curve: 'curved',
        color,
      };
    } else if (tool === 'text') {
      base = { id, kind: 'text', x: pt.x, y: pt.y, w: 160, h: 38, text: 'Văn bản', color };
    } else {
      base = {
        id,
        kind: tool,
        x: pt.x,
        y: pt.y,
        w: 0,
        h: 0,
        fill: tool === 'sticky' ? 'tinted' : 'surface',
        text: tool === 'sticky' ? 'Ghi chú dán' : tool === 'diamond' ? 'Điều kiện?' : 'Khối mới',
        color: tool === 'sticky' ? '#f59e0b' : color,
      };
    }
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

    if (act.type === 'erase') {
      const under = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      eraseAtElement(under);
      return;
    }

    const pt = toWorld(e.clientX, e.clientY);

    if (act.type === 'marquee') {
      act.curX = pt.x;
      act.curY = pt.y;
      setMarquee({
        x: Math.min(act.startX, pt.x),
        y: Math.min(act.startY, pt.y),
        w: Math.abs(pt.x - act.startX),
        h: Math.abs(pt.y - act.startY),
      });
      return;
    }

    if (act.type === 'move') {
      const dx = pt.x - act.startX;
      const dy = pt.y - act.startY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) act.moved = true;
      setDoc((cur) => ({
        ...cur,
        shapes: cur.shapes.map((s) => {
          const o = act.origMap.get(s.id);
          if (!o) return s;
          if (o.kind === 'arrow') {
            return {
              ...o,
              x: o.x + dx,
              y: o.y + dy,
              x2: (o.x2 ?? o.x + o.w) + dx,
              y2: (o.y2 ?? o.y + o.h) + dy,
              ...(o.fromId && !act.origMap.has(o.fromId) ? { fromId: undefined, fromSide: undefined } : {}),
              ...(o.toId && !act.origMap.has(o.toId) ? { toId: undefined, toSide: undefined } : {}),
            };
          }
          if (o.kind === 'pen' && o.points) {
            return { ...o, x: o.x + dx, y: o.y + dy, points: o.points.map(([px, py]) => [px + dx, py + dy]) };
          }
          return { ...o, x: o.x + dx, y: o.y + dy };
        }),
      }));
      return;
    }

    if (act.type === 'resize') {
      const dx = pt.x - act.startX;
      const dy = pt.y - act.startY;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) act.moved = true;
      const o = act.orig;
      const minW = 56;
      const minH = 34;
      let { x, y, w, h } = o;
      if (act.handle.includes('e')) w = Math.max(minW, o.w + dx);
      if (act.handle.includes('s')) h = Math.max(minH, o.h + dy);
      if (act.handle.includes('w')) {
        const nw = Math.max(minW, o.w - dx);
        x = o.x + (o.w - nw);
        w = nw;
      }
      if (act.handle.includes('n')) {
        const nh = Math.max(minH, o.h - dy);
        y = o.y + (o.h - nh);
        h = nh;
      }
      setDoc((cur) => ({ ...cur, shapes: cur.shapes.map((s) => (s.id === act.id ? { ...s, x, y, w, h } : s)) }));
      return;
    }

    if (act.type === 'arrow-end') {
      act.moved = true;
      const snap = findNearestAnchor(docRef.current.shapes, pt.x, pt.y, act.id);
      setSnapPreview(snap ? { x: snap.x, y: snap.y } : null);
      const tx = snap ? snap.x : pt.x;
      const ty = snap ? snap.y : pt.y;
      setDoc((cur) => ({
        ...cur,
        shapes: cur.shapes.map((s) => {
          if (s.id !== act.id) return s;
          if (act.end === 'start') {
            return {
              ...s,
              x: tx,
              y: ty,
              fromId: snap?.shapeId,
              fromSide: snap?.side,
            };
          }
          return {
            ...s,
            x2: tx,
            y2: ty,
            w: tx - s.x,
            h: ty - s.y,
            toId: snap?.shapeId,
            toSide: snap?.side,
          };
        }),
      }));
      return;
    }

    if (act.type === 'draw') {
      const s = act.shape;
      if (s.kind === 'pen') {
        act.shape = { ...s, points: [...(s.points ?? []), [pt.x, pt.y]] };
      } else if (s.kind === 'arrow') {
        const snap = findNearestAnchor(docRef.current.shapes, pt.x, pt.y, s.fromId);
        setSnapPreview(snap ? { x: snap.x, y: snap.y } : null);
        const tx = snap ? snap.x : pt.x;
        const ty = snap ? snap.y : pt.y;
        act.shape = {
          ...s,
          x2: tx,
          y2: ty,
          w: tx - s.x,
          h: ty - s.y,
          toId: snap?.shapeId,
          toSide: snap?.side,
        };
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
    setSnapPreview(null);
    if (!act) return;

    if (act.type === 'erase') {
      if (act.erasedIds.size > 0) {
        setPast((p) => [...p.slice(-39), act.snapshot]);
        setFuture([]);
        onChangeRef.current(serializeWhiteboard(docRef.current));
      }
      return;
    }

    if (act.type === 'marquee') {
      const x1 = Math.min(act.startX, act.curX);
      const y1 = Math.min(act.startY, act.curY);
      const x2 = Math.max(act.startX, act.curX);
      const y2 = Math.max(act.startY, act.curY);
      setMarquee(null);
      if (x2 - x1 > 6 || y2 - y1 > 6) {
        const hit = docRef.current.shapes
          .filter((s) => {
            const b = shapeBounds(s, shapesById);
            return b.maxX >= x1 && b.minX <= x2 && b.maxY >= y1 && b.minY <= y2;
          })
          .map((s) => s.id);
        setSelectedIds(hit);
      }
      return;
    }

    if (act.type === 'move' && act.moved) {
      setPast((p) => [
        ...p.slice(-39),
        { ...docRef.current, shapes: docRef.current.shapes.map((s) => act.origMap.get(s.id) ?? s) },
      ]);
      setFuture([]);
      onChangeRef.current(serializeWhiteboard(docRef.current));
      return;
    }

    if ((act.type === 'resize' || act.type === 'arrow-end') && act.moved) {
      setPast((p) => [
        ...p.slice(-39),
        { ...docRef.current, shapes: docRef.current.shapes.map((s) => (s.id === act.id ? act.orig : s)) },
      ]);
      setFuture([]);
      onChangeRef.current(serializeWhiteboard(docRef.current));
      return;
    }

    if (act.type === 'draw') {
      let final = act.shape;
      setPreviewShape(null);
      if (final.kind === 'pen') {
        if ((final.points?.length ?? 0) < 2) return;
        final = { ...final, points: simplifyPoints(final.points ?? []) };
      } else if (final.kind === 'arrow') {
        const dx = (final.x2 ?? final.x) - final.x;
        const dy = (final.y2 ?? final.y) - final.y;
        if (Math.hypot(dx, dy) < 12) {
          final = { ...final, x2: final.x + 120, y2: final.y, w: 120, h: 0, toId: undefined, toSide: undefined };
        }
      } else if (final.w < 24 || final.h < 20) {
        final = {
          ...final,
          w: final.kind === 'sticky' ? 168 : final.kind === 'text' ? 160 : 168,
          h: final.kind === 'sticky' ? 124 : final.kind === 'text' ? 38 : final.kind === 'diamond' ? 98 : 70,
        };
      }
      const next: WhiteboardDoc = { ...docRef.current, shapes: [...docRef.current.shapes, final] };
      commit(next);
      setSelectedIds([final.id]);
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
    const k = e.key.toLowerCase();
    if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIds.length > 0) {
      e.preventDefault();
      handleDelete();
    } else if ((e.ctrlKey || e.metaKey) && k === 'd') {
      e.preventDefault();
      handleDuplicate();
    } else if ((e.ctrlKey || e.metaKey) && k === 'a') {
      e.preventDefault();
      setSelectedIds(docRef.current.shapes.map((s) => s.id));
    } else if ((e.ctrlKey || e.metaKey) && k === 'z') {
      e.preventDefault();
      if (e.shiftKey) handleRedo();
      else handleUndo();
    } else if (e.ctrlKey && !e.metaKey && !e.shiftKey && k === 'y') {
      e.preventDefault();
      handleRedo();
    } else if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      const hit = TOOLS.find((t) => t.key.toLowerCase() === k);
      if (hit) {
        e.preventDefault();
        setTool(hit.id);
      }
    }
  };

  const updateSelected = (updater: (s: WhiteboardShape) => WhiteboardShape) => {
    if (selectedIds.length === 0) return;
    commit({
      ...docRef.current,
      shapes: docRef.current.shapes.map((s) => (selectedSet.has(s.id) ? updater(s) : s)),
    });
  };

  const applyColor = (c: string) => {
    setColor(c);
    updateSelected((s) => ({ ...s, color: c }));
  };

  const cycleFill = () => {
    const order: ShapeFill[] = ['surface', 'tinted', 'none'];
    const cur = primaryShape?.fill ?? 'surface';
    const next = order[(order.indexOf(cur) + 1) % order.length];
    updateSelected((s) => ({ ...s, fill: next }));
  };

  const cycleArrowCurve = () => {
    const order: ArrowCurve[] = ['curved', 'elbow', 'straight'];
    const cur = primaryShape?.curve ?? 'straight';
    const next = order[(order.indexOf(cur) + 1) % order.length];
    updateSelected((s) => (s.kind === 'arrow' ? { ...s, curve: next } : s));
  };

  // Vị trí Thanh nổi ngữ cảnh phía trên đối tượng đang chọn
  const floatPos = useMemo(() => {
    if (selectedIds.length === 0 || editingId || previewShape || marquee) return null;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    for (const id of selectedIds) {
      const s = shapesById.get(id);
      if (!s) continue;
      const b = shapeBounds(s, shapesById);
      minX = Math.min(minX, b.minX);
      minY = Math.min(minY, b.minY);
      maxX = Math.max(maxX, b.maxX);
    }
    if (!Number.isFinite(minX)) return null;
    const cx = ((minX + maxX) / 2) * zoom + pan.x;
    const top = minY * zoom + pan.y - 48;
    return { x: cx, y: Math.max(10, top) };
  }, [selectedIds, editingId, previewShape, marquee, shapesById, zoom, pan]);

  const startEditShape = (s: WhiteboardShape) => {
    if (s.kind === 'pen') return;
    setSelectedIds([s.id]);
    setEditingId(s.id);
    setDraftText(s.text ?? '');
  };

  const activeColor = primaryShape?.color ?? color;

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
              title={`${t.label} (${t.key})`}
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
                className={`${styles.swatch} ${activeColor === c ? styles.swatchActive : ''}`}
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
            disabled={selectedIds.length === 0}
            title="Xoá hình đang chọn (Delete)"
            aria-label="Xoá hình"
          >
            <Trash2 size={14} />
          </button>
          <span className={styles.sep} aria-hidden="true" />
          <button type="button" className={`${styles.toolBtn} ${styles.iconBtn}`} onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.15).toFixed(2))))} aria-label="Thu nhỏ">
            <ZoomOut size={14} />
          </button>
          <span className={styles.zoomLabel}>{Math.round(zoom * 100)}%</span>
          <button type="button" className={`${styles.toolBtn} ${styles.iconBtn}`} onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))} aria-label="Phóng to">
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
        className={`${styles.stage} ${spacePan ? styles.stageGrab : tool === 'select' ? styles.stageSelect : tool === 'eraser' ? styles.stageErase : styles.stageDraw}`}
        onPointerDown={onStagePointerDown}
        onPointerMove={onStagePointerMove}
        onPointerUp={onStagePointerUp}
        onPointerCancel={onStagePointerUp}
        onKeyDown={onStageKeyDown}
      >
        <svg className={styles.svg}>
          <defs>
            <marker id="wb-head" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" />
            </marker>
          </defs>
          <g transform={`translate(${pan.x} ${pan.y}) scale(${zoom})`}>
            {allShapes.map((s) => {
              const sel = selectedSet.has(s.id);
              const isEdit = s.id === editingId;
              const cx = s.x + s.w / 2;
              const cy = s.y + s.h / 2;
              const dashArr = s.dashed ? '6 4' : undefined;

              if (s.kind === 'pen') {
                return (
                  <g key={s.id} data-shape-id={s.id} style={{ cursor: tool === 'eraser' ? 'crosshair' : 'pointer' }}>
                    <path d={penPathD(s.points ?? [])} fill="none" stroke="transparent" strokeWidth={14} />
                    <path
                      d={penPathD(s.points ?? [])}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={sel ? 3.8 : 2.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                );
              }

              if (s.kind === 'arrow') {
                const info = arrowPathInfo(s, shapesById);
                return (
                  <g
                    key={s.id}
                    data-shape-id={s.id}
                    style={{ color: s.color, cursor: tool === 'select' ? 'pointer' : undefined }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      startEditShape(s);
                    }}
                  >
                    <path d={info.d} fill="none" stroke="transparent" strokeWidth={16} />
                    <path
                      d={info.d}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={sel ? 3 : 2.2}
                      strokeDasharray={dashArr}
                      markerEnd="url(#wb-head)"
                    />
                    {isEdit ? (
                      <foreignObject x={info.midX - 64} y={info.midY - 16} width={128} height={32}>
                        <textarea
                          ref={inputRef}
                          rows={1}
                          className={styles.arrowLabelInput}
                          value={draftText}
                          aria-label="Nhãn mũi tên"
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
                      s.text?.trim() && (
                        <foreignObject x={info.midX - 64} y={info.midY - 14} width={128} height={28} style={{ pointerEvents: 'none' }}>
                          <div className={styles.arrowLabelPill}>{s.text.trim()}</div>
                        </foreignObject>
                      )
                    )}
                    {sel && selectedIds.length === 1 && !previewShape && (
                      <>
                        <circle
                          data-arrow-handle="start"
                          cx={info.x1}
                          cy={info.y1}
                          r={6}
                          className={styles.arrowHandle}
                        />
                        <circle
                          data-arrow-handle="end"
                          cx={info.x2}
                          cy={info.y2}
                          r={6}
                          className={styles.arrowHandle}
                        />
                      </>
                    )}
                  </g>
                );
              }

              const useFill = s.fill === 'none' ? 'none' : s.fill === 'tinted' ? tintedBg(s.color) : undefined;
              const surfaceClass = s.fill === 'none' || s.fill === 'tinted' ? undefined : styles.shapeSurface;

              return (
                <g
                  key={s.id}
                  data-shape-id={s.id}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    startEditShape(s);
                  }}
                  style={{ cursor: tool === 'select' ? 'move' : tool === 'eraser' ? 'crosshair' : 'crosshair' }}
                >
                  {s.kind === 'rect' && (
                    <rect
                      x={s.x}
                      y={s.y}
                      width={s.w}
                      height={s.h}
                      rx={10}
                      fill={useFill}
                      className={surfaceClass}
                      stroke={s.color}
                      strokeWidth={sel ? 2.4 : 1.8}
                      strokeDasharray={dashArr}
                    />
                  )}
                  {s.kind === 'diamond' && (
                    <polygon
                      points={`${cx},${s.y} ${s.x + s.w},${cy} ${cx},${s.y + s.h} ${s.x},${cy}`}
                      fill={useFill}
                      className={surfaceClass}
                      stroke={s.color}
                      strokeWidth={sel ? 2.4 : 1.8}
                      strokeDasharray={dashArr}
                      strokeLinejoin="round"
                    />
                  )}
                  {s.kind === 'ellipse' && (
                    <ellipse
                      cx={cx}
                      cy={cy}
                      rx={s.w / 2}
                      ry={s.h / 2}
                      fill={useFill}
                      className={surfaceClass}
                      stroke={s.color}
                      strokeWidth={sel ? 2.4 : 1.8}
                      strokeDasharray={dashArr}
                    />
                  )}
                  {s.kind === 'sticky' && (
                    <rect
                      x={s.x}
                      y={s.y}
                      width={s.w}
                      height={s.h}
                      rx={10}
                      fill={tintedBg(s.color)}
                      className={styles.stickyShadow}
                      stroke={sel ? '#3b82f6' : s.color}
                      strokeWidth={sel ? 2.2 : 1.4}
                    />
                  )}

                  {/* Khung chọn nét đứt */}
                  {sel && (
                    <rect
                      x={s.x - 3}
                      y={s.y - 3}
                      width={s.w + 6}
                      height={s.h + 6}
                      rx={10}
                      fill="none"
                      stroke="#3b82f6"
                      strokeWidth={1.4}
                      strokeDasharray="4 3"
                      style={{ pointerEvents: 'none' }}
                    />
                  )}

                  {/* Nội dung chữ đa dòng gọn trong lòng khối */}
                  {isEdit ? (
                    <foreignObject
                      x={s.kind === 'diamond' ? s.x + s.w * 0.14 : s.x + 6}
                      y={s.kind === 'diamond' ? s.y + s.h * 0.14 : s.y + 6}
                      width={Math.max(40, s.kind === 'diamond' ? s.w * 0.72 : s.w - 12)}
                      height={Math.max(26, s.kind === 'diamond' ? s.h * 0.72 : s.h - 12)}
                    >
                      <textarea
                        ref={inputRef}
                        className={styles.shapeTextInput}
                        style={s.kind === 'text' ? { color: s.color, fontSize: 15 } : undefined}
                        value={draftText}
                        aria-label="Nội dung hình"
                        onChange={(e) => setDraftText(e.target.value)}
                        onBlur={commitEdit}
                        onKeyDown={(e) => {
                          e.stopPropagation();
                          if (e.key === 'Enter' && !e.shiftKey) {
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
                      <foreignObject
                        x={s.kind === 'diamond' ? s.x + s.w * 0.15 : s.x + 8}
                        y={s.kind === 'diamond' ? s.y + s.h * 0.15 : s.y + 6}
                        width={Math.max(24, s.kind === 'diamond' ? s.w * 0.7 : s.w - 16)}
                        height={Math.max(20, s.kind === 'diamond' ? s.h * 0.7 : s.h - 12)}
                        style={{ pointerEvents: 'none' }}
                      >
                        <div
                          className={styles.shapeTextView}
                          style={s.kind === 'text' ? { color: s.color, fontSize: 15 } : undefined}
                        >
                          {s.text}
                        </div>
                      </foreignObject>
                    )
                  )}

                  {/* 8 tay nắm Resize + 4 chấm neo tạo mũi tên nối nhanh (khi đang chọn 1 khối) */}
                  {sel && selectedIds.length === 1 && !isEdit && !previewShape && (
                    <>
                      {(
                        [
                          ['nw', s.x - 3, s.y - 3],
                          ['n', cx, s.y - 3],
                          ['ne', s.x + s.w + 3, s.y - 3],
                          ['e', s.x + s.w + 3, cy],
                          ['se', s.x + s.w + 3, s.y + s.h + 3],
                          ['s', cx, s.y + s.h + 3],
                          ['sw', s.x - 3, s.y + s.h + 3],
                          ['w', s.x - 3, cy],
                        ] as [ResizeHandle, number, number][]
                      ).map(([h, hx, hy]) => (
                        <rect
                          key={h}
                          data-resize-handle={h}
                          x={hx - 4}
                          y={hy - 4}
                          width={8}
                          height={8}
                          rx={2}
                          className={styles.resizeHandle}
                          style={{ cursor: RESIZE_CURSORS[h] }}
                        />
                      ))}

                      {allAnchors(s).map((a) => {
                        const ox = a.side === 'left' ? -14 : a.side === 'right' ? 14 : 0;
                        const oy = a.side === 'top' ? -14 : a.side === 'bottom' ? 14 : 0;
                        return (
                          <circle
                            key={a.side}
                            data-anchor-shape={s.id}
                            data-anchor-side={a.side}
                            cx={a.x + ox}
                            cy={a.y + oy}
                            r={5}
                            className={styles.anchorPort}
                          >
                            <title>Kéo từ đây để nối mũi tên sang khối khác</title>
                          </circle>
                        );
                      })}
                    </>
                  )}
                </g>
              );
            })}

            {/* Chấm sáng khi đầu mũi tên bắt dính vào cạnh khối */}
            {snapPreview && <circle cx={snapPreview.x} cy={snapPreview.y} r={8} className={styles.snapRing} />}

            {/* Khung quét chọn nhiều hình (Marquee) */}
            {marquee && (
              <rect
                x={marquee.x}
                y={marquee.y}
                width={marquee.w}
                height={marquee.h}
                className={styles.marqueeBox}
              />
            )}
          </g>
        </svg>

        {/* Thanh nổi ngữ cảnh phía trên đối tượng đang chọn */}
        {floatPos && (
          <div
            data-float-bar="1"
            className={styles.floatBar}
            style={{ left: floatPos.x, top: floatPos.y }}
            role="toolbar"
            aria-label="Tuỳ chỉnh hình đang chọn"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {primaryShape && isBlockShape(primaryShape) && primaryShape.kind !== 'text' && primaryShape.kind !== 'sticky' && (
              <button type="button" className={styles.floatChip} onClick={cycleFill} title="Đổi kiểu nền (Trắng / Nền dịu / Trong suốt)">
                {primaryShape.fill === 'tinted' ? 'Nền dịu' : primaryShape.fill === 'none' ? 'Trong suốt' : 'Nền trắng'}
              </button>
            )}
            {primaryShape && primaryShape.kind === 'arrow' && (
              <>
                <button type="button" className={styles.floatChip} onClick={cycleArrowCurve} title="Đổi kiểu đường mũi tên">
                  {primaryShape.curve === 'curved' ? 'Cong' : primaryShape.curve === 'elbow' ? 'Vuông góc' : 'Thẳng'}
                </button>
                <button type="button" className={styles.floatChip} onClick={() => startEditShape(primaryShape)} title="Gõ nhãn trên mũi tên (vd: Đúng / Sai)">
                  Nhãn
                </button>
              </>
            )}
            {primaryShape && primaryShape.kind !== 'pen' && primaryShape.kind !== 'text' && primaryShape.kind !== 'sticky' && (
              <button
                type="button"
                className={`${styles.floatChip} ${primaryShape.dashed ? styles.floatChipOn : ''}`}
                onClick={() => updateSelected((s) => ({ ...s, dashed: !s.dashed }))}
                title="Bật / tắt nét đứt"
              >
                Nét đứt
              </button>
            )}
            <button type="button" className={styles.floatBtn} onClick={handleDuplicate} title="Nhân bản (Ctrl+D)" aria-label="Nhân bản">
              <Copy size={13} />
            </button>
            <button type="button" className={styles.floatBtn} onClick={() => handleLayerOrder('front')} title="Đưa lên trên cùng" aria-label="Đưa lên trên">
              <ArrowUpToLine size={13} />
            </button>
            <button type="button" className={styles.floatBtn} onClick={() => handleLayerOrder('back')} title="Đưa xuống dưới cùng" aria-label="Đưa xuống dưới">
              <ArrowDownToLine size={13} />
            </button>
            {onCreateTaskFromShape && primaryShape && primaryShape.text?.trim() && (
              <button
                type="button"
                className={styles.floatChip}
                onClick={() => onCreateTaskFromShape(primaryShape.text!.trim())}
                title="Tạo Công việc thật từ khối đang chọn và nối với bảng vẽ này"
              >
                <CheckSquare size={12} /> Tạo việc
              </button>
            )}
            <button type="button" className={`${styles.floatBtn} ${styles.floatBtnDanger}`} onClick={handleDelete} title="Xoá (Delete)" aria-label="Xoá đối tượng đang chọn">
              <Trash2 size={13} />
            </button>
          </div>
        )}
      </div>

      <div className={styles.hintBar}>
        <div className={styles.hintKeys}>
          <span>
            <kbd>V R D O S T A P E</kbd> chọn nhanh công cụ
          </span>
          <span>
            <kbd>Nhấp đúp</kbd> sửa chữ / nhãn mũi tên
          </span>
          <span>
            <kbd>Kéo chấm xanh</kbd> nối mũi tên bám khối
          </span>
          <span>
            <kbd>Space + Kéo</kbd> trượt nền
          </span>
          <span>
            <kbd>Ctrl+D</kbd> nhân bản
          </span>
        </div>
        <span>
          {selectedIds.length > 1 ? `Đang chọn ${selectedIds.length} hình · ` : ''}
          {doc.shapes.length} hình
        </span>
      </div>
    </section>
  );
}
