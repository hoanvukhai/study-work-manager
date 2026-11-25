'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CalendarClock } from 'lucide-react';
import { useSetStatusWithUndo, useUpdateObject } from '@/hooks/useObjects';
import { useScope } from '@/lib/scope-context';
import { useCalendar } from '@/hooks/useViews';
import { updateObject, type AppObject, type TaskStatus } from '@/lib/objects-api';
import TimeCalendar, { type TimePatch } from '@/components/calendar/TimeCalendar';
import ScheduleSuggestions from '@/components/planning/ScheduleSuggestions';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { useCapture } from '@/components/capture/CaptureProvider';
import { shortTitle, useUndo } from '@/components/undo/UndoProvider';
import { Dialog, useToast } from '@/components/ui';
import styles from './CalendarPage.module.css';

/**
 * Tab «Lịch» của khu Thời gian (trong) và trang Lịch mọi Không gian (ngoài). Lịch là nơi quản lý sự kiện (QD-63), hiện cả
 * việc có hạn (một mục, hiện ở cả Công việc). Thiết kế lại theo Google Lịch (QD-64): Ngày · Tuần · Tháng · Lịch biểu.
 * Bấm hoặc kéo chọn ô trống mở hộp «Thêm vào lịch» điền sẵn ngày giờ; ở ngoài không thêm được (plan/12 7.3).
 * Kéo dời, đổi thời lượng có Hoàn tác. «Gợi ý xếp lịch» chỉ có bên trong, là một nút trên thanh.
 */
export default function CalendarScreen() {
  const { spaceId: selectedSpaceId, space } = useScope();
  const capture = useCapture();
  const canAdd = !!selectedSpaceId && !!space;
  const [openId, setOpenId] = useState<string | null>(null);
  const [suggest, setSuggest] = useState(false);
  const update = useUpdateObject();
  const setStatus = useSetStatusWithUndo();
  const history = useUndo();
  const toast = useToast();
  const qc = useQueryClient();

  // Tải đúng khoảng ngày lịch đang xem kèm các lần dự kiến của sự kiện lặp (TG-1, QD-85)
  const [range, setRange] = useState<{ from: string; to: string } | null>(null);
  const handleRangeChange = React.useCallback((next: { from: string; to: string }) => {
    setRange((cur) => (cur?.from === next.from && cur?.to === next.to ? cur : next));
  }, []);
  const { data: objects = [] } = useCalendar(
    { ...(range ?? {}), spaceId: selectedSpaceId, expand: true },
    { enabled: !!range },
  );

  const toggleTask = (t: AppObject) => {
    const next: TaskStatus = t.status === 'DONE' ? 'TODO' : 'DONE';
    void setStatus({ id: t.id, title: t.title, status: t.status as TaskStatus | null, columnId: t.columnId ?? null }, next);
  };

  /** Kéo dời, đổi thời lượng: lưu, ghi vào chồng hoàn tác (↶, Ctrl+Z, nút «Hoàn tác» trên thông báo). */
  const move = async (obj: AppObject, patch: TimePatch, what: 'move' | 'resize') => {
    const before: TimePatch = obj.type === 'TASK' ? { dueDate: obj.dueDate } : { startAt: obj.startAt, endAt: obj.endAt };
    try {
      await update.mutateAsync({ id: obj.id, payload: patch });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không đổi được giờ');
      return false;
    }
    const name = shortTitle(obj.title);
    const entryId = history?.push({
      label: `${what === 'resize' ? 'Đổi giờ' : 'Dời'} «${name}»`,
      undo: () => updateObject(obj.id, before),
      redo: () => updateObject(obj.id, patch),
    });
    toast.success(`${what === 'resize' ? 'Đã đổi giờ' : 'Đã dời'} «${name}»`, {
      undoText: 'Hoàn tác',
      onUndo: () =>
        void (history && entryId !== undefined
          ? history.undoEntry(entryId)
          : updateObject(obj.id, before).then(() => qc.invalidateQueries({ queryKey: ['calendar'] }))),
      duration: 6000,
    });
    return true;
  };

  return (
    <div className={styles.container}>
      <TimeCalendar
        items={objects}
        showSpace={!selectedSpaceId}
        onAdd={canAdd ? (at) => capture.open({ type: 'EVENT', spaceId: selectedSpaceId, fromCalendar: true, ...at }) : undefined}
        onOpen={setOpenId}
        onToggleTask={toggleTask}
        onMove={move}
        onRangeChange={handleRangeChange}
        tools={
          canAdd ? (
            <button type="button" className={styles.suggestBtn} onClick={() => setSuggest(true)}>
              <CalendarClock size={14} aria-hidden="true" />
              Gợi ý xếp lịch
            </button>
          ) : null
        }
      />

      {suggest && (
        <Dialog open onClose={() => setSuggest(false)} title="Gợi ý xếp lịch" maxWidth={640}>
          <ScheduleSuggestions spaceId={selectedSpaceId} inDialog onDone={() => setSuggest(false)} />
        </Dialog>
      )}

      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={(id) => setOpenId(id)} />}
    </div>
  );
}
