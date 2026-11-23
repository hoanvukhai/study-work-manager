'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, Link2 } from 'lucide-react';
import { graphQueryKey, useKnowledgeGraph } from '@/hooks/useKnowledge';
import { useCreateRelation, useDeleteRelation } from '@/hooks/useRelations';
import { useScope } from '@/lib/scope-context';
import { useToast } from '@/components/ui/Toast';
import GraphView, { TYPE_COLOR, type PlaceReason } from '@/components/knowledge/GraphView';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { Skeleton } from '@/components/ui/Skeleton';
import { saveMapPositions, type GraphEdge, type GraphResponse } from '@/lib/knowledge-api';
import type { Point } from '@/lib/graph-layout';
import type { ObjectType } from '@/lib/objects-api';
import styles from '@/components/knowledge/Knowledge.module.css';

/** Liên kết người dùng tự đặt (dòng «Liên kết» trên trang ghi chú, mục «Ghi chú» của việc, hoặc nối trên bản đồ). */
const LINK_TYPES = new Set(['RELATES_TO', 'REFERENCES']);
/**
 * Loại mục lên bản đồ: ghi chú, việc (QD-58), sự kiện đã nối với ghi chú (QD-63). Liên kết, video là ghi chú có nguồn (QD-61).
 */
const MAP_TYPES: ObjectType[] = ['NOTE', 'TASK', 'EVENT'];
type Shown = 'NOTE' | 'TASK' | 'EVENT';
const SHOWN_TYPES: Shown[] = ['NOTE', 'TASK', 'EVENT'];
const ALL_SHOWN: Record<Shown, boolean> = { NOTE: true, TASK: true, EVENT: true };
const SHOWN_LABEL: Record<Shown, string> = { NOTE: 'Ghi chú', TASK: 'Việc', EVENT: 'Sự kiện' };

/**
 * Khu Bản đồ (QD-58; nối như QD-57), như Obsidian: mỗi chấm tròn là một ghi chú, mỗi ô vuông là một việc của Không gian
 * (kể cả chưa nối; không có Mốc và việc đã huỷ), mỗi hình thoi là một sự kiện đã nối với ghi chú (QD-63), mỗi đường là
 * một liên kết bạn tự đặt. Hai chế độ:
 * - Xem: bấm ghi chú mở trang ghi chú, bấm việc hay sự kiện mở khung chi tiết ngay trên bản đồ; kéo để xếp; cuộn để phóng to.
 * - Nối: bấm một mục làm điểm đầu, rồi bấm các mục cần nối với nó; bấm lại điểm đầu hoặc chỗ trống thì thôi. Nối được ghi chú
 *   với ghi chú, ghi chú với việc hay sự kiện; việc, sự kiện không nối thẳng với nhau (chỉ nối với ghi chú, QD-56, QD-63).
 *   Bấm một đường để bỏ liên kết (có Hoàn tác). Chỉ cần bấm nên dùng được trên điện thoại.
 * `?from=<id>` («Nối trên bản đồ» ở trang ghi chú và khung chi tiết việc): mở sẵn chế độ Nối với mục đó làm điểm đầu.
 * Vị trí lưu trên máy chủ (QD-59): kéo chấm xong là lưu; mục mới tự đặt cạnh mục nó nối rồi lưu; lọc chỉ ẩn hiện,
 * không làm các chấm nhảy; «Xếp lại» tự xếp cả bản đồ, có Hoàn tác.
 */
function GraphPageInner() {
  const router = useRouter();
  const params = useSearchParams();
  const qc = useQueryClient();
  const { spaceId, href } = useScope();
  const toast = useToast();
  const createRel = useCreateRelation();
  const removeRel = useDeleteRelation();
  const [hideIsolated, setHideIsolated] = useState(false);
  const [search, setSearch] = useState('');
  const [shown, setShown] = useState<Record<Shown, boolean>>(ALL_SHOWN);
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [fitSignal, setFitSignal] = useState(0);
  const fromParam = params.get('from');
  const [mode, setMode] = useState<'view' | 'connect'>(fromParam ? 'connect' : 'view');
  const [from, setFrom] = useState<string | null>(fromParam);
  // Vào lại từ «Nối trên bản đồ» của mục khác: chọn mục đó làm điểm đầu, hiện đủ các loại để thấy nó
  useEffect(() => {
    if (!fromParam) return;
    setMode('connect');
    setFrom(fromParam);
    setShown(ALL_SHOWN);
    setOpenTaskId(null);
  }, [fromParam]);

  const { data, isLoading, isError } = useKnowledgeGraph(spaceId, MAP_TYPES);

  // Mọi mục của bản đồ (kể cả đang ẩn vì lọc) và liên kết giữa chúng: mục nào cũng có chỗ, lọc chỉ ẩn hiện (QD-59)
  const allNodes = useMemo(() => (data?.nodes ?? []).filter((n) => n.type === 'NOTE' || n.type === 'TASK' || n.type === 'EVENT'), [data]);
  const allEdges = useMemo(() => {
    const ids = new Set(allNodes.map((n) => n.id));
    return (data?.edges ?? []).filter((e) => LINK_TYPES.has(e.relationType) && ids.has(e.from) && ids.has(e.to));
  }, [data, allNodes]);
  const positions = useMemo(() => {
    const m = new Map<string, Point>();
    for (const n of allNodes) if (n.x != null && n.y != null) m.set(n.id, { x: n.x, y: n.y });
    return m;
  }, [allNodes]);

  // Mục đang hiện: theo loại; «Ẩn mục chưa có liên kết» (đang nối thì luôn hiện đủ, để nối được cả mục lẻ)
  const { nodes, edges, visibleIds } = useMemo(() => {
    const byType = allNodes.filter((n) => shown[n.type as Shown]);
    const ids = new Set(byType.map((n) => n.id));
    const edgeList = allEdges.filter((e) => ids.has(e.from) && ids.has(e.to));
    if (!hideIsolated || mode === 'connect') return { nodes: byType, edges: edgeList, visibleIds: ids };
    const linked = new Set<string>();
    edgeList.forEach((e) => {
      linked.add(e.from);
      linked.add(e.to);
    });
    return { nodes: byType.filter((n) => linked.has(n.id)), edges: edgeList, visibleIds: linked };
  }, [allNodes, allEdges, hideIsolated, mode, shown]);

  /** Lưu vị trí (QD-59): sửa bộ nhớ đệm ngay để bản đồ vẽ theo, rồi gửi lên máy chủ. «Xếp lại» thì cho hoàn tác. */
  const placeNodes = (changes: Map<string, Point>, reason: PlaceReason, previous?: Map<string, Point>) => {
    if (changes.size === 0) return;
    qc.setQueryData<GraphResponse>(graphQueryKey(spaceId, MAP_TYPES), (old) =>
      old
        ? {
            ...old,
            nodes: old.nodes.map((n) => {
              const p = changes.get(n.id);
              return p ? { ...n, x: p.x, y: p.y } : n;
            }),
          }
        : old,
    );
    const list = Array.from(changes, ([id, p]) => ({ id, x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 }));
    saveMapPositions(list).catch((e) => toast.error(e instanceof Error ? e.message : 'Không lưu được vị trí trên bản đồ'));
    if (reason === 'relayout' && previous) {
      toast.success('Đã xếp lại bản đồ', {
        undoText: 'Hoàn tác',
        onUndo: () => {
          placeNodes(previous, 'auto');
          setFitSignal((x) => x + 1);
        },
      });
    }
  };

  // Điểm đầu không còn trên bản đồ (bị xoá, chuyển đi, ẩn loại) thì bỏ chọn
  useEffect(() => {
    if (from && data && !nodes.some((n) => n.id === from)) setFrom(null);
  }, [from, data, nodes]);

  const highlightIds = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return undefined;
    return new Set(nodes.filter((n) => n.title.toLowerCase().includes(q)).map((n) => n.id));
  }, [search, nodes]);

  const nodeOf = (id: string) => allNodes.find((n) => n.id === id);
  const titleOf = (id: string) => nodeOf(id)?.title ?? '';
  const linkedTogether = (a: string, b: string) => allEdges.some((e) => (e.from === a && e.to === b) || (e.from === b && e.to === a));
  const noteCount = nodes.filter((n) => n.type === 'NOTE').length;
  const taskCount = nodes.filter((n) => n.type === 'TASK').length;
  const eventCount = nodes.length - noteCount - taskCount;
  // Việc, sự kiện chỉ nối với ghi chú (QD-56, QD-63)
  const fromIsTask = !!from && nodeOf(from)?.type !== 'NOTE';

  const pickNode = (id: string) => {
    const node = nodeOf(id);
    if (mode === 'view') {
      if (node?.type === 'TASK' || node?.type === 'EVENT') setOpenTaskId(id);
      else router.push(href(`/notes/${id}`));
      return;
    }
    if (!from) return setFrom(id);
    if (from === id) return setFrom(null);
    if (fromIsTask && node?.type !== 'NOTE') {
      toast.error(
        nodeOf(from)?.type === 'TASK' && node?.type === 'TASK'
          ? 'Hai việc không nối thẳng với nhau. Hãy nối cả hai vào một ghi chú.'
          : 'Việc, sự kiện chỉ nối với ghi chú. Hãy nối cả hai vào một ghi chú.',
      );
      return;
    }
    if (linkedTogether(from, id)) {
      toast.error(`«${titleOf(from)}» và «${titleOf(id)}» đã nối với nhau`);
      return;
    }
    // Giữ điểm đầu để nối tiếp nhiều mục với nó
    createRel.mutate(
      { fromObjectId: from, toObjectId: id, relationType: 'RELATES_TO' },
      { onError: (e) => toast.error(e instanceof Error ? e.message : 'Không nối được') },
    );
  };

  const removeEdge = (e: GraphEdge) => {
    const label = `«${titleOf(e.from)}» – «${titleOf(e.to)}»`;
    removeRel.mutate(e.id, {
      onSuccess: () =>
        toast.success(`Đã bỏ liên kết ${label}`, {
          undoText: 'Hoàn tác',
          onUndo: () => createRel.mutate({ fromObjectId: e.from, toObjectId: e.to, relationType: e.relationType }),
        }),
      onError: (err) => toast.error(err instanceof Error ? err.message : 'Không bỏ được liên kết'),
    });
  };

  const switchMode = (m: 'view' | 'connect') => {
    setMode(m);
    if (m === 'view') {
      setFrom(null);
      if (fromParam) router.replace(href('/map'));
    }
  };

  const emptyText = () => {
    if (!shown.NOTE && !shown.TASK && !shown.EVENT) return 'Chọn «Ghi chú», «Việc» hoặc «Sự kiện» để hiện lên bản đồ.';
    if (hideIsolated && mode === 'view') return 'Chưa có mục nào được liên kết.';
    const names = SHOWN_TYPES.filter((t) => shown[t]).map((t) => SHOWN_LABEL[t].toLowerCase());
    return `Không gian này chưa có ${names.join(' hay ')} nào${shown.EVENT ? ' (sự kiện chỉ hiện khi đã nối với ghi chú)' : ''}.`;
  };

  return (
    <div className={styles.page}>
      <div className={styles.toolbar}>
        <div className={styles.modes} role="group" aria-label="Chế độ bản đồ">
          <button type="button" className={`${styles.modeBtn} ${mode === 'view' ? styles.modeOn : ''}`} aria-pressed={mode === 'view'} onClick={() => switchMode('view')}>
            <Eye size={14} aria-hidden="true" />
            Xem
          </button>
          <button type="button" className={`${styles.modeBtn} ${mode === 'connect' ? styles.modeOn : ''}`} aria-pressed={mode === 'connect'} onClick={() => switchMode('connect')}>
            <Link2 size={14} aria-hidden="true" />
            Nối
          </button>
        </div>
        <div className={styles.types} role="group" aria-label="Hiện trên bản đồ">
          {SHOWN_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              className={`${styles.typeBtn} ${shown[t] ? styles.typeOn : ''}`}
              aria-pressed={shown[t]}
              onClick={() => setShown((v) => ({ ...v, [t]: !v[t] }))}
            >
              <svg width="10" height="10" viewBox="-5 -5 10 10" aria-hidden="true">
                {t === 'TASK' ? (
                  <rect x={-4.2} y={-4.2} width={8.4} height={8.4} rx={2.4} fill={TYPE_COLOR.TASK} />
                ) : t === 'EVENT' ? (
                  <path d="M0 -5 L5 0 L0 5 L-5 0 Z" fill={TYPE_COLOR.EVENT} />
                ) : (
                  <circle r={4.6} fill={TYPE_COLOR.NOTE} />
                )}
              </svg>
              {SHOWN_LABEL[t]}
            </button>
          ))}
        </div>
        <input className={styles.search} type="search" placeholder="Tìm trên bản đồ…" aria-label="Tìm trên bản đồ" value={search} onChange={(e) => setSearch(e.target.value)} />
        {mode === 'view' && (
          <label className={styles.check}>
            <input type="checkbox" checked={hideIsolated} onChange={(e) => setHideIsolated(e.target.checked)} />
            Ẩn mục chưa có liên kết
          </label>
        )}
        {data && (
          <span className={styles.count}>
            {noteCount} ghi chú · {taskCount} việc{eventCount > 0 ? ` · ${eventCount} sự kiện` : ''} · {edges.length} liên kết
          </span>
        )}
      </div>

      {mode === 'connect' && (
        <p className={styles.connectHint} aria-live="polite">
          {from ? (
            <>
              Đang nối từ <strong>«{titleOf(from)}»</strong>: bấm {fromIsTask ? 'các ghi chú' : 'các ghi chú, việc hoặc sự kiện'} cần nối với nó. Bấm lại mục này hoặc chỗ trống để thôi. Bấm một đường để bỏ liên kết.
            </>
          ) : (
            'Bấm một mục để bắt đầu nối, rồi bấm mục thứ hai. Bấm một đường để bỏ liên kết.'
          )}
        </p>
      )}

      <div className={styles.canvas}>
        {isLoading && <Skeleton height="100%" />}
        {isError && <div className={styles.empty}>Không tải được bản đồ. Thử tải lại trang.</div>}
        {data && nodes.length === 0 && (
          <div className={styles.empty}>
            {emptyText()}
            {(shown.NOTE || shown.TASK || shown.EVENT) && (
              <>
                <br />
                Nối các mục ở chế độ «Nối», ở dòng «Liên kết» trên trang ghi chú, hoặc ở mục «Ghi chú» của việc.
              </>
            )}
          </div>
        )}
        {data && nodes.length > 0 && (
          <GraphView
            nodes={allNodes}
            edges={allEdges}
            visibleIds={visibleIds}
            positions={positions}
            onPlace={placeNodes}
            fitSignal={fitSignal}
            highlightIds={highlightIds}
            onSelect={pickNode}
            connectFrom={mode === 'connect' ? from : null}
            onEdgeClick={mode === 'connect' ? removeEdge : undefined}
            onBackgroundClick={mode === 'connect' ? () => setFrom(null) : undefined}
          />
        )}
      </div>

      {data?.truncated && <div className={styles.warn}>Chỉ hiển thị 400 mục mới cập nhật nhất.</div>}

      {openTaskId && <ObjectDetailDrawer objectId={openTaskId} onClose={() => setOpenTaskId(null)} onSelectObject={(oid) => setOpenTaskId(oid)} />}
    </div>
  );
}

export default function GraphScreen() {
  return (
    <Suspense fallback={<Skeleton height={400} />}>
      <GraphPageInner />
    </Suspense>
  );
}
