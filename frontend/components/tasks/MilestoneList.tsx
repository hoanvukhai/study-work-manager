'use client';

import React, { useState } from 'react';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { useObjects } from '@/hooks/useObjects';
import { useObjectRelations } from '@/hooks/useRelations';
import { useScope } from '@/lib/scope-context';
import { formatDue } from '@/lib/datetime';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from '@/components/ui/Page.module.css';

/** Tiến độ mốc = số việc trong mốc (PARENT_OF từ Mốc) đã xong trên tổng số (spec/10 §9.4). */
function Progress({ id }: { id: string }) {
  const { data } = useObjectRelations(id);
  const kids = (data?.outgoing ?? []).filter((r) => r.relationType === 'PARENT_OF' && r.toObject?.status !== 'CANCELLED');
  if (!data) return null;
  if (kids.length === 0) return <span className={styles.muted}>Chưa có việc nào</span>;
  const done = kids.filter((r) => r.toObject?.status === 'DONE').length;
  return (
    <span className={styles.muted}>
      <span className={styles.bar}>
        <i style={{ width: `${Math.round((done / kids.length) * 100)}%` }} />
      </span>{' '}
      {done}/{kids.length} việc
    </span>
  );
}

/** Tab «Mốc» trong Công việc: các mốc lớn của Không gian kèm tiến độ (nút ＋ Thêm mốc nằm ở đầu trang Công việc). */
export default function MilestoneList() {
  const { spaceId } = useScope();
  const [openId, setOpenId] = useState<string | null>(null);
  const { data = [], isLoading } = useObjects({ type: 'TASK', kind: 'MILESTONE', spaceId });
  const list = [...data].sort((a, b) => (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9'));

  return (
    <div>
      <p className={styles.hint}>Các mốc lớn của dự án. Gắn việc vào mốc ngay khi thêm việc (ô «Mốc») hoặc ở khung chi tiết của việc để theo dõi tiến độ.</p>
      {isLoading ? (
        <Skeleton height={160} />
      ) : list.length === 0 ? (
        <div className={styles.empty}>
          <p>Chưa có mốc nào.</p>
        </div>
      ) : (
        <section className={styles.card}>
          {list.map((m) => (
            <button key={m.id} type="button" className={styles.row} onClick={() => setOpenId(m.id)}>
              <div className={styles.main}>
                <div className={styles.title}>
                  {m.title} {m.status === 'DONE' && <span className={`${styles.chip} ${styles.chipGreen}`}>Xong</span>}
                </div>
                <div className={styles.sub}>{m.dueDate ? `Hạn ${formatDue(m.dueDate)}` : 'Chưa có hạn'}</div>
              </div>
              <Progress id={m.id} />
            </button>
          ))}
        </section>
      )}
      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={setOpenId} />}
    </div>
  );
}
