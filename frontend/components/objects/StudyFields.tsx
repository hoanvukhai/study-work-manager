'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import type { AppObject } from '@/lib/objects-api';
import { createRelation, deleteRelation } from '@/lib/relations-api';
import { createSessionNote } from '@/lib/session-note';
import { useCourses, useNeedLearning } from '@/hooks/useCourses';
import { useLoopInfo } from '@/hooks/useLoop';
import { useObjectRelations } from '@/hooks/useRelations';
import { useObjects, useUpdateObject } from '@/hooks/useObjects';
import { useToast } from '@/components/ui/Toast';
import styles from '@/components/courses/Courses.module.css';

const KIND_LABEL: Record<string, string> = { LEARNING: 'Cần học', MILESTONE: 'Mốc', CLASS: 'Buổi học', EXAM: 'Thi' };

/**
 * Phần học tập trong khung chi tiết (spec/10 §7.8): phân loại, môn học, Cần học thêm, Thuộc mốc, Ghi chú buổi này.
 * Chỉ hiện những ô có nghĩa với mục đang mở.
 */
export default function StudyFields({ object, readOnly, onSelectObject }: { object: AppObject; readOnly: boolean; onSelectObject?: (id: string) => void }) {
  const router = useRouter();
  const toast = useToast();
  const qc = useQueryClient();
  const update = useUpdateObject({ reflectionMode: 'none' });
  const needLearning = useNeedLearning();
  const spaceIds = useMemo(() => (object.spaceObjects ?? []).map((s) => s.spaceId), [object.spaceObjects]);
  const { data: allCourses = [] } = useCourses(undefined);
  const courses = allCourses.filter((c) => spaceIds.includes(c.spaceId));
  const { data: loop } = useLoopInfo(object.id, object.type === 'TASK');
  const isTask = object.type === 'TASK';
  const isMilestone = object.kind === 'MILESTONE';
  const { data: milestones = [] } = useObjects({ type: 'TASK', kind: 'MILESTONE', spaceId: spaceIds[0] }, { refetchInterval: false });
  const { data: rels } = useObjectRelations(isTask && !isMilestone ? object.id : '');
  const parentRel = (rels?.incoming ?? []).find((r) => r.relationType === 'PARENT_OF' && milestones.some((m) => m.id === r.fromObjectId));

  const [learning, setLearning] = useState(false);
  const [lTitle, setLTitle] = useState('');
  const [wait, setWait] = useState(false);

  const showCourse = courses.length > 0 || !!object.courseId;
  const canNeed = isTask && !isMilestone && object.kind !== 'LEARNING' && object.status !== 'DONE' && object.status !== 'CANCELLED' && object.lifecycle === 'ACTIVE' && object.canEdit !== false;
  const learnFor = loop?.experience?.learnFor ?? [];
  const learners = loop?.experience?.learners ?? [];

  if (!object.kind && !showCourse && !canNeed && !(isTask && !isMilestone && milestones.length > 0) && learners.length === 0) return null;

  const setCourse = (courseId: string) =>
    update.mutate({ id: object.id, payload: { courseId: courseId || null } }, { onError: (e) => toast.error(e instanceof Error ? e.message : 'Không đổi được môn học') });

  const setMilestone = async (milestoneId: string) => {
    try {
      if (parentRel) await deleteRelation(parentRel.id);
      if (milestoneId) await createRelation({ fromObjectId: milestoneId, toObjectId: object.id, relationType: 'PARENT_OF' });
      qc.invalidateQueries({ queryKey: ['relations'] });
      toast.success(milestoneId ? 'Đã gắn vào mốc' : 'Đã gỡ khỏi mốc');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không gắn được vào mốc');
    }
  };

  const submitLearning = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lTitle.trim()) return;
    needLearning.mutate(
      { sourceId: object.id, title: lTitle.trim(), wait },
      {
        onSuccess: (created) => {
          setLearning(false);
          setLTitle('');
          setWait(false);
          toast.success(`Đã thêm mục cần học «${created.title}»${wait ? '. Việc này sẽ chờ học xong.' : ''}`, {
            secondary: { label: 'Mở', onClick: () => onSelectObject?.(created.id) },
          });
        },
        onError: (er) => toast.error(er instanceof Error ? er.message : 'Không thêm được'),
      },
    );
  };

  const sessionNote = async () => {
    try {
      const n = await createSessionNote(object);
      router.push(`/notes/${n.id}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không tạo được ghi chú');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, margin: '4px 0 12px' }} aria-label="Học tập">
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        {object.kind && <span className={`${styles.chip} ${object.kind === 'MILESTONE' ? styles.chipWarn : object.kind === 'LEARNING' ? '' : styles.chipGreen}`}>{KIND_LABEL[object.kind]}</span>}
        {object.kind === 'CLASS' && (object.metadata as { sessionNo?: number } | null)?.sessionNo ? <span className={styles.muted}>Buổi {(object.metadata as { sessionNo: number }).sessionNo}</span> : null}
        {object.kind === 'CLASS' && (object.metadata as { location?: string } | null)?.location ? <span className={styles.muted}>{(object.metadata as { location: string }).location}</span> : null}
        {learnFor.map((x) => (
          <button key={x.id} type="button" className={styles.chip} style={{ border: 0, cursor: 'pointer' }} onClick={() => onSelectObject?.(x.id)}>
            Để làm: {x.title}
          </button>
        ))}
        {learners.map((x) => (
          <button key={x.id} type="button" className={`${styles.chip} ${x.status === 'DONE' ? styles.chipGreen : styles.chipWarn}`} style={{ border: 0, cursor: 'pointer' }} onClick={() => onSelectObject?.(x.id)}>
            {x.status === 'DONE' ? 'Đã học' : 'Đang chờ học'}: {x.title}
          </button>
        ))}
        {object.kind === 'CLASS' && object.canEdit !== false && (
          <button type="button" className={styles.textBtn} onClick={sessionNote}>
            Ghi chú buổi này
          </button>
        )}
        {canNeed && !learning && (
          <button type="button" className={styles.textBtn} onClick={() => setLearning(true)}>
            Cần học thêm
          </button>
        )}
      </div>

      {learning && (
        <form className={styles.form} onSubmit={submitLearning} style={{ border: '1px solid var(--border-subtle)', borderRadius: 8, padding: 12 }}>
          <label className={styles.field}>
            Cần học gì để làm việc này?
            <input className={styles.input} value={lTitle} onChange={(e) => setLTitle(e.target.value)} autoFocus maxLength={255} placeholder="VD: Quan hệ trong Prisma" aria-label="Tên mục cần học" />
          </label>
          <label className={styles.hint} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="checkbox" checked={wait} disabled={!object.isOwner && object.isOwner !== undefined} onChange={(e) => setWait(e.target.checked)} /> Việc này chờ học xong mới làm
            {object.isOwner === false && <span> (chỉ chủ của việc đặt được)</span>}
          </label>
          <div className={styles.actions}>
            <button type="button" className={styles.textBtn} onClick={() => setLearning(false)}>
              Huỷ
            </button>
            <button type="submit" className={styles.primary} disabled={needLearning.isPending || !lTitle.trim()}>
              Thêm vào Cần học
            </button>
          </div>
        </form>
      )}

      {showCourse && (
        <label className={styles.field}>
          Môn học
          <select className={styles.select} value={object.courseId ?? ''} disabled={readOnly || update.isPending} onChange={(e) => setCourse(e.target.value)} aria-label="Môn học của mục này">
            <option value="">Không thuộc môn nào</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            {object.courseId && !courses.some((c) => c.id === object.courseId) && <option value={object.courseId}>{object.course?.name ?? 'Môn khác'}</option>}
          </select>
        </label>
      )}

      {isTask && !isMilestone && milestones.length > 0 && (
        <label className={styles.field}>
          Thuộc mốc
          <select className={styles.select} value={parentRel?.fromObjectId ?? ''} disabled={readOnly} onChange={(e) => void setMilestone(e.target.value)} aria-label="Mốc của việc này">
            <option value="">Không thuộc mốc nào</option>
            {milestones.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
