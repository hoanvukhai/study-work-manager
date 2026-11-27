'use client';

import { useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/Toast';
import { shortTitle, useUndo } from '@/components/undo/UndoProvider';
import { attachObjectToSpace, updateObject, updateObjectLifecycle, type AppObject, type Priority, type TaskStatus } from '@/lib/objects-api';
import { invalidateTaskViews, useRescheduleWithUndo } from './useObjects';

const PRIO_LABEL: Record<Priority, string> = { URGENT: 'Khẩn cấp', HIGH: 'Cao', MEDIUM: 'Trung bình', LOW: 'Thấp' };
const what = (tasks: { title: string }[]) => (tasks.length === 1 ? `«${shortTitle(tasks[0].title)}»` : `${tasks.length} việc`);

/**
 * Thao tác cho nhiều việc một lúc (thanh chọn nhiều ở Danh sách và Bảng tính; 24/11). Dù chọn bao nhiêu việc, mỗi thao
 * tác là một lần ↶ và một thông báo kèm Hoàn tác. Việc nào máy chủ không nhận thì báo một dòng, các việc khác vẫn làm.
 */
export function useBulkTasks() {
  const qc = useQueryClient();
  const toast = useToast();
  const history = useUndo();
  const rescheduleOne = useRescheduleWithUndo();

  /** Ghi ↶ và báo «… · Hoàn tác». */
  const record = useCallback(
    (label: string, message: string, undo: () => Promise<unknown>, redo: () => Promise<unknown>) => {
      invalidateTaskViews(qc);
      const entryId = history?.push({ label, undo, redo });
      toast.success(message, {
        undoText: 'Hoàn tác',
        onUndo: () => void (history && entryId !== undefined ? history.undoEntry(entryId) : undo().then(() => invalidateTaskViews(qc))),
        duration: 8000,
      });
    },
    [qc, toast, history],
  );

  /** Làm cho từng việc (song song); trả về những việc làm được kèm kết quả. */
  const each = useCallback(
    async <T,>(tasks: AppObject[], fn: (t: AppObject) => Promise<T>): Promise<{ t: AppObject; r: T }[]> => {
      const res = await Promise.allSettled(tasks.map((t) => fn(t)));
      const ok: { t: AppObject; r: T }[] = [];
      res.forEach((r, i) => {
        if (r.status === 'fulfilled') ok.push({ t: tasks[i], r: r.value });
      });
      if (ok.length < tasks.length) toast.error(`${tasks.length - ok.length} việc chưa làm được, hãy thử lại`);
      if (ok.length === 0) invalidateTaskViews(qc);
      return ok;
    },
    [toast, qc],
  );

  const done = useCallback(
    async (tasks: AppObject[]) => {
      const ok = await each(tasks, (t) => updateObject(t.id, { status: 'DONE' }));
      if (ok.length === 0) return;
      const w = what(ok.map((x) => x.t));
      // Hoàn tác: về trạng thái, cột cũ; việc lặp vừa sinh lần sau thì đưa lần đó vào Thùng rác (như tick xong)
      const undo = () =>
        Promise.all(
          ok.map(async ({ t, r }) => {
            await updateObject(t.id, { status: (t.status ?? 'TODO') as TaskStatus, ...(t.columnId ? { columnId: t.columnId } : {}) });
            if (r.nextOccurrenceId) await updateObjectLifecycle(r.nextOccurrenceId, 'TRASH').catch(() => undefined);
          }),
        );
      const redo = () => Promise.all(ok.map(({ t }) => updateObject(t.id, { status: 'DONE' })));
      record(`Xong ${w}`, `Đã xong ${w}`, undo, redo);
    },
    [each, record],
  );

  const reopen = useCallback(
    async (tasks: AppObject[]) => {
      const ok = await each(tasks, (t) => updateObject(t.id, { status: 'TODO' }));
      if (ok.length === 0) return;
      const w = what(ok.map((x) => x.t));
      const undo = () => Promise.all(ok.map(({ t }) => updateObject(t.id, { status: (t.status ?? 'DONE') as TaskStatus })));
      const redo = () => Promise.all(ok.map(({ t }) => updateObject(t.id, { status: 'TODO' })));
      record(`Mở lại ${w}`, `Đã mở lại ${w}`, undo, redo);
    },
    [each, record],
  );

  const clearDue = useCallback(
    async (tasks: AppObject[]) => {
      const eligible = tasks.filter((t) => t.dueDate && !t.recurrence);
      if (eligible.length === 0) return;
      const ok = await each(eligible, (t) => updateObject(t.id, { dueDate: null }));
      if (ok.length === 0) return;
      const w = what(ok.map((x) => x.t));
      const undo = () => Promise.all(ok.map(({ t }) => updateObject(t.id, { dueDate: t.dueDate })));
      const redo = () => Promise.all(ok.map(({ t }) => updateObject(t.id, { dueDate: null })));
      record(`Bỏ hạn ${w}`, `Đã bỏ hạn chót của ${w}`, undo, redo);
    },
    [each, record],
  );

  const priority = useCallback(
    async (tasks: AppObject[], p: Priority) => {
      const ok = await each(tasks, (t) => updateObject(t.id, { priority: p }));
      if (ok.length === 0) return;
      const w = what(ok.map((x) => x.t));
      const undo = () => Promise.all(ok.map(({ t }) => updateObject(t.id, { priority: t.priority })));
      const redo = () => Promise.all(ok.map(({ t }) => updateObject(t.id, { priority: p })));
      record(`Đặt ưu tiên ${PRIO_LABEL[p]} cho ${w}`, `Đã đặt ưu tiên ${PRIO_LABEL[p]} cho ${w}`, undo, redo);
    },
    [each, record],
  );

  const trash = useCallback(
    async (tasks: AppObject[]) => {
      const ok = await each(tasks, (t) => updateObjectLifecycle(t.id, 'TRASH'));
      if (ok.length === 0) return;
      const w = what(ok.map((x) => x.t));
      record(
        `Xoá ${w}`,
        `Đã xoá ${w}`,
        () => Promise.all(ok.map(({ t }) => updateObjectLifecycle(t.id, 'RESTORE'))),
        () => Promise.all(ok.map(({ t }) => updateObjectLifecycle(t.id, 'TRASH'))),
      );
      void qc.invalidateQueries({ queryKey: ['library'] });
      void qc.invalidateQueries({ queryKey: ['spaces'] });
    },
    [each, record, qc],
  );

  /** Chuyển lần lượt từng việc sang Không gian đích; hoàn tác trả về Không gian cũ. */
  const move = useCallback(
    async (tasks: AppObject[], to: { id: string; name: string }) => {
      const ok: { t: AppObject; from: string }[] = [];
      let failed = 0;
      for (const t of tasks) {
        const from = t.spaceObjects?.[0]?.spaceId;
        if (!from || from === to.id) continue;
        try {
          await attachObjectToSpace(t.id, to.id);
          ok.push({ t, from });
        } catch {
          failed++;
        }
      }
      if (failed > 0) toast.error(`${failed} việc chưa chuyển được, hãy thử lại`);
      void qc.invalidateQueries({ queryKey: ['spaces'] });
      void qc.invalidateQueries({ queryKey: ['relations'] });
      if (ok.length === 0) return invalidateTaskViews(qc);
      const w = what(ok.map((x) => x.t));
      const undo = async () => {
        for (const { t, from } of ok) {
          await attachObjectToSpace(t.id, from);
        }
      };
      const redo = async () => {
        for (const { t } of ok) await attachObjectToSpace(t.id, to.id);
      };
      record(`Chuyển ${w} sang «${to.name}»`, `Đã chuyển ${w} sang «${to.name}»`, undo, redo);
    },
    [toast, qc, record],
  );

  const reschedule = useCallback(
    (tasks: AppObject[], target: 'today' | 'tomorrow' | { day: string }) => rescheduleOne(tasks, target),
    [rescheduleOne],
  );

  return useMemo(() => ({ done, reopen, clearDue, priority, trash, move, reschedule }), [done, reopen, clearDue, priority, trash, move, reschedule]);
}
