'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpToLine,
  Circle,
  Copy,
  Diamond,
  Download,
  Eraser,
  Hand,
  Maximize2,
  Minus,
  MousePointer2,
  MoveHorizontal,
  MoveRight,
  Pencil,
  Square,
  StickyNote,
  Trash2,
  Type,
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
  type ArrowHeads,
  type ShapeFill,
  type ShapeKind,
  type WhiteboardDoc,
  type WhiteboardShape,
} from '@/lib/whiteboard';
import { downloadText, noteFileName } from '@/lib/note-export';
import styles from './WhiteboardEditor.module.css';

type Tool = 'select' | 'hand' | ShapeKind | 'eraser';
type ResizeHandle = 'nw' | 'ne' | 'se' | 'sw';

const TOOLS: { id: Tool; label: string; key: string; icon: React.ReactNode; sepAfter?: boolean }[] = [
  { id: 'select', label: 'Chọn', key: 'V', icon: <MousePointer2 size={14} /> },
  { id: 'hand', label: 'Kéo nền', key: 'H', icon: <Hand size={14} />, sepAfter: true },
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
};

interface Props {
  value: string;
  title: string;
  onChange: (serialized: string) => void;
  /** Đồng bộ trạng thái Hoàn tác/Làm lại lên thanh trên của trang soạn thảo. */
  onHistoryChange?: (history: { canUndo: boolean; canRedo: boolean; undo: () => void; redo: () => void }) => void;
}

type GestureState =
  | {
      type: 'pan';
      startX: number;
      startY: number;
      panX: number;
      panY: number;
      moved: boolean;
      emptyClick: boolean;
    }
  | {
      type: 'move';
      clickedId: string;
      ids: string[];
      startClientX: number;
      startClientY: number;
      startWorldX: number;
      startWorldY: number;
      origMap: Map<string, WhiteboardShape>;
      snapshot: WhiteboardDoc;
      moved: boolean;
    }
  | {
      type: 'resize';
      id: string;
      handle: ResizeHandle;
      startClientX: number;
      startClientY: number;
      startWorldX: number;
      startWorldY: number;
      orig: WhiteboardShape;
      snapshot: WhiteboardDoc;
      moved: boolean;
    }
  | {
      type: 'arrow-end';
      id: string;
      end: 'start' | 'end';
      startClientX: number;
      startClientY: number;
      snapshot: WhiteboardDoc;
      moved: boolean;
    }
  | {
      type: 'draw';
      shape: WhiteboardShape;
      startClientX: number;
      startClientY: number;
      startX: number;
      startY: number;
      fromAnchorPort: boolean;
    }
  | {
      type: 'marquee';
      startClientX: number;
      startClientY: number;
      startX: number;
      startY: number;
      curX: number;
      curY: number;
      shiftKey: boolean;
      moved: boolean;
    }
  | {
      type: 'erase';
      erasedIds: Set<string>;
      snapshot: WhiteboardDoc;
    };

const MIN_ZOOM = 0.35;
const MAX_ZOOM = 2.2;

/**
 * Bảng vẽ tự do & Lưu đồ chuẩn FigJam / Excalidraw:
 * - Tương tác không bao giờ kẹt: không dùng `setPointerCapture` làm hỏng click/dblclick; bấm vào khối là chọn,
 *   bấm ra nền trống hoặc nhấn Esc là bỏ chọn sạch sẽ; nhấp đúp (hoặc nhấn Enter/F2) để sửa chữ đa dòng.
 * - Tách bạch 4 tay nắm góc (Resize) và 4 chấm neo giữa cạnh (Smart Connector) để kéo đổi cỡ và nối mũi tên không bao giờ đụng nhau.
 * - Thanh công cụ nổi gọn ở giữa trên + cụm thu phóng nổi góc dưới phải đồng bộ 100% với Sơ đồ tư duy.
 */
export default function WhiteboardEditor({ value, title, onChange, onHistoryChange }: Props) {
  const [doc, setDoc] = useState<WhiteboardDoc>(() => parseWhiteboard(value));
  const [tool, setTool] = useState<Tool>('select');
  const [color, setColor] = useState<string>(BOARD_COLORS[0]);
  const [arrowHeads, setArrowHeads] = useState<ArrowHeads>('end');
  const [colorOpen, setColorOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');
  const [past, setPast] = useState<WhiteboardDoc[]>([]);
  const [future, setFuture] = useState<WhiteboardDoc[]>([]);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [spacePan, setSpacePan] = useState(false);
  const [panning, setPanning] = useState(false);
  const [snapPreview, setSnapPreview] = useState<{ x: number; y: number } | null>(null);
  const [marquee, setMarquee] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [previewShape, setPreviewShape] = useState<WhiteboardShape | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const pinchActiveRef = useRef(false);
  const gestureRef = useRef<GestureState | null>(null);
  const lastTapRef = useRef<{ id: string; at: number } | null>(null);

  const cameraRef = useRef({ x: 0, y: 0, zoom: 1 });
  cameraRef.current = { x: pan.x, y: pan.y, zoom };
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const docRef = useRef(doc);
  docRef.current = doc;
  const selectedIdsRef = useRef(selectedIds);
  selectedIdsRef.current = selectedIds;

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

  const editingRef = useRef<{ id: string | null; text: string }>({ id: null, text: '' });
  editingRef.current = { id: editingId, text: draftText };

  const startEditShape = useCallback((s: WhiteboardShape) => {
    if (s.kind === 'pen') return;
    lastTapRef.current = null;
    const txt = s.text ?? '';
    editingRef.current = { id: s.id, text: txt };
    setSelectedIds([s.id]);
    setEditingId(s.id);
    setDraftText(txt);
    setColorOpen(false);
  }, []);

  const commitEdit = useCallback(() => {
    const { id, text } = editingRef.current;
    if (!id) return;
    editingRef.current = { id: null, text: '' };
    const cur = docRef.current.shapes.find((s) => s.id === id);
    if (cur) {
      const nextText = cur.kind === 'text' ? text.trim() || 'Văn bản' : text.trim();
      if ((cur.text ?? '') !== nextText) {
        commit({ ...docRef.current, shapes: docRef.current.shapes.map((s) => (s.id === id ? { ...s, text: nextText } : s)) });
      }
    }
    setEditingId(null);
  }, [commit]);

  const unlinkRemovedShapes = useCallback((shapes: WhiteboardShape[], delSet: Set<string>): WhiteboardShape[] => {
    const byId = new Map(shapes.map((s) => [s.id, s]));
    return shapes
      .filter((s) => !delSet.has(s.id))
      .map((s) => {
        if (s.kind !== 'arrow') return s;
        if ((s.fromId && delSet.has(s.fromId)) || (s.toId && delSet.has(s.toId))) {
          const ep = resolveArrowEndpoints(s, byId);
          const clean: WhiteboardShape = { ...s, x: ep.x1, y: ep.y1, x2: ep.x2, y2: ep.y2 };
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
  }, []);

  const handleDelete = useCallback(() => {
    if (selectedIds.length === 0) return;
    const delSet = new Set(selectedIds);
    const nextShapes = unlinkRemovedShapes(docRef.current.shapes, delSet);
    commit({ ...docRef.current, shapes: nextShapes });
    setSelectedIds([]);
    setEditingId(null);
  }, [selectedIds, unlinkRemovedShapes, commit]);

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
    if (rect.width < 10 || rect.height < 10) return;
    const bw = Math.max(120, maxX - minX);
    const bh = Math.max(80, maxY - minY);
    const z = Number(Math.max(0.4, Math.min(1.1, Math.min((rect.width - 80) / bw, (rect.height - 110) / bh))).toFixed(2));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    setZoom(z);
    setPan({ x: Math.round(rect.width / 2 - cx * z), y: Math.round(rect.height / 2 - cy * z + 12) });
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

  // Thu phóng bằng con lăn / chụm 2 ngón trên mặt vẽ
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const cur = cameraRef.current;
      if (e.ctrlKey || e.metaKey) {
        const rect = el.getBoundingClientRect();
        const factor = Math.exp(-e.deltaY * 0.0018);
        const nextZ = Number(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, cur.zoom * factor)).toFixed(2));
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
        gestureRef.current = null;
        setPreviewShape(null);
        setMarquee(null);
        setPanning(false);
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
        const nextZ = Number(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, pinch.origZoom * (dist / pinch.startDist))).toFixed(2));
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

  const toWorld = useCallback((clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const cur = cameraRef.current;
    return { x: (clientX - rect.left - cur.x) / cur.zoom, y: (clientY - rect.top - cur.y) / cur.zoom };
  }, []);

  const eraseShapeElement = useCallback(
    (el: Element | null) => {
      const sid = el?.closest<HTMLElement>('[data-shape-id]')?.dataset.shapeId;
      if (!sid) return;
      const g = gestureRef.current;
      if (g?.type === 'erase' && !g.erasedIds.has(sid)) {
        g.erasedIds.add(sid);
        const del = new Set([sid]);
        setDoc((cur) => ({ ...cur, shapes: unlinkRemovedShapes(cur.shapes, del) }));
        setSelectedIds((prev) => prev.filter((id) => id !== sid));
      }
    },
    [unlinkRemovedShapes],
  );

  // Lắng nghe `pointermove` / `pointerup` trên `window` (KHÔNG dùng `setPointerCapture` để click/nhấp đúp luôn chính xác 100%!)
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (pinchActiveRef.current) return;
      const act = gestureRef.current;
      if (!act) return;

      if (act.type === 'pan') {
        const dist = Math.hypot(e.clientX - act.startX, e.clientY - act.startY);
        if (!act.moved && dist < 4) return;
        if (!act.moved) {
          act.moved = true;
          setPanning(true);
        }
        setPan({ x: act.panX + (e.clientX - act.startX), y: act.panY + (e.clientY - act.startY) });
        return;
      }

      if (act.type === 'erase') {
        eraseShapeElement(document.elementFromPoint(e.clientX, e.clientY));
        return;
      }

      const pt = toWorld(e.clientX, e.clientY);

      if (act.type === 'marquee') {
        const dist = Math.hypot(e.clientX - act.startClientX, e.clientY - act.startClientY);
        if (!act.moved && dist < 5) return;
        act.moved = true;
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
        const dist = Math.hypot(e.clientX - act.startClientX, e.clientY - act.startClientY);
        if (!act.moved && dist < 5) return;
        act.moved = true;
        const dx = pt.x - act.startWorldX;
        const dy = pt.y - act.startWorldY;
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
        const dist = Math.hypot(e.clientX - act.startClientX, e.clientY - act.startClientY);
        if (!act.moved && dist < 2) return;
        act.moved = true;
        const dx = pt.x - act.startWorldX;
        const dy = pt.y - act.startWorldY;
        const o = act.orig;
        const minW = 64;
        const minH = 36;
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
        const dist = Math.hypot(e.clientX - act.startClientX, e.clientY - act.startClientY);
        if (!act.moved && dist < 2) return;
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
              return { ...s, x: tx, y: ty, fromId: snap?.shapeId, fromSide: snap?.side };
            }
            return { ...s, x2: tx, y2: ty, w: tx - s.x, h: ty - s.y, toId: snap?.shapeId, toSide: snap?.side };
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
          act.shape = { ...s, x2: tx, y2: ty, w: tx - s.x, h: ty - s.y, toId: snap?.shapeId, toSide: snap?.side };
        } else {
          const x = Math.min(act.startX, pt.x);
          const y = Math.min(act.startY, pt.y);
          act.shape = { ...s, x, y, w: Math.abs(pt.x - act.startX), h: Math.abs(pt.y - act.startY) };
        }
        setPreviewShape(act.shape);
      }
    };

    const onUp = () => {
      const act = gestureRef.current;
      if (!act) return;
      gestureRef.current = null;
      setPanning(false);
      setSnapPreview(null);

      if (act.type === 'pan') {
        if (!act.moved && act.emptyClick) {
          setSelectedIds([]);
          lastTapRef.current = null;
        }
        return;
      }

      if (act.type === 'erase') {
        if (act.erasedIds.size > 0) {
          setPast((p) => [...p.slice(-39), act.snapshot]);
          setFuture([]);
          onChangeRef.current(serializeWhiteboard(docRef.current));
        }
        return;
      }

      if (act.type === 'marquee') {
        setMarquee(null);
        if (act.moved) {
          const x1 = Math.min(act.startX, act.curX);
          const y1 = Math.min(act.startY, act.curY);
          const x2 = Math.max(act.startX, act.curX);
          const y2 = Math.max(act.startY, act.curY);
          const byId = new Map(docRef.current.shapes.map((s) => [s.id, s]));
          const hit = docRef.current.shapes
            .filter((s) => {
              const b = shapeBounds(s, byId);
              return b.maxX >= x1 && b.minX <= x2 && b.maxY >= y1 && b.minY <= y2;
            })
            .map((s) => s.id);
          setSelectedIds((prev) => (act.shiftKey ? Array.from(new Set([...prev, ...hit])) : hit));
        } else {
          // Bấm vào nền trống -> BỎ CHỌN sạch sẽ ngay lập tức!
          if (!act.shiftKey) setSelectedIds([]);
          lastTapRef.current = null;
        }
        stageRef.current?.focus({ preventScroll: true });
        return;
      }

      if (act.type === 'move') {
        if (act.moved) {
          setPast((p) => [...p.slice(-39), act.snapshot]);
          setFuture([]);
          onChangeRef.current(serializeWhiteboard(docRef.current));
          return;
        }
        // Không kéo -> coi là cú bấm sạch vào khối/mũi tên: chọn ngay, hoặc nhấp đúp để mở ô sửa chữ
        const now = Date.now();
        const prevTap = lastTapRef.current;
        if (prevTap && prevTap.id === act.clickedId && now - prevTap.at < 340) {
          lastTapRef.current = null;
          const target = docRef.current.shapes.find((s) => s.id === act.clickedId);
          if (target && target.kind !== 'pen') startEditShape(target);
        } else {
          lastTapRef.current = { id: act.clickedId, at: now };
          setSelectedIds([act.clickedId]);
          stageRef.current?.focus({ preventScroll: true });
        }
        return;
      }

      if (act.type === 'resize' || act.type === 'arrow-end') {
        if (act.moved) {
          setPast((p) => [...p.slice(-39), act.snapshot]);
          setFuture([]);
          onChangeRef.current(serializeWhiteboard(docRef.current));
        }
        return;
      }

      if (act.type === 'draw') {
        let final = act.shape;
        setPreviewShape(null);
        if (final.kind === 'pen') {
          if ((final.points?.length ?? 0) < 2) return;
          final = { ...final, points: simplifyPoints(final.points ?? []) };
          commit({ ...docRef.current, shapes: [...docRef.current.shapes, final] });
          return;
        }
        if (final.kind === 'arrow') {
          const dx = (final.x2 ?? final.x) - final.x;
          const dy = (final.y2 ?? final.y) - final.y;
          if (Math.hypot(dx, dy) < 12) {
            if (act.fromAnchorPort) return;
            final = { ...final, x2: final.x + 130, y2: final.y, w: 130, h: 0, toId: undefined, toSide: undefined };
          }
        } else if (final.w < 24 || final.h < 20) {
          final = {
            ...final,
            w: final.kind === 'sticky' ? 168 : final.kind === 'text' ? 160 : 168,
            h: final.kind === 'sticky' ? 124 : final.kind === 'text' ? 38 : final.kind === 'diamond' ? 98 : 70,
          };
        }
        commit({ ...docRef.current, shapes: [...docRef.current.shapes, final] });
        setSelectedIds([final.id]);
        setTool('select');
        stageRef.current?.focus({ preventScroll: true });
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [commit, eraseShapeElement, startEditShape, toWorld]);

  const onStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pinchActiveRef.current) return;
    const targetEl = e.target as HTMLElement;
    if (targetEl.closest('[data-float-ui="1"]')) return;
    if (colorOpen) setColorOpen(false);
    if (editingRef.current.id) {
      if (targetEl.closest('textarea')) return;
      commitEdit();
    }

    const hitShapeId = targetEl.closest<HTMLElement>('[data-shape-id]')?.dataset.shapeId;

    // 1. Công cụ Kéo nền (Hand), giữ Space, hoặc chuột giữa -> trượt mặt bàn mượt mà
    if (tool === 'hand' || spacePan || e.button === 1) {
      e.preventDefault();
      gestureRef.current = {
        type: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        panX: pan.x,
        panY: pan.y,
        moved: false,
        emptyClick: !hitShapeId,
      };
      return;
    }

    if (e.button !== 0) return;

    // 2. Công cụ Tẩy (Eraser)
    if (tool === 'eraser') {
      gestureRef.current = { type: 'erase', erasedIds: new Set<string>(), snapshot: docRef.current };
      eraseShapeElement(targetEl);
      return;
    }

    // 3. Kéo từ chấm neo 4 cạnh khối đang chọn -> tạo mũi tên Smart Connector ngay lập tức (chuẩn FigJam!)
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
          heads: arrowHeads,
          color: BOARD_COLORS[7],
        };
        gestureRef.current = {
          type: 'draw',
          shape: arrow,
          startClientX: e.clientX,
          startClientY: e.clientY,
          startX: p.x,
          startY: p.y,
          fromAnchorPort: true,
        };
        setPreviewShape(arrow);
        return;
      }
    }

    // 4. Kéo 4 tay nắm góc Resize (`nw | ne | se | sw`)
    const resizeEl = targetEl.closest<HTMLElement>('[data-resize-handle]');
    if (resizeEl && primaryShape && isBlockShape(primaryShape)) {
      e.stopPropagation();
      const handle = resizeEl.dataset.resizeHandle as ResizeHandle;
      const pt = toWorld(e.clientX, e.clientY);
      gestureRef.current = {
        type: 'resize',
        id: primaryShape.id,
        handle,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startWorldX: pt.x,
        startWorldY: pt.y,
        orig: primaryShape,
        snapshot: docRef.current,
        moved: false,
      };
      return;
    }

    // 5. Kéo đầu/cuối mũi tên đang chọn
    const arrowHandleEl = targetEl.closest<HTMLElement>('[data-arrow-handle]');
    if (arrowHandleEl && primaryShape && primaryShape.kind === 'arrow') {
      e.stopPropagation();
      const end = arrowHandleEl.dataset.arrowHandle as 'start' | 'end';
      gestureRef.current = {
        type: 'arrow-end',
        id: primaryShape.id,
        end,
        startClientX: e.clientX,
        startClientY: e.clientY,
        snapshot: docRef.current,
        moved: false,
      };
      return;
    }

    // 6. Công cụ Chọn (Select): chọn 1, Shift+Click chọn nhiều, kéo di chuyển nhóm, hoặc quét vùng chọn (Marquee)
    if (tool === 'select') {
      const pt = toWorld(e.clientX, e.clientY);
      if (hitShapeId) {
        const orig = docRef.current.shapes.find((s) => s.id === hitShapeId);
        if (!orig) return;
        if (e.shiftKey) {
          setSelectedIds((prev) => (prev.includes(orig.id) ? prev.filter((id) => id !== orig.id) : [...prev, orig.id]));
          return;
        }
        const curSel = selectedIdsRef.current;
        const nextSel = curSel.includes(orig.id) ? curSel : [orig.id];
        if (!curSel.includes(orig.id)) setSelectedIds(nextSel);
        const origMap = new Map<string, WhiteboardShape>();
        for (const s of docRef.current.shapes) {
          if (nextSel.includes(s.id)) origMap.set(s.id, s);
        }
        gestureRef.current = {
          type: 'move',
          clickedId: orig.id,
          ids: nextSel,
          startClientX: e.clientX,
          startClientY: e.clientY,
          startWorldX: pt.x,
          startWorldY: pt.y,
          origMap,
          snapshot: docRef.current,
          moved: false,
        };
      } else {
        gestureRef.current = {
          type: 'marquee',
          startClientX: e.clientX,
          startClientY: e.clientY,
          startX: pt.x,
          startY: pt.y,
          curX: pt.x,
          curY: pt.y,
          shiftKey: e.shiftKey,
          moved: false,
        };
      }
      return;
    }

    // 7. Các công cụ vẽ hình / mũi tên / bút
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
        heads: arrowHeads,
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
    gestureRef.current = {
      type: 'draw',
      shape: base,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: pt.x,
      startY: pt.y,
      fromAnchorPort: false,
    };
    setPreviewShape(base);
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
    if (e.key === 'Escape') {
      e.preventDefault();
      if (colorOpen) setColorOpen(false);
      if (tool !== 'select') setTool('select');
      if (selectedIds.length > 0) setSelectedIds([]);
      return;
    }
    if ((e.key === 'Enter' || e.key === 'F2') && primaryShape && primaryShape.kind !== 'pen') {
      e.preventDefault();
      startEditShape(primaryShape);
      return;
    }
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
    if (selectedIds.length > 0) updateSelected((s) => ({ ...s, color: c }));
    setColorOpen(false);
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

  const applyArrowHeads = (nextHeads: ArrowHeads) => {
    setArrowHeads(nextHeads);
    if (selectedIds.length > 0) {
      updateSelected((s) => (s.kind === 'arrow' ? { ...s, heads: nextHeads } : s));
    }
  };

  const showFloatBar = selectedIds.length > 0 && !editingId && !previewShape && !marquee;

  const activeColor = primaryShape?.color ?? color;
  const stageCursorClass =
    panning
      ? styles.stageGrabbing
      : spacePan || tool === 'hand'
        ? styles.stageGrab
        : tool === 'select'
          ? styles.stageSelect
          : tool === 'eraser'
            ? styles.stageErase
            : styles.stageDraw;

  return (
    <section className={styles.wrap} aria-label="Bảng vẽ tự do">
      <div
        ref={stageRef}
        tabIndex={0}
        className={`${styles.stage} ${stageCursorClass}`}
        onPointerDown={onStagePointerDown}
        onKeyDown={onStageKeyDown}
      >
        {/* Thanh công cụ vẽ nổi gọn ở chính giữa mép trên chuẩn FigJam / Excalidraw */}
        <div
          data-float-ui="1"
          className={styles.topDock}
          role="toolbar"
          aria-label="Công cụ vẽ"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {TOOLS.map((t) => (
            <React.Fragment key={t.id}>
              <button
                type="button"
                className={`${styles.toolBtn} ${tool === t.id ? styles.toolBtnActive : ''}`}
                aria-pressed={tool === t.id}
                onClick={() => {
                  setTool(t.id);
                  setColorOpen(false);
                }}
                title={`${t.label} (${t.key})`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
              {t.sepAfter && <span className={styles.sep} aria-hidden="true" />}
            </React.Fragment>
          ))}

          <span className={styles.sep} aria-hidden="true" />
          <div className={styles.colorTriggerWrap}>
            <button
              type="button"
              className={styles.colorDotBtn}
              aria-label="Bảng màu vẽ"
              title="Đổi màu nét vẽ mặc định"
              onClick={() => setColorOpen((o) => !o)}
            >
              <span className={styles.colorDotFill} style={{ background: activeColor }} />
            </button>
            {colorOpen && (
              <div className={styles.colorPopover} role="group" aria-label="Màu nét">
                {BOARD_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`${styles.swatch} ${activeColor.toLowerCase() === c ? styles.swatchActive : ''}`}
                    style={{ background: c }}
                    aria-label={`Chọn màu ${c}`}
                    onClick={() => applyColor(c)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <svg className={styles.svg}>
          <defs>
            <marker id="wb-head" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="context-stroke" />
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
                  <g
                    key={s.id}
                    data-shape-id={s.id}
                    data-selected={sel || undefined}
                    style={{ cursor: tool === 'eraser' ? 'cell' : tool === 'select' ? 'pointer' : undefined }}
                  >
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
                const heads: ArrowHeads = s.heads ?? 'end';
                const markerStart = heads === 'both' ? 'url(#wb-head)' : undefined;
                const markerEnd = heads === 'end' || heads === 'both' ? 'url(#wb-head)' : undefined;
                return (
                  <g
                    key={s.id}
                    data-shape-id={s.id}
                    data-arrow-heads={heads}
                    data-selected={sel || undefined}
                    style={{ color: s.color, cursor: tool === 'select' ? 'pointer' : undefined }}
                  >
                    <circle cx={info.midX} cy={info.midY} r={8} fill="transparent" />
                    <path d={info.d} fill="none" stroke="transparent" strokeWidth={16} />
                    <path
                      d={info.d}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={sel ? 3 : 2.2}
                      strokeDasharray={dashArr}
                      markerStart={markerStart}
                      markerEnd={markerEnd}
                    />
                    {isEdit ? (
                      <foreignObject x={info.midX - 68} y={info.midY - 16} width={136} height={32}>
                        <textarea
                          ref={inputRef}
                          rows={1}
                          className={styles.arrowLabelInput}
                          value={draftText}
                          aria-label="Nhãn mũi tên"
                          onChange={(e) => setDraftText(e.target.value)}
                          onBlur={commitEdit}
                          onPointerDown={(e) => e.stopPropagation()}
                          onKeyDown={(e) => {
                            e.stopPropagation();
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              commitEdit();
                              stageRef.current?.focus({ preventScroll: true });
                            } else if (e.key === 'Escape') {
                              e.preventDefault();
                              editingRef.current = { id: null, text: '' };
                              setEditingId(null);
                              stageRef.current?.focus({ preventScroll: true });
                            }
                          }}
                        />
                      </foreignObject>
                    ) : (
                      s.text?.trim() && (
                        <foreignObject x={info.midX - 68} y={info.midY - 14} width={136} height={28} style={{ pointerEvents: 'none' }}>
                          <div className={styles.arrowLabelPill}>{s.text.trim()}</div>
                        </foreignObject>
                      )
                    )}
                    {sel && selectedIds.length === 1 && !previewShape && (
                      <>
                        <circle data-arrow-handle="start" cx={info.x1} cy={info.y1} r={6} className={styles.arrowHandle} />
                        <circle data-arrow-handle="end" cx={info.x2} cy={info.y2} r={6} className={styles.arrowHandle} />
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
                  data-selected={sel || undefined}
                  style={{ cursor: tool === 'select' ? 'move' : tool === 'eraser' ? 'cell' : undefined }}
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
                  {s.kind === 'text' && (
                    <rect x={s.x} y={s.y} width={s.w} height={s.h} fill="transparent" stroke="none" />
                  )}

                  {/* Khung chọn mảnh sắc nét */}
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
                        onPointerDown={(e) => e.stopPropagation()}
                        onKeyDown={(e) => {
                          e.stopPropagation();
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            commitEdit();
                            stageRef.current?.focus({ preventScroll: true });
                          } else if (e.key === 'Escape') {
                            e.preventDefault();
                            editingRef.current = { id: null, text: '' };
                            setEditingId(null);
                            stageRef.current?.focus({ preventScroll: true });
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
                        <div className={styles.shapeTextView} style={s.kind === 'text' ? { color: s.color, fontSize: 15 } : undefined}>
                          {s.text}
                        </div>
                      </foreignObject>
                    )
                  )}

                  {/* 4 tay nắm góc Resize + 4 chấm neo giữa cạnh (tách hẳn nhau chuẩn FigJam — không bao giờ bấm nhầm!) */}
                  {sel && selectedIds.length === 1 && !isEdit && !previewShape && (
                    <>
                      {(
                        [
                          ['nw', s.x - 3, s.y - 3],
                          ['ne', s.x + s.w + 3, s.y - 3],
                          ['se', s.x + s.w + 3, s.y + s.h + 3],
                          ['sw', s.x - 3, s.y + s.h + 3],
                        ] as [ResizeHandle, number, number][]
                      ).map(([h, hx, hy]) => (
                        <rect
                          key={h}
                          data-resize-handle={h}
                          x={hx - 4.5}
                          y={hy - 4.5}
                          width={9}
                          height={9}
                          rx={2.5}
                          className={styles.resizeHandle}
                          style={{ cursor: RESIZE_CURSORS[h] }}
                        />
                      ))}

                      {allAnchors(s).map((a) => {
                        const ox = a.side === 'left' ? -13 : a.side === 'right' ? 13 : 0;
                        const oy = a.side === 'top' ? -13 : a.side === 'bottom' ? 13 : 0;
                        return (
                          <g key={a.side} data-anchor-shape={s.id} data-anchor-side={a.side} style={{ cursor: 'crosshair' }}>
                            <circle cx={a.x + ox} cy={a.y + oy} r={10} fill="transparent" />
                            <circle cx={a.x + ox} cy={a.y + oy} r={5} className={styles.anchorPort}>
                              <title>Kéo từ chấm này để nối mũi tên sang khối khác</title>
                            </circle>
                          </g>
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
            {marquee && <rect x={marquee.x} y={marquee.y} width={marquee.w} height={marquee.h} className={styles.marqueeBox} />}
          </g>
        </svg>

        {/* Thanh nổi ngữ cảnh cố định gọn ở giữa dưới khung vẽ (không bao giờ che khuất các khối lân cận!) */}
        {showFloatBar && (
          <div
            data-float-ui="1"
            className={styles.floatBar}
            role="toolbar"
            aria-label="Tuỳ chỉnh hình đang chọn"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className={styles.swatches} role="group" aria-label="Màu đối tượng">
              {BOARD_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`${styles.swatch} ${activeColor.toLowerCase() === c ? styles.swatchActive : ''}`}
                  style={{ background: c }}
                  aria-label={`Chọn màu ${c}`}
                  onClick={() => applyColor(c)}
                />
              ))}
            </div>
            <span className={styles.sep} aria-hidden="true" />

            {primaryShape && primaryShape.kind !== 'pen' && (
              <button
                type="button"
                className={styles.floatBtn}
                onClick={() => startEditShape(primaryShape)}
                title={primaryShape.kind === 'arrow' ? 'Gõ nhãn mũi tên (Nhấp đúp / Enter)' : 'Sửa chữ (Nhấp đúp / Enter)'}
                aria-label="Sửa chữ"
              >
                <Pencil size={13} />
              </button>
            )}

            {primaryShape && isBlockShape(primaryShape) && primaryShape.kind !== 'text' && primaryShape.kind !== 'sticky' && (
              <button type="button" className={styles.floatChip} onClick={cycleFill} title="Đổi kiểu nền (Trắng / Nền dịu / Trong suốt)">
                {primaryShape.fill === 'tinted' ? 'Nền dịu' : primaryShape.fill === 'none' ? 'Trong suốt' : 'Nền trắng'}
              </button>
            )}

            {primaryShape && primaryShape.kind === 'arrow' && (
              <>
                <div className={styles.headSegment} role="group" aria-label="Kiểu đầu đường nối">
                  <button
                    type="button"
                    className={`${styles.headSegBtn} ${(primaryShape.heads ?? 'end') === 'none' ? styles.headSegBtnActive : ''}`}
                    aria-pressed={(primaryShape.heads ?? 'end') === 'none'}
                    aria-label="Không mũi tên"
                    title="Đường nối không mũi tên"
                    onClick={() => applyArrowHeads('none')}
                  >
                    <Minus size={14} />
                  </button>
                  <button
                    type="button"
                    className={`${styles.headSegBtn} ${(primaryShape.heads ?? 'end') === 'end' ? styles.headSegBtnActive : ''}`}
                    aria-pressed={(primaryShape.heads ?? 'end') === 'end'}
                    aria-label="Mũi tên 1 chiều"
                    title="Mũi tên 1 chiều"
                    onClick={() => applyArrowHeads('end')}
                  >
                    <MoveRight size={14} />
                  </button>
                  <button
                    type="button"
                    className={`${styles.headSegBtn} ${(primaryShape.heads ?? 'end') === 'both' ? styles.headSegBtnActive : ''}`}
                    aria-pressed={(primaryShape.heads ?? 'end') === 'both'}
                    aria-label="Mũi tên 2 chiều"
                    title="Mũi tên 2 chiều"
                    onClick={() => applyArrowHeads('both')}
                  >
                    <MoveHorizontal size={14} />
                  </button>
                </div>
                <button type="button" className={styles.floatChip} onClick={cycleArrowCurve} title="Đổi kiểu đường nối (Cong / Vuông góc / Thẳng)">
                  {primaryShape.curve === 'curved' ? 'Cong' : primaryShape.curve === 'elbow' ? 'Vuông góc' : 'Thẳng'}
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
            <button
              type="button"
              className={`${styles.floatBtn} ${styles.floatBtnDanger}`}
              onClick={handleDelete}
              title="Xoá (Delete)"
              aria-label="Xoá đối tượng đang chọn"
            >
              <Trash2 size={13} />
            </button>
          </div>
        )}

        {/* Khi đang chọn công cụ Mũi tên nhưng chưa chọn hình: cho phép chọn trước kiểu Không đầu / 1 chiều / 2 chiều */}
        {!showFloatBar && !editingId && tool === 'arrow' && (
          <div data-float-ui="1" className={styles.floatBar} role="group" aria-label="Kiểu đường nối sắp vẽ" onPointerDown={(e) => e.stopPropagation()}>
            <span className={styles.barHintLabel}>Đầu đường nối:</span>
            <div className={styles.headSegment} role="group" aria-label="Kiểu đầu đường nối">
              <button
                type="button"
                className={`${styles.headSegBtn} ${arrowHeads === 'none' ? styles.headSegBtnActive : ''}`}
                aria-pressed={arrowHeads === 'none'}
                aria-label="Không mũi tên"
                title="Đường nối không mũi tên"
                onClick={() => setArrowHeads('none')}
              >
                <Minus size={14} />
                <span>Không đầu</span>
              </button>
              <button
                type="button"
                className={`${styles.headSegBtn} ${arrowHeads === 'end' ? styles.headSegBtnActive : ''}`}
                aria-pressed={arrowHeads === 'end'}
                aria-label="Mũi tên 1 chiều"
                title="Mũi tên 1 chiều"
                onClick={() => setArrowHeads('end')}
              >
                <MoveRight size={14} />
                <span>1 chiều</span>
              </button>
              <button
                type="button"
                className={`${styles.headSegBtn} ${arrowHeads === 'both' ? styles.headSegBtnActive : ''}`}
                aria-pressed={arrowHeads === 'both'}
                aria-label="Mũi tên 2 chiều"
                title="Mũi tên 2 chiều"
                onClick={() => setArrowHeads('both')}
              >
                <MoveHorizontal size={14} />
                <span>2 chiều</span>
              </button>
            </div>
          </div>
        )}

        {/* Gợi ý nhỏ tinh tế ở góc dưới trái khi chưa chọn hình */}
        {!showFloatBar && !editingId && tool !== 'arrow' && (
          <div className={styles.cornerHint} aria-hidden="true">
            Bấm chọn khối · Nhấp đúp sửa chữ · Kéo chấm xanh cạnh khối để nối mũi tên
          </div>
        )}

        {/* Cụm thu phóng & xuất SVG nổi góc dưới phải đồng bộ 100% với Sơ đồ tư duy */}
        <div data-float-ui="1" className={styles.bottomDock} onPointerDown={(e) => e.stopPropagation()}>
          <button
            type="button"
            className={styles.dockBtn}
            onClick={() => setZoom((z) => Math.max(MIN_ZOOM, Number((z - 0.15).toFixed(2))))}
            title="Thu nhỏ"
            aria-label="Thu nhỏ"
          >
            <ZoomOut size={14} />
          </button>
          <span className={styles.zoomLabel}>{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            className={styles.dockBtn}
            onClick={() => setZoom((z) => Math.min(MAX_ZOOM, Number((z + 0.15).toFixed(2))))}
            title="Phóng to"
            aria-label="Phóng to"
          >
            <ZoomIn size={14} />
          </button>
          <button type="button" className={styles.dockBtn} onClick={fitView} title="Căn vừa khung" aria-label="Căn vừa khung">
            <Maximize2 size={14} />
          </button>
          <span className={styles.sep} aria-hidden="true" />
          <button
            type="button"
            className={styles.dockTextBtn}
            onClick={() => downloadText(noteFileName(title || 'bang-ve').replace(/\.md$/, '.svg'), whiteboardToSvg(doc))}
            title="Tải ảnh SVG"
          >
            <Download size={13} aria-hidden="true" /> SVG
          </button>
        </div>
      </div>
    </section>
  );
}
