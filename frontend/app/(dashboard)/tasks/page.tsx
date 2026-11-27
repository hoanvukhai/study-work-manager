'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Check, CheckSquare, ChevronDown, Flag, Folder, Hand, Kanban, List, Search, X } from 'lucide-react';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import TaskList, { type QuickTaskLens } from '@/components/tasks/TaskList';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { useScope } from '@/lib/scope-context';
import { useObjects } from '@/hooks/useObjects';
import { dueGroup } from '@/lib/datetime';
import type { Priority } from '@/lib/objects-api';
import { Skeleton } from '@/components/ui/Skeleton';
import KanbanScreen from '@/components/screens/KanbanScreen';
import styles from './TasksPage.module.css';

const PRIO_OPTIONS: { value: Priority; label: string; dotCls: string }[] = [
  { value: 'URGENT', label: 'Khẩn cấp', dotCls: styles.prioUrgent },
  { value: 'HIGH', label: 'Cao', dotCls: styles.prioHigh },
  { value: 'MEDIUM', label: 'Trung bình', dotCls: styles.prioMedium },
  { value: 'LOW', label: 'Thấp', dotCls: styles.prioLow },
];

function TasksInner() {
  const { space, spaceId, spaces, level } = useScope();
  const inside = level === 'inside';
  const views = [
    { value: 'list', label: 'Danh sách', icon: <List size={15} /> },
    { value: 'board', label: 'Bảng', icon: <Kanban size={15} /> },
  ];
  const [viewRaw, setView] = useViewParam(views);
  const view = inside ? viewRaw : 'list';

  const [openId, setOpenId] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [filterSpace, setFilterSpace] = useState('');
  const [prioF, setPrioF] = useState('');
  const [lens, setLens] = useState<QuickTaskLens>('all');
  const [selecting, setSelecting] = useState(false);
  const [openFilterMenu, setOpenFilterMenu] = useState<'space' | 'prio' | null>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

  // Chuyển giữa Danh sách ↔ Bảng thì bỏ chế độ chọn nhiều và đóng khung chi tiết đang mở
  useEffect(() => {
    setSelecting(false);
    setOpenId(null);
    setOpenFilterMenu(null);
  }, [view]);

  useEffect(() => {
    if (!openFilterMenu) return;
    const onDown = (e: MouseEvent) => {
      if (toolbarRef.current?.contains(e.target as Node | null)) return;
      setOpenFilterMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenFilterMenu(null);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [openFilterMenu]);

  const activeSpaces = useMemo(() => spaces.filter((s) => !s.archivedAt), [spaces]);
  const selectedSpaceObj = useMemo(() => activeSpaces.find((s) => s.id === filterSpace), [activeSpaces, filterSpace]);
  const selectedPrioObj = useMemo(() => PRIO_OPTIONS.find((p) => p.value === prioF), [prioF]);

  const effectiveSpaceId = inside ? spaceId : filterSpace || undefined;
  const canAdd = inside && !!space;

  const { data: rawTasks = [] } = useObjects({
    type: 'TASK',
    ...(effectiveSpaceId ? { spaceId: effectiveSpaceId } : {}),
  });

  const stats = useMemo(() => {
    let open = 0;
    let late = 0;
    let soon = 0;
    let high = 0;
    let done = 0;
    for (const t of rawTasks) {
      if (t.status === 'DONE') {
        done += 1;
        continue;
      }
      if (t.status === 'CANCELLED') continue;
      open += 1;
      const g = dueGroup(t.dueDate);
      if (g === 'late') late += 1;
      else if (g === 'today') soon += 1;
      if (t.priority === 'URGENT' || t.priority === 'HIGH') high += 1;
    }
    return { open, late, soon, high, done };
  }, [rawTasks]);

  const toggleLens = (next: QuickTaskLens) => {
    setLens((prev) => (prev === next ? 'all' : next));
  };

  return (
    <div className={`${styles.page} ${view === 'board' ? styles.pageBoard : styles.pageList}`}>
      {/* Thanh đầu trang gộp gọn, đứng yên tuyệt đối khi chuyển đổi Danh sách ↔ Bảng */}
      <header className={styles.headerBand}>
        <div className={styles.topRow}>
          <div className={styles.titleGroup}>
            <h1 className={styles.pageTitle}>{inside ? 'Công việc' : 'Tất cả việc'}</h1>

            {(stats.open > 0 || stats.done > 0) && (
              <div className={styles.summaryStrip} aria-label="Tổng quan nhanh công việc">
                <button
                  type="button"
                  className={`${styles.statPill} ${lens === 'all' ? styles.statPillActive : ''}`}
                  onClick={() => setLens('all')}
                >
                  <span className={`${styles.dot} ${styles.dotOpen}`} aria-hidden="true" />
                  <span>Đang chờ</span>
                  <span className={styles.statNum}>{stats.open}</span>
                </button>

                {stats.late > 0 && (
                  <button
                    type="button"
                    className={`${styles.statPill} ${styles.statPillLate} ${lens === 'late' ? styles.statPillActive : ''}`}
                    onClick={() => toggleLens('late')}
                  >
                    <span className={`${styles.dot} ${styles.dotLate}`} aria-hidden="true" />
                    <span>Quá hạn</span>
                    <span className={styles.statNum}>{stats.late}</span>
                  </button>
                )}

                {stats.soon > 0 && (
                  <button
                    type="button"
                    className={`${styles.statPill} ${styles.statPillSoon} ${lens === 'today' ? styles.statPillActive : ''}`}
                    onClick={() => toggleLens('today')}
                  >
                    <span className={`${styles.dot} ${styles.dotSoon}`} aria-hidden="true" />
                    <span>Hôm nay & mai</span>
                    <span className={styles.statNum}>{stats.soon}</span>
                  </button>
                )}

                {stats.high > 0 && (
                  <button
                    type="button"
                    className={`${styles.statPill} ${lens === 'high' ? styles.statPillActive : ''}`}
                    onClick={() => toggleLens('high')}
                  >
                    <span className={`${styles.dot} ${styles.dotHigh}`} aria-hidden="true" />
                    <span>Ưu tiên cao</span>
                    <span className={styles.statNum}>{stats.high}</span>
                  </button>
                )}

                {stats.done > 0 && (
                  <button
                    type="button"
                    className={`${styles.statPill} ${styles.statPillDone} ${lens === 'done' ? styles.statPillActive : ''}`}
                    onClick={() => toggleLens('done')}
                  >
                    <span className={`${styles.dot} ${styles.dotDone}`} aria-hidden="true" />
                    <span>Đã xong</span>
                    <span className={styles.statNum}>{stats.done}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {inside && <ViewTabs options={views} value={view} onChange={setView} label="Cách xem" />}
        </div>

        <div ref={toolbarRef} className={styles.toolbar} role="search">
          <div className={styles.searchWrap}>
            <Search size={14} className={styles.searchIcon} aria-hidden="true" />
            <input
              className={styles.searchInput}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm theo tên việc hoặc các bước…"
              aria-label="Tìm việc"
            />
            {q && (
              <button type="button" className={styles.clearBtn} onClick={() => setQ('')} aria-label="Xoá từ khoá tìm kiếm">
                <X size={13} />
              </button>
            )}
          </div>

          {!inside && (
            <div className={styles.filterAnchor}>
              <button
                type="button"
                className={`${styles.filterTrigger} ${filterSpace ? styles.filterTriggerActive : ''}`}
                aria-label="Lọc theo Không gian"
                aria-haspopup="menu"
                aria-expanded={openFilterMenu === 'space'}
                onClick={() => setOpenFilterMenu((cur) => (cur === 'space' ? null : 'space'))}
              >
                <span aria-hidden="true">{selectedSpaceObj ? selectedSpaceObj.icon || '📁' : <Folder size={13} />}</span>
                <span>{selectedSpaceObj ? selectedSpaceObj.name : 'Mọi Không gian'}</span>
                <ChevronDown size={13} className={`${styles.filterCaret} ${openFilterMenu === 'space' ? styles.filterCaretOpen : ''}`} aria-hidden="true" />
              </button>

              {openFilterMenu === 'space' && (
                <div className={styles.filterPopover} role="menu" aria-label="Lọc theo Không gian">
                  <button
                    type="button"
                    role="menuitem"
                    className={`${styles.filterOption} ${!filterSpace ? styles.filterOptionCurrent : ''}`}
                    onClick={() => {
                      setFilterSpace('');
                      setOpenFilterMenu(null);
                    }}
                  >
                    <Folder size={14} className={styles.filterOptionMuted} aria-hidden="true" />
                    <span className={styles.filterOptionLabel}>Mọi Không gian</span>
                    {!filterSpace && <Check size={14} className={styles.filterCheck} aria-hidden="true" />}
                  </button>
                  {activeSpaces.map((s) => {
                    const current = filterSpace === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        role="menuitem"
                        className={`${styles.filterOption} ${current ? styles.filterOptionCurrent : ''}`}
                        onClick={() => {
                          setFilterSpace(s.id);
                          setOpenFilterMenu(null);
                        }}
                      >
                        <span className={styles.filterEmoji} aria-hidden="true">
                          {s.icon || '📁'}
                        </span>
                        <span className={styles.filterOptionLabel}>{s.name}</span>
                        {current && <Check size={14} className={styles.filterCheck} aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className={styles.filterAnchor}>
            <button
              type="button"
              className={`${styles.filterTrigger} ${prioF ? styles.filterTriggerActive : ''}`}
              aria-label="Lọc theo ưu tiên"
              aria-haspopup="menu"
              aria-expanded={openFilterMenu === 'prio'}
              onClick={() => setOpenFilterMenu((cur) => (cur === 'prio' ? null : 'prio'))}
            >
              {selectedPrioObj ? (
                <span className={`${styles.prioDot} ${selectedPrioObj.dotCls}`} aria-hidden="true" />
              ) : (
                <Flag size={13} className={styles.filterOptionMuted} aria-hidden="true" />
              )}
              <span>{selectedPrioObj ? selectedPrioObj.label : 'Mọi ưu tiên'}</span>
              <ChevronDown size={13} className={`${styles.filterCaret} ${openFilterMenu === 'prio' ? styles.filterCaretOpen : ''}`} aria-hidden="true" />
            </button>

            {openFilterMenu === 'prio' && (
              <div className={styles.filterPopover} role="menu" aria-label="Lọc theo ưu tiên">
                <button
                  type="button"
                  role="menuitem"
                  className={`${styles.filterOption} ${!prioF ? styles.filterOptionCurrent : ''}`}
                  onClick={() => {
                    setPrioF('');
                    setOpenFilterMenu(null);
                  }}
                >
                  <Flag size={13} className={styles.filterOptionMuted} aria-hidden="true" />
                  <span className={styles.filterOptionLabel}>Mọi ưu tiên</span>
                  {!prioF && <Check size={14} className={styles.filterCheck} aria-hidden="true" />}
                </button>
                {PRIO_OPTIONS.map((p) => {
                  const current = prioF === p.value;
                  return (
                    <button
                      key={p.value}
                      type="button"
                      role="menuitem"
                      className={`${styles.filterOption} ${current ? styles.filterOptionCurrent : ''}`}
                      onClick={() => {
                        setPrioF(p.value);
                        setOpenFilterMenu(null);
                      }}
                    >
                      <span className={`${styles.prioDot} ${p.dotCls}`} aria-hidden="true" />
                      <span className={styles.filterOptionLabel}>{p.label}</span>
                      {current && <Check size={14} className={styles.filterCheck} aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className={styles.rightTools}>
            {view === 'list' ? (
              <button type="button" className={styles.toolBtn} aria-pressed={selecting} onClick={() => setSelecting((v) => !v)}>
                <CheckSquare size={14} aria-hidden="true" />
                {selecting ? 'Thôi chọn' : 'Chọn nhiều'}
              </button>
            ) : (
              <span className={styles.canvasHint}>
                <Hand size={13} aria-hidden="true" />
                Kéo nền trống để di chuyển · Ctrl + lăn chuột để thu phóng
              </span>
            )}
          </div>
        </div>
      </header>

      {view === 'list' ? (
        <div className={styles.listStage}>
          <div className={styles.listViewport}>
            <div className={styles.listInner}>
              <TaskList
                onOpen={setOpenId}
                spaceId={effectiveSpaceId}
                query={q}
                priorityFilter={prioF}
                lens={lens}
                canAdd={canAdd}
                selecting={selecting}
                onExitSelecting={() => setSelecting(false)}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className={styles.boardViewport}>
          <KanbanScreen onOpen={setOpenId} query={q} priorityFilter={prioF} lens={lens} />
        </div>
      )}

      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={(id) => setOpenId(id)} />}
    </div>
  );
}

export default function TasksPage() {
  return (
    <Suspense fallback={<Skeleton height={300} />}>
      <TasksInner />
    </Suspense>
  );
}
