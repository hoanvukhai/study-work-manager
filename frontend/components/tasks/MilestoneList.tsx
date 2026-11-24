'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronRight, Repeat } from 'lucide-react';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import TaskAdd from '@/components/capture/TaskAdd';
import { useObjects, useSetStatusWithUndo } from '@/hooks/useObjects';
import { useScope } from '@/lib/scope-context';
import { formatDue, relativeDue } from '@/lib/datetime';
import { recurrenceText } from '@/lib/recurrence-text';
import type { AppObject } from '@/lib/objects-api';
import { Skeleton } from '@/components/ui/Skeleton';
import page from '@/components/ui/Page.module.css';
import tl from './Tasks.module.css';
import styles from './Milestones.module.css';

type Prog = { done: number; total: number };

const isClosed = (o: AppObject) => o.status === 'DONE' || o.status === 'CANCELLED';
const lateAt = (o: AppObject, now: number) => !isClosed(o) && !!o.dueDate && new Date(o.dueDate).getTime() < now;
/** Tiến độ mốc = việc đã xong trên số việc trong mốc, không tính việc đã huỷ (spec/10 §9.4). */
const progressOf = (kids: AppObject[]): Prog => {
  const live = kids.filter((k) => k.status !== 'CANCELLED');
  return { done: live.filter((k) => k.status === 'DONE').length, total: live.length };
};
/** Trong mốc: việc đang chờ (hạn sớm trước), rồi việc xong, cuối cùng việc huỷ. */
const order = (a: AppObject, b: AppObject) => {
  const g = (o: AppObject) => (o.status === 'CANCELLED' ? 2 : o.status === 'DONE' ? 1 : 0);
  return g(a) - g(b) || (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9') || (a.createdAt ?? '').localeCompare(b.createdAt ?? '');
};
function Bar({ p }: { p: Prog }) {
  if (p.total === 0) return <span className={page.muted}>Chưa có việc nào</span>;
  return (
    <span className={page.muted}>
      <span className={page.bar}>
        <i style={{ width: `${Math.round((p.done / p.total) * 100)}%` }} />
      </span>{' '}
      {p.done}/{p.total} việc
    </span>
  );
}

/**
 * Tab «Mốc» trong Công việc: từng mốc kèm ngày đích, «còn N ngày» và tiến độ. Bấm ▸ để xem việc của mốc, tick xong ngay
 * tại đó, hoặc «＋ Thêm việc vào mốc». Các mốc trên trục thời gian xem ở tab «Dòng thời gian» (QD-82: bỏ dải chấm trùng). Tiến độ tính từ danh sách việc (mỗi việc mang theo mốc của nó), không gọi riêng
 * từng mốc. Nút «＋ Thêm mốc» nằm ở đầu trang Công việc.
 */
export default function MilestoneList() {
  const { spaceId, space, level, href } = useScope();
  const canAdd = level === 'inside' && !!space && !!spaceId;
  const [openId, setOpenId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [adding, setAdding] = useState<string | null>(null);
  const { data = [], isLoading } = useObjects({ type: 'TASK', kind: 'MILESTONE', spaceId });
  const { data: tasks = [], isLoading: tasksLoading } = useObjects({ type: 'TASK', plain: true, spaceId });
  const setStatus = useSetStatusWithUndo();
  const now = Date.now();

  const list = useMemo(() => [...data].sort((a, b) => (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9')), [data]);
  const byMilestone = useMemo(() => {
    const map = new Map<string, AppObject[]>();
    for (const t of tasks) {
      const id = t.milestone?.id;
      if (!id) continue;
      const arr = map.get(id);
      if (arr) arr.push(t);
      else map.set(id, [t]);
    }
    map.forEach((arr) => arr.sort(order));
    return map;
  }, [tasks]);

  const setOpen = (id: string, open?: boolean) =>
    setExpanded((s) => {
      const n = new Set(s);
      if (open ?? !n.has(id)) n.add(id);
      else n.delete(id);
      return n;
    });


  const taskRow = (t: AppObject) => {
    const closed = isClosed(t);
    const rel = relativeDue(t.dueDate);
    return (
      <li key={t.id} className={`${tl.row} ${closed ? tl.rowDone : ''}`}>
        <button
          type="button"
          className={`${tl.check} ${t.status === 'DONE' ? tl.checked : ''}`}
          aria-label={closed ? 'Mở lại việc' : 'Đánh dấu xong'}
          onClick={() => void setStatus(t, closed ? 'TODO' : 'DONE')}
        />
        <button type="button" className={tl.main} onClick={() => setOpenId(t.id)}>
          <span className={tl.title}>{t.title}</span>
        </button>
        <span className={tl.side}>
          {t.recurrence && (
            <span className={tl.recur} title={recurrenceText(t.recurrence)} aria-label={`Lặp lại: ${recurrenceText(t.recurrence)}`}>
              <Repeat size={12} aria-hidden="true" />
            </span>
          )}
          {t.dueDate && (
            <span className={!closed && rel?.tone === 'late' ? tl.late : !closed && rel?.tone === 'soon' ? tl.soon : ''} title={rel?.text}>
              {formatDue(t.dueDate)}
            </span>
          )}
        </span>
      </li>
    );
  };

  return (
    <div>
      <p className={page.hint}>
        Mốc là một ngày đích của cả dự án, vd «Nộp bản nháp» hay «Bảo vệ». Mốc không phải việc để làm: nó gom các việc lại và cho thấy đã xong bao nhiêu việc.
        Gắn việc vào mốc ở ô «Mốc» khi thêm việc, ở khung chỉnh sửa của việc, hoặc bấm ▸ ở một mốc rồi «＋ Thêm việc vào mốc».{' '}
        <Link href={href('/tasks?view=timeline')}>Xem các mốc trên Dòng thời gian →</Link>
      </p>
      {isLoading ? (
        <Skeleton height={160} />
      ) : list.length === 0 ? (
        <div className={page.empty}>
          <p>Chưa có mốc nào.</p>
          <p className={page.muted}>
            Ví dụ: mốc «Nộp chương 3» hạn 20/12, rồi gắn vào đó các việc «Viết mục 3.1», «Rà lỗi», «Gửi thầy». Bấm «＋ Thêm mốc» để bắt đầu.
          </p>
        </div>
      ) : (
        <>
          <section className={`${page.card} ${styles.card}`} aria-label="Các mốc">
            {list.map((m) => {
              const kids = byMilestone.get(m.id) ?? [];
              const open = expanded.has(m.id);
              const late = lateAt(m, now);
              const canAddHere = canAdd && !isClosed(m);
              return (
                <div key={m.id} id={`ms-${m.id}`} className={styles.ms}>
                  <div className={styles.head}>
                    <button
                      type="button"
                      className={styles.expand}
                      aria-expanded={open}
                      aria-controls={`ms-body-${m.id}`}
                      aria-label={`Việc của mốc ${m.title}`}
                      onClick={() => setOpen(m.id)}
                    >
                      {open ? <ChevronDown size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}
                    </button>
                    <button type="button" className={styles.main} onClick={() => setOpenId(m.id)}>
                      <span className={styles.title}>
                        {m.title} {m.status === 'DONE' && <span className={`${page.chip} ${page.chipGreen}`}>Xong</span>}
                      </span>
                      <span className={late ? styles.late : page.sub}>
                        {m.dueDate ? `Ngày đích ${formatDue(m.dueDate)}${isClosed(m) ? '' : ` · ${relativeDue(m.dueDate)?.text ?? ''}`}` : 'Chưa có ngày đích'}
                      </span>
                    </button>
                    {!tasksLoading && <Bar p={progressOf(kids)} />}
                  </div>
                  {open && (
                    <div id={`ms-body-${m.id}`} className={styles.body}>
                      {kids.length > 0 ? <ul className={tl.list}>{kids.map(taskRow)}</ul> : <p className={page.muted}>Chưa có việc nào trong mốc này.</p>}
                      {canAddHere &&
                        (adding === m.id ? (
                          <div className={styles.adder}>
                            <TaskAdd variant="row" spaceId={spaceId as string} milestoneId={m.id} autoFocus />
                          </div>
                        ) : (
                          <button type="button" className={styles.addBtn} onClick={() => setAdding(m.id)}>
                            ＋ Thêm việc vào mốc
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        </>
      )}
      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={setOpenId} />}
    </div>
  );
}
