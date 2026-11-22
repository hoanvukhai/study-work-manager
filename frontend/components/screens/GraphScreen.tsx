'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Network } from 'lucide-react';
import { useKnowledgeGraph } from '@/hooks/useKnowledge';
import { useScope } from '@/lib/scope-context';
import GraphView from '@/components/knowledge/GraphView';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from '@/components/knowledge/Knowledge.module.css';

/** Liên kết người dùng tự đặt giữa hai ghi chú (dòng «Liên kết» trên trang ghi chú). */
const LINK_TYPES = new Set(['RELATES_TO', 'REFERENCES']);

/**
 * Bản đồ của khu Ghi chú (QD-54), như Obsidian: mỗi chấm là một ghi chú của Không gian (kể cả chưa nối với gì),
 * mỗi đường là một liên kết bạn tự đặt. Bấm chấm để mở ghi chú; kéo để di chuyển; cuộn để phóng to.
 */
function GraphPageInner({ embedded = false }: { embedded?: boolean }) {
  const router = useRouter();
  const { spaceId, href } = useScope();
  const [hideIsolated, setHideIsolated] = useState(false);
  const [search, setSearch] = useState('');

  const { data, isLoading, isError } = useKnowledgeGraph(spaceId, 'NOTE');

  const { nodes, edges } = useMemo(() => {
    if (!data) return { nodes: [], edges: [] };
    const all = data.nodes.filter((n) => n.type === 'NOTE');
    const ids = new Set(all.map((n) => n.id));
    const edgeList = data.edges.filter((e) => LINK_TYPES.has(e.relationType) && ids.has(e.from) && ids.has(e.to));
    if (!hideIsolated) return { nodes: all, edges: edgeList };
    const linked = new Set<string>();
    edgeList.forEach((e) => {
      linked.add(e.from);
      linked.add(e.to);
    });
    return { nodes: all.filter((n) => linked.has(n.id)), edges: edgeList };
  }, [data, hideIsolated]);

  const highlightIds = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return undefined;
    return new Set(nodes.filter((n) => n.title.toLowerCase().includes(q)).map((n) => n.id));
  }, [search, nodes]);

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
        <input className={styles.search} type="search" placeholder="Tìm ghi chú trên bản đồ…" aria-label="Tìm ghi chú trên bản đồ" value={search} onChange={(e) => setSearch(e.target.value)} />
        <label className={styles.check}>
          <input type="checkbox" checked={hideIsolated} onChange={(e) => setHideIsolated(e.target.checked)} />
          Ẩn ghi chú chưa có liên kết
        </label>
        {data && (
          <span className={styles.count}>
            {nodes.length} ghi chú · {edges.length} liên kết
          </span>
        )}
      </div>

      <div className={styles.canvas}>
        {isLoading && <Skeleton height="100%" />}
        {isError && <div className={styles.empty}>Không tải được bản đồ. Thử tải lại trang.</div>}
        {data && nodes.length === 0 && (
          <div className={styles.empty}>
            {hideIsolated ? 'Chưa có ghi chú nào được liên kết.' : 'Không gian này chưa có ghi chú nào.'}
            <br />
            Đặt liên kết ở dòng «Liên kết» trên trang một ghi chú.
          </div>
        )}
        {data && nodes.length > 0 && <GraphView nodes={nodes} edges={edges} highlightIds={highlightIds} onSelect={(id) => router.push(href(`/notes/${id}`))} />}
      </div>

      <div className={styles.legend}>
        <span>Mỗi chấm là một ghi chú, mỗi đường là một liên kết bạn tự đặt. Bấm chấm để mở ghi chú.</span>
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
