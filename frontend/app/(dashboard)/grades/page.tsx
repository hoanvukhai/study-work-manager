'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import PageHead from '@/components/layout/PageHead';
import { useAddGrade, useCourse, useCourses, useCourseSummary, useDeleteGrade, useUpdateGrade } from '@/hooks/useCourses';
import { useScope } from '@/lib/scope-context';
import { fmtGrade, neededText, type GradeItem } from '@/lib/courses-api';
import { useToast } from '@/components/ui/Toast';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from '@/components/courses/Courses.module.css';

const num = (v: string): number | null => (v.trim() === '' ? null : Number(v.replace(',', '.')));

function GradeRow({ item, canWrite }: { item: GradeItem; canWrite: boolean }) {
  const toast = useToast();
  const update = useUpdateGrade();
  const del = useDeleteGrade();
  const [f, setF] = useState({ name: item.name, weight: String(item.weight), score: item.score === null ? '' : String(item.score), max: String(item.maxScore) });
  useEffect(() => {
    setF({ name: item.name, weight: String(item.weight), score: item.score === null ? '' : String(item.score), max: String(item.maxScore) });
    // chỉ đặt lại khi giá trị thật đổi (không phải mỗi lần danh sách tải lại), kẻo xoá chữ đang gõ dở ở dòng này
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id, item.name, item.weight, item.score, item.maxScore]);

  const save = () => {
    const weight = num(f.weight);
    const max = num(f.max);
    if (!f.name.trim() || weight === null || Number.isNaN(weight) || max === null || Number.isNaN(max)) return toast.error('Tên, trọng số và thang điểm không được để trống');
    const score = num(f.score);
    if (score !== null && Number.isNaN(score)) return toast.error('Điểm phải là số');
    const same = f.name.trim() === item.name && weight === item.weight && score === item.score && max === item.maxScore;
    if (same) return;
    update.mutate({ id: item.id, payload: { name: f.name.trim(), weight, score, maxScore: max } }, { onError: (e) => toast.error(e instanceof Error ? e.message : 'Không lưu được') });
  };
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  return (
    <div className={styles.row} style={{ gap: 8 }}>
      <input className={styles.input} style={{ flex: 2, minWidth: 0 }} value={f.name} onChange={set('name')} onBlur={save} disabled={!canWrite} aria-label="Tên thành phần" />
      <input className={styles.input} style={{ width: 76 }} inputMode="decimal" value={f.weight} onChange={set('weight')} onBlur={save} disabled={!canWrite} aria-label="Trọng số (%)" title="Trọng số (%)" />
      <input className={styles.input} style={{ width: 76 }} inputMode="decimal" value={f.score} onChange={set('score')} onBlur={save} disabled={!canWrite} placeholder="Điểm" aria-label="Điểm" />
      <input className={styles.input} style={{ width: 64 }} inputMode="decimal" value={f.max} onChange={set('max')} onBlur={save} disabled={!canWrite} aria-label="Thang điểm" title="Thang điểm" />
      {canWrite && (
        <button type="button" className={`${styles.textBtn} ${styles.danger}`} onClick={() => del.mutate(item.id)} aria-label={`Xoá ${item.name}`}>
          Xoá
        </button>
      )}
    </div>
  );
}

function GradeEditor({ courseId }: { courseId: string }) {
  const { space } = useScope();
  const toast = useToast();
  const { data: course, isLoading } = useCourse(courseId);
  const add = useAddGrade();
  const [name, setName] = useState('');
  const [weight, setWeight] = useState('');
  const canWrite = !space || space.role !== 'VIEWER';

  if (isLoading || !course) return <Skeleton height={200} />;
  const hint = neededText(course.needed, course.targetGrade);
  const totalWeight = course.grade.weightAll;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const w = num(weight);
    if (!name.trim() || w === null || Number.isNaN(w)) return toast.error('Nhập tên và trọng số (%)');
    add.mutate(
      { courseId, payload: { name: name.trim(), weight: w } },
      {
        onSuccess: () => {
          setName('');
          setWeight('');
        },
        onError: (er) => toast.error(er instanceof Error ? er.message : 'Không thêm được'),
      },
    );
  };

  return (
    <div>
      <PageHead title={`Điểm · ${course.name}`} sub={course.targetGrade !== null ? `Mục tiêu ${fmtGrade(course.targetGrade)}` : 'Chưa đặt điểm mục tiêu (sửa ở thông tin môn)'} />
      <section className={styles.card} aria-label="Thành phần điểm">
        <div className={styles.cardHead}>
          <h2>Thành phần điểm</h2>
          <span className={styles.muted}>Tên · trọng số % · điểm · thang</span>
        </div>
        {course.gradeItems.length === 0 && <p className={styles.muted}>Chưa có thành phần nào. Ví dụ: Chuyên cần 10%, Giữa kỳ 30%, Cuối kỳ 60%.</p>}
        {course.gradeItems.map((g) => (
          <GradeRow key={g.id} item={g} canWrite={canWrite} />
        ))}
        {canWrite && (
          <form className={styles.row} style={{ gap: 8 }} onSubmit={submit}>
            <input className={styles.input} style={{ flex: 2, minWidth: 0 }} value={name} onChange={(e) => setName(e.target.value)} placeholder="Tên thành phần mới" aria-label="Tên thành phần mới" />
            <input className={styles.input} style={{ width: 90 }} inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="% trọng số" aria-label="Trọng số mới" />
            <button type="submit" className={styles.primary} disabled={add.isPending}>
              ＋ Thêm
            </button>
          </form>
        )}
        {course.gradeItems.length > 0 && Math.abs(totalWeight - 100) > 0.001 && <p className={styles.hint}>Tổng trọng số hiện là {fmtGrade(totalWeight)}%, nên là 100%.</p>}
      </section>
      <section className={styles.card} aria-label="Kết quả">
        <h2>Kết quả</h2>
        <div className={styles.stat}>{fmtGrade(course.grade.value)}</div>
        <p className={styles.muted}>{course.grade.complete ? 'Đã đủ điểm' : course.grade.value === null ? 'Chưa có điểm nào' : `Tạm tính trên ${fmtGrade(course.grade.weightDone)}% trọng số đã có điểm`}</p>
        {hint && <div className={styles.callout}>{hint}</div>}
      </section>
    </div>
  );
}

export default function GradesPage() {
  const { spaceId, courseId, href } = useScope();
  const { data: courses = [], isLoading } = useCourses(spaceId);
  const { data: summary = [] } = useCourseSummary(spaceId);

  if (courseId) return <GradeEditor courseId={courseId} />;
  return (
    <div>
      <PageHead title="Điểm" sub="Điểm từng môn, so với mục tiêu. Chọn một môn để nhập thành phần điểm." />
      {summary.some((s) => s.average !== null) && (
        <div className={styles.toolbar}>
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
        <Skeleton height={160} />
      ) : courses.length === 0 ? (
        <div className={styles.empty}>
          <p>Chưa có môn học nào để nhập điểm.</p>
          <Link href={href('/courses')} className={styles.primary}>
            Đến Môn học
          </Link>
        </div>
      ) : (
        <section className={styles.card}>
          {courses.map((c) => (
            <Link key={c.id} href={href('/grades', { spaceId: c.spaceId, courseId: c.id })} className={styles.row}>
              <div className={styles.main}>
                <div className={styles.title}>{c.name}</div>
                <div className={styles.sub}>{neededText(c.needed, c.targetGrade) || (c.targetGrade !== null ? `Mục tiêu ${fmtGrade(c.targetGrade)}` : 'Chưa đặt điểm mục tiêu')}</div>
              </div>
              <span className={`${styles.chip} ${c.grade.value !== null ? styles.chipGreen : styles.chipGrey}`}>{fmtGrade(c.grade.value)}</span>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
