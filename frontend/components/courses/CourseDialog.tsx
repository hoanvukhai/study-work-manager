'use client';

import React, { useEffect, useState } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { useScope } from '@/lib/scope-context';
import { useCreateCourse, useUpdateCourse } from '@/hooks/useCourses';
import type { Course } from '@/lib/courses-api';
import styles from './Courses.module.css';

const toNum = (v: string) => (v.trim() === '' ? null : Number(v.replace(',', '.')));

/** Thêm hoặc sửa một môn học. Chỉ tên là bắt buộc (spec/10 QD-03: mọi thông tin khác để trống được). */
export default function CourseDialog({
  open,
  course,
  spaceId,
  onClose,
  onSaved,
}: {
  open: boolean;
  course?: Course;
  /** Không gian chứa môn mới (bắt buộc khi thêm). */
  spaceId?: string;
  onClose: () => void;
  onSaved?: (c: Course) => void;
}) {
  const { spaces } = useScope();
  const create = useCreateCourse();
  const update = useUpdateCourse();
  const [form, setForm] = useState({ name: '', code: '', teacher: '', credits: '', semester: '', target: '', space: '' });
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!open) return;
    setErr('');
    setForm({
      name: course?.name ?? '',
      code: course?.code ?? '',
      teacher: course?.teacher ?? '',
      credits: course?.credits?.toString() ?? '',
      semester: course?.semester ?? '',
      target: course?.targetGrade?.toString().replace('.', ',') ?? '',
      space: spaceId ?? course?.spaceId ?? '',
    });
  }, [open, course, spaceId]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const writable = spaces.filter((s) => !s.archivedAt && (!s.role || s.role !== 'VIEWER'));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return setErr('Hãy nhập tên môn học');
    const credits = toNum(form.credits);
    const target = toNum(form.target);
    if ((credits !== null && (!Number.isInteger(credits) || credits < 0 || credits > 30)) || (target !== null && (Number.isNaN(target) || target < 0 || target > 10))) {
      return setErr('Tín chỉ từ 0 đến 30 và điểm mục tiêu từ 0 đến 10');
    }
    const payload = {
      name: form.name.trim(),
      code: form.code.trim() || null,
      teacher: form.teacher.trim() || null,
      credits,
      semester: form.semester.trim() || null,
      targetGrade: target,
    };
    try {
      const saved = course
        ? await update.mutateAsync({ id: course.id, payload })
        : await create.mutateAsync({
            spaceId: form.space,
            name: payload.name,
            ...(payload.code && { code: payload.code }),
            ...(payload.teacher && { teacher: payload.teacher }),
            ...(credits !== null && { credits }),
            ...(payload.semester && { semester: payload.semester }),
            ...(target !== null && { targetGrade: target }),
          });
      onSaved?.(saved);
      onClose();
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Không lưu được');
    }
  };

  const busy = create.isPending || update.isPending;
  return (
    <Dialog open={open} onClose={onClose} title={course ? 'Sửa môn học' : 'Thêm môn học'} description="Chỉ cần tên môn. Các thông tin khác có thể bổ sung sau." maxWidth={520}>
      <form className={styles.form} onSubmit={submit}>
        {!course && (
          <label className={styles.field}>
            Không gian
            <select className={styles.select} value={form.space} onChange={set('space')} required aria-label="Không gian chứa môn">
              <option value="" disabled>
                Chọn Không gian…
              </option>
              {writable.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.icon} {s.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className={styles.field}>
          Tên môn học
          <input className={styles.input} value={form.name} onChange={set('name')} maxLength={100} autoFocus placeholder="VD: Cơ sở dữ liệu" />
        </label>
        <div className={styles.fields2}>
          <label className={styles.field}>
            Mã môn
            <input className={styles.input} value={form.code} onChange={set('code')} maxLength={30} />
          </label>
          <label className={styles.field}>
            Tín chỉ
            <input className={styles.input} inputMode="numeric" value={form.credits} onChange={set('credits')} />
          </label>
          <label className={styles.field}>
            Giảng viên
            <input className={styles.input} value={form.teacher} onChange={set('teacher')} maxLength={100} />
          </label>
          <label className={styles.field}>
            Học kỳ
            <input className={styles.input} value={form.semester} onChange={set('semester')} maxLength={30} placeholder="VD: HK1 2026-2027" />
          </label>
          <label className={styles.field}>
            Điểm mục tiêu (thang 10)
            <input className={styles.input} inputMode="decimal" value={form.target} onChange={set('target')} placeholder="VD: 8,0" />
          </label>
        </div>
        {err && <div className={styles.error} role="alert">{err}</div>}
        <div className={styles.actions}>
          <button type="button" className={styles.textBtn} onClick={onClose}>
            Huỷ
          </button>
          <button type="submit" className={styles.primary} disabled={busy}>
            {busy ? 'Đang lưu…' : 'Lưu'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
