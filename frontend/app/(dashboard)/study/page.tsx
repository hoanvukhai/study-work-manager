'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PageHead from '@/components/layout/PageHead';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { useCalendar } from '@/hooks/useViews';
import { useObjects, useUpdateObject } from '@/hooks/useObjects';
import { useStudyStats } from '@/hooks/useStudy';
import { useCourses, useLearning } from '@/hooks/useCourses';
import { useScope } from '@/lib/scope-context';
import { createSessionNote } from '@/lib/session-note';
import { formatDue } from '@/lib/datetime';
import { useToast } from '@/components/ui/Toast';
import styles from '@/components/courses/Courses.module.css';

const DAY = 24 * 3600 * 1000;
const hhmm = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false }) : '');

/** Học hôm nay (spec/10 §7.6): chỉ những gì liên quan đến việc học, để tập trung. */
export default function StudyTodayPage() {
  const router = useRouter();
  const toast = useToast();
  const { spaceId, courseId, href } = useScope();
  const [openId, setOpenId] = useState<string | null>(null);
  const update = useUpdateObject();

  const day = useMemo(() => {
    const s = new Date();
    s.setHours(0, 0, 0, 0);
    return { from: s.toISOString(), to: new Date(s.getTime() + DAY - 1).toISOString() };
  }, []);
  const soon = useMemo(() => ({ from: new Date().toISOString(), to: new Date(Date.now() + 14 * DAY).toISOString() }), []);

  const { data: classes = [] } = useCalendar({ ...day, spaceId, courseId, kinds: 'CLASS' });
  const { data: exams = [] } = useCalendar({ ...soon, spaceId, courseId, kinds: 'EXAM' });
  const { data: stats } = useStudyStats({ spaceId, courseId });
  const { data: courses = [] } = useCourses(spaceId);
  const { data: learning = [] } = useLearning({ spaceId, courseId, status: 'open' });
  const { data: tasks = [] } = useObjects({ type: 'TASK', plain: true, spaceId, courseId });

  const dueTasks = tasks
    .filter((t) => t.courseId && t.status !== 'DONE' && t.status !== 'CANCELLED' && t.dueDate && new Date(t.dueDate).getTime() <= Date.now() + 7 * DAY)
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))
    .slice(0, 5);
  const cardsOf = (id: string | null | undefined) => courses.find((c) => c.id === id)?.dueCards ?? 0;
  const nothing = classes.length === 0 && exams.length === 0 && (stats?.dueNow ?? 0) === 0 && dueTasks.length === 0 && learning.length === 0;

  const sessionNote = async (e: (typeof classes)[number]) => {
    try {
      const n = await createSessionNote(e);
      router.push(`/notes/${n.id}`);
    } catch (er) {
      toast.error(er instanceof Error ? er.message : 'Không tạo được ghi chú');
    }
  };

  return (
    <div>
      <PageHead title="Học hôm nay" sub={new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' })} />
      {nothing && (
        <div className={styles.empty}>
          <p>Hôm nay chưa có gì cần học. Thêm lịch học ở Thời khoá biểu, hoặc ghi chú có dòng «Câu hỏi :: Trả lời» để có thẻ ôn.</p>
        </div>
      )}
      <div className={styles.grid}>
        {classes.length > 0 && (
          <section className={styles.card} aria-label="Lịch học hôm nay">
            <h2>Lịch học hôm nay</h2>
            {classes.map((c) => (
              <div key={c.id} className={styles.row}>
                <div className={styles.main}>
                  <div className={styles.title}>
                    {hhmm(c.startAt)}–{hhmm(c.endAt)} {c.title}
                  </div>
                  <div className={styles.sub}>
                    {(c.metadata as { sessionNo?: number } | null)?.sessionNo ? `Buổi ${(c.metadata as { sessionNo: number }).sessionNo}` : ''}
                    {(c.metadata as { location?: string } | null)?.location ? ` · ${(c.metadata as { location: string }).location}` : ''}
                  </div>
                </div>
                <button type="button" className={styles.textBtn} onClick={() => sessionNote(c)}>
                  Ghi chú buổi này
                </button>
              </div>
            ))}
          </section>
        )}

        {(stats?.dueNow ?? 0) > 0 && (
          <section className={styles.card} aria-label="Ôn tập">
            <h2>Ôn tập</h2>
            <div className={styles.stat}>{stats?.dueNow}</div>
            <p className={styles.muted}>thẻ đến hạn · khoảng {Math.max(1, Math.round((stats?.dueNow ?? 0) * 0.6))} phút</p>
            <Link href={href('/review')} className={styles.primary}>
              Ôn ngay
            </Link>
          </section>
        )}

        {exams.length > 0 && (
          <section className={styles.card} aria-label="Sắp thi">
            <h2>Sắp thi</h2>
            {exams.map((x) => {
              const days = Math.max(0, Math.ceil((new Date(x.startAt as string).getTime() - Date.now()) / DAY));
              const cards = cardsOf(x.courseId);
              return (
                <div key={x.id} className={styles.row}>
                  <button type="button" className={styles.main} style={{ border: 0, background: 'transparent', textAlign: 'left', padding: 0, cursor: 'pointer' }} onClick={() => setOpenId(x.id)}>
                    <div className={styles.title}>{x.title}</div>
                    <div className={styles.sub}>
                      {formatDue(x.startAt)} · còn {days} ngày{cards > 0 ? ` · ${cards} thẻ đến hạn` : ''}
                    </div>
                  </button>
                  {x.courseId && cards > 0 && (
                    <Link href={href('/review', { spaceId: x.spaceObjects?.[0]?.spaceId ?? spaceId, courseId: x.courseId })} className={styles.textBtn}>
                      Ôn môn này
                    </Link>
                  )}
                </div>
              );
            })}
          </section>
        )}

        {dueTasks.length > 0 && (
          <section className={styles.card} aria-label="Việc học sắp hạn">
            <h2>Việc học sắp hạn</h2>
            {dueTasks.map((t) => (
              <button key={t.id} type="button" className={styles.row} onClick={() => setOpenId(t.id)}>
                <div className={styles.main}>
                  <div className={styles.title}>{t.title}</div>
                  <div className={styles.sub}>{t.course?.name ?? ''}</div>
                </div>
                <span className={styles.muted}>{formatDue(t.dueDate)}</span>
              </button>
            ))}
          </section>
        )}

        {learning.length > 0 && (
          <section className={styles.card} aria-label="Cần học">
            <h2>Cần học</h2>
            {learning.slice(0, 5).map((it) => (
              <div key={it.id} className={styles.row}>
                <button type="button" className={styles.main} style={{ border: 0, background: 'transparent', textAlign: 'left', padding: 0, cursor: 'pointer' }} onClick={() => setOpenId(it.id)}>
                  <div className={styles.title}>{it.title}</div>
                  <div className={styles.sub}>{it.learnFor.length > 0 ? `Để làm: ${it.learnFor.map((x) => x.title).join(', ')}` : 'Học độc lập'}</div>
                </button>
                <button type="button" className={styles.textBtn} onClick={() => update.mutate({ id: it.id, payload: { status: 'DONE' } })}>
                  Đã học xong
                </button>
              </div>
            ))}
            <Link href={href('/learning')} className={styles.link}>
              Xem tất cả →
            </Link>
          </section>
        )}
      </div>
      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={setOpenId} />}
    </div>
  );
}
