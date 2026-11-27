'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Maximize2,
  Pencil,
  Plus,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  addChildNode,
  addChildrenFromLines,
  addSiblingNode,
  edgePath,
  findNode,
  findParent,
  isDescendant,
  layoutMindmap,
  MINDMAP_COLORS,
  mindmapToSvg,
  moveNode,
  parseMindmap,
  removeNode,
  serializeMindmap,
  shiftSibling,
  toggleNodeCollapse,
  updateNodeColor,
  updateNodeText,
  type LayoutNode,
  type MindmapDoc,
  type MindmapLayoutMode,
} from '@/lib/mindmap';
import { downloadText, noteFileName } from '@/lib/note-export';
import styles from './MindmapEditor.module.css';

interface Props {
  value: string;
  title: string;
  onChange: (serialized: string) => void;
  /** Đồng bộ trạng thái Hoàn tác/Làm lại lên thanh trên của trang soạn thảo. */
  onHistoryChange?: (history: { canUndo: boolean; canRedo: boolean; undo: () => void; redo: () => void }) => void;
}

type DropPosition = 'inside' | 'before' | 'after';

interface DragPreview {
  nodeId: string;
  text: string;
  color: string;
  clientX: number;
  clientY: number;
  targetId: string | null;
  position: DropPosition;
  explicitSide?: 'left' | 'right';
}

type ActiveGesture =
  | {
      kind: 'pan';
      startX: number;
      startY: number;
      panX: number;
      panY: number;
      moved: boolean;
      clickedNodeId: string | null;
    }
  | {
      kind: 'branch';
      nodeId: string;
      text: string;
      color: string;
      startX: number;
      startY: number;
      moved: boolean;
      targetId: string | null;
      position: DropPosition;
      explicitSide?: 'left' | 'right';
    };

const MIN_ZOOM = 0.4;
const MAX_ZOOM = 2.0;

/**
 * Trình vẽ Sơ đồ tư duy chuẩn MindMeister:
 * - Tương tác không bao giờ kẹt: bấm vào nhánh là chọn, bấm ra nền trống hoặc nhấn Esc là bỏ chọn sạch sẽ;
 *   nhấp đúp (hoặc bấm lại / F2) là sửa chữ; kéo nhánh > 6px mới bắt đầu di chuyển nhánh.
 * - Không có thanh công cụ ngang nặng nề: nút `+` nằm ngay trên nhánh đang chọn, thanh nổi gọn gàng phía trên nhánh,
 *   và cụm thu phóng / bố cục nổi gọn ở góc dưới phải như MindMeister.
 */
export default function MindmapEditor({ value, title, onChange, onHistoryChange }: Props) {
  const [doc, setDoc] = useState<MindmapDoc>(() => parseMindmap(value, title || 'Chủ đề chính'));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState<string>('');
  const [past, setPast] = useState<MindmapDoc[]>([]);
  const [future, setFuture] = useState<MindmapDoc[]>([]);
  const [dragPreview, setDragPreview] = useState<DragPreview | null>(null);
  const [panning, setPanning] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 420, y: 260 });
  const [zoom, setZoom] = useState<number>(1);

  const gestureRef = useRef<ActiveGesture | null>(null);
  const lastTapRef = useRef<{ id: string; at: number } | null>(null);
  const pinchActiveRef = useRef(false);

  const docRef = useRef(doc);
  docRef.current = doc;
  const cameraRef = useRef({ x: 420, y: 260, zoom: 1 });
  cameraRef.current = { x: pan.x, y: pan.y, zoom };
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const layout = useMemo(() => layoutMindmap(doc), [doc]);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const layoutById = useMemo(() => new Map(layout.nodes.map((ln) => [ln.node.id, ln])), [layout.nodes]);
  const selectedNode = useMemo(() => (selectedId ? findNode(doc.root, selectedId) : null), [doc, selectedId]);
  const selectedLayout = selectedId ? layoutById.get(selectedId) : undefined;

  const commit = useCallback((next: MindmapDoc, pushHistory = true) => {
    setDoc((cur) => {
      if (pushHistory) {
        setPast((p) => [...p.slice(-39), cur]);
        setFuture([]);
      }
      return next;
    });
    onChangeRef.current(serializeMindmap(next));
  }, []);

  const fitView = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const { bounds } = layoutRef.current;
    const s = Math.max(MIN_ZOOM, Math.min(1.05, Math.min((rect.width - 56) / bounds.width, (rect.height - 64) / bounds.height)));
    const cx = (bounds.minX + bounds.maxX) / 2;
    const cy = (bounds.minY + bounds.maxY) / 2;
    setZoom(Number(s.toFixed(2)));
    setPan({ x: Math.round(rect.width / 2 - cx * s), y: Math.round(rect.height / 2 - cy * s) });
  }, []);

  const fittedOnce = useRef(false);
  useEffect(() => {
    if (fittedOnce.current) return;
    fittedOnce.current = true;
    fitView();
  }, [fitView]);

  useEffect(() => {
    if (editingId) {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
    }
  }, [editingId]);

  const startEdit = useCallback((id: string, currentText: string) => {
    lastTapRef.current = null;
    editingRef.current = { id, text: currentText };
    setSelectedId(id);
    setEditingId(id);
    setDraftText(currentText);
  }, []);

  const editingRef = useRef<{ id: string | null; text: string }>({ id: null, text: '' });
  editingRef.current = { id: editingId, text: draftText };

  const commitEdit = useCallback(() => {
    const { id, text } = editingRef.current;
    if (!id) return;
    editingRef.current = { id: null, text: '' };
    const trimmed = text.trim() || 'Nhánh mới';
    const cur = findNode(docRef.current.root, id);
    if (cur && cur.text !== trimmed) commit(updateNodeText(docRef.current, id, trimmed));
    setEditingId(null);
  }, [commit]);

  const handleAddChild = useCallback(
    (parentId?: string) => {
      const pid = parentId ?? selectedId ?? docRef.current.root.id;
      const res = addChildNode(docRef.current, pid);
      commit(res.doc);
      setSelectedId(res.newId);
      setEditingId(res.newId);
      setDraftText('Nhánh mới');
    },
    [selectedId, commit],
  );

  const handleAddSibling = useCallback(
    (nodeId?: string) => {
      const nid = nodeId ?? selectedId ?? docRef.current.root.id;
      const res = addSiblingNode(docRef.current, nid);
      commit(res.doc);
      setSelectedId(res.newId);
      setEditingId(res.newId);
      setDraftText('Nhánh mới');
    },
    [selectedId, commit],
  );

  const handleDelete = useCallback(() => {
    if (!selectedId || selectedId === docRef.current.root.id) return;
    const res = removeNode(docRef.current, selectedId);
    commit(res.doc);
    setSelectedId(res.fallbackSelectId);
    setEditingId(null);
  }, [selectedId, commit]);

  const handleUndo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const prev = p[p.length - 1];
      setFuture((f) => [docRef.current, ...f.slice(0, 39)]);
      setDoc(prev);
      onChangeRef.current(serializeMindmap(prev));
      return p.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setPast((p) => [...p.slice(-39), docRef.current]);
      setDoc(next);
      onChangeRef.current(serializeMindmap(next));
      return f.slice(1);
    });
  }, []);

  const handleLayout = (mode: MindmapLayoutMode) => {
    if (doc.layout === mode) return;
    commit({ ...doc, layout: mode });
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

  // Lắng nghe kéo thả / trượt nền trên `window` để KHÔNG bao giờ cần `setPointerCapture` làm hỏng click/dblclick!
  useEffect(() => {
    const toWorld = (clientX: number, clientY: number) => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      const cur = cameraRef.current;
      return { x: (clientX - rect.left - cur.x) / cur.zoom, y: (clientY - rect.top - cur.y) / cur.zoom };
    };

    const findDrop = (
      worldX: number,
      worldY: number,
      draggingId: string,
    ): { targetId: string | null; position: DropPosition; explicitSide?: 'left' | 'right' } => {
      const curDoc = docRef.current;
      const curLayout = layoutRef.current;
      let best: { ln: LayoutNode; dist: number; pos: DropPosition } | null = null;
      for (const ln of curLayout.nodes) {
        if (ln.node.id === draggingId || isDescendant(curDoc.root, draggingId, ln.node.id)) continue;
        const padX = 24;
        const padY = 14;
        if (
          worldX < ln.x - ln.w / 2 - padX ||
          worldX > ln.x + ln.w / 2 + padX ||
          worldY < ln.y - ln.h / 2 - padY ||
          worldY > ln.y + ln.h / 2 + padY
        ) {
          continue;
        }
        const dist = Math.hypot(worldX - ln.x, worldY - ln.y);
        let pos: DropPosition = 'inside';
        if (ln.depth > 0) {
          const relY = (worldY - (ln.y - ln.h / 2)) / Math.max(1, ln.h);
          if (relY < 0.28) pos = 'before';
          else if (relY > 0.72) pos = 'after';
        }
        if (!best || dist < best.dist) best = { ln, dist, pos };
      }
      if (!best) return { targetId: null, position: 'inside' };
      const explicitSide =
        best.ln.depth === 0 && curDoc.layout === 'balanced' ? (worldX < best.ln.x ? 'left' : 'right') : undefined;
      return { targetId: best.ln.node.id, position: best.pos, explicitSide };
    };

    const onMove = (e: PointerEvent) => {
      if (pinchActiveRef.current) return;
      const g = gestureRef.current;
      if (!g) return;
      const dist = Math.hypot(e.clientX - g.startX, e.clientY - g.startY);

      if (g.kind === 'pan') {
        if (!g.moved && dist < 4) return;
        if (!g.moved) {
          g.moved = true;
          setPanning(true);
        }
        setPan({ x: g.panX + (e.clientX - g.startX), y: g.panY + (e.clientY - g.startY) });
        return;
      }

      if (g.kind === 'branch') {
        if (!g.moved && dist < 6) return;
        g.moved = true;
        const w = toWorld(e.clientX, e.clientY);
        const hit = findDrop(w.x, w.y, g.nodeId);
        g.targetId = hit.targetId;
        g.position = hit.position;
        g.explicitSide = hit.explicitSide;
        setDragPreview({
          nodeId: g.nodeId,
          text: g.text,
          color: g.color,
          clientX: e.clientX,
          clientY: e.clientY,
          targetId: hit.targetId,
          position: hit.position,
          explicitSide: hit.explicitSide,
        });
      }
    };

    const onUp = () => {
      const g = gestureRef.current;
      if (!g) return;
      gestureRef.current = null;
      setPanning(false);
      setDragPreview(null);

      if (g.kind === 'branch') {
        if (g.moved) {
          if (g.targetId) {
            commit(moveNode(docRef.current, g.nodeId, g.targetId, g.position, g.explicitSide));
            setSelectedId(g.nodeId);
          }
          return;
        }
        // Không kéo -> coi là cú bấm sạch vào nhánh: chọn ngay, hoặc nhấp đúp để sửa chữ
        const now = Date.now();
        const prevTap = lastTapRef.current;
        lastTapRef.current = { id: g.nodeId, at: now };
        if (editingRef.current.id && editingRef.current.id !== g.nodeId) commitEdit();
        if (prevTap && prevTap.id === g.nodeId && now - prevTap.at < 340) {
          const target = findNode(docRef.current.root, g.nodeId);
          if (target) startEdit(target.id, target.text);
        } else {
          setSelectedId(g.nodeId);
          stageRef.current?.focus({ preventScroll: true });
        }
        return;
      }

      if (g.kind === 'pan' && !g.moved) {
        if (g.clickedNodeId) {
          const now = Date.now();
          const prevTap = lastTapRef.current;
          lastTapRef.current = { id: g.clickedNodeId, at: now };
          if (editingRef.current.id && editingRef.current.id !== g.clickedNodeId) commitEdit();
          if (prevTap && prevTap.id === g.clickedNodeId && now - prevTap.at < 340) {
            const target = findNode(docRef.current.root, g.clickedNodeId);
            if (target) startEdit(target.id, target.text);
          } else {
            setSelectedId(g.clickedNodeId);
            stageRef.current?.focus({ preventScroll: true });
          }
        } else {
          // Bấm vào nền trống -> lưu ô đang gõ (nếu có) và BỎ CHỌN sạch sẽ!
          if (editingRef.current.id) commitEdit();
          setSelectedId(null);
          lastTapRef.current = null;
        }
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
  }, [commit, commitEdit, startEdit]);

  const navigateByArrow = useCallback(
    (key: 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight') => {
      if (!selectedId) {
        setSelectedId(doc.root.id);
        return;
      }
      const cur = layoutById.get(selectedId);
      if (!cur) return;

      if (key === 'ArrowUp' || key === 'ArrowDown') {
        const parent = findParent(doc.root, selectedId);
        if (!parent) return;
        const sameSideSiblings = parent.children.filter((c) => layoutById.get(c.id)?.side === cur.side);
        const idx = sameSideSiblings.findIndex((c) => c.id === selectedId);
        const nextIdx = key === 'ArrowUp' ? idx - 1 : idx + 1;
        if (nextIdx >= 0 && nextIdx < sameSideSiblings.length) {
          setSelectedId(sameSideSiblings[nextIdx].id);
        }
        return;
      }

      const goRight = key === 'ArrowRight';
      if (cur.depth === 0) {
        const sideKids = doc.root.children.filter((c) => layoutById.get(c.id)?.side === (goRight ? 'right' : 'left'));
        if (sideKids.length > 0) setSelectedId(sideKids[Math.floor(sideKids.length / 2)].id);
        return;
      }

      const towardChildren = (cur.side === 'right' && goRight) || (cur.side === 'left' && !goRight);
      if (towardChildren) {
        if (!cur.node.collapsed && cur.node.children.length > 0) {
          setSelectedId(cur.node.children[0].id);
        }
      } else {
        const parent = findParent(doc.root, selectedId);
        if (parent) setSelectedId(parent.id);
      }
    },
    [doc.root, layoutById, selectedId],
  );

  const onStageKeyDown = (e: React.KeyboardEvent) => {
    if (editingId) return;
    if (e.key === 'Escape') {
      if (selectedId) {
        e.preventDefault();
        setSelectedId(null);
      }
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      handleAddChild();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (!selectedId) setSelectedId(doc.root.id);
      else handleAddSibling();
    } else if (e.key === 'F2') {
      if (selectedNode) {
        e.preventDefault();
        startEdit(selectedNode.id, selectedNode.text);
      }
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      if (selectedId && selectedId !== doc.root.id) {
        e.preventDefault();
        handleDelete();
      }
    } else if (e.altKey && selectedId && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      commit(shiftSibling(doc, selectedId, e.key === 'ArrowUp' ? -1 : 1));
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      navigateByArrow(e.key);
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) handleRedo();
      else handleUndo();
    } else if (e.ctrlKey && !e.metaKey && !e.shiftKey && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      handleRedo();
    }
  };

  const onStagePaste = (e: React.ClipboardEvent) => {
    if (editingId) return;
    const text = e.clipboardData.getData('text/plain');
    if (!text || !text.includes('\n')) return;
    e.preventDefault();
    const res = addChildrenFromLines(doc, selectedId ?? doc.root.id, text.split('\n'));
    if (res.lastId) {
      commit(res.doc);
      setSelectedId(res.lastId);
    }
  };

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
        setDragPreview(null);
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

  const onNodePointerDown = (e: React.PointerEvent<HTMLDivElement>, ln: LayoutNode) => {
    if (pinchActiveRef.current || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, textarea, input')) return;
    if (editingId === ln.node.id) return;
    e.stopPropagation();

    if (ln.depth === 0) {
      gestureRef.current = {
        kind: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        panX: pan.x,
        panY: pan.y,
        moved: false,
        clickedNodeId: ln.node.id,
      };
      return;
    }

    gestureRef.current = {
      kind: 'branch',
      nodeId: ln.node.id,
      text: ln.node.text,
      color: ln.color,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      targetId: null,
      position: 'inside',
    };
  };

  const onStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pinchActiveRef.current || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('[data-node="1"], [data-float-ui="1"]')) return;
    gestureRef.current = {
      kind: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      panX: pan.x,
      panY: pan.y,
      moved: false,
      clickedNodeId: null,
    };
  };

  const adjustZoom = (delta: number) => setZoom((z) => Number(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z + delta)).toFixed(2)));

  const exportSvg = () => {
    const svg = mindmapToSvg(doc);
    downloadText(noteFileName(title || doc.root.text).replace(/\.md$/, '.svg'), svg);
  };

  const activeColor = selectedNode?.color ?? selectedLayout?.color ?? MINDMAP_COLORS[0];
  const stageRect = stageRef.current?.getBoundingClientRect();
  const showFloatBar = Boolean(selectedLayout && selectedNode && !editingId && !dragPreview);

  return (
    <section className={styles.wrap} aria-label="Trình vẽ sơ đồ tư duy">
      <div
        ref={stageRef}
        tabIndex={0}
        className={`${styles.stage} ${panning ? styles.stagePanning : ''} ${dragPreview ? styles.stageDragging : ''}`}
        onKeyDown={onStageKeyDown}
        onPaste={onStagePaste}
        onPointerDown={onStagePointerDown}
      >
        <div className={styles.viewport} style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}>
          <svg className={styles.svgLayer} width={1} height={1}>
            {layout.edges.map((e) => (
              <path
                key={e.id}
                d={edgePath(e)}
                fill="none"
                stroke={e.color}
                strokeWidth={e.to.depth === 1 ? 2.6 : 1.8}
                strokeOpacity={0.84}
                strokeLinecap="round"
              />
            ))}
          </svg>

          {layout.nodes.map((ln) => {
            const isRoot = ln.depth === 0;
            const isL1 = ln.depth === 1;
            const isSub = ln.depth >= 2;
            const isSelected = ln.node.id === selectedId;
            const isEditing = ln.node.id === editingId;
            const hasKids = ln.node.children.length > 0;
            const isDraggingThis = dragPreview?.nodeId === ln.node.id;
            const isDropTarget = dragPreview?.targetId === ln.node.id;
            const dropPos = isDropTarget ? dragPreview.position : null;

            const plusRightClass = hasKids ? styles.quickPlusRightFar : styles.quickPlusRight;
            const plusLeftClass = hasKids ? styles.quickPlusLeftFar : styles.quickPlusLeft;

            return (
              <div
                key={ln.node.id}
                data-node="1"
                data-node-id={ln.node.id}
                data-selected={isSelected || undefined}
                role="button"
                aria-label={ln.node.text}
                tabIndex={-1}
                className={[
                  styles.nodeBox,
                  isRoot ? styles.nodeRoot : isL1 ? styles.nodeL1 : styles.nodeSub,
                  isSub && ln.side === 'left' ? styles.nodeAlignRight : isSub ? styles.nodeAlignLeft : '',
                  isSelected ? styles.nodeSelected : '',
                  isDraggingThis ? styles.nodeDragging : '',
                  dropPos === 'inside' ? styles.nodeDropInside : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{
                  left: ln.x,
                  top: ln.y,
                  width: ln.w,
                  minHeight: ln.h,
                  ...(isL1 ? { background: ln.color, borderColor: ln.color } : {}),
                  ...(isSub && isSelected ? { borderColor: ln.color } : {}),
                }}
                onPointerDown={(e) => onNodePointerDown(e, ln)}
              >
                {dropPos === 'before' && <span className={styles.dropLineTop} aria-hidden="true" />}
                {dropPos === 'after' && <span className={styles.dropLineBottom} aria-hidden="true" />}

                {isEditing ? (
                  <textarea
                    ref={inputRef}
                    rows={Math.max(1, Math.min(4, draftText.split('\n').length))}
                    className={`${styles.nodeInput} ${isSub && ln.side === 'left' ? styles.inputRight : isSub ? styles.inputLeft : ''}`}
                    value={draftText}
                    aria-label="Nội dung nhánh"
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
                        setEditingId(null);
                        stageRef.current?.focus({ preventScroll: true });
                      }
                    }}
                  />
                ) : (
                  <span className={styles.nodeText}>{ln.node.text}</span>
                )}

                {/* Khớp nối tròn `○` mang màu nhánh chuẩn MindMeister: bấm để thu gọn / mở rộng nhánh con */}
                {!isRoot && hasKids && (
                  <button
                    type="button"
                    className={`${styles.collapseDot} ${ln.side === 'left' ? styles.collapseLeft : styles.collapseRight} ${ln.node.collapsed ? styles.collapseDotFilled : ''}`}
                    style={{
                      borderColor: ln.color,
                      ...(ln.node.collapsed ? { background: ln.color, color: '#fff' } : { color: ln.color }),
                    }}
                    title={ln.node.collapsed ? `Mở rộng ${ln.node.children.length} nhánh con` : 'Thu gọn nhánh'}
                    aria-label={ln.node.collapsed ? 'Mở rộng nhánh' : 'Thu gọn nhánh'}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      commit(toggleNodeCollapse(doc, ln.node.id));
                    }}
                  >
                    {ln.node.collapsed ? ln.node.children.length : ''}
                  </button>
                )}

                {/* Nút `+` trực tiếp ngay cạnh & dưới nhánh đang chọn (tách hẳn khỏi `○`, không bao giờ đè nhau!) */}
                {isSelected && !isEditing && !dragPreview && (
                  <>
                    <button
                      type="button"
                      className={`${styles.quickPlus} ${ln.side === 'left' ? plusLeftClass : plusRightClass}`}
                      title="Thêm nhánh con (Tab)"
                      aria-label="Nhánh con"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAddChild(ln.node.id);
                      }}
                    >
                      <Plus size={12} strokeWidth={2.8} />
                    </button>
                    {!isRoot && (
                      <button
                        type="button"
                        className={`${styles.quickPlus} ${styles.quickPlusBottom}`}
                        title="Thêm nhánh cùng cấp (Enter)"
                        aria-label="Cùng cấp"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAddSibling(ln.node.id);
                        }}
                      >
                        <Plus size={12} strokeWidth={2.8} />
                      </button>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Thanh nổi ngữ cảnh cố định gọn ở mép trên giữa khung (không bao giờ đè lên nhánh lân cận!) */}
        {showFloatBar && selectedNode && (
          <div
            data-float-ui="1"
            className={styles.floatBar}
            role="toolbar"
            aria-label="Tuỳ chỉnh nhánh"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {selectedNode.id !== doc.root.id && (
              <>
                <div className={styles.swatches} role="group" aria-label="Màu nhánh">
                  {MINDMAP_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`${styles.swatch} ${activeColor.toLowerCase() === c ? styles.swatchActive : ''}`}
                      style={{ background: c }}
                      aria-label={`Đổi màu nhánh ${c}`}
                      onClick={() => commit(updateNodeColor(doc, selectedNode.id, c))}
                    />
                  ))}
                </div>
                <span className={styles.sep} aria-hidden="true" />
              </>
            )}
            <button
              type="button"
              className={styles.floatBtn}
              title="Sửa nội dung nhánh (Nhấp đúp / F2)"
              aria-label="Sửa chữ nhánh"
              onClick={() => startEdit(selectedNode.id, selectedNode.text)}
            >
              <Pencil size={13} />
            </button>
            {selectedNode.id !== doc.root.id && (
              <>
                <button
                  type="button"
                  className={styles.floatBtn}
                  title="Đẩy nhánh lên (Alt+↑)"
                  aria-label="Đẩy nhánh lên"
                  onClick={() => commit(shiftSibling(doc, selectedNode.id, -1))}
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  className={styles.floatBtn}
                  title="Đẩy nhánh xuống (Alt+↓)"
                  aria-label="Đẩy nhánh xuống"
                  onClick={() => commit(shiftSibling(doc, selectedNode.id, 1))}
                >
                  <ArrowDown size={13} />
                </button>
                <button
                  type="button"
                  className={`${styles.floatBtn} ${styles.floatBtnDanger}`}
                  title="Xoá nhánh (Delete)"
                  aria-label="Xoá nhánh"
                  onClick={handleDelete}
                >
                  <Trash2 size={13} />
                </button>
              </>
            )}
          </div>
        )}

        {/* Gợi ý nhỏ góc trên trái khi chưa chọn gì (tinh tế như MindMeister) */}
        {!selectedId && !editingId && (
          <div className={styles.cornerHint} aria-hidden="true">
            Bấm chọn nhánh để thêm / đổi màu · Nhấp đúp sửa chữ · Kéo nhánh để chuyển chỗ
          </div>
        )}

        {/* Cụm điều khiển nổi góc dưới phải chuẩn MindMeister */}
        <div data-float-ui="1" className={styles.bottomDock} onPointerDown={(e) => e.stopPropagation()}>
          <div className={styles.segment} role="group" aria-label="Bố cục sơ đồ">
            <button type="button" className={`${styles.segBtn} ${doc.layout === 'balanced' ? styles.segBtnActive : ''}`} onClick={() => handleLayout('balanced')}>
              Hai bên
            </button>
            <button type="button" className={`${styles.segBtn} ${doc.layout === 'right' ? styles.segBtnActive : ''}`} onClick={() => handleLayout('right')}>
              Cây ngang
            </button>
          </div>
          <span className={styles.sep} aria-hidden="true" />
          <button type="button" className={styles.dockBtn} onClick={() => adjustZoom(-0.15)} title="Thu nhỏ" aria-label="Thu nhỏ">
            <ZoomOut size={14} />
          </button>
          <span className={styles.zoomLabel}>{Math.round(zoom * 100)}%</span>
          <button type="button" className={styles.dockBtn} onClick={() => adjustZoom(0.15)} title="Phóng to" aria-label="Phóng to">
            <ZoomIn size={14} />
          </button>
          <button type="button" className={styles.dockBtn} onClick={fitView} title="Căn vừa khung" aria-label="Căn vừa khung">
            <Maximize2 size={14} />
          </button>
          <span className={styles.sep} aria-hidden="true" />
          <button type="button" className={styles.dockTextBtn} onClick={exportSvg} title="Tải ảnh SVG">
            <Download size={13} aria-hidden="true" /> SVG
          </button>
        </div>

        {/* Bóng mờ nhánh khi đang kéo thả */}
        {dragPreview && stageRect && (
          <div
            className={styles.dragGhost}
            style={{
              left: dragPreview.clientX - stageRect.left + 12,
              top: dragPreview.clientY - stageRect.top + 12,
              borderColor: dragPreview.color,
            }}
          >
            <span className={styles.dragGhostDot} style={{ background: dragPreview.color }} />
            <span>{dragPreview.text}</span>
          </div>
        )}
      </div>
    </section>
  );
}
