'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckSquare,
  Download,
  ExternalLink,
  Link2,
  Maximize2,
  Plus,
  Redo2,
  Trash2,
  Undo2,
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
  toggleNodeDone,
  updateNodeColor,
  updateNodeText,
  updateNodeUrl,
  type LayoutNode,
  type MindmapDoc,
  type MindmapLayoutMode,
} from '@/lib/mindmap';
import { downloadText, noteFileName } from '@/lib/note-export';
import { safeHref } from '@/lib/safe-url';
import styles from './MindmapEditor.module.css';

interface Props {
  value: string;
  title: string;
  onChange: (serialized: string) => void;
  /** Biến nhánh đang chọn thành một Công việc thật trong Không gian và nối 2 chiều với sơ đồ này. */
  onCreateTaskFromBranch?: (branchText: string) => void;
  /** Đồng bộ trạng thái Hoàn tác/Làm lại lên thanh trên của trang soạn thảo. */
  onHistoryChange?: (history: { canUndo: boolean; canRedo: boolean; undo: () => void; redo: () => void }) => void;
}

type DropPosition = 'inside' | 'before' | 'after';

interface DragBranchState {
  nodeId: string;
  text: string;
  color: string;
  startClientX: number;
  startClientY: number;
  clientX: number;
  clientY: number;
  active: boolean;
  targetId: string | null;
  position: DropPosition;
  explicitSide?: 'left' | 'right';
}

const MIN_ZOOM = 0.4;
const MAX_ZOOM = 2.0;

/**
 * Trình vẽ Sơ đồ tư duy chuẩn MindMeister:
 * - Phân cấp thị giác: Gốc trung tâm → Cấp 1 viên thuốc màu đặc → Cấp 2+ chữ thoáng sạch, đường cong mềm & khớp tròn `○`.
 * - Nút `+` trực tiếp ngay cạnh & dưới nhánh đang chọn + thanh nổi ngữ cảnh (màu sắc, hoàn thành, link, tạo việc, sắp thứ tự, xoá).
 * - Kéo thả chuyển nhánh (làm con, đổi thứ tự trước/sau, kéo nhánh cấp 1 đổi bên trái/phải gốc).
 * - Điều hướng phím mũi tên, Alt+↑/↓ đổi thứ tự, sửa chữ nhiều dòng, dán nhiều dòng thành nhiều nhánh.
 */
export default function MindmapEditor({ value, title, onChange, onCreateTaskFromBranch, onHistoryChange }: Props) {
  const [doc, setDoc] = useState<MindmapDoc>(() => parseMindmap(value, title || 'Chủ đề chính'));
  const [selectedId, setSelectedId] = useState<string>('root');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState<string>('');
  const [linkEditOpen, setLinkEditOpen] = useState(false);
  const [linkDraft, setLinkDraft] = useState('');
  const [past, setPast] = useState<MindmapDoc[]>([]);
  const [future, setFuture] = useState<MindmapDoc[]>([]);
  const [dragBranch, setDragBranch] = useState<DragBranchState | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 420, y: 260 });
  const [zoom, setZoom] = useState<number>(1);
  const [panning, setPanning] = useState(false);
  const panDragRef = useRef<{ startX: number; startY: number; panX: number; panY: number } | null>(null);
  const branchDragRef = useRef<DragBranchState | null>(null);
  const pinchActiveRef = useRef(false);
  const cameraRef = useRef({ x: 420, y: 260, zoom: 1 });
  cameraRef.current = { x: pan.x, y: pan.y, zoom };
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const layout = useMemo(() => layoutMindmap(doc), [doc]);
  const layoutById = useMemo(() => new Map(layout.nodes.map((ln) => [ln.node.id, ln])), [layout.nodes]);
  const selectedNode = useMemo(() => findNode(doc.root, selectedId) ?? doc.root, [doc, selectedId]);
  const selectedLayout = layoutById.get(selectedNode.id);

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
    const { bounds } = layout;
    const s = Math.max(MIN_ZOOM, Math.min(1.05, Math.min((rect.width - 48) / bounds.width, (rect.height - 64) / bounds.height)));
    const cx = (bounds.minX + bounds.maxX) / 2;
    const cy = (bounds.minY + bounds.maxY) / 2;
    setZoom(Number(s.toFixed(2)));
    setPan({ x: Math.round(rect.width / 2 - cx * s), y: Math.round(rect.height / 2 - cy * s) });
  }, [layout]);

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

  useEffect(() => {
    setLinkEditOpen(false);
  }, [selectedId]);

  const startEdit = useCallback((id: string, currentText: string) => {
    setSelectedId(id);
    setEditingId(id);
    setDraftText(currentText);
    setLinkEditOpen(false);
  }, []);

  const commitEdit = useCallback(() => {
    if (!editingId) return;
    const trimmed = draftText.trim() || 'Nhánh mới';
    const cur = findNode(doc.root, editingId);
    if (cur && cur.text !== trimmed) commit(updateNodeText(doc, editingId, trimmed));
    setEditingId(null);
  }, [editingId, draftText, doc, commit]);

  const handleAddChild = useCallback(
    (parentId?: string) => {
      const pid = parentId ?? selectedId;
      const res = addChildNode(doc, pid);
      commit(res.doc);
      setSelectedId(res.newId);
      setEditingId(res.newId);
      setDraftText('Nhánh mới');
    },
    [doc, selectedId, commit],
  );

  const handleAddSibling = useCallback(
    (nodeId?: string) => {
      const nid = nodeId ?? selectedId;
      const res = addSiblingNode(doc, nid);
      commit(res.doc);
      setSelectedId(res.newId);
      setEditingId(res.newId);
      setDraftText('Nhánh mới');
    },
    [doc, selectedId, commit],
  );

  const handleDelete = useCallback(() => {
    if (selectedId === doc.root.id) return;
    const res = removeNode(doc, selectedId);
    commit(res.doc);
    setSelectedId(res.fallbackSelectId);
    setEditingId(null);
  }, [doc, selectedId, commit]);

  const handleUndo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const prev = p[p.length - 1];
      setFuture((f) => [doc, ...f.slice(0, 39)]);
      setDoc(prev);
      onChangeRef.current(serializeMindmap(prev));
      return p.slice(0, -1);
    });
  }, [doc]);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setPast((p) => [...p.slice(-39), doc]);
      setDoc(next);
      onChangeRef.current(serializeMindmap(next));
      return f.slice(1);
    });
  }, [doc]);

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

  // Điều hướng nhanh giữa các nhánh bằng phím mũi tên
  const navigateByArrow = useCallback(
    (key: 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight') => {
      const cur = layoutById.get(selectedId);
      if (!cur) return;

      if (key === 'ArrowUp' || key === 'ArrowDown') {
        const parent = findParent(doc.root, selectedId);
        if (!parent) return;
        const sameSideSiblings = parent.children.filter((c) => {
          const ln = layoutById.get(c.id);
          return ln && ln.side === cur.side;
        });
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
    if (editingId || linkEditOpen) return;
    if (e.key === 'Tab') {
      e.preventDefault();
      handleAddChild();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleAddSibling();
    } else if (e.key === 'F2' || e.key === ' ') {
      e.preventDefault();
      startEdit(selectedNode.id, selectedNode.text);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      if (selectedId !== doc.root.id) {
        e.preventDefault();
        handleDelete();
      }
    } else if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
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

  // Dán nhiều dòng văn bản vào nhánh đang chọn → tách tự động thành các nhánh con
  const onStagePaste = (e: React.ClipboardEvent) => {
    if (editingId || linkEditOpen) return;
    const text = e.clipboardData.getData('text/plain');
    if (!text || !text.includes('\n')) return;
    e.preventDefault();
    const res = addChildrenFromLines(doc, selectedId, text.split('\n'));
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
        panDragRef.current = null;
        branchDragRef.current = null;
        setDragBranch(null);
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

  const toWorld = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const cur = cameraRef.current;
    return { x: (clientX - rect.left - cur.x) / cur.zoom, y: (clientY - rect.top - cur.y) / cur.zoom };
  };

  /** Tìm nhánh đích khi đang kéo một nhánh khác (bỏ qua chính nó và con cháu của nó). */
  const findDropTarget = (
    worldX: number,
    worldY: number,
    draggingId: string,
  ): { targetId: string | null; position: DropPosition; explicitSide?: 'left' | 'right' } => {
    let best: { ln: LayoutNode; dist: number; pos: DropPosition } | null = null;
    for (const ln of layout.nodes) {
      if (ln.node.id === draggingId || isDescendant(doc.root, draggingId, ln.node.id)) continue;
      const padX = 26;
      const padY = 14;
      const inX = worldX >= ln.x - ln.w / 2 - padX && worldX <= ln.x + ln.w / 2 + padX;
      const inY = worldY >= ln.y - ln.h / 2 - padY && worldY <= ln.y + ln.h / 2 + padY;
      if (!inX || !inY) continue;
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
      best.ln.depth === 0 && doc.layout === 'balanced' ? (worldX < best.ln.x ? 'left' : 'right') : undefined;
    return { targetId: best.ln.node.id, position: best.pos, explicitSide };
  };

  const onNodePointerDown = (e: React.PointerEvent<HTMLDivElement>, ln: LayoutNode) => {
    if (pinchActiveRef.current || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, a, textarea, input')) return;
    if (ln.depth === 0 || editingId === ln.node.id) return;
    e.stopPropagation();
    const state: DragBranchState = {
      nodeId: ln.node.id,
      text: ln.node.text,
      color: ln.color,
      startClientX: e.clientX,
      startClientY: e.clientY,
      clientX: e.clientX,
      clientY: e.clientY,
      active: false,
      targetId: null,
      position: 'inside',
    };
    branchDragRef.current = state;
    stageRef.current?.setPointerCapture(e.pointerId);
  };

  const onStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pinchActiveRef.current) return;
    if ((e.target as HTMLElement).closest('[data-node="1"], [data-float-bar="1"]')) return;
    if (editingId) commitEdit();
    setLinkEditOpen(false);
    setPanning(true);
    panDragRef.current = { startX: e.clientX, startY: e.clientY, panX: pan.x, panY: pan.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pinchActiveRef.current) return;
    if (branchDragRef.current) {
      const b = branchDragRef.current;
      const dist = Math.hypot(e.clientX - b.startClientX, e.clientY - b.startClientY);
      if (!b.active && dist < 7) return;
      const w = toWorld(e.clientX, e.clientY);
      const hit = findDropTarget(w.x, w.y, b.nodeId);
      const next: DragBranchState = {
        ...b,
        active: true,
        clientX: e.clientX,
        clientY: e.clientY,
        targetId: hit.targetId,
        position: hit.position,
        explicitSide: hit.explicitSide,
      };
      branchDragRef.current = next;
      setDragBranch(next);
      return;
    }
    if (!panDragRef.current) return;
    setPan({
      x: panDragRef.current.panX + (e.clientX - panDragRef.current.startX),
      y: panDragRef.current.panY + (e.clientY - panDragRef.current.startY),
    });
  };

  const onStagePointerUp = () => {
    if (branchDragRef.current) {
      const b = branchDragRef.current;
      branchDragRef.current = null;
      setDragBranch(null);
      if (b.active && b.targetId) {
        commit(moveNode(doc, b.nodeId, b.targetId, b.position, b.explicitSide));
        setSelectedId(b.nodeId);
      }
      return;
    }
    setPanning(false);
    panDragRef.current = null;
  };

  const adjustZoom = (delta: number) => setZoom((z) => Number(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z + delta)).toFixed(2)));

  const exportSvg = () => {
    const svg = mindmapToSvg(doc);
    downloadText(noteFileName(title || doc.root.text).replace(/\.md$/, '.svg'), svg);
  };

  const saveNodeLink = () => {
    const raw = linkDraft.trim();
    if (!raw) {
      commit(updateNodeUrl(doc, selectedNode.id, null));
      setLinkEditOpen(false);
      return;
    }
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    commit(updateNodeUrl(doc, selectedNode.id, normalized));
    setLinkEditOpen(false);
  };

  const activeColor = selectedNode.color ?? selectedLayout?.color ?? MINDMAP_COLORS[0];
  const stageRect = stageRef.current?.getBoundingClientRect();

  // Toạ độ màn hình cho Thanh công cụ ngữ cảnh nổi phía trên nhánh đang chọn
  const floatPos = useMemo(() => {
    if (!selectedLayout || editingId || dragBranch?.active) return null;
    const sx = selectedLayout.x * zoom + pan.x;
    const sy = (selectedLayout.y - selectedLayout.h / 2) * zoom + pan.y - 46;
    return { x: sx, y: Math.max(10, sy) };
  }, [selectedLayout, zoom, pan, editingId, dragBranch?.active]);

  return (
    <section className={styles.wrap} aria-label="Trình vẽ sơ đồ tư duy">
      <div className={styles.toolbar}>
        <div className={styles.toolGroup}>
          <button type="button" className={`${styles.toolBtn} ${styles.toolBtnPrimary}`} onClick={() => handleAddChild()} title="Thêm nhánh con (Tab)">
            <Plus size={14} aria-hidden="true" /> Nhánh con
          </button>
          <button
            type="button"
            className={styles.toolBtn}
            onClick={() => handleAddSibling()}
            disabled={selectedId === doc.root.id}
            title="Thêm nhánh cùng cấp (Enter)"
          >
            <Plus size={14} aria-hidden="true" /> Cùng cấp
          </button>
          <button
            type="button"
            className={`${styles.toolBtn} ${styles.toolBtnDanger}`}
            onClick={handleDelete}
            disabled={selectedId === doc.root.id}
            title="Xoá nhánh đang chọn (Delete)"
            aria-label="Xoá nhánh"
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>

          {onCreateTaskFromBranch && (
            <button
              type="button"
              className={styles.toolBtn}
              disabled={!selectedNode.text.trim()}
              onClick={() => onCreateTaskFromBranch(selectedNode.text.trim())}
              title="Tạo một Công việc từ nhánh đang chọn và nối luôn với sơ đồ này"
            >
              <CheckSquare size={14} aria-hidden="true" /> Tạo việc
            </button>
          )}

          <span className={styles.sep} aria-hidden="true" />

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

          {!onHistoryChange && (
            <>
              <span className={styles.sep} aria-hidden="true" />
              <button type="button" className={`${styles.toolBtn} ${styles.iconBtn}`} onClick={handleUndo} disabled={past.length === 0} title="Hoàn tác (Ctrl+Z)" aria-label="Hoàn tác">
                <Undo2 size={14} />
              </button>
              <button type="button" className={`${styles.toolBtn} ${styles.iconBtn}`} onClick={handleRedo} disabled={future.length === 0} title="Làm lại" aria-label="Làm lại">
                <Redo2 size={14} />
              </button>
            </>
          )}
        </div>

        <div className={styles.toolGroup}>
          <div className={styles.segment} role="group" aria-label="Bố cục sơ đồ">
            <button type="button" className={`${styles.segBtn} ${doc.layout === 'balanced' ? styles.segBtnActive : ''}`} onClick={() => handleLayout('balanced')}>
              Hai bên
            </button>
            <button type="button" className={`${styles.segBtn} ${doc.layout === 'right' ? styles.segBtnActive : ''}`} onClick={() => handleLayout('right')}>
              Cây ngang
            </button>
          </div>

          <button type="button" className={`${styles.toolBtn} ${styles.iconBtn}`} onClick={() => adjustZoom(-0.15)} title="Thu nhỏ" aria-label="Thu nhỏ">
            <ZoomOut size={14} />
          </button>
          <span className={styles.zoomLabel}>{Math.round(zoom * 100)}%</span>
          <button type="button" className={`${styles.toolBtn} ${styles.iconBtn}`} onClick={() => adjustZoom(0.15)} title="Phóng to" aria-label="Phóng to">
            <ZoomIn size={14} />
          </button>
          <button type="button" className={`${styles.toolBtn} ${styles.iconBtn}`} onClick={fitView} title="Căn vừa khung" aria-label="Căn vừa khung">
            <Maximize2 size={14} />
          </button>
          <button type="button" className={styles.toolBtn} onClick={exportSvg} title="Tải sơ đồ dạng ảnh SVG">
            <Download size={14} aria-hidden="true" /> SVG
          </button>
        </div>
      </div>

      <div
        ref={stageRef}
        tabIndex={0}
        className={`${styles.stage} ${panning ? styles.stagePanning : ''} ${dragBranch?.active ? styles.stageDragging : ''}`}
        onKeyDown={onStageKeyDown}
        onPaste={onStagePaste}
        onPointerDown={onStagePointerDown}
        onPointerMove={onStagePointerMove}
        onPointerUp={onStagePointerUp}
        onPointerCancel={onStagePointerUp}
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
                strokeOpacity={0.82}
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
            const isDraggingThis = dragBranch?.active && dragBranch.nodeId === ln.node.id;
            const isDropTarget = dragBranch?.active && dragBranch.targetId === ln.node.id;
            const dropPos = isDropTarget ? dragBranch.position : null;

            return (
              <div
                key={ln.node.id}
                data-node="1"
                data-node-id={ln.node.id}
                role="button"
                aria-label={ln.node.text}
                tabIndex={-1}
                className={[
                  styles.nodeBox,
                  isRoot ? styles.nodeRoot : isL1 ? styles.nodeL1 : styles.nodeSub,
                  isSub && ln.side === 'left' ? styles.nodeAlignRight : isSub ? styles.nodeAlignLeft : '',
                  isSelected ? styles.nodeSelected : '',
                  ln.node.done ? styles.nodeDone : '',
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
                onClick={(e) => {
                  e.stopPropagation();
                  if (editingId && editingId !== ln.node.id) commitEdit();
                  setSelectedId(ln.node.id);
                  stageRef.current?.focus();
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  startEdit(ln.node.id, ln.node.text);
                }}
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
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        commitEdit();
                        stageRef.current?.focus();
                      } else if (e.key === 'Escape') {
                        e.preventDefault();
                        setEditingId(null);
                        stageRef.current?.focus();
                      }
                    }}
                  />
                ) : (
                  <span className={styles.nodeContent}>
                    {ln.node.done && (
                      <span className={styles.doneMark} aria-label="Đã xong">
                        <Check size={11} strokeWidth={3} />
                      </span>
                    )}
                    <span className={styles.nodeText}>{ln.node.text}</span>
                    {ln.node.url && (
                      <a
                        href={safeHref(ln.node.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.nodeLinkIcon}
                        title={ln.node.url}
                        aria-label="Mở liên kết của nhánh"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <ExternalLink size={11} />
                      </a>
                    )}
                  </span>
                )}

                {/* Khớp nối tròn `○` mang màu nhánh (chuẩn MindMeister): bấm để thu gọn / mở rộng nhánh con */}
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
                    onClick={(e) => {
                      e.stopPropagation();
                      commit(toggleNodeCollapse(doc, ln.node.id));
                    }}
                  >
                    {ln.node.collapsed ? ln.node.children.length : ''}
                  </button>
                )}

                {/* Nút `+` trực tiếp ngay trên nhánh đang chọn (chuẩn MindMeister) */}
                {isSelected && !isEditing && !dragBranch?.active && (
                  <>
                    <button
                      type="button"
                      className={`${styles.quickPlus} ${ln.side === 'left' ? styles.quickPlusLeft : styles.quickPlusRight}`}
                      title="Thêm nhánh con (Tab)"
                      aria-label="Thêm con (Tab)"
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
                        aria-label="Thêm anh em (Enter)"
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

        {/* Thanh nổi ngữ cảnh nhỏ gọn ngay phía trên nhánh đang chọn (MindMeister floating bar) */}
        {floatPos && (
          <div
            data-float-bar="1"
            className={styles.floatBar}
            style={{ left: floatPos.x, top: floatPos.y }}
            role="toolbar"
            aria-label="Thao tác nhanh cho nhánh"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {selectedId !== doc.root.id && (
              <>
                <button
                  type="button"
                  className={`${styles.floatBtn} ${selectedNode.done ? styles.floatBtnOn : ''}`}
                  title={selectedNode.done ? 'Bỏ đánh dấu xong' : 'Đánh dấu nhánh đã xong'}
                  aria-label="Đánh dấu xong nhánh"
                  onClick={() => commit(toggleNodeDone(doc, selectedNode.id))}
                >
                  <Check size={13} />
                </button>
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
              </>
            )}
            <button
              type="button"
              className={`${styles.floatBtn} ${selectedNode.url || linkEditOpen ? styles.floatBtnOn : ''}`}
              title="Gắn liên kết web cho nhánh"
              aria-label="Gắn liên kết cho nhánh"
              onClick={() => {
                setLinkDraft(selectedNode.url ?? '');
                setLinkEditOpen((v) => !v);
              }}
            >
              <Link2 size={13} />
            </button>
            {onCreateTaskFromBranch && (
              <button
                type="button"
                className={styles.floatBtn}
                title="Tạo công việc từ nhánh này"
                aria-label="Tạo công việc từ nhánh này"
                onClick={() => onCreateTaskFromBranch(selectedNode.text.trim())}
              >
                <CheckSquare size={13} />
              </button>
            )}
            {selectedId !== doc.root.id && (
              <button
                type="button"
                className={`${styles.floatBtn} ${styles.floatBtnDanger}`}
                title="Xoá nhánh (Delete)"
                aria-label="Xoá nhánh đang chọn"
                onClick={handleDelete}
              >
                <Trash2 size={13} />
              </button>
            )}

            {linkEditOpen && (
              <div className={styles.linkPop} onClick={(e) => e.stopPropagation()}>
                <input
                  type="url"
                  autoFocus
                  className={styles.linkInput}
                  value={linkDraft}
                  placeholder="https://..."
                  aria-label="Đường dẫn của nhánh"
                  onChange={(e) => setLinkDraft(e.target.value)}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      saveNodeLink();
                    } else if (e.key === 'Escape') {
                      setLinkEditOpen(false);
                    }
                  }}
                />
                <button type="button" className={styles.linkSave} onClick={saveNodeLink}>
                  Lưu
                </button>
              </div>
            )}
          </div>
        )}

        {/* Bóng mờ nhánh đang kéo thả */}
        {dragBranch?.active && stageRect && (
          <div
            className={styles.dragGhost}
            style={{
              left: dragBranch.clientX - stageRect.left + 12,
              top: dragBranch.clientY - stageRect.top + 12,
              borderColor: dragBranch.color,
            }}
          >
            <span className={styles.dragGhostDot} style={{ background: dragBranch.color }} />
            <span>{dragBranch.text}</span>
          </div>
        )}
      </div>

      <div className={styles.hintBar}>
        <div className={styles.hintKeys}>
          <span>
            <kbd>Nhấp đúp</kbd> sửa chữ
          </span>
          <span>
            <kbd>Tab</kbd> nhánh con
          </span>
          <span>
            <kbd>Enter</kbd> cùng cấp
          </span>
          <span>
            <kbd>↑↓←→</kbd> di chuyển
          </span>
          <span>
            <kbd>Kéo nhánh</kbd> đổi cha / thứ tự
          </span>
        </div>
        <span>Kéo nền trượt · Ctrl+Cuộn phóng to · {layout.nodes.length} nhánh</span>
      </div>
    </section>
  );
}
