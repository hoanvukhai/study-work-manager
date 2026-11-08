'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useScope } from '@/lib/scope-context';
import { useCourse } from '@/hooks/useCourses';
import { useObjects } from '@/hooks/useObjects';
import { useCalendar } from '@/hooks/useViews';
import { useLibrary } from '@/hooks/useLoop';
import { useStudyStats } from '@/hooks/useStudy';
import { useCapture } from '@/components/capture/CaptureProvider';
import { fmtGrade, neededText } from '@/lib/courses-api';
import { formatDue } from '@/lib/datetime';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import PageHead from '@/components/layout/PageHead';
import { Skeleton } from '@/components/ui/Skeleton';
import CourseDialog from './CourseDialog';
import styles from './Courses.module.css';

/** Tổng quan của một môn (spec/10 §7.2): việc, buổi học, lịch thi, ghi chú, thẻ đến hạn và điểm. */
export default function CourseOverview() {
  const { courseId, spaceId, space, href } = useScope();
  const capture = useCapture();
  const { data: course, isLoading } = useCourse(courseId);
  const [openId, setOpenId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const range = useMemo(() => ({ from: new Date().toISOString(), to: new Date(Date.now() + 60 * 24 * 3600 * 1000).toISOString() }), []);

  const { data: tasks = [] } = useObjects({ type: 'TASK', plain: true, courseId });
  const { data: classes = [] } = useCalendar({ ...range, courseId, kinds: 'CLASS' });
  const { data: exams = [] } = useCalendar({ ...range, courseId, kinds: 'EXAM' });
  const { data: notes } = useLibrary({ courseId, sort: 'updated', limit: 3 });
  const { data: stats } = useStudyStats({ courseId });

  if (isLoading || !course) return <Skeleton height={300} />;
  const canWrite = !space?.role || space.role !== 'VIEWER';
  const open = tasks.filter((t) => t.status !== 'DONE' && t.status !== 'CANCELLED').sort((a, b) => (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9')).slice(0, 4);
  const sub = [course.code, course.credits !== null ? `${course.credits} tín chỉ` : null, course.teacher, course.semester].filter(Boolean).join(' · ');
  const hint = neededText(course.needed, course.targetGrade);

  return (
    <div>
      <PageHead title={course.name} sub={sub || 'Môn học'}>
        {canWrite && (
          <button type="button" className={styles.textBtn} onClick={() => setEditing(true)}>
            Sửa thông tin môn
          </button>
        )}
      </PageHead>

      <div className={styles.grid}>
        <section className={styles.card} aria-label="Việc tiếp theo">
          <h2>Việc tiếp theo</h2>
          {open.length === 0 ? (
            <p className={styles.muted}>Không còn việc đang chờ.</p>
          ) : (
            open.map((t) => (
              <button key={t.id} type="button" className={styles.row} onClick={() => setOpenId(t.id)}>
                <span>{t.title}</span>
                <span className={styles.muted}>{formatDue(t.dueDate)}</span>
              </button>
            ))
          )}
          <div className={styles.cardHead}>
            {canWrite ? (
              <button type="button" className={styles.textBtn} onClick={() => capture.open({ type: 'TASK', spaceId, courseId })}>
                ＋ Thêm việc
              </button>
            ) : (
              <span />
            )}
            <Link href={href('/tasks')} className={styles.link}>
              Xem tất cả →
            </Link>
          </div>
        </section>

        <section className={styles.card} aria-label="Buổi học tiếp theo">
          <h2>Buổi học tiếp theo</h2>
          {classes.length === 0 ? (
            <p className={styles.muted}>Chưa có lịch học.</p>
          ) : (
            classes.slice(0, 3).map((c) => (
              <div key={c.id} className={styles.row}>
                <span>{c.title}</span>
                <span className={styles.muted}>{formatDue(c.startAt)}</span>
              </div>
            ))
          )}
          <div className={styles.cardHead}>
            <span />
            <Link href={href('/timetable')} className={styles.link}>
              Thời khoá biểu →
            </Link>
          </div>
        </section>

        <section className={styles.card} aria-label="Lịch thi">
          <h2>Lịch thi</h2>
          {exams.length === 0 ? (
            <p className={styles.muted}>60 ngày tới chưa có lịch thi.</p>
          ) : (
            exams.map((x) => (
              <button key={x.id} type="button" className={styles.row} onClick={() => setOpenId(x.id)}>
                <span>{x.title}</span>
                <span className={styles.muted}>{formatDue(x.startAt)}</span>
              </button>
            ))
          )}
          {canWrite && (
            <button type="button" className={styles.textBtn} onClick={() => capture.open({ type: 'EVENT', spaceId, courseId, kind: 'EXAM' })}>
              ＋ Thêm lịch thi
            </button>
          )}
        </section>

        <section className={styles.card} aria-label="Ghi chú">
          <h2>Ghi chú</h2>
          {!notes || notes.items.length === 0 ? (
            <p className={styles.muted}>Chưa có ghi chú.</p>
          ) : (
            notes.items.map((n) => (
              <Link key={n.id} href={`/notes/${n.id}`} className={styles.row}>
                <span>{n.title}</span>
                <span className={styles.muted}>{n.cards.total} thẻ</span>
              </Link>
            ))
          )}
          <div className={styles.cardHead}>
            {canWrite ? (
              <button type="button" className={styles.textBtn} onClick={() => capture.open({ type: 'NOTE', spaceId, courseId })}>
                ＋ Thêm ghi chú
              </button>
            ) : (
              <span />
            )}
            <Link href={href('/notes')} className={styles.link}>
              Xem tất cả →
            </Link>
          </div>
        </section>

        <section className={styles.card} aria-label="Ôn tập">
          <h2>Ôn tập</h2>
          <div className={styles.stat}>{stats?.dueNow ?? 0}</div>
          <p className={styles.muted}>thẻ đến hạn của môn này</p>
          {(stats?.dueNow ?? 0) > 0 && (
            <Link href={href('/review')} className={styles.link}>
              Ôn ngay →
            </Link>
          )}
        </section>

        <section className={styles.card} aria-label="Điểm">
          <h2>Điểm</h2>
          <div className={styles.stat}>{fmtGrade(course.grade.value)}</div>
          <p className={styles.muted}>
            {course.targetGrade !== null ? `Mục tiêu ${fmtGrade(course.targetGrade)}` : 'Chưa đặt điểm mục tiêu'}
            {course.gradeItems.length > 0 && !course.grade.complete ? ` · mới có điểm ${fmtGrade(course.grade.weightDone)}/${fmtGrade(course.grade.weightAll)}% trọng số` : ''}
          </p>
          {hint && <div className={styles.callout}>{hint}</div>}
          <div className={styles.cardHead}>
            <span />
            <Link href={href('/grades')} className={styles.link}>
              Chi tiết điểm →
            </Link>
          </div>
        </section>
      </div>

      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={setOpenId} />}
      <CourseDialog open={editing} course={course} onClose={() => setEditing(false)} />
    </div>
  );
}
