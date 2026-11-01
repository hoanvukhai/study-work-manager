'use client';

import React, { useState } from 'react';
import { Button, Dialog, useToast } from '@/components/ui';
import { useSpawnBatch } from '@/hooks/useLoop';
import { localInputToIso } from '@/lib/datetime';
import { extractTaskTitle, type ChecklistLine } from '@/lib/loop-text';
import styles from './Loop.module.css';
import DateTimeInput from '@/components/ui/DateTimeInput';

interface Props {
  sourceId: string;
  sourceTitle: string;
  /** Các dòng `- [ ]` chưa tick và chưa có việc khớp. */
  lines: ChecklistLine[];
  defaultSpaceIds: string[];
  onClose: () => void;
}

/** A1: biến cả danh sách `- [ ]` của ghi chú thành việc trong một lần (có thể nối tiếp: bước sau chờ bước trước). */
export default function BatchSpawnDialog({ sourceId, sourceTitle, lines, defaultSpaceIds, onClose }: Props) {
  const toast = useToast();
  const batch = useSpawnBatch();
  const [picked, setPicked] = useState<Set<number>>(() => new Set(lines.slice(0, 20).map((l) => l.lineIndex)));
  const [chain, setChain] = useState(false);
  const [due, setDue] = useState('');
  const [error, setError] = useState('');

  const chosen = lines.filter((l) => picked.has(l.lineIndex));
  const toggle = (i: number) =>
    setPicked((cur) => {
      const next = new Set(cur);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  const submit = async () => {
    if (chosen.length === 0 || batch.isPending) return;
    setError('');
    try {
      const res = await batch.mutateAsync({
        sourceId,
        items: chosen.map((l) => ({ excerpt: `- [ ] ${l.text}` })),
        chain,
        dueDate: localInputToIso(due) ?? undefined,
        spaceIds: defaultSpaceIds,
      });
      toast.success(`Đã tạo ${res.created.length} việc từ «${sourceTitle}»${chain ? ' (nối tiếp nhau)' : ''}`);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tạo được');
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      zIndex={1300}
      title={`Tạo việc từ các dòng - [ ] của «${sourceTitle}»`}
      maxWidth={560}
      footer={
        <div className={styles.footerRow}>
          <span className={styles.muted}>{chosen.length}/{lines.length} dòng được chọn</span>
          <div className={styles.footerLeft}>
            <Button variant="ghost" onClick={onClose}>
              Huỷ
            </Button>
            <Button onClick={submit} disabled={chosen.length === 0} loading={batch.isPending}>
              Tạo {chosen.length} việc
            </Button>
          </div>
        </div>
      }
    >
      <div className={styles.dialogBody}>
        <ul className={styles.spawnList} style={{ maxHeight: 260, overflowY: 'auto' }}>
          {lines.map((l) => (
            <li key={l.lineIndex}>
              <label className={styles.check}>
                <input type="checkbox" checked={picked.has(l.lineIndex)} onChange={() => toggle(l.lineIndex)} />
                {extractTaskTitle(l.text)}
              </label>
            </li>
          ))}
        </ul>
        <label className={styles.check}>
          <input type="checkbox" checked={chain} onChange={(e) => setChain(e.target.checked)} />
          Nối tiếp theo thứ tự (bước sau chờ bước trước xong)
        </label>
        <label className={styles.fieldLabel}>
          Hạn chót chung (tuỳ chọn)
          <DateTimeInput value={due} onChange={setDue} />
        </label>
        {lines.length > 20 && <p className={styles.muted}>Mỗi lần tối đa 20 dòng; các dòng còn lại làm ở lần sau.</p>}
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </div>
    </Dialog>
  );
}
