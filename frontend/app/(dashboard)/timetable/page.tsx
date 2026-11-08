'use client';

import React, { useMemo, useState } from 'react';
import PageHead from '@/components/layout/PageHead';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { SeriesEditDialog, TimetableCreateDialog, WEEKDAY_NAMES } from '@/components/courses/TimetableDialogs';
import { useCapture } from '@/components/capture/CaptureProvider';
import { useCalendar } from '@/hooks/useViews';
import { useCourses, useDeleteSeries, useTimetable } from '@/hooks/useCourses';
import { useScope } from '@/lib/scope-context';
import type { CourseListItem, TimetableSeries } from '@/lib/courses-api';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import styles from '@/components/courses/Courses.module.css';

const DAY = 24 * 3600 * 1000;
const hhmm = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false }) : '');

function mondayOf(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

function SeriesList({ course, canWrite, onEdit }: { course: CourseListItem; canWrite: boolean; onEdit: (s: TimetableSeries) => void }) {
  const { data = [] } = useTimetable(course.id);
  const del = useDeleteSeries();
  const toast = useToast();
  const [confirm, setConfirm] = useState<TimetableSeries | null>(null);
  if (data.length === 0) return null;
  return (
    <>
      {data.map((s) => (
        <div key={s.seriesId} className={styles.row}>
          <div className={styles.main}>
            <div className={styles.title}>
              {s.title} <span className={styles.muted}>· {course.name}</span>
            </div>
            <div className={styles.sub}>
              {s.weekdays.map((d) => WEEKDAY_NAMES[d]).join(', ')} · {s.startTime}–{s.endTime}
              {s.location ? ` · ${s.location}` : ''} · {s.total} buổi ({s.upcoming} chưa diễn ra)
            </div>
          </div>
          {canWrite && (
            <div className={styles.side}>
              <button type="button" className={styles.textBtn} onClick={() => onEdit(s)}>
                Sửa
              </button>
              <button type="button" className={`${styles.textBtn} ${styles.danger}`} onClick={() => setConfirm(s)}>
                Xoá
              </button>
            </div>
          )}
        </div>
      ))}
      <ConfirmDialog
        open={!!confirm}
        title="Xoá lịch học?"
        description={confirm ? `Các buổi chưa diễn ra của «${confirm.title}» (${confirm.upcoming} buổi) sẽ vào Thùng rác. Buổi đã qua giữ nguyên.` : ''}
        confirmLabel="Xoá lịch"
        variant="danger"
        onConfirm={() => {
          const s = confirm;
          setConfirm(null);
          if (s) del.mutate(s.seriesId, { onSuccess: (r) => toast.success(`Đã đưa ${r.trashed} buổi vào Thùng rác`) });
        }}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
}

/** Thời khoá biểu: lưới tuần chỉ gồm buổi học và lịch thi, kèm danh sách các lịch (spec/10 §7.6). */
export default function TimetablePage() {
  const { spaceId, courseId, space } = useScope();
  const capture = useCapture();
  const [week, setWeek] = useState(0);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<TimetableSeries | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const canWrite = !space || space.role !== 'VIEWER';

  const start = useMemo(() => new Date(mondayOf(new Date()).getTime() + week * 7 * DAY), [week]);
  const range = useMemo(() => ({ from: start.toISOString(), to: new Date(start.getTime() + 7 * DAY - 1).toISOString() }), [start]);
  const { data: items = [] } = useCalendar({ ...range, spaceId, courseId, kinds: 'CLASS,EXAM' });
  const { data: courses = [] } = useCourses(spaceId);
  const shown = courseId ? courses.filter((c) => c.id === courseId) : courses;

  const days = Array.from({ length: 7 }, (_, i) => new Date(start.getTime() + i * DAY));
  const label = `${start.getDate()}/${start.getMonth() + 1} – ${days[6].getDate()}/${days[6].getMonth() + 1}`;

  return (
    <div>
      <PageHead title="Thời khoá biểu" sub="Chỉ gồm buổi học và lịch thi. Lịch đầy đủ của mọi việc nằm ở trang Lịch.">
        {canWrite && (
          <>
            <button type="button" className={styles.textBtn} onClick={() => capture.open({ type: 'EVENT', spaceId, courseId, kind: 'EXAM' })}>
              ＋ Thêm lịch thi
            </button>
            <button type="button" className={styles.primary} onClick={() => setAdding(true)}>
              ＋ Thêm lịch học
            </button>
          </>
        )}
      </PageHead>

      <section className={styles.card} aria-label="Tuần này">
        <div className={styles.cardHead}>
          <h2>{week === 0 ? 'Tuần này' : 'Tuần'} · {label}</h2>
          <div className={styles.side}>
            <button type="button" className={styles.textBtn} onClick={() => setWeek((w) => w - 1)} aria-label="Tuần trước">
              ‹ Trước
            </button>
            <button type="button" className={styles.textBtn} onClick={() => setWeek(0)}>
              Hôm nay
            </button>
            <button type="button" className={styles.textBtn} onClick={() => setWeek((w) => w + 1)} aria-label="Tuần sau">
              Sau ›
            </button>
          </div>
        </div>
        <div className={styles.gridWeek}>
          {days.map((d, i) => {
            const list = items.filter((o) => o.startAt && new Date(o.startAt).toDateString() === d.toDateString());
            return (
              <div key={i} className={styles.dayCol}>
                <div className={styles.dayHead}>
                  {WEEKDAY_NAMES[i + 1]} {d.getDate()}/{d.getMonth() + 1}
                </div>
                {list.map((o) => (
                  <button key={o.id} type="button" className={`${styles.slot} ${o.kind === 'EXAM' ? styles.slotExam : ''}`} style={{ display: 'block', width: '100%', border: 0, textAlign: 'left', cursor: 'pointer' }} onClick={() => setOpenId(o.id)}>
                    {hhmm(o.startAt)} {o.kind === 'EXAM' ? 'Thi · ' : ''}
                    {o.title}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
        {items.length === 0 && <p className={styles.muted}>Tuần này không có buổi học hay lịch thi.</p>}
      </section>

      <section className={styles.card} aria-label="Các lịch học">
        <h2>Các lịch học</h2>
        {shown.length === 0 ? <p className={styles.muted}>Chưa có môn nào. Thêm môn ở trang Môn học trước.</p> : shown.map((c) => <SeriesList key={c.id} course={c} canWrite={canWrite} onEdit={setEditing} />)}
      </section>

      <TimetableCreateDialog open={adding} onClose={() => setAdding(false)} courseId={courseId} />
      <SeriesEditDialog series={editing} onClose={() => setEditing(null)} />
      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={setOpenId} />}
    </div>
  );
}
