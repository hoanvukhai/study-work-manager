'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import PageHead from '@/components/layout/PageHead';
import CourseDialog from '@/components/courses/CourseDialog';
import { useCourses, useCourseSummary } from '@/hooks/useCourses';
import { useScope } from '@/lib/scope-context';
import { fmtGrade } from '@/lib/courses-api';
import { formatDue } from '@/lib/datetime';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from '@/components/courses/Courses.module.css';

/** Danh sách môn học gom theo học kỳ (spec/10 §7.6). Bấm vào môn để xem Tổng quan của môn đó. */
export default function CoursesPage() {
  const { spaceId, space, href } = useScope();
  const [adding, setAdding] = useState(false);
  const [archived, setArchived] = useState(false);
  const { data: courses = [], isLoading } = useCourses(spaceId, archived);
  const { data: summary = [] } = useCourseSummary(spaceId);
  const canAdd = !space || space.role !== 'VIEWER';

  const groups = useMemo(() => {
    const m = new Map<string, typeof courses>();
    for (const c of courses) m.set(c.semester ?? 'Chưa đặt học kỳ', [...(m.get(c.semester ?? 'Chưa đặt học kỳ') ?? []), c]);
    return Array.from(m.entries());
  }, [courses]);

  return (
    <div>
      <PageHead title="Môn học" sub="Mỗi môn có việc, ghi chú, lịch học, thẻ ôn và điểm riêng.">
        <label className={styles.hint}>
          <input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} /> Hiện môn đã lưu trữ
        </label>
        {canAdd && (
          <button type="button" className={styles.primary} onClick={() => setAdding(true)}>
            ＋ Thêm môn
          </button>
        )}
      </PageHead>

      {summary.some((s) => s.average !== null) && (
        <div className={styles.toolbar} aria-label="Trung bình học kỳ">
          {summary
            .filter((s) => s.average !== null)
            .map((s) => (
              <span key={s.semester ?? 'none'} className={`${styles.chip} ${styles.chipGreen}`}>
                {s.semester ?? 'Chưa đặt học kỳ'}: trung bình {fmtGrade(s.average)} · {s.credits} tín chỉ
              </span>
            ))}
        </div>
      )}

      {isLoading ? (
        <Skeleton height={200} />
      ) : courses.length === 0 ? (
        <div className={styles.empty}>
          <p>{space ? `«${space.name}» chưa có môn học nào.` : 'Bạn chưa có môn học nào.'}</p>
          {canAdd && (
            <button type="button" className={styles.primary} onClick={() => setAdding(true)}>
              ＋ Thêm môn đầu tiên
            </button>
          )}
        </div>
      ) : (
        groups.map(([semester, list]) => (
          <section key={semester} className={styles.card} aria-label={semester}>
            <h2>{semester}</h2>
            {list.map((c) => (
              <Link key={c.id} href={href('/', { spaceId: c.spaceId, courseId: c.id })} className={styles.row}>
                <div className={styles.main}>
                  <div className={styles.title}>
                    {c.name}
                    {c.archivedAt && <span className={`${styles.chip} ${styles.chipGrey}`} style={{ marginLeft: 8 }}>Đã lưu trữ</span>}
                  </div>
                  <div className={styles.sub}>
                    {[c.code, c.credits !== null ? `${c.credits} tín chỉ` : null, c.teacher, !spaceId ? c.spaceName : null].filter(Boolean).join(' · ')}
                  </div>
                  <div className={styles.sub}>
                    {c.tasks.done}/{c.tasks.total} việc{c.nextClassAt ? ` · buổi tới ${formatDue(c.nextClassAt)}` : ''}
                  </div>
                </div>
                <div className={styles.side}>
                  {c.dueCards > 0 && <span className={styles.chip}>{c.dueCards} thẻ</span>}
                  {c.grade.value !== null && <span className={`${styles.chip} ${styles.chipGreen}`}>{fmtGrade(c.grade.value)}</span>}
                </div>
              </Link>
            ))}
          </section>
        ))
      )}

      <CourseDialog open={adding} spaceId={spaceId} onClose={() => setAdding(false)} />
    </div>
  );
}
