'use client';

import React, { useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { AppObject } from '@/lib/objects-api';
import { createRelation, deleteRelation } from '@/lib/relations-api';
import { useObjectRelations } from '@/hooks/useRelations';
import { useObjects } from '@/hooks/useObjects';
import { useToast } from '@/components/ui/Toast';
import styles from '@/components/ui/Page.module.css';
import { NEW_MILESTONE, useNewMilestone } from '@/components/capture/useNewMilestone';

const KIND_LABEL: Record<string, string> = { LEARNING: 'Cần học (cũ)', MILESTONE: 'Mốc' };

/**
 * Phân loại và «Thuộc mốc» trong khung chỉnh sửa của Việc. Chỉ hiện khi có nghĩa với mục đang mở.
 * Bật Mốc là có ô «Thuộc mốc», kể cả khi chưa có mốc nào: «＋ Thêm mốc…» thêm rồi gắn luôn (QD-82).
 */
export default function MilestoneField({ object, readOnly, onSelectObject }: { object: AppObject; readOnly: boolean; onSelectObject?: (id: string) => void }) {
  const toast = useToast();
  const qc = useQueryClient();
  const spaceIds = useMemo(() => (object.spaceObjects ?? []).map((s) => s.spaceId), [object.spaceObjects]);
  const isTask = object.type === 'TASK';
  const isMilestone = object.kind === 'MILESTONE';
  const { data: milestones = [] } = useObjects({ type: 'TASK', kind: 'MILESTONE', spaceId: spaceIds[0] }, { refetchInterval: false });
  const { data: rels } = useObjectRelations(isTask && !isMilestone ? object.id : '');
  const parentRel = (rels?.incoming ?? []).find((r) => r.relationType === 'PARENT_OF' && milestones.some((m) => m.id === r.fromObjectId));
  const newMilestone = useNewMilestone(readOnly ? null : spaceIds[0]);

  if (!object.kind && !(isTask && !isMilestone)) return null;

  const setMilestone = async (milestoneId: string) => {
    try {
      if (parentRel) await deleteRelation(parentRel.id);
      if (milestoneId) await createRelation({ fromObjectId: milestoneId, toObjectId: object.id, relationType: 'PARENT_OF' });
      qc.invalidateQueries({ queryKey: ['relations'] });
      // Danh sách việc ghi tên mốc, tab Mốc tính tiến độ từ đó
      qc.invalidateQueries({ queryKey: ['objects'] });
      toast.success(milestoneId ? 'Đã gắn vào mốc' : 'Đã gỡ khỏi mốc');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không gắn được vào mốc');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, margin: '4px 0 12px' }} aria-label="Phân loại">
      {object.kind && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <span className={`${styles.chip} ${object.kind === 'MILESTONE' ? styles.chipWarn : ''}`}>{KIND_LABEL[object.kind]}</span>
        </div>
      )}

      {isTask && !isMilestone && (
        <label className={styles.field}>
          Thuộc mốc
          <select
            className={styles.select}
            value={parentRel?.fromObjectId ?? ''}
            disabled={readOnly}
            onChange={(e) => {
              if (e.target.value === NEW_MILESTONE) newMilestone?.((m) => void setMilestone(m.id));
              else void setMilestone(e.target.value);
            }}
            aria-label="Mốc của việc này"
          >
            <option value="">Không thuộc mốc nào</option>
            {milestones.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
            {newMilestone && <option value={NEW_MILESTONE}>＋ Thêm mốc…</option>}
          </select>
        </label>
      )}
    </div>
  );
}
