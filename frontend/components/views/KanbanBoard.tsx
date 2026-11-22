'use client';

import React, { useState } from 'react';
import { AppObject, TaskStatus, Priority } from '@/lib/objects-api';
import { Calendar, Plus, MoreHorizontal, Edit3, Trash2, Link as LinkIcon, Check, Lock } from 'lucide-react';
import TaskAdd from '@/components/capture/TaskAdd';
import { countSteps, withoutSteps } from '@/lib/steps';
import addStyles from '@/components/capture/Capture.module.css';

/** Một chỗ trên Bảng: cột và hai thẻ kề trên, dưới. */
export interface BoardPlace {
  status: TaskStatus;
  beforeId?: string;
  afterId?: string;
}

interface Props {
  tasks: AppObject[];
  /** Kéo thả: đổi cột và/hoặc vị trí trong cột (thẻ phía trên/dưới chỗ thả); `from` là chỗ cũ để hoàn tác. */
  onMove: (p: { taskId: string; status: TaskStatus; beforeId?: string; afterId?: string; from: BoardPlace }) => Promise<unknown>;
  onTaskDeleted?: (task: AppObject) => void;
  onEditTask?: (task: AppObject) => void;
  onOpenRelations?: (task: AppObject) => void;
  /** Có thì mỗi cột (trừ Đã huỷ) có ô thêm việc ngay trong cột; việc mới vào Không gian này với trạng thái của cột. */
  addSpaceId?: string;
  onSelectTask?: (task: AppObject) => void;
  showCancelled?: boolean;
  /** Id các việc đang chờ việc khác (hiện 🔒). */
  blockedIds?: Set<string>;
}

const ALL_COLUMNS: { status: TaskStatus; title: string; color: string; bg: string }[] = [
  { status: 'TODO', title: 'Cần làm', color: '#6366f1', bg: 'rgba(99, 102, 241, 0.08)' },
  { status: 'IN_PROGRESS', title: 'Đang thực hiện', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.08)' },
  { status: 'DONE', title: 'Hoàn thành', color: '#10b981', bg: 'rgba(16, 185, 129, 0.08)' },
  { status: 'CANCELLED', title: 'Đã hủy', color: '#64748b', bg: 'rgba(100, 116, 139, 0.08)' },
];

const PRIORITY_CONFIG: Record<Priority, { label: string; color: string; bg: string }> = {
  LOW: { label: 'Thấp', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' },
  MEDIUM: { label: 'Trung bình', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.15)' },
  HIGH: { label: 'Cao', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)' },
  URGENT: { label: 'Khẩn cấp', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)' },
};

export default function KanbanBoard({
  tasks,
  onMove,
  onTaskDeleted,
  onEditTask,
  onOpenRelations,
  blockedIds,
  addSpaceId,
  onSelectTask,
  showCancelled = false,
}: Props) {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);
  /** Vị trí chèn trong cột đang rê tới (không tính thẻ đang kéo). */
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  /** Cột đang mở ô thêm việc. */
  const [adding, setAdding] = useState<TaskStatus | null>(null);

  // Cột sắp theo thứ hạng kéo thả (thẻ chưa có thứ hạng giữ thứ tự cũ, nằm sau)
  const rank = (t: AppObject) => (t.boardRank === null || t.boardRank === undefined ? Number.POSITIVE_INFINITY : t.boardRank);
  const sortedColumn = (status: TaskStatus) =>
    tasks.filter(t => t.status === status).sort((a, b) => (rank(a) === rank(b) ? 0 : rank(a) < rank(b) ? -1 : 1));

  const columns = showCancelled
    ? ALL_COLUMNS
    : ALL_COLUMNS.filter(c => c.status !== 'CANCELLED');

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('text/plain', taskId);
    setDraggedTaskId(taskId);
  };

  const handleDragOver = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    if (dragOverCol !== status) {
      setDragOverCol(status);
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

  const handleDrop = async (e: React.DragEvent, targetStatus: TaskStatus) => {
    e.preventDefault();
    const idx = dropIndex;
    setDragOverCol(null);
    setDropIndex(null);
    const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
    if (!taskId) return;

    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    const column = sortedColumn(targetStatus);
    const others = column.filter(t => t.id !== taskId);
    const at = idx === null ? others.length : Math.min(idx, others.length);
    // Thả lại đúng chỗ cũ trong cùng cột thì không làm gì
    if (task.status === targetStatus && column.findIndex(t => t.id === taskId) === at) {
      setDraggedTaskId(null);
      return;
    }

    // Chỗ cũ của thẻ (để hoàn tác đặt lại đúng chỗ)
    const fromStatus = (task.status ?? 'TODO') as TaskStatus;
    const origin = sortedColumn(fromStatus);
    const oi = origin.findIndex(t => t.id === taskId);
    const from: BoardPlace = { status: fromStatus, beforeId: origin[oi - 1]?.id, afterId: origin[oi + 1]?.id };

    try {
      await onMove({ taskId, status: targetStatus, beforeId: others[at - 1]?.id, afterId: others[at]?.id, from });
    } catch {
      // Lỗi: giao diện tự làm mới theo dữ liệu máy chủ
    } finally {
      setDraggedTaskId(null);
    }
  };

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: `repeat(${columns.length}, 1fr)`,
      gap: '16px',
      alignItems: 'start',
      minHeight: '520px',
    }}>
      {columns.map(col => {
        const colTasks = sortedColumn(col.status);
        const isTarget = dragOverCol === col.status;
        const canAddHere = !!addSpaceId && col.status !== 'CANCELLED';
        let visibleIndex = 0;

        return (
          <div
            key={col.status}
            data-column-status={col.status}
            onDragOver={e => handleDragOver(e, col.status)}
            onDragLeave={handleDragLeave}
            onDrop={e => handleDrop(e, col.status)}
            style={{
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{
                  width: '10px', height: '10px', borderRadius: '50%',
                  background: col.color,
                }} />
                <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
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
                  onClick={() => setAdding(col.status)}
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
                    {blockedIds?.has(task.id) && (
                      <span title="Đang chờ việc khác hoàn thành" aria-label="Đang bị chặn" style={{ position: 'absolute', top: 8, right: 8, fontSize: 13 }}><Lock size={13} /></span>
                    )}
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
                (adding === col.status ? (
                  <TaskAdd variant="column" spaceId={addSpaceId!} status={col.status} autoFocus onCancel={() => setAdding(null)} />
                ) : (
                  <button type="button" className={addStyles.colAdd} onClick={() => setAdding(col.status)}>
                    ＋ Thêm việc
                  </button>
                ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
