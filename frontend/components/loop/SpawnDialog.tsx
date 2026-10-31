'use client';

import React, { useState } from 'react';
import { Button, Dialog, useToast } from '@/components/ui';
import { useSpawn } from '@/hooks/useLoop';
import { useSpaces } from '@/hooks/useSpaces';
import { localInputToIso } from '@/lib/datetime';
import { extractTaskTitle, normalizeExcerpt } from '@/lib/loop-text';
import type { Priority } from '@/lib/objects-api';
import type { ReflectPref } from '@/lib/loop-api';
import styles from './Loop.module.css';

interface Props {
  sourceId: string;
  sourceTitle: string;
  sourceType: 'NOTE' | 'REFERENCE';
  /** Không gian của nguồn: chọn sẵn cho việc mới. */
  defaultSpaceIds: string[];
  /** Đoạn đang chọn / dòng chứa con trỏ; rỗng nếu tạo từ nút chung. */
  excerpt: string;
  onClose: () => void;
  onCreated?: (id: string) => void;
}

const PRIORITY_LABEL: Record<Priority, string> = { LOW: 'Thấp', MEDIUM: 'Trung bình', HIGH: 'Cao', URGENT: 'Khẩn cấp' };

/** Hộp thoại "Tạo việc từ ghi chú": ghi chú vẫn giữ nguyên, việc mới nhớ nó sinh ra từ đâu (spec/05 §6.3). */
export default function SpawnDialog({ sourceId, sourceTitle, sourceType, defaultSpaceIds, excerpt, onClose, onCreated }: Props) {
  const toast = useToast();
  const spawn = useSpawn();
  const { data: spaces = [] } = useSpaces();
  const [kind, setKind] = useState<'TASK' | 'EVENT'>('TASK');
  const [title, setTitle] = useState(() => extractTaskTitle(excerpt));
  const [due, setDue] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [priority, setPriority] = useState<Priority>('MEDIUM');
  const [estimate, setEstimate] = useState('');
  const [spaceIds, setSpaceIds] = useState<string[]>(defaultSpaceIds);
  const [pref, setPref] = useState<ReflectPref>('AUTO');
  const [error, setError] = useState('');

  const quote = normalizeExcerpt(excerpt);
  const noun = sourceType === 'REFERENCE' ? 'tài liệu' : 'ghi chú';
  const canSave = title.trim().length > 0 && (kind === 'TASK' || Boolean(startAt)) && !spawn.isPending;

  const submit = async () => {
    if (!canSave) return;
    setError('');
    try {
      const created = await spawn.mutateAsync({
        sourceId,
        type: kind,
        title: title.trim(),
        excerpt: quote ?? undefined,
        priority,
        reflectPref: pref === 'AUTO' ? undefined : pref,
        spaceIds,
        ...(kind === 'TASK'
          ? {
              dueDate: localInputToIso(due) ?? undefined,
              estimatedMinutes: estimate ? Math.max(1, Math.round(Number(estimate))) : undefined,
            }
          : { startAt: localInputToIso(startAt) ?? undefined, endAt: localInputToIso(endAt) ?? undefined }),
      });
      toast.success(`Đã tạo ${kind === 'TASK' ? 'việc' : 'sự kiện'} «${created.title}» từ ${noun}`, {
        undoText: 'Mở',
        onUndo: () => onCreated?.(created.id),
      });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tạo được');
    }
  };

  const toggleSpace = (id: string) => setSpaceIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  return (
    <Dialog
      open
      zIndex={1300}
      onClose={onClose}
      title={`Tạo việc từ «${sourceTitle}»`}
      maxWidth={560}
      footer={
        <div className={styles.footerRow}>
          <span />
          <div className={styles.footerLeft}>
            <Button variant="ghost" onClick={onClose}>
              Huỷ
            </Button>
            <Button onClick={submit} disabled={!canSave} loading={spawn.isPending}>
              Tạo {kind === 'TASK' ? 'việc' : 'sự kiện'}
            </Button>
          </div>
        </div>
      }
    >
      <div className={styles.dialogBody} onKeyDown={(e) => (e.ctrlKey || e.metaKey) && e.key === 'Enter' && void submit()}>
        {quote && <p className={styles.quote}>Đoạn gốc: “{quote}”</p>}
        <div className={styles.formGrid}>
          <div className={`${styles.fieldLabel} ${styles.full}`}>
            Loại
            <div style={{ display: 'flex', gap: 16, fontWeight: 400 }}>
              <label>
                <input type="radio" checked={kind === 'TASK'} onChange={() => setKind('TASK')} /> Việc
              </label>
              <label>
                <input type="radio" checked={kind === 'EVENT'} onChange={() => setKind('EVENT')} /> Sự kiện
              </label>
            </div>
          </div>
          <label className={`${styles.fieldLabel} ${styles.full}`}>
            Tên
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={255} autoFocus aria-label="Tên việc" />
          </label>
          {kind === 'TASK' ? (
            <>
              <label className={styles.fieldLabel}>
                Hạn chót
                <input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />
              </label>
              <label className={styles.fieldLabel}>
                Ước lượng (phút)
                <input type="number" min={1} max={10080} value={estimate} onChange={(e) => setEstimate(e.target.value)} />
              </label>
            </>
          ) : (
            <>
              <label className={styles.fieldLabel}>
                Bắt đầu (bắt buộc)
                <input type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} />
              </label>
              <label className={styles.fieldLabel}>
                Kết thúc
                <input type="datetime-local" value={endAt} onChange={(e) => setEndAt(e.target.value)} />
              </label>
            </>
          )}
          <label className={styles.fieldLabel}>
            Ưu tiên
            <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              {(Object.keys(PRIORITY_LABEL) as Priority[]).map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABEL[p]}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.fieldLabel}>
            Nhắc đúc kết khi xong
            <select value={pref} onChange={(e) => setPref(e.target.value as ReflectPref)}>
              <option value="AUTO">Tự động</option>
              <option value="ALWAYS">Luôn hỏi</option>
              <option value="NEVER">Không hỏi</option>
            </select>
          </label>
          <div className={`${styles.fieldLabel} ${styles.full}`}>
            Không gian
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, fontWeight: 400 }}>
              {spaces.length === 0 && <span className={styles.muted}>Chưa có Không gian — việc sẽ vào Hộp nhận</span>}
              {spaces.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleSpace(s.id)}
                  aria-pressed={spaceIds.includes(s.id)}
                  className={`${styles.chip} ${spaceIds.includes(s.id) ? styles.chipApplied : styles.chipSkipped}`}
                  style={{ border: 'none', cursor: 'pointer', padding: '4px 10px' }}
                >
                  {s.icon} {s.name}
                </button>
              ))}
            </div>
          </div>
        </div>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </div>
    </Dialog>
  );
}
