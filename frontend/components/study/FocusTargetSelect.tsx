'use client';

import React, { useMemo } from 'react';
import { useObject, useObjects } from '@/hooks/useObjects';
import { featureOn } from '@/lib/features';
import { useScope } from '@/lib/scope-context';

interface Props {
  value: string;
  onChange: (id: string) => void;
  className?: string;
  ariaLabel?: string;
}

/**
 * Ô «Đang học / làm gì?» dùng chung ở tab Tập trung và bảng đồng hồ trên thanh trên (TG-3):
 * gom nhóm Việc (chưa xong, bỏ Mốc, ưu tiên hạn gần trước), Ghi chú (tối đa 30 mới sửa), Bộ thẻ (khi bật Học tập),
 * và giữ mục đang chọn kể cả khi vừa đánh dấu xong trong lúc phiên còn chạy.
 */
export default function FocusTargetSelect({ value, onChange, className, ariaLabel }: Props) {
  const { space, spaceId } = useScope();
  const reviewOn = featureOn(space?.settings, 'enableReview');

  const { data: taskList = [] } = useObjects({ type: 'TASK', plain: true, lifecycle: 'ACTIVE', spaceId });
  const { data: noteList = [] } = useObjects({ type: 'NOTE', lifecycle: 'ACTIVE', spaceId });
  const { data: deckList = [] } = useObjects({ type: 'DECK', lifecycle: 'ACTIVE', spaceId }, { enabled: reviewOn });

  const tasks = useMemo(
    () =>
      taskList
        .filter((o) => o.status !== 'DONE' && o.status !== 'CANCELLED' && o.kind !== 'MILESTONE')
        .sort((a, b) => {
          if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
          if (a.dueDate) return -1;
          if (b.dueDate) return 1;
          return b.updatedAt.localeCompare(a.updatedAt);
        }),
    [taskList],
  );

  const notes = useMemo(
    () => [...noteList].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 30),
    [noteList],
  );

  const decks = useMemo(
    () => (reviewOn ? [...deckList].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) : []),
    [reviewOn, deckList],
  );

  const inLists =
    !value ||
    tasks.some((o) => o.id === value) ||
    notes.some((o) => o.id === value) ||
    decks.some((o) => o.id === value);

  const { data: selectedObj } = useObject(value && !inLists ? value : '');

  return (
    <select className={className} value={value} onChange={(e) => onChange(e.target.value)} aria-label={ariaLabel}>
      <option value="">— Không chọn —</option>
      {value && !inLists && <option value={value}>{selectedObj?.title ?? 'Mục đang chọn'}</option>}
      {tasks.length > 0 && (
        <optgroup label="Việc">
          {tasks.map((o) => (
            <option key={o.id} value={o.id}>
              {o.title}
            </option>
          ))}
        </optgroup>
      )}
      {notes.length > 0 && (
        <optgroup label="Ghi chú">
          {notes.map((o) => (
            <option key={o.id} value={o.id}>
              {o.title}
            </option>
          ))}
        </optgroup>
      )}
      {reviewOn && decks.length > 0 && (
        <optgroup label="Bộ thẻ">
          {decks.map((o) => (
            <option key={o.id} value={o.id}>
              {o.title}
            </option>
          ))}
        </optgroup>
      )}
    </select>
  );
}
