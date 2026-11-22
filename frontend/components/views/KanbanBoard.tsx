'use client';

import React, { useState } from 'react';
import { AppObject, TaskStatus, Priority } from '@/lib/objects-api';
import { Calendar, Plus, Edit3, Trash2, Link as LinkIcon } from 'lucide-react';
import TaskAdd from '@/components/capture/TaskAdd';
import { countSteps, withoutSteps } from '@/lib/steps';
import { ADDABLE_GROUPS, columnOf, GROUP_LABEL, GROUP_ORDER, type TaskColumn } from '@/lib/columns-api';
import addStyles from '@/components/capture/Capture.module.css';

/** Một chỗ trên Bảng: cột (nhóm trạng thái và cột tự đặt) và hai thẻ kề trên, dưới. */
export interface BoardPlace {
  status: TaskStatus;
  columnId?: string;
  beforeId?: string;
  afterId?: string;
}

interface Props {
  tasks: AppObject[];
  /** Cột trạng thái của Không gian (QD-49), theo thứ tự hiển thị. */
  columns: TaskColumn[];
  /** Kéo thả: đổi cột và/hoặc vị trí trong cột (thẻ phía trên/dưới chỗ thả); `from` là chỗ cũ để hoàn tác. */
  onMove: (p: { taskId: string; column: TaskColumn; beforeId?: string; afterId?: string; from: BoardPlace }) => Promise<unknown>;
  onTaskDeleted?: (task: AppObject) => void;
  onEditTask?: (task: AppObject) => void;
  onOpenRelations?: (task: AppObject) => void;
  /** Có thì mỗi cột (trừ Đã huỷ) có ô thêm việc ngay trong cột; việc mới vào Không gian này, đúng cột. */
  addSpaceId?: string;
  onSelectTask?: (task: AppObject) => void;
  showCancelled?: boolean;
  /** Mở «Sửa cột» (có nhóm thì mở sẵn ô thêm cột của nhóm đó). */
  onEditColumns?: (group?: TaskStatus) => void;
}

/** Màu theo nhóm: cột trong cùng nhóm cùng màu. */
const GROUP_STYLE: Record<TaskStatus, { color: string; bg: string }> = {
  TODO: { color: '#6366f1', bg: 'rgba(99, 102, 241, 0.08)' },
  IN_PROGRESS: { color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.08)' },
  DONE: { color: '#10b981', bg: 'rgba(16, 185, 129, 0.08)' },
  CANCELLED: { color: '#64748b', bg: 'rgba(100, 116, 139, 0.08)' },
};

const PRIORITY_CONFIG: Record<Priority, { label: string; color: string; bg: string }> = {
  LOW: { label: 'Thấp', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' },
  MEDIUM: { label: 'Trung bình', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.15)' },
  HIGH: { label: 'Cao', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)' },
  URGENT: { label: 'Khẩn cấp', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)' },
};

/**
 * Bảng (Kanban) theo cột tự đặt (QD-49, cách A): các cột nằm cạnh nhau, cột cùng nhóm gom lại dưới nhãn nhóm
 * khi nhóm có từ hai cột. Kéo thẻ sang cột khác là đổi cột (trạng thái theo nhóm của cột).
 */
export default function KanbanBoard({
  tasks,
  columns,
  onMove,
  onTaskDeleted,
  onEditTask,
  onOpenRelations,
  addSpaceId,
  onSelectTask,
  showCancelled = false,
  onEditColumns,
}: Props) {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  /** Cột (id) đang rê tới. */
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);
  /** Vị trí chèn trong cột đang rê tới (không tính thẻ đang kéo). */
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  /** Cột (id) đang mở ô thêm việc. */
  const [adding, setAdding] = useState<string | null>(null);

  // Cột sắp theo thứ hạng kéo thả (thẻ chưa có thứ hạng giữ thứ tự cũ, nằm sau)
  const rank = (t: AppObject) => (t.boardRank === null || t.boardRank === undefined ? Number.POSITIVE_INFINITY : t.boardRank);
  const sortedColumn = (col: TaskColumn) =>
    tasks.filter(t => columnOf(t, columns)?.id === col.id).sort((a, b) => (rank(a) === rank(b) ? 0 : rank(a) < rank(b) ? -1 : 1));

  const visible = columns.filter(c => showCancelled || c.group !== 'CANCELLED');
  const groups = GROUP_ORDER.map(group => ({ group, cols: visible.filter(c => c.group === group) })).filter(g => g.cols.length > 0);

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('text/plain', taskId);
    setDraggedTaskId(taskId);
  };

  const handleDragOver = (e: React.DragEvent, colId: string) => {
    e.preventDefault();
    if (dragOverCol !== colId) {
      setDragOverCol(colId);
    }
    // Vị trí chèn = số thẻ (trừ thẻ đang kéo) có tâm nằm phía trên con trỏ
    const cards = Array.from((e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[data-card-id]'));
    let idx = 0;
    for (const c of cards) {
      if (c.dataset.cardId === draggedTaskId) continue;
      const r = c.getBoundingClientRect();
      if (e.clientY > r.top + r.height / 2) idx += 1;
    }
    if (dropIndex !== idx) setDropIndex(idx);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    // Chỉ coi là rời cột khi con trỏ ra khỏi cột (không phải chui vào thẻ con)
    if ((e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) return;
    setDragOverCol(null);
    setDropIndex(null);
  };

  const handleDrop = async (e: React.DragEvent, target: TaskColumn) => {
    e.preventDefault();
    const idx = dropIndex;
    setDragOverCol(null);
    setDropIndex(null);
    const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
    if (!taskId) return;

    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    const list = sortedColumn(target);
    const others = list.filter(t => t.id !== taskId);
    const at = idx === null ? others.length : Math.min(idx, others.length);
    // Thả lại đúng chỗ cũ trong cùng cột thì không làm gì
    const originCol = columnOf(task, columns);
    if (originCol?.id === target.id && list.findIndex(t => t.id === taskId) === at) {
      setDraggedTaskId(null);
      return;
    }

    // Chỗ cũ của thẻ (để hoàn tác đặt lại đúng chỗ, đúng cột)
    const fromStatus = (task.status ?? 'TODO') as TaskStatus;
    const origin = originCol ? sortedColumn(originCol) : [];
    const oi = origin.findIndex(t => t.id === taskId);
    const from: BoardPlace = { status: fromStatus, columnId: originCol?.id, beforeId: origin[oi - 1]?.id, afterId: origin[oi + 1]?.id };

    try {
      await onMove({ taskId, column: target, beforeId: others[at - 1]?.id, afterId: others[at]?.id, from });
    } catch {
      // Lỗi: giao diện tự làm mới theo dữ liệu máy chủ
    } finally {
      setDraggedTaskId(null);
    }
  };

  return (
    <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start', overflowX: 'auto', paddingBottom: '8px', minHeight: '520px' }}>
      {groups.map(({ group, cols }) => {
        const grouped = cols.length > 1;
        return (
          <section
            key={group}
            aria-label={`Nhóm ${GROUP_LABEL[group]}`}
            data-group={group}
            style={{
              flex: `${cols.length} 1 0`,
              minWidth: `${cols.length * 250 + (grouped ? 18 : 0)}px`,
              border: grouped ? `1px solid ${GROUP_STYLE[group].color}55` : 'none',
              borderRadius: '18px',
              padding: grouped ? '8px' : 0,
            }}
          >
            {grouped && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 6px 8px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                <span>Nhóm {GROUP_LABEL[group]} · {cols.length} cột</span>
                {onEditColumns && ADDABLE_GROUPS.includes(group) && (
                  <button
                    type="button"
                    onClick={() => onEditColumns(group)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '12px' }}
                  >
                    ＋ Thêm cột
                  </button>
                )}
              </div>
            )}
            <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
      {cols.map(c => {
        const col = { ...c, title: c.name, ...GROUP_STYLE[c.group] };
        const colTasks = sortedColumn(c);
        const isTarget = dragOverCol === c.id;
        const canAddHere = !!addSpaceId && c.group !== 'CANCELLED';
        let visibleIndex = 0;

        return (
          <div
            key={c.id}
            data-column-status={c.group}
            data-column-id={c.id}
            onDragOver={e => handleDragOver(e, c.id)}
            onDragLeave={handleDragLeave}
            onDrop={e => handleDrop(e, c)}
            style={{
              flex: '1 1 0',
              minWidth: '240px',
              background: isTarget ? col.bg : 'var(--surface)',
              border: isTarget ? `2px dashed ${col.color}` : '1px solid var(--border-subtle)',
              borderRadius: '14px',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              minHeight: '480px',
              transition: 'all 0.2s',
            }}
          >
            {/* Column Header */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid var(--border-subtle)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                <span style={{
                  width: '10px', height: '10px', borderRadius: '50%', flex: 'none',
                  background: col.color,
                }} />
                <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {col.title}
                </h3>
                <span style={{
                  fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)',
                  background: 'var(--background)', borderRadius: '12px',
                  padding: '2px 8px', border: '1px solid var(--border-subtle)',
                }}>
                  {colTasks.length}
                </span>
              </div>

              {canAddHere && (
                <button
                  type="button"
                  onClick={() => setAdding(c.id)}
                  title="Thêm việc vào cột này"
                  aria-label={`Thêm việc vào cột ${col.title}`}
                  style={{
                    background: 'transparent', border: 'none', cursor: 'pointer',
                    color: 'var(--text-secondary)', padding: '4px', borderRadius: '6px',
                    display: 'flex', alignItems: 'center',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
                  onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
                >
                  <Plus size={16} />
                </button>
              )}
            </div>

            {/* Task Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
              {colTasks.map(task => {
                const isDragging = draggedTaskId === task.id;
                const showBarBefore = isTarget && !isDragging && dropIndex === visibleIndex;
                if (!isDragging) visibleIndex += 1;
                const pConfig = task.priority ? PRIORITY_CONFIG[task.priority] : null;
                const isDone = task.status === 'DONE';
                const isCancelled = task.status === 'CANCELLED';
                const isOverdue = !isDone && !isCancelled && task.dueDate && new Date(task.dueDate) < new Date();

                return (
                  <React.Fragment key={task.id}>
                  {showBarBefore && <div style={{ height: 3, borderRadius: 2, background: col.color }} aria-hidden="true" />}
                  <div
                    data-card-id={task.id}
                    draggable
                    onDragStart={e => handleDragStart(e, task.id)}
                    onClick={() => onSelectTask && onSelectTask(task)}
                    style={{
                      background: 'var(--background)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '10px',
                      padding: '14px',
                      cursor: 'pointer',
                      opacity: isDragging ? 0.4 : isCancelled ? 0.6 : 1,
                      boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                      transition: 'all 0.15s',
                      position: 'relative',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.borderColor = col.color)}
                    onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border-subtle)')}
                  >
                    {/* Top Row: Title & Action buttons */}
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
                      <div style={{
                        fontSize: '14px', fontWeight: 600,
                        color: isDone || isCancelled ? 'var(--text-secondary)' : 'var(--text-primary)',
                        textDecoration: isDone || isCancelled ? 'line-through' : 'none',
                        lineHeight: '1.3',
                      }}>
                        {task.title}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '2px', flexShrink: 0 }}>
                        {onOpenRelations && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenRelations(task);
                            }}
                            title="Liên kết chéo"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: '2px' }}
                          >
                            <LinkIcon size={13} />
                          </button>
                        )}
                        {onEditTask && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditTask(task);
                            }}
                            title="Sửa"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: '2px' }}
                          >
                            <Edit3 size={13} />
                          </button>
                        )}
                        {onTaskDeleted && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onTaskDeleted(task);
                            }}
                            aria-label={`Xoá «${task.title}»`}
                            title="Xoá (hoàn tác được ngay)"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: '2px' }}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Description preview (bỏ các dòng bước; số bước hiện ở chân thẻ) */}
                    {withoutSteps(task.description) && (
                      <p style={{
                        fontSize: '12px', color: 'var(--text-secondary)',
                        margin: '0 0 10px', lineHeight: '1.4',
                        display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}>
                        {withoutSteps(task.description)}
                      </p>
                    )}

                    {/* Footer: Priority & Due Date */}
                    <div style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      marginTop: '8px', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)',
                      fontSize: '11px',
                    }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {pConfig && (
                          <span style={{
                            padding: '2px 6px', borderRadius: '10px',
                            background: pConfig.bg, color: pConfig.color, fontWeight: 600,
                          }}>
                            {pConfig.label}
                          </span>
                        )}
                        {(() => {
                          const st = countSteps(task.description);
                          return st.total > 0 ? (
                            <span style={{ color: 'var(--text-secondary)' }} title="Các bước đã xong" aria-label={`${st.done} trên ${st.total} bước đã xong`}>
                              ☑ {st.done}/{st.total}
                            </span>
                          ) : null;
                        })()}
                      </span>

                      {task.dueDate && (
                        <span style={{
                          display: 'flex', alignItems: 'center', gap: '4px',
                          color: isOverdue ? '#ef4444' : 'var(--text-secondary)',
                          fontWeight: isOverdue ? 600 : 400,
                        }}>
                          <Calendar size={11} />
                          {new Date(task.dueDate).toLocaleDateString('vi-VN')}
                          {isOverdue && ' (!)'}
                        </span>
                      )}
                    </div>
                  </div>
                  </React.Fragment>
                );
              })}

              {isTarget && dropIndex !== null && dropIndex >= visibleIndex && colTasks.length > 0 && (
                <div style={{ height: 3, borderRadius: 2, background: col.color }} aria-hidden="true" />
              )}

              {colTasks.length === 0 && (
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flex: 1, minHeight: '120px', border: '1px dashed var(--border-subtle)',
                  borderRadius: '8px', color: 'var(--text-secondary)', fontSize: '13px',
                }}>
                  Thả công việc vào đây
                </div>
              )}

              {/* Thêm ngay trong cột: gõ, Enter, gõ tiếp; Esc hoặc bấm ra ngoài khi ô trống thì đóng */}
              {canAddHere &&
                (adding === c.id ? (
                  <TaskAdd variant="column" spaceId={addSpaceId!} status={c.group} columnId={c.id} autoFocus onCancel={() => setAdding(null)} />
                ) : (
                  <button type="button" className={addStyles.colAdd} onClick={() => setAdding(c.id)}>
                    ＋ Thêm việc
                  </button>
                ))}
            </div>
          </div>
        );
      })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
