'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CalendarClock, Plus } from 'lucide-react';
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
 * Khu Thời gian (trong Không gian) và trang Lịch mọi Không gian (ngoài).
 * Đồng bộ thanh đầu trang 2 tầng gọn gàng và mặt bàn xám đá dịu với Công việc & Ghi chú.
 */
export default function CalendarScreen({
  title = 'Thời gian',
  sub = 'Một lịch cho cả việc và sự kiện.',
}: {
  title?: string;
  sub?: string;
}) {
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

  const headerTop = (
    <div className={styles.topRow}>
      <div className={styles.titleGroup}>
        <h1 className={styles.pageTitle}>{title}</h1>
        {sub && <p className={styles.pageSub}>{sub}</p>}
      </div>
      {canAdd && (
        <div className={styles.actionsCluster}>
          <button type="button" className={styles.toolBtn} onClick={() => setSuggest(true)}>
            <CalendarClock size={14} aria-hidden="true" />
            <span>Gợi ý xếp lịch</span>
          </button>
          <button
            type="button"
            className={styles.primaryBtn}
            aria-label="＋ Sự kiện"
            onClick={() => capture.open({ type: 'EVENT', spaceId: selectedSpaceId, fromCalendar: true })}
          >
            <Plus size={15} aria-hidden="true" />
            <span>Sự kiện</span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className={styles.stageRoot}>
      <TimeCalendar
        headerTop={headerTop}
        items={objects}
        showSpace={!selectedSpaceId}
        onAdd={canAdd ? (at) => capture.open({ type: 'EVENT', spaceId: selectedSpaceId, fromCalendar: true, ...at }) : undefined}
        onOpen={setOpenId}
        onToggleTask={toggleTask}
        onMove={move}
        onRangeChange={handleRangeChange}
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
