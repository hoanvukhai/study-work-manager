'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useUpdateWithUndo } from '@/hooks/useObjects';
import StepsCard from '@/components/objects/StepsCard';
import type { AppObject } from '@/lib/objects-api';
import type { StepItem } from '@/lib/steps';
import styles from './Tasks.module.css';

/**
 * Các bước thả xuống ngay dưới dòng việc ở Danh sách (QD-81): rộng bằng cả dòng, đẩy các dòng dưới xuống.
 * Đúng khối «Các bước» của khung chỉnh sửa: mặc định tick (bấm đâu trên dòng bước cũng tick), ☑ | ✎ để sửa cả khối.
 * Mỗi lần đổi lưu ngay theo thứ tự bấm, hiện ngay không chờ máy chủ, có Hoàn tác (↶, Ctrl+Z).
 */
export default function TaskRowSteps({ task, onFinish }: { task: AppObject; onFinish?: () => void }) {
  const update = useUpdateWithUndo();
  const [steps, setSteps] = useState<StepItem[]>(task.steps ?? []);
  // Còn lần lưu chưa xong thì không lấy bản của máy chủ (tránh nháy về bản cũ)
  const pending = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const serverSig = JSON.stringify(task.steps ?? []);
  useEffect(() => {
    if (pending.current === 0) setSteps(task.steps ?? []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverSig]);

  const change = (next: StepItem[]) => {
    const prev = steps;
    setSteps(next);
    pending.current += 1;
    // Hoàn tác trả đúng về bản ngay trước lần đổi này
    queue.current = queue.current.then(async () => {
      const ok = await update({ ...task, steps: prev }, { steps: next }).catch(() => false);
      pending.current -= 1;
      if (!ok) setSteps(prev);
    });
  };

  const done = steps.filter((s) => s.done).length;
  return (
    <div className={styles.rowSteps} role="group" aria-label={`Các bước của «${task.title}»`}>
      <StepsCard
        steps={steps}
        onChange={change}
        onFinish={onFinish}
        header={
          <>
            <span className={styles.rowStepsTitle}>Các bước</span>
            {steps.length > 0 && (
              <span className={`${styles.rowStepsCount} ${done === steps.length ? styles.rowStepsCountDone : ''}`}>
                {done}/{steps.length}
              </span>
            )}
          </>
        }
      />
    </div>
  );
}
