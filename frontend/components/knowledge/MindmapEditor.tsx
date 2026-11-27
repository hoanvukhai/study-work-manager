'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckSquare, Download, Maximize2, Plus, Redo2, Trash2, Undo2, ZoomIn, ZoomOut } from 'lucide-react';
import {
  addChildNode,
  addSiblingNode,
  edgePath,
  findNode,
  layoutMindmap,
  MINDMAP_COLORS,
  mindmapToSvg,
  parseMindmap,
  removeNode,
  serializeMindmap,
  toggleNodeCollapse,
  updateNodeColor,
  updateNodeText,
  type MindmapDoc,
  type MindmapLayoutMode,
} from '@/lib/mindmap';
import { downloadText, noteFileName } from '@/lib/note-export';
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

const MIN_ZOOM = 0.45;
const MAX_ZOOM = 1.85;

/** Trình vẽ Sơ đồ tư duy trực quan (Mindmap): Tab thêm nhánh con, Enter thêm nhánh cùng cấp, tự căn bố cục không chồng chéo. */
export default function MindmapEditor({ value, title, onChange, onCreateTaskFromBranch, onHistoryChange }: Props) {
  const [doc, setDoc] = useState<MindmapDoc>(() => parseMindmap(value, title || 'Chủ đề chính'));
  const [selectedId, setSelectedId] = useState<string>('root');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState<string>('');
  const [past, setPast] = useState<MindmapDoc[]>([]);
  const [future, setFuture] = useState<MindmapDoc[]>([]);

  const stageRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 420, y: 260 });
  const [zoom, setZoom] = useState<number>(1);
  const [panning, setPanning] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; panX: number; panY: number } | null>(null);
  const pinchActiveRef = useRef(false);
  const cameraRef = useRef({ x: 420, y: 260, zoom: 1 });
  cameraRef.current = { x: pan.x, y: pan.y, zoom };
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const layout = useMemo(() => layoutMindmap(doc), [doc]);
  const selectedNode = useMemo(() => findNode(doc.root, selectedId) ?? doc.root, [doc, selectedId]);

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
    const s = Math.max(MIN_ZOOM, Math.min(1.05, Math.min((rect.width - 40) / bounds.width, (rect.height - 40) / bounds.height)));
    const cx = (bounds.minX + bounds.maxX) / 2;
    const cy = (bounds.minY + bounds.maxY) / 2;
    setZoom(Number(s.toFixed(2)));
    setPan({ x: rect.width / 2 - cx * s, y: rect.height / 2 - cy * s });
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

  const startEdit = useCallback((id: string, currentText: string) => {
    setSelectedId(id);
    setEditingId(id);
    setDraftText(currentText);
  }, []);

  const commitEdit = useCallback(() => {
    if (!editingId) return;
    const trimmed = draftText.trim() || 'Nhánh mới';
    const cur = findNode(doc.root, editingId);
    if (cur && cur.text !== trimmed) commit(updateNodeText(doc, editingId, trimmed));
    setEditingId(null);
  }, [editingId, draftText, doc, commit]);

  const handleAddChild = useCallback(() => {
    const res = addChildNode(doc, selectedId);
    commit(res.doc);
    setSelectedId(res.newId);
    setEditingId(res.newId);
    setDraftText('Nhánh mới');
  }, [doc, selectedId, commit]);

  const handleAddSibling = useCallback(() => {
    const res = addSiblingNode(doc, selectedId);
    commit(res.doc);
    setSelectedId(res.newId);
    setEditingId(res.newId);
    setDraftText('Nhánh mới');
  }, [doc, selectedId, commit]);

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

  const onStageKeyDown = (e: React.KeyboardEvent) => {
    if (editingId) return;
    if (e.key === 'Tab') {
      e.preventDefault();
      handleAddChild();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleAddSibling();
    } else if (e.key === 'F2') {
      e.preventDefault();
      startEdit(selectedNode.id, selectedNode.text);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      if (selectedId !== doc.root.id) {
        e.preventDefault();
        handleDelete();
      }
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) handleRedo();
      else handleUndo();
    } else if (e.ctrlKey && !e.metaKey && !e.shiftKey && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      handleRedo();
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
        dragRef.current = null;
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

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pinchActiveRef.current) return;
    if ((e.target as HTMLElement).closest('[data-node="1"]')) return;
    if (editingId) commitEdit();
    setPanning(true);
    dragRef.current = { startX: e.clientX, startY: e.clientY, panX: pan.x, panY: pan.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pinchActiveRef.current || !dragRef.current) return;
    setPan({ x: dragRef.current.panX + (e.clientX - dragRef.current.startX), y: dragRef.current.panY + (e.clientY - dragRef.current.startY) });
  };

  const onPointerUp = () => {
    setPanning(false);
    dragRef.current = null;
  };

  const adjustZoom = (delta: number) => setZoom((z) => Number(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z + delta)).toFixed(2)));

  const exportSvg = () => {
    const svg = mindmapToSvg(doc);
    downloadText(noteFileName(title || doc.root.text).replace(/\.md$/, '.svg'), svg);
  };

  const activeColor = selectedNode.color ?? layout.nodes.find((n) => n.node.id === selectedNode.id)?.color ?? MINDMAP_COLORS[0];

  return (
    <section className={styles.wrap} aria-label="Trình vẽ sơ đồ tư duy">
      <div className={styles.toolbar}>
        <div className={styles.toolGroup}>
          <button type="button" className={`${styles.toolBtn} ${styles.toolBtnPrimary}`} onClick={handleAddChild} title="Thêm nhánh con (Tab)">
            <Plus size={14} aria-hidden="true" /> Nhánh con
          </button>
          <button
            type="button"
            className={styles.toolBtn}
            onClick={handleAddSibling}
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
        className={`${styles.stage} ${panning ? styles.stagePanning : ''}`}
        onKeyDown={onStageKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className={styles.viewport} style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}>
          <svg className={styles.svgLayer} width={1} height={1}>
            {layout.edges.map((e) => (
              <path
                key={e.id}
                d={edgePath(e)}
                fill="none"
                stroke={e.color}
                strokeWidth={e.to.depth === 1 ? 2.5 : 1.8}
                strokeOpacity={0.75}
                strokeLinecap="round"
              />
            ))}
          </svg>

          {layout.nodes.map((ln) => {
            const isRoot = ln.depth === 0;
            const isSelected = ln.node.id === selectedId;
            const isEditing = ln.node.id === editingId;
            const hasKids = ln.node.children.length > 0;
            return (
              <div
                key={ln.node.id}
                data-node="1"
                role="button"
                tabIndex={-1}
                className={`${styles.nodeBox} ${isRoot ? styles.nodeRoot : ''} ${ln.depth === 1 ? styles.nodeBranch : ''} ${isSelected ? styles.nodeSelected : ''}`}
                style={{
                  left: ln.x,
                  top: ln.y,
                  width: ln.w,
                  minHeight: ln.h,
                  ...(isRoot ? { background: ln.color } : { borderColor: ln.color }),
                }}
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
                {isEditing ? (
                  <input
                    ref={inputRef}
                    className={styles.nodeInput}
                    value={draftText}
                    aria-label="Nội dung nhánh"
                    onChange={(e) => setDraftText(e.target.value)}
                    onBlur={commitEdit}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === 'Enter') {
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
                  <span>{ln.node.text}</span>
                )}

                {!isRoot && hasKids && (
                  <button
                    type="button"
                    className={`${styles.collapseBtn} ${ln.side === 'left' ? styles.collapseLeft : styles.collapseRight}`}
                    title={ln.node.collapsed ? 'Mở rộng nhánh' : 'Thu gọn nhánh'}
                    aria-label={ln.node.collapsed ? 'Mở rộng nhánh' : 'Thu gọn nhánh'}
                    onClick={(e) => {
                      e.stopPropagation();
                      commit(toggleNodeCollapse(doc, ln.node.id));
                    }}
                  >
                    {ln.node.collapsed ? ln.node.children.length : '−'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className={styles.hintBar}>
        <div className={styles.hintKeys}>
          <span>
            <kbd>Nhấp đúp</kbd> sửa chữ
          </span>
          <span>
            <kbd>Tab</kbd> thêm nhánh con
          </span>
          <span>
            <kbd>Enter</kbd> thêm nhánh cùng cấp
          </span>
          <span>
            <kbd>Delete</kbd> xoá nhánh
          </span>
        </div>
        <span>Kéo nền để di chuyển · {layout.nodes.length} nút</span>
      </div>
    </section>
  );
}
