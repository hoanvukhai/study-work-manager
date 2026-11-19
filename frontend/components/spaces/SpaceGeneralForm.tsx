'use client';

import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { useUpdateSpace } from '@/hooks/useSpaces';
import { isoToLocalInput, localInputToIso } from '@/lib/datetime';
import { featureOn } from '@/lib/features';
import type { Space } from '@/lib/spaces-api';
import styles from './SpaceGeneralForm.module.css';

/** Tab «Chung»: tên, biểu tượng, màu, mô tả, mục tiêu, hạn chót, thanh tiến độ. */
export default function SpaceGeneralForm({ space, readOnly }: { space: Space; readOnly?: boolean }) {
  const update = useUpdateSpace();
  const toast = useToast();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('');
  const [color, setColor] = useState('#6366f1');
  const [desc, setDesc] = useState('');
  const [goal, setGoal] = useState('');
  const [due, setDue] = useState('');
  const [progress, setProgress] = useState(true);

  useEffect(() => {
    setName(space.name);
    setIcon(space.icon || '📁');
    setColor(space.color || '#6366f1');
    setDesc(space.description ?? '');
    setGoal(space.goal ?? '');
    setDue(isoToLocalInput(space.dueDate).slice(0, 10));
    setProgress(featureOn(space.settings, 'enableProgress'));
  }, [space]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    update.mutate(
      {
        id: space.id,
        payload: {
          name: name.trim(),
          icon: icon.trim() || '📁',
          color,
          description: desc.trim(),
          goal: goal.trim() || null,
          dueDate: due ? localInputToIso(`${due}T23:59`) : null,
          settings: { enableProgress: progress },
        },
      },
      { onSuccess: () => toast.success('Đã lưu'), onError: () => toast.error('Không lưu được') },
    );
  };

  return (
    <form onSubmit={submit} className={styles.form} style={{ maxWidth: 560 }}>
      <div style={{ display: 'flex', gap: 12 }}>
        <label className={styles.field} style={{ width: 80 }}>
          Biểu tượng
          <input className={styles.input} value={icon} maxLength={4} onChange={(e) => setIcon(e.target.value)} disabled={readOnly} aria-label="Biểu tượng" />
        </label>
        <label className={styles.field} style={{ flex: 1 }}>
          Tên
          <input className={styles.input} value={name} maxLength={80} required onChange={(e) => setName(e.target.value)} disabled={readOnly} aria-label="Tên Không gian" />
        </label>
        <label className={styles.field} style={{ width: 70 }}>
          Màu
          <input className={styles.input} type="color" value={color} onChange={(e) => setColor(e.target.value)} disabled={readOnly} aria-label="Màu" style={{ padding: 2, height: 38 }} />
        </label>
      </div>
      <label className={styles.field}>
        Mô tả
        <textarea className={styles.textarea} maxLength={500} value={desc} onChange={(e) => setDesc(e.target.value)} disabled={readOnly} placeholder="Không gian này dùng để làm gì?" />
      </label>
      <label className={styles.field}>
        Mục tiêu
        <textarea className={styles.textarea} maxLength={300} value={goal} onChange={(e) => setGoal(e.target.value)} disabled={readOnly} placeholder="VD: Bảo vệ thành công đồ án tốt nghiệp" />
      </label>
      <label className={styles.field}>
        Hạn chót của Không gian
        <input className={styles.input} type="date" value={due} onChange={(e) => setDue(e.target.value)} disabled={readOnly} />
      </label>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
        <input type="checkbox" checked={progress} onChange={(e) => setProgress(e.target.checked)} disabled={readOnly} />
        Hiện thanh tiến độ ở Tổng quan
      </label>
      {!readOnly && (
        <div className={styles.actions}>
          <Button type="submit" variant="primary" disabled={update.isPending || !name.trim()}>
            Lưu
          </Button>
        </div>
      )}
    </form>
  );
}
