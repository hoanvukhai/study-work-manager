'use client';

import React, { useState } from 'react';
import PageHead from '@/components/layout/PageHead';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { useCapture } from '@/components/capture/CaptureProvider';
import { useObjects } from '@/hooks/useObjects';
import { useObjectRelations } from '@/hooks/useRelations';
import { useScope } from '@/lib/scope-context';
import { formatDue } from '@/lib/datetime';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from '@/components/courses/Courses.module.css';

/** Tiến độ mốc = số việc con (PARENT_OF) đã xong trên tổng số (spec/10 §9.4). */
function Progress({ id }: { id: string }) {
  const { data } = useObjectRelations(id);
  const kids = (data?.outgoing ?? []).filter((r) => r.relationType === 'PARENT_OF' && r.toObject?.status !== 'CANCELLED');
  if (!data) return null;
  if (kids.length === 0) return <span className={styles.muted}>Chưa có việc con</span>;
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

export default function MilestonesPage() {
  const { spaceId, space } = useScope();
  const capture = useCapture();
  const [openId, setOpenId] = useState<string | null>(null);
  const { data = [], isLoading } = useObjects({ type: 'TASK', kind: 'MILESTONE', spaceId });
  const canAdd = !space || space.role !== 'VIEWER';
  const list = [...data].sort((a, b) => (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9'));

  return (
    <div>
      <PageHead title="Mốc" sub="Các mốc lớn của dự án. Gắn việc vào mốc ở khung chi tiết của việc để theo dõi tiến độ.">
        {canAdd && (
          <button type="button" className={styles.primary} onClick={() => capture.open({ type: 'TASK', spaceId, kind: 'MILESTONE' })}>
            ＋ Thêm mốc
          </button>
        )}
      </PageHead>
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
