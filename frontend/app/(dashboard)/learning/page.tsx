'use client';

import React, { Suspense, useState } from 'react';
import PageHead from '@/components/layout/PageHead';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { useCapture } from '@/components/capture/CaptureProvider';
import { useLearning } from '@/hooks/useCourses';
import { useUpdateObject } from '@/hooks/useObjects';
import { useScope } from '@/lib/scope-context';
import { formatDue } from '@/lib/datetime';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from '@/components/courses/Courses.module.css';

const VIEWS = [
  { value: 'open', label: 'Đang cần học' },
  { value: 'done', label: 'Đã học' },
];

function LearningInner() {
  const { spaceId, courseId, space } = useScope();
  const capture = useCapture();
  const update = useUpdateObject();
  const [view, setView] = useViewParam(VIEWS);
  const [openId, setOpenId] = useState<string | null>(null);
  const { data = [], isLoading } = useLearning({ spaceId, courseId, status: view === 'done' ? 'done' : 'open' });
  const canAdd = !space || space.role !== 'VIEWER';

  return (
    <div>
      <PageHead title="Cần học" sub="Những thứ cần học để làm tốt việc đang có. Học xong, việc chờ nó sẽ được mở khoá.">
        <ViewTabs options={VIEWS} value={view} onChange={setView} label="Trạng thái" />
        {canAdd && (
          <button type="button" className={styles.primary} onClick={() => capture.open({ type: 'TASK', spaceId, courseId, kind: 'LEARNING' })}>
            ＋ Thêm mục cần học
          </button>
        )}
      </PageHead>

      {isLoading ? (
        <Skeleton height={160} />
      ) : data.length === 0 ? (
        <div className={styles.empty}>
          <p>{view === 'done' ? 'Chưa học xong mục nào.' : 'Chưa có gì cần học. Khi đang làm mà thấy thiếu kiến thức, mở việc đó và bấm «Cần học thêm».'}</p>
        </div>
      ) : (
        <section className={styles.card}>
          {data.map((it) => (
            <div key={it.id} className={styles.row}>
              <button type="button" className={styles.main} style={{ border: 0, background: 'transparent', textAlign: 'left', padding: 0, cursor: 'pointer' }} onClick={() => setOpenId(it.id)}>
                <div className={styles.title}>{it.title}</div>
                <div className={styles.sub}>
                  {it.learnFor.length > 0 ? `Để làm: ${it.learnFor.map((x) => x.title).join(', ')}` : 'Học độc lập'}
                  {it.course ? ` · ${it.course.name}` : ''}
                  {it.dueDate ? ` · hạn ${formatDue(it.dueDate)}` : ''}
                </div>
              </button>
              {view === 'open' ? (
                <button type="button" className={styles.textBtn} onClick={() => update.mutate({ id: it.id, payload: { status: 'DONE' } })}>
                  Đã học xong
                </button>
              ) : (
                <span className={`${styles.chip} ${styles.chipGreen}`}>Xong</span>
              )}
            </div>
          ))}
        </section>
      )}
      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={setOpenId} />}
    </div>
  );
}

export default function LearningPage() {
  return (
    <Suspense fallback={<Skeleton height={200} />}>
      <LearningInner />
    </Suspense>
  );
}
