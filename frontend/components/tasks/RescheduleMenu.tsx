'use client';

import React from 'react';
import { CalendarClock } from 'lucide-react';
import PopMenu, { type PopMenuItem } from '@/components/ui/PopMenu';
import { useRescheduleWithUndo, useSkipWithUndo } from '@/hooks/useObjects';
import { beforeToday } from '@/lib/datetime';

/**
 * Nút dời của một việc quá hạn (24/11, plan/13 K22): «Sang hôm nay» (khi hạn là ngày trước hôm nay), «Sang mai».
 * Việc lặp thì «Bỏ qua lần này» thay cho dời, để lịch lặp không lệch (xong muộn cũng giữ lịch).
 */
export default function RescheduleMenu({
  task,
  className,
}: {
  task: { id: string; title: string; dueDate: string | null; recurring: boolean };
  className?: string;
}) {
  const reschedule = useRescheduleWithUndo();
  const skip = useSkipWithUndo();
  const items: PopMenuItem[] = task.recurring
    ? [{ label: 'Bỏ qua lần này', onSelect: () => void skip(task), hint: 'việc lặp' }]
    : [
        ...(beforeToday(task.dueDate) ? [{ label: 'Sang hôm nay', onSelect: () => void reschedule([task], 'today') }] : []),
        { label: 'Sang mai', onSelect: () => void reschedule([task], 'tomorrow') },
      ];
  return <PopMenu label={`Dời «${task.title}»`} items={items} icon={<CalendarClock size={15} />} className={className} width={200} />;
}
