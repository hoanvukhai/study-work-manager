'use client';

import React, { useEffect, useState } from 'react';
import { useUpdateWithUndo } from '@/hooks/useObjects';
import StepsCard from '@/components/objects/StepsCard';
import type { AppObject } from '@/lib/objects-api';
import type { StepItem } from '@/lib/steps';
import styles from './Tasks.module.css';

/**
 * Các bước của một việc mở ngay dưới dòng ở Danh sách: cùng khối với khung chi tiết (tick mặc định, ✎ để sửa cả khối).
 * Lưu ngay mỗi lần đổi, có Hoàn tác (↶). Hiện đổi ngay, không chờ máy chủ trả lời.
 */
export default function TaskRowSteps({ task }: { task: AppObject }) {
  const update = useUpdateWithUndo();
  const [steps, setSteps] = useState<StepItem[]>(task.steps ?? []);
  const sig = JSON.stringify(task.steps ?? []);
  useEffect(() => {
    setSteps(task.steps ?? []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);

  const change = async (next: StepItem[]) => {
    const prev = steps;
    setSteps(next);
    const ok = await update(task, { steps: next });
    if (!ok) setSteps(prev);
  };

  return (
    <div className={styles.rowSteps}>
      <StepsCard
        steps={steps}
        onChange={(n) => void change(n)}
        readOnly={task.status === 'CANCELLED'}
        header={<span className={styles.rowStepsTitle}>Các bước</span>}
      />
    </div>
  );
}
