'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, Link2, Network } from 'lucide-react';
import { useKnowledgeGraph } from '@/hooks/useKnowledge';
import { useCreateRelation, useDeleteRelation } from '@/hooks/useRelations';
import { useScope } from '@/lib/scope-context';
import { useToast } from '@/components/ui/Toast';
import GraphView from '@/components/knowledge/GraphView';
import { Skeleton } from '@/components/ui/Skeleton';
import type { GraphEdge } from '@/lib/knowledge-api';
import styles from '@/components/knowledge/Knowledge.module.css';

/** Liên kết người dùng tự đặt giữa hai ghi chú (dòng «Liên kết» trên trang ghi chú, hoặc nối trên bản đồ). */
const LINK_TYPES = new Set(['RELATES_TO', 'REFERENCES']);

/**
 * Bản đồ của khu Ghi chú (QD-54, QD-57), như Obsidian: mỗi chấm là một ghi chú của Không gian (kể cả chưa nối với gì),
 * mỗi đường là một liên kết bạn tự đặt. Hai chế độ:
 * - Xem: bấm chấm mở ghi chú; kéo để xếp; cuộn để phóng to.
 * - Nối: bấm ghi chú thứ nhất (điểm đầu), rồi bấm các ghi chú cần nối với nó; bấm lại điểm đầu hoặc chỗ trống thì thôi.
 *   Bấm một đường để bỏ liên kết (có Hoàn tác). Chỉ cần bấm nên dùng được trên điện thoại.
 * `?from=<id>` (nút «Nối trên bản đồ» ở trang ghi chú): mở sẵn chế độ Nối với ghi chú đó làm điểm đầu.
 */
function GraphPageInner({ embedded = false }: { embedded?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const { spaceId, href } = useScope();
  const toast = useToast();
  const createRel = useCreateRelation();
  const removeRel = useDeleteRelation();
  const [hideIsolated, setHideIsolated] = useState(false);
  const [search, setSearch] = useState('');
  const fromParam = params.get('from');
  const [mode, setMode] = useState<'view' | 'connect'>(fromParam ? 'connect' : 'view');
  const [from, setFrom] = useState<string | null>(fromParam);
  // Vào lại từ «Nối trên bản đồ» của ghi chú khác: chọn ghi chú đó làm điểm đầu
  useEffect(() => {
    if (!fromParam) return;
    setMode('connect');
    setFrom(fromParam);
  }, [fromParam]);

  const { data, isLoading, isError } = useKnowledgeGraph(spaceId, 'NOTE');

  const { nodes, edges } = useMemo(() => {
    if (!data) return { nodes: [], edges: [] };
    const all = data.nodes.filter((n) => n.type === 'NOTE');
    const ids = new Set(all.map((n) => n.id));
    const edgeList = data.edges.filter((e) => LINK_TYPES.has(e.relationType) && ids.has(e.from) && ids.has(e.to));
    // Đang nối thì luôn hiện đủ ghi chú (để nối được cả ghi chú lẻ)
    if (!hideIsolated || mode === 'connect') return { nodes: all, edges: edgeList };
    const linked = new Set<string>();
    edgeList.forEach((e) => {
      linked.add(e.from);
      linked.add(e.to);
    });
    return { nodes: all.filter((n) => linked.has(n.id)), edges: edgeList };
  }, [data, hideIsolated, mode]);

  // Điểm đầu không còn trên bản đồ (bị xoá, chuyển đi) thì bỏ chọn
  useEffect(() => {
    if (from && data && !nodes.some((n) => n.id === from)) setFrom(null);
  }, [from, data, nodes]);

  const highlightIds = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return undefined;
    return new Set(nodes.filter((n) => n.title.toLowerCase().includes(q)).map((n) => n.id));
  }, [search, nodes]);

  const titleOf = (id: string) => nodes.find((n) => n.id === id)?.title ?? '';
  const linkedTogether = (a: string, b: string) => edges.some((e) => (e.from === a && e.to === b) || (e.from === b && e.to === a));

  const pickNode = (id: string) => {
    if (mode === 'view') {
      router.push(href(`/notes/${id}`));
      return;
    }
    if (!from) return setFrom(id);
    if (from === id) return setFrom(null);
    if (linkedTogether(from, id)) {
      toast.error(`«${titleOf(from)}» và «${titleOf(id)}» đã nối với nhau`);
      return;
    }
    // Giữ điểm đầu để nối tiếp nhiều ghi chú với nó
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
    if (m === 'view') setFrom(null);
  };

  return (
    <div className={styles.page}>
      {!embedded && (
        <div>
          <h1 className={styles.title}>
            <Network size={22} style={{ verticalAlign: '-3px', marginRight: 8 }} color="var(--primary-blue)" />
            Bản đồ ghi chú
          </h1>
        </div>
      )}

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
        <input className={styles.search} type="search" placeholder="Tìm ghi chú trên bản đồ…" aria-label="Tìm ghi chú trên bản đồ" value={search} onChange={(e) => setSearch(e.target.value)} />
        {mode === 'view' && (
          <label className={styles.check}>
            <input type="checkbox" checked={hideIsolated} onChange={(e) => setHideIsolated(e.target.checked)} />
            Ẩn ghi chú chưa có liên kết
          </label>
        )}
        {data && (
          <span className={styles.count}>
            {nodes.length} ghi chú · {edges.length} liên kết
          </span>
        )}
      </div>

      {mode === 'connect' && (
        <p className={styles.connectHint} aria-live="polite">
          {from ? (
            <>
              Đang nối từ <strong>«{titleOf(from)}»</strong>: bấm các ghi chú cần nối với nó. Bấm lại ghi chú này hoặc chỗ trống để thôi. Bấm một đường để bỏ liên kết.
            </>
          ) : (
            'Bấm một ghi chú để bắt đầu nối, rồi bấm ghi chú thứ hai. Bấm một đường để bỏ liên kết.'
          )}
        </p>
      )}

      <div className={styles.canvas}>
        {isLoading && <Skeleton height="100%" />}
        {isError && <div className={styles.empty}>Không tải được bản đồ. Thử tải lại trang.</div>}
        {data && nodes.length === 0 && (
          <div className={styles.empty}>
            {hideIsolated ? 'Chưa có ghi chú nào được liên kết.' : 'Không gian này chưa có ghi chú nào.'}
            <br />
            Nối các ghi chú ở chế độ «Nối», hoặc ở dòng «Liên kết» trên trang một ghi chú.
          </div>
        )}
        {data && nodes.length > 0 && (
          <GraphView
            nodes={nodes}
            edges={edges}
            highlightIds={highlightIds}
            onSelect={pickNode}
            connectFrom={mode === 'connect' ? from : null}
            onEdgeClick={mode === 'connect' ? removeEdge : undefined}
            onBackgroundClick={mode === 'connect' ? () => setFrom(null) : undefined}
          />
        )}
      </div>

      <div className={styles.legend}>
        <span>Mỗi chấm là một ghi chú, mỗi đường là một liên kết bạn tự đặt. {mode === 'view' ? 'Bấm chấm để mở ghi chú.' : ''}</span>
      </div>
      {data?.truncated && <div className={styles.warn}>Chỉ hiển thị 400 ghi chú mới cập nhật nhất.</div>}
    </div>
  );
}

export default function GraphScreen({ embedded = false }: { embedded?: boolean }) {
  return (
    <Suspense fallback={<Skeleton height={400} />}>
      <GraphPageInner embedded={embedded} />
    </Suspense>
  );
}
