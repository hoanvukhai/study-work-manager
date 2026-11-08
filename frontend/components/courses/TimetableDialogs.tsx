'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { useCourses, useCreateTimetable, useUpdateSeries } from '@/hooks/useCourses';
import { useScope } from '@/lib/scope-context';
import type { TimetableSeries } from '@/lib/courses-api';
import styles from './Courses.module.css';

export const WEEKDAY_NAMES = ['', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy', 'Chủ nhật'];
const WEEKDAY_SHORT = ['', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const MAX = 60;

/** Đếm số buổi sẽ tạo (cùng luật với máy chủ) để báo trước khi bấm Tạo. */
function countSessions(weekdays: number[], from: string, to: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || from > to || weekdays.length === 0) return 0;
  const [y, m, d] = from.split('-').map(Number);
  const [y2, m2, d2] = to.split('-').map(Number);
  let n = 0;
  for (let t = Date.UTC(y, m - 1, d); t <= Date.UTC(y2, m2 - 1, d2); t += 86400000) {
    const w = new Date(t).getUTCDay();
    if (weekdays.includes(w === 0 ? 7 : w)) n += 1;
    if (n > 1000) break;
  }
  return n;
}

/** Thêm lịch học: chọn thứ, giờ, từ ngày đến ngày thì mỗi buổi được tạo sẵn thành một sự kiện (spec/10 §9.2). */
export function TimetableCreateDialog({ open, onClose, courseId: fixedCourse }: { open: boolean; onClose: () => void; courseId?: string }) {
  const { spaceId } = useScope();
  const { data: courses = [] } = useCourses(spaceId, false, open);
  const create = useCreateTimetable();
  const [courseId, setCourseId] = useState(fixedCourse ?? '');
  const [days, setDays] = useState<number[]>([]);
  const [start, setStart] = useState('07:30');
  const [end, setEnd] = useState('09:30');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!open) return;
    setErr('');
    setCourseId(fixedCourse ?? '');
  }, [open, fixedCourse]);

  const n = useMemo(() => countSessions(days, from, to), [days, from, to]);
  const toggle = (d: number) => setDays((c) => (c.includes(d) ? c.filter((x) => x !== d) : [...c, d].sort()));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId) return setErr('Hãy chọn môn học');
    if (days.length === 0) return setErr('Hãy chọn ít nhất một thứ trong tuần');
    if (!from || !to) return setErr('Hãy chọn từ ngày và đến ngày');
    if (end <= start) return setErr('Giờ kết thúc phải sau giờ bắt đầu');
    if (n === 0) return setErr('Khoảng ngày đã chọn không có buổi nào');
    if (n > MAX) return setErr(`Một lịch tối đa ${MAX} buổi, hãy rút ngắn khoảng ngày`);
    try {
      await create.mutateAsync({
        courseId,
        payload: { weekdays: days, startTime: start, endTime: end, fromDate: from, toDate: to, ...(title.trim() && { title: title.trim() }), ...(location.trim() && { location: location.trim() }) },
      });
      onClose();
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Không tạo được lịch');
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title="Thêm lịch học" description="Mỗi buổi được tạo sẵn thành một sự kiện, nên nghỉ một buổi thì xoá riêng buổi đó." maxWidth={540}>
      <form className={styles.form} onSubmit={submit}>
        {!fixedCourse && (
          <label className={styles.field}>
            Môn học
            <select className={styles.select} value={courseId} onChange={(e) => setCourseId(e.target.value)} aria-label="Môn học">
              <option value="" disabled>
                Chọn môn…
              </option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className={styles.field}>
          Các thứ trong tuần
          <div className={styles.weekdays} role="group" aria-label="Các thứ trong tuần">
            {[1, 2, 3, 4, 5, 6, 7].map((d) => (
              <button key={d} type="button" className={`${styles.weekday} ${days.includes(d) ? styles.weekdayOn : ''}`} onClick={() => toggle(d)} aria-pressed={days.includes(d)} title={WEEKDAY_NAMES[d]}>
                {WEEKDAY_SHORT[d]}
              </button>
            ))}
          </div>
        </div>
        <div className={styles.fields2}>
          <label className={styles.field}>
            Giờ bắt đầu
            <input className={styles.input} type="time" value={start} onChange={(e) => setStart(e.target.value)} />
          </label>
          <label className={styles.field}>
            Giờ kết thúc
            <input className={styles.input} type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
          </label>
          <label className={styles.field}>
            Từ ngày
            <input className={styles.input} type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className={styles.field}>
            Đến ngày
            <input className={styles.input} type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          <label className={styles.field}>
            Tên buổi (mặc định là tên môn)
            <input className={styles.input} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={255} placeholder="VD: Thực hành" />
          </label>
          <label className={styles.field}>
            Phòng học
            <input className={styles.input} value={location} onChange={(e) => setLocation(e.target.value)} maxLength={100} />
          </label>
        </div>
        <p className={styles.hint} aria-live="polite">
          {n > 0 ? `Sẽ tạo ${n} buổi.` : 'Chọn thứ và khoảng ngày để xem số buổi.'}
          {n > MAX ? ` Tối đa ${MAX} buổi.` : ''}
        </p>
        {err && (
          <div className={styles.error} role="alert">
            {err}
          </div>
        )}
        <div className={styles.actions}>
          <button type="button" className={styles.textBtn} onClick={onClose}>
            Huỷ
          </button>
          <button type="submit" className={styles.primary} disabled={create.isPending}>
            {create.isPending ? 'Đang tạo…' : 'Tạo lịch'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

/** Sửa giờ, tên, phòng của các buổi chưa diễn ra trong một lịch. */
export function SeriesEditDialog({ series, onClose }: { series: TimetableSeries | null; onClose: () => void }) {
  const update = useUpdateSeries();
  const [f, setF] = useState({ start: '', end: '', title: '', location: '' });
  const [err, setErr] = useState('');
  useEffect(() => {
    if (series) {
      setF({ start: series.startTime, end: series.endTime, title: series.title, location: series.location ?? '' });
      setErr('');
    }
  }, [series]);
  if (!series) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.end <= f.start) return setErr('Giờ kết thúc phải sau giờ bắt đầu');
    if (!f.title.trim()) return setErr('Tên buổi không được để trống');
    try {
      await update.mutateAsync({ seriesId: series.seriesId, payload: { startTime: f.start, endTime: f.end, title: f.title.trim(), location: f.location.trim() || null } });
      onClose();
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Không lưu được');
    }
  };
  return (
    <Dialog open onClose={onClose} title="Sửa lịch học" description={`Chỉ đổi ${series.upcoming} buổi chưa diễn ra; các buổi đã qua giữ nguyên.`} maxWidth={460}>
      <form className={styles.form} onSubmit={submit}>
        <div className={styles.fields2}>
          <label className={styles.field}>
            Giờ bắt đầu
            <input className={styles.input} type="time" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} />
          </label>
          <label className={styles.field}>
            Giờ kết thúc
            <input className={styles.input} type="time" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} />
          </label>
        </div>
        <label className={styles.field}>
          Tên buổi
          <input className={styles.input} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={255} />
        </label>
        <label className={styles.field}>
          Phòng học
          <input className={styles.input} value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} maxLength={100} />
        </label>
        {err && (
          <div className={styles.error} role="alert">
            {err}
          </div>
        )}
        <div className={styles.actions}>
          <button type="button" className={styles.textBtn} onClick={onClose}>
            Huỷ
          </button>
          <button type="submit" className={styles.primary} disabled={update.isPending}>
            Lưu
          </button>
        </div>
      </form>
    </Dialog>
  );
}
