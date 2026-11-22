'use client';

import React, { useState, useEffect, useRef } from 'react';
import { isoToLocalInput, localInputToIso } from '@/lib/datetime';
import {
  X,
  CheckSquare,
  FileText,
  Calendar,
  Link2,
  Trash2,
  Plus,
  ExternalLink,
  MoreHorizontal,
} from 'lucide-react';
import styles from './ObjectDetailDrawer.module.css';
import {
  ObjectType,
  TaskStatus,
  Priority,
  UpdateObjectPayload,
} from '@/lib/objects-api';
import {
  useObject,
  useUpdateObject,
  useUpdateObjectLifecycle,
  useTrashWithUndo,
  useDeleteObject,
  useMoveToSpaceWithUndo,
  useCopyWithUndo,
  useObjects,
} from '@/hooks/useObjects';
import { useSpaces } from '@/hooks/useSpaces';
import {
  useObjectRelations,
  useCreateRelation,
  useDeleteRelation,
  useUpdateRelationLabel,
} from '@/hooks/useRelations';
import MilestoneField from './MilestoneField';
import { RELATION_LABELS, ObjectRelationItem } from '@/lib/relations-api';
import NoteCards from '@/components/study/NoteCards';
import LinkTextarea from '@/components/knowledge/LinkTextarea';
import MarkdownView from '@/components/knowledge/MarkdownView';
import RecurrenceField, { RecurrenceValue } from '@/components/objects/RecurrenceField';
import { useLayout } from '@/lib/layout-context';
import { useRouter } from 'next/navigation';
import { spaceUrl } from '@/lib/space-url';
import { featureOn } from '@/lib/features';
import { addStep, countSteps, toggleStepAt } from '@/lib/steps';
import { useToast } from '@/components/ui/Toast';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import DateTimeInput from '@/components/ui/DateTimeInput';

interface Props {
  objectId: string | null;
  onClose: () => void;
  onSelectObject?: (id: string) => void;
}

const TYPE_CONFIG: Record<
  ObjectType,
  { label: string; icon: React.ReactNode; color: string; bg: string }
> = {
  TASK: {
    label: 'Việc',
    icon: <CheckSquare size={16} />,
    color: 'var(--tag-task-text)',
    bg: 'var(--tag-task-bg)',
  },
  NOTE: {
    label: 'Ghi chú',
    icon: <FileText size={16} />,
    color: 'var(--tag-note-text)',
    bg: 'var(--tag-note-bg)',
  },
  EVENT: {
    label: 'Sự kiện',
    icon: <Calendar size={16} />,
    color: 'var(--tag-event-text)',
    bg: 'var(--tag-event-bg)',
  },
  REFERENCE: {
    label: 'Tài liệu',
    icon: <Link2 size={16} />,
    color: 'var(--tag-ref-text)',
    bg: 'var(--tag-ref-bg)',
  },
};

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: 'LOW', label: 'Thấp' },
  { value: 'MEDIUM', label: 'Trung bình' },
  { value: 'HIGH', label: 'Cao' },
  { value: 'URGENT', label: 'Khẩn cấp' },
];

const STATUSES: { value: TaskStatus; label: string }[] = [
  { value: 'TODO', label: 'Cần làm' },
  { value: 'IN_PROGRESS', label: 'Đang làm' },
  { value: 'DONE', label: 'Hoàn thành' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

interface PickCandidate {
  id: string;
  title: string;
  type: ObjectType;
}

/** Ô tìm rồi chọn một mục (dùng cho «Đang chờ» và «Mục liên quan»). Enter chọn mục đầu, Esc đóng. */
function ObjectPicker({ candidates, label, onPick, onCancel }: { candidates: PickCandidate[]; label: string; onPick: (id: string) => void; onCancel: () => void }) {
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const list = candidates.filter((c) => !needle || c.title.toLowerCase().includes(needle)).slice(0, 8);
  return (
    <div className={styles.picker}>
      <input
        autoFocus
        className={styles.propInput}
        placeholder="Gõ để tìm…"
        aria-label={label}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            onCancel();
          } else if (e.key === 'Enter' && !e.nativeEvent.isComposing && list[0]) {
            e.preventDefault();
            onPick(list[0].id);
          }
        }}
      />
      <div className={styles.pickerList} role="listbox" aria-label={label}>
        {list.length === 0 ? (
          <span className={styles.emptySpaceNote}>Không có mục nào khớp</span>
        ) : (
          list.map((c) => (
            <button key={c.id} type="button" role="option" aria-selected={false} className={styles.pickerItem} onClick={() => onPick(c.id)}>
              {TYPE_CONFIG[c.type].icon}
              <span>{c.title}</span>
            </button>
          ))
        )}
      </div>
      <button type="button" className={styles.linkBtn} onClick={onCancel}>
        Huỷ
      </button>
    </div>
  );
}

/** Ô «＋ Thêm bước»: Enter thêm một dòng `- [ ] …` vào cuối mô tả (QD-46). */
function StepAdd({ onAdd }: { onAdd: (text: string) => void }) {
  const [v, setV] = useState('');
  return (
    <input
      className={styles.stepAdd}
      value={v}
      maxLength={300}
      placeholder="＋ Thêm bước…"
      aria-label="Thêm bước"
      onChange={(e) => setV(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
          e.preventDefault();
          if (v.trim()) {
            onAdd(v);
            setV('');
          }
        }
      }}
    />
  );
}

/**
 * Khung chi tiết dùng chung cho mọi loại mục (QD-46): việc thì tập trung vào xử lý việc
 * (trạng thái, hạn, các bước, đang chờ); thứ của khu khác chỉ là lối đi sang (Mục liên quan).
 */
export default function ObjectDetailDrawer({
  objectId,
  onClose,
  onSelectObject,
}: Props) {
  const { data: object, isLoading } = useObject(objectId || '');
  const { data: spaces = [] } = useSpaces();
  const { isDesktop } = useLayout();
  // Máy tính: khung gắn bên cạnh trang (không tối nền, nội dung co lại) nên vẫn bấm được việc khác
  useEffect(() => {
    if (!isDesktop || !objectId) return;
    document.body.classList.add('dock-open');
    return () => document.body.classList.remove('dock-open');
  }, [isDesktop, objectId]);
  const { data: relations } = useObjectRelations(objectId || '');
  const { data: allObjects = [] } = useObjects({ lifecycle: 'ACTIVE' });

  const updateObjectMutation = useUpdateObject();
  const updateLifecycleMutation = useUpdateObjectLifecycle();
  const trashWithUndo = useTrashWithUndo();
  const moveWithUndo = useMoveToSpaceWithUndo();
  const copyWithUndo = useCopyWithUndo();
  const deleteObjectMutation = useDeleteObject();
  const createRelationMutation = useCreateRelation();
  const deleteRelationMutation = useDeleteRelation(objectId || undefined);
  const updateLabelMutation = useUpdateRelationLabel();
  const [editingLabelId, setEditingLabelId] = useState<string | null>(null);
  const [labelDraft, setLabelDraft] = useState('');

  const toast = useToast();
  const router = useRouter();

  // Local form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('TODO');
  const [priority, setPriority] = useState<Priority>('MEDIUM');
  const [dueDate, setDueDate] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [url, setUrl] = useState('');
  const [estimated, setEstimated] = useState('');
  const [recurrence, setRecurrence] = useState<RecurrenceValue | null>(null);
  const [confirmDoneBlocked, setConfirmDoneBlocked] = useState(false);

  // UI state
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showAddRelation, setShowAddRelation] = useState(false);
  const [showAddWait, setShowAddWait] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  /** Mô tả: không bấm là xem, bấm vào là soạn, bấm ra ngoài là xem (QD-46). */
  const [descEditing, setDescEditing] = useState(false);

  const drawerRef = useRef<HTMLDivElement>(null);
  const descRef = useRef<HTMLTextAreaElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);

  // Sync state when object loads or changes
  useEffect(() => {
    setDescEditing(false);
    setShowAddRelation(false);
    setShowAddWait(false);
    setShowMoreMenu(false);
  }, [objectId]);

  useEffect(() => {
    if (object) {
      setTitle(object.title || '');
      setDescription(object.description || '');
      setStatus(object.status || 'TODO');
      setPriority(object.priority || 'MEDIUM');
      setDueDate(isoToLocalInput(object.dueDate));
      setStartAt(isoToLocalInput(object.startAt));
      setEndAt(isoToLocalInput(object.endAt));
      setUrl(object.url || '');
      setEstimated(object.estimatedMinutes ? String(object.estimatedMinutes) : '');
      setRecurrence(object.recurrence ?? null);
      setIsDirty(false);
    }
  }, [object]);

  const closeRef = useRef<() => Promise<void>>(async () => undefined);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // Đang có hộp thoại (xác nhận, chọn...) mở trên khung này: để hộp thoại tự đóng, đừng đóng luôn khung
        if (document.querySelector('[data-modal-dialog]')) return;
        if (showMoreMenu) setShowMoreMenu(false);
        else if (showAddRelation) setShowAddRelation(false);
        else if (showAddWait) setShowAddWait(false);
        else if (descEditing) setDescEditing(false);
        else void closeRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showMoreMenu, showAddRelation, showAddWait, descEditing, onClose]);

  // Menu ⋯: bấm ra ngoài thì đóng
  useEffect(() => {
    if (!showMoreMenu) return;
    const onDown = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setShowMoreMenu(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [showMoreMenu]);

  // Vừa bấm vào phần xem để soạn: đặt con trỏ ở cuối ô gõ
  useEffect(() => {
    if (!descEditing) return;
    const el = descRef.current;
    if (el && document.activeElement !== el) {
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    }
  }, [descEditing]);

  // Tự lưu 800ms sau khi ngừng sửa (spec/09: một kiểu lưu duy nhất). Dùng ref để luôn gọi bản handleSave mới nhất.
  const saveRef = useRef<(silent?: boolean) => Promise<void>>(async () => undefined);
  useEffect(() => {
    if (!isDirty || !title.trim()) return;
    const t = setTimeout(() => void saveRef.current(true), 800);
    return () => clearTimeout(t);
  }, [isDirty, title, description, status, priority, dueDate, startAt, endAt, url, estimated, recurrence]);

  if (!objectId) return null;

  const handleSave = async (silent = false) => {
    if (!object || !title.trim() || saving) return;
    setSaving(true);
    try {
      const payload: UpdateObjectPayload = {
        title: title.trim(),
        description: description.trim() || null,
        ...(object.type === 'TASK' && {
          status,
          priority,
          dueDate: localInputToIso(dueDate),
          estimatedMinutes: estimated ? Math.max(1, Math.round(Number(estimated))) : null,
        }),
        ...((object.type === 'TASK' || object.type === 'EVENT') && { recurrence }),
        ...(object.type === 'EVENT' && {
          priority,
          startAt: localInputToIso(startAt),
          endAt: localInputToIso(endAt),
        }),
        ...(object.type === 'REFERENCE' && {
          url: url.trim() || null,
        }),
      };

      const saved = await updateObjectMutation.mutateAsync({ id: object.id, payload });
      setIsDirty(false);
      if (!silent) toast.success('Đã lưu thay đổi');
      if (saved.nextOccurrenceId) toast.info('Đã tạo lần lặp kế tiếp của công việc này');
      if (saved.planningWarnings?.length) {
        const names = saved.planningWarnings.map((w) => `"${w.title}"`).join(', ');
        toast.info(`Cảnh báo: dời hạn này có thể làm trễ ${saved.planningWarnings.length} việc đang chờ: ${names}`, 9000);
      }
    } catch {
      toast.error('Có lỗi xảy ra khi lưu thay đổi');
    } finally {
      setSaving(false);
    }
  };

  saveRef.current = handleSave;
  closeRef.current = async () => {
    if (isDirty && title.trim()) await handleSave(true);
    onClose();
  };

  /** Đóng khung: lưu nốt thay đổi chưa lưu trước khi đóng. */
  const closeSafely = async () => {
    if (isDirty && title.trim()) await handleSave(true);
    onClose();
  };

  /** Xoá ngay, không hỏi lại; thông báo có «Hoàn tác» (plan/12 «Xoá, hoàn tác và chia sẻ»). */
  const handleTrash = async () => {
    if (!object) return;
    if (await trashWithUndo({ id: object.id, title: title.trim() || object.title })) onClose();
  };

  const handleRestore = async () => {
    if (!object) return;
    try {
      await updateLifecycleMutation.mutateAsync({
        id: object.id,
        action: 'RESTORE',
      });
      toast.success('Đã khôi phục thành công');
    } catch {
      toast.error('Không thể khôi phục mục');
    }
  };

  const handleDeletePermanent = async () => {
    if (!object) return;
    try {
      await deleteObjectMutation.mutateAsync(object.id);
      setShowDeleteConfirm(false);
      toast.success('Đã xoá vĩnh viễn đối tượng');
      onClose();
    } catch {
      toast.error('Không thể xoá đối tượng');
    }
  };

  /** Chuyển sang Không gian khác: không hỏi, có Hoàn tác (QD-46). Việc rời Mốc cũ; Mốc thì kéo theo việc của nó. */
  const handleMove = async (target: { id: string; name: string }) => {
    if (!object) return;
    setShowMoreMenu(false);
    const fromSpaceId = object.spaceObjects?.[0]?.spaceId;
    if (!fromSpaceId) return;
    if (isDirty && title.trim()) await handleSave(true);
    await moveWithUndo({ id: object.id, title: title.trim() || object.title, fromSpaceId }, target);
  };

  /** Tạo bản sao (QD-47) ở Không gian đã chọn; bản gốc giữ nguyên. Lưu nốt chỗ đang sửa để bản sao có đủ. */
  const handleCopy = async (target: { id: string; name: string }) => {
    if (!object) return;
    setShowMoreMenu(false);
    if (isDirty && title.trim()) await handleSave(true);
    await copyWithUndo({ id: object.id, title: title.trim() || object.title }, target, onSelectObject);
  };

  /** A4: lưu nhãn "vì sao nối" của một liên kết. */
  const saveLabel = async (rel: ObjectRelationItem) => {
    const next = labelDraft.trim();
    setEditingLabelId(null);
    if (next === (rel.label ?? '')) return;
    try {
      await updateLabelMutation.mutateAsync({ id: rel.id, label: next || null });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không lưu được nhãn');
    }
  };

  const renderRelationLabel = (rel: ObjectRelationItem) =>
    editingLabelId === rel.id ? (
      <input
        autoFocus
        className={styles.propInput}
        style={{ flex: 1, minWidth: 120, padding: '2px 6px', fontSize: 12 }}
        value={labelDraft}
        maxLength={300}
        placeholder="Vì sao nối? (Enter để lưu)"
        aria-label="Nhãn liên kết"
        onChange={(e) => setLabelDraft(e.target.value)}
        onBlur={() => void saveLabel(rel)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') void saveLabel(rel);
          if (e.key === 'Escape') {
            e.stopPropagation();
            setEditingLabelId(null);
          }
        }}
      />
    ) : (
      <button
        type="button"
        className={styles.linkBtn}
        style={{ fontSize: 12, opacity: rel.label ? 1 : 0.55 }}
        title="Bấm để ghi hoặc sửa nhãn: vì sao hai mục này nối với nhau"
        onClick={() => {
          setEditingLabelId(rel.id);
          setLabelDraft(rel.label ?? '');
        }}
      >
        {rel.label ? `“${rel.label}”` : '＋ nhãn'}
      </button>
    );

  /** Mục liên quan: loại liên kết tự chọn theo mục đích (Tài liệu → tham chiếu, còn lại → liên quan). */
  const handleCreateRelation = async (targetId: string) => {
    if (!object) return;
    const target = allObjects.find((o) => o.id === targetId);
    try {
      await createRelationMutation.mutateAsync({
        fromObjectId: object.id,
        toObjectId: targetId,
        relationType: target?.type === 'REFERENCE' ? 'REFERENCES' : 'RELATES_TO',
      });
      setShowAddRelation(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thêm được mục liên quan');
    }
  };

  /** Đang chờ: việc này chờ `targetId` xong trước (DEPENDS_ON). */
  const handleAddWait = async (targetId: string) => {
    if (!object) return;
    try {
      await createRelationMutation.mutateAsync({ fromObjectId: object.id, toObjectId: targetId, relationType: 'DEPENDS_ON' });
      setShowAddWait(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thêm được');
    }
  };

  /** Các bước (QD-46): tick ở phần xem, thêm ở ô «＋ Thêm bước»; tự lưu như mọi chỗ sửa khác. */
  const handleToggleStep = (line: number) => {
    setDescription((d) => toggleStepAt(d, line));
    setIsDirty(true);
  };
  const handleAddStep = (text: string) => {
    setDescription((d) => addStep(d, text));
    setIsDirty(true);
  };

  const handleDeleteRelation = async (relationId: string) => {
    try {
      await deleteRelationMutation.mutateAsync(relationId);
    } catch {
      toast.error('Không gỡ được');
    }
  };

  // Đang chờ (DEPENDS_ON) và việc trong Mốc (PARENT_OF chỉ còn từ Mốc tới việc, QD-46)
  const isOpen = (st?: string | null) => st !== 'DONE' && st !== 'CANCELLED';
  const blockers = (relations?.outgoing ?? []).filter((r) => r.relationType === 'DEPENDS_ON' && r.toObject);
  const openBlockers = blockers.filter((r) => isOpen(r.toObject!.status));
  const waitingOnMe = (relations?.incoming ?? []).filter(
    (r) => r.relationType === 'DEPENDS_ON' && r.fromObject && isOpen(r.fromObject.status),
  );
  const children = (relations?.outgoing ?? []).filter((r) => r.relationType === 'PARENT_OF' && r.toObject);
  const childrenDone = children.filter((r) => r.toObject!.status === 'DONE').length;
  const childrenTotal = children.filter((r) => r.toObject!.status !== 'CANCELLED').length;

  // Mục liên quan: mọi liên kết trừ «Đang chờ» và Mốc
  const PLAN_TYPES = ['DEPENDS_ON', 'PARENT_OF'];
  const relKind = (rel: ObjectRelationItem, dir: 'out' | 'in') => {
    if (rel.relationType === 'SPAWNED_FROM' || rel.relationType === 'LEARNED_FROM' || rel.relationType === 'LEARN_FOR') return RELATION_LABELS[rel.relationType];
    if (rel.auto) return dir === 'out' ? 'Nhắc trong nội dung' : 'Được nhắc ở';
    if (rel.relationType === 'REFERENCES') return dir === 'out' ? 'Tài liệu' : 'Dùng làm tài liệu ở';
    return 'Liên quan';
  };
  const related = [
    ...(relations?.outgoing ?? [])
      .filter((r) => !PLAN_TYPES.includes(r.relationType))
      .map((r) => ({ rel: r, otherId: r.toObjectId, title: r.toObject?.title, kind: relKind(r, 'out') })),
    ...(relations?.incoming ?? [])
      .filter((r) => !PLAN_TYPES.includes(r.relationType))
      .map((r) => ({ rel: r, otherId: r.fromObjectId, title: r.fromObject?.title, kind: relKind(r, 'in') })),
  ];
  const relatedIds = new Set(related.map((r) => r.otherId));
  const blockerIds = new Set(blockers.map((r) => r.toObjectId));

  const currentSpaceId = object?.spaceObjects?.[0]?.spaceId;
  const availableSpaces = spaces.filter((s) => s.id !== currentSpaceId && !s.archivedAt);
  const copyTargets = [...spaces.filter((s) => s.id === currentSpaceId), ...availableSpaces];
  const currentSpace = object?.spaceObjects?.[0]?.space;
  // Tính năng nhỏ chỉ hiện khi Không gian của mục đang bật (plan/12 9.D)
  const itemSpace = spaces.find((s) => s.id === currentSpaceId);
  const reviewOn = featureOn(itemSpace?.settings, 'enableReview');
  const milestonesOn = featureOn(itemSpace?.settings, 'enableMilestones');
  const steps = countSteps(description);
  const readOnly = object?.lifecycle === 'TRASH';
  const inSpaceFirst = (a: PickCandidate & { spaceObjects?: { spaceId: string }[] }, b: PickCandidate & { spaceObjects?: { spaceId: string }[] }) =>
    Number(b.spaceObjects?.[0]?.spaceId === currentSpaceId) - Number(a.spaceObjects?.[0]?.spaceId === currentSpaceId);
  const relCandidates = allObjects.filter((o) => o.id !== objectId && !relatedIds.has(o.id)).sort(inSpaceFirst);
  const waitCandidates = allObjects
    .filter((o) => o.id !== objectId && o.type === 'TASK' && o.kind !== 'MILESTONE' && isOpen(o.status) && !blockerIds.has(o.id))
    .sort(inSpaceFirst);

  return (
    <>
      {!isDesktop && <div className={styles.overlay} onClick={() => void closeSafely()} />}
      <div className={`${styles.drawer} ${isDesktop ? styles.docked : ''}`} ref={drawerRef}>
        {/* Mục đang ở Thùng rác (mở từ trang Thùng rác) */}
        {object?.lifecycle === 'TRASH' && (
          <div className={`${styles.lifecycleBanner} ${styles.bannerTrash}`}>
            <span>Mục này đang ở trong Thùng rác</span>
            <Button size="sm" variant="outline" onClick={handleRestore}>
              Khôi phục
            </Button>
          </div>
        )}

        {/* Drawer Header */}
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            {object && (
              <span
                className={styles.typeBadge}
                style={{
                  color: TYPE_CONFIG[object.type].color,
                  backgroundColor: TYPE_CONFIG[object.type].bg,
                }}
              >
                {TYPE_CONFIG[object.type].icon}
                <span>{object.kind === 'MILESTONE' ? 'Mốc' : TYPE_CONFIG[object.type].label}</span>
              </span>
            )}
          </div>

          <div className={styles.headerRight}>
            {object?.lifecycle === 'ACTIVE' && (
              <div className={styles.moreWrap} ref={moreRef}>
                <button
                  type="button"
                  className={styles.iconBtn}
                  onClick={() => setShowMoreMenu((v) => !v)}
                  aria-label="Thao tác khác"
                  aria-haspopup="menu"
                  aria-expanded={showMoreMenu}
                  title="Chuyển sang Không gian khác, tạo bản sao…"
                >
                  <MoreHorizontal size={18} />
                </button>
                {showMoreMenu && (
                  <div className={styles.moreMenu} role="menu" aria-label="Thao tác khác">
                    <div className={styles.menuLabel}>Chuyển sang Không gian</div>
                    {availableSpaces.length === 0 ? (
                      <div className={styles.menuEmpty}>Chưa có Không gian nào khác</div>
                    ) : (
                      availableSpaces.map((s) => (
                        <button key={s.id} type="button" role="menuitem" className={styles.menuItem} onClick={() => void handleMove(s)}>
                          <span>{s.icon || '📁'}</span>
                          <span>{s.name}</span>
                        </button>
                      ))
                    )}
                    {/* Tạo bản sao (QD-47): bản gốc giữ nguyên; mặc định chép ngay ở đây */}
                    <div className={styles.menuLabel}>Tạo bản sao ở</div>
                    {copyTargets.map((s) => (
                      <button key={s.id} type="button" role="menuitem" className={styles.menuItem} aria-label={`Tạo bản sao ở «${s.name}»`} onClick={() => void handleCopy(s)}>
                        <span>{s.icon || '📁'}</span>
                        <span>{s.name}</span>
                        {s.id === currentSpaceId && <span className={styles.menuHint}>đang ở đây</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            {object?.lifecycle === 'ACTIVE' && (
              <button
                className={styles.iconBtn}
                onClick={handleTrash}
                aria-label="Xoá mục này"
                title="Xoá (hoàn tác được ngay; khôi phục ở Thùng rác trong 30 ngày)"
              >
                <Trash2 size={18} />
              </button>
            )}
            {object?.lifecycle === 'TRASH' && (
              <button
                className={styles.iconBtn}
                onClick={() => setShowDeleteConfirm(true)}
                title="Xoá vĩnh viễn"
                style={{ color: 'var(--danger)' }}
              >
                <Trash2 size={18} />
              </button>
            )}
            <button className={styles.iconBtn} onClick={() => void closeSafely()} title="Đóng (Esc)">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        {isLoading || !object ? (
          <div style={{ padding: 24, color: 'var(--text-muted)' }}>
            Đang tải thông tin chi tiết...
          </div>
        ) : (
          <div className={styles.body}>
            {/* Title */}
            <div>
              <input
                className={styles.titleInput}
                value={title}
                placeholder="Tiêu đề..."
                aria-label="Tiêu đề"
                onChange={(e) => {
                  setTitle(e.target.value);
                  setIsDirty(true);
                }}
              />
              {/* Mỗi mục thuộc đúng một Không gian; chuyển ở nút ⋯ (QD-46) */}
              {currentSpace && (
                <div className={styles.spaceLine} aria-label="Không gian của mục">
                  <span>{currentSpace.icon || '📁'}</span>
                  <span>{currentSpace.name}</span>
                </div>
              )}
            </div>

            {(milestonesOn || object.kind === 'MILESTONE') && <MilestoneField object={object} readOnly={readOnly} onSelectObject={onSelectObject} />}

            {/* Properties Grid based on Object Type */}
            <div className={styles.propsGrid}>
              {object.type === 'TASK' && (
                <>
                  <div className={styles.propItem}>
                    <label className={styles.propLabel}>Trạng thái</label>
                    <select
                      className={styles.propInput}
                      value={status}
                      onChange={(e) => {
                        const next = e.target.value as TaskStatus;
                        if (next === 'DONE' && openBlockers.length > 0) {
                          setConfirmDoneBlocked(true);
                          return;
                        }
                        setStatus(next);
                        setIsDirty(true);
                      }}
                    >
                      {STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className={styles.propItem}>
                    <label className={styles.propLabel}>Độ ưu tiên</label>
                    <select
                      className={styles.propInput}
                      value={priority}
                      onChange={(e) => {
                        setPriority(e.target.value as Priority);
                        setIsDirty(true);
                      }}
                    >
                      {PRIORITIES.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className={styles.propItem} style={{ gridColumn: 'span 2' }}>
                    <label className={styles.propLabel}>Hạn chót</label>
                    <DateTimeInput
                      value={dueDate}
                      onChange={(v) => {
                        setDueDate(v);
                        setIsDirty(true);
                      }}
                    />
                  </div>
                  <div className={styles.propItem} style={{ gridColumn: 'span 2' }}>
                    <label className={styles.propLabel}>Ước lượng thời gian (phút)</label>
                    <input
                      type="number"
                      min={1}
                      max={10080}
                      step={5}
                      className={styles.propInput}
                      placeholder="VD: 90"
                      value={estimated}
                      onChange={(e) => {
                        setEstimated(e.target.value);
                        setIsDirty(true);
                      }}
                    />
                  </div>
                </>
              )}

              {object.type === 'EVENT' && (
                <>
                  <div className={styles.propItem}>
                    <label className={styles.propLabel}>Bắt đầu</label>
                    <DateTimeInput
                      value={startAt}
                      onChange={(v) => {
                        setStartAt(v);
                        setIsDirty(true);
                      }}
                    />
                  </div>
                  <div className={styles.propItem}>
                    <label className={styles.propLabel}>Kết thúc</label>
                    <DateTimeInput
                      value={endAt}
                      onChange={(v) => {
                        setEndAt(v);
                        setIsDirty(true);
                      }}
                    />
                  </div>
                  <div className={styles.propItem}>
                    <label className={styles.propLabel}>Độ ưu tiên</label>
                    <select
                      className={styles.propInput}
                      value={priority}
                      onChange={(e) => {
                        setPriority(e.target.value as Priority);
                        setIsDirty(true);
                      }}
                    >
                      {PRIORITIES.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {object.type === 'REFERENCE' && (
                <div className={styles.propItem} style={{ gridColumn: 'span 2' }}>
                  <label className={styles.propLabel}>Đường dẫn URL</label>
                  <input
                    type="url"
                    className={styles.propInput}
                    placeholder="https://example.com"
                    value={url}
                    onChange={(e) => {
                      setUrl(e.target.value);
                      setIsDirty(true);
                    }}
                  />
                  {url && (
                    <div className={styles.urlPreview}>
                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className={styles.urlLink}
                      >
                        <ExternalLink size={12} />
                        Mở liên kết ({(() => {
                          try {
                            return new URL(url).hostname;
                          } catch {
                            return url;
                          }
                        })()})
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>

            {(object.type === 'TASK' || object.type === 'EVENT') && (
              <div className={styles.section}>
                <span className={styles.sectionTitle}>Lặp lại</span>
                <RecurrenceField
                  value={recurrence}
                  onChange={(v) => {
                    setRecurrence(v);
                    setIsDirty(true);
                  }}
                  hasDate={object.type === 'TASK' ? Boolean(dueDate) : Boolean(startAt)}
                  noun={object.type === 'TASK' ? 'công việc' : 'sự kiện'}
                />
              </div>
            )}

            {/* Mốc: các việc trong mốc và tiến độ */}
            {object.kind === 'MILESTONE' && (
              <div className={styles.section}>
                <div className={styles.childBox}>
                  <div className={styles.childHeader}>
                    <span>Việc trong mốc</span>
                    <span>
                      {childrenDone}/{childrenTotal} xong
                    </span>
                  </div>
                  <div className={styles.progressTrack}>
                    <div
                      className={styles.progressFill}
                      style={{ width: childrenTotal ? `${Math.round((childrenDone / childrenTotal) * 100)}%` : '0%' }}
                    />
                  </div>
                  {children.length === 0 && <span className={styles.emptySpaceNote}>Chưa có việc nào. Gắn việc vào mốc ở ô «Thuộc mốc» của việc.</span>}
                  {children.map((r) => (
                    <button key={r.id} type="button" className={styles.childItem} onClick={() => onSelectObject && onSelectObject(r.toObjectId)}>
                      <span>{r.toObject!.status === 'DONE' ? '✓' : r.toObject!.status === 'CANCELLED' ? '–' : '○'}</span>
                      <span>{r.toObject!.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Mô tả: không bấm là xem, bấm vào là soạn, bấm ra ngoài là xem (QD-46). Việc có thêm «Các bước». */}
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <span className={styles.sectionTitle}>{object.type === 'TASK' && object.kind !== 'MILESTONE' ? 'Mô tả và các bước' : 'Nội dung'}</span>
                {object.type === 'TASK' && steps.total > 0 && (
                  <span className={`${styles.stepCount} ${steps.done === steps.total ? styles.stepCountDone : ''}`} aria-label={`Đã xong ${steps.done} trên ${steps.total} bước`}>
                    {steps.done}/{steps.total} bước
                  </span>
                )}
              </div>
              {descEditing || !description.trim() ? (
                <div
                  onFocus={() => setDescEditing(true)}
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDescEditing(false);
                  }}
                >
                  <LinkTextarea
                    textareaRef={descRef}
                    className={styles.textarea}
                    placeholder={
                      object.type === 'TASK'
                        ? 'Mô tả việc… Gõ [[ để nhắc tới mục khác. Dòng «- [ ] …» là một bước.'
                        : 'Nhập nội dung… Gõ [[ để nhắc tới mục khác.'
                    }
                    value={description}
                    onChange={(v) => {
                      setDescription(v);
                      setIsDirty(true);
                      setDescEditing(true); // đang gõ thì giữ ô soạn (kể cả khi vừa gõ chữ đầu tiên)
                    }}
                    candidates={allObjects.map((o) => ({ id: o.id, title: o.title, type: o.type }))}
                    selfId={object.id}
                    onOpen={(id) => onSelectObject && onSelectObject(id)}
                  />
                </div>
              ) : (
                <div
                  className={styles.descView}
                  tabIndex={0}
                  role="group"
                  aria-label="Nội dung, bấm để sửa"
                  title="Bấm để sửa"
                  onClick={(e) => {
                    if ((e.target as HTMLElement).closest('a, button, input, label')) return;
                    setDescEditing(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && e.target === e.currentTarget) {
                      e.preventDefault();
                      setDescEditing(true);
                    }
                  }}
                >
                  <MarkdownView
                    text={description}
                    resolve={(t) => allObjects.find((o) => o.id !== object.id && o.title.toLowerCase() === t.toLowerCase())?.id}
                    onOpen={(id) => onSelectObject && onSelectObject(id)}
                    onToggleStep={readOnly ? undefined : handleToggleStep}
                  />
                </div>
              )}
              {object.type === 'TASK' && object.kind !== 'MILESTONE' && !readOnly && <StepAdd onAdd={handleAddStep} />}
            </div>

            {/* Đang chờ: việc này chờ việc khác xong trước (DEPENDS_ON) */}
            {object.type === 'TASK' && object.kind !== 'MILESTONE' && (
              <div className={styles.section}>
                <div className={styles.sectionHeader}>
                  <span className={styles.sectionTitle}>Đang chờ</span>
                  {!showAddWait && !readOnly && (
                    <button className={styles.addSpaceBtn} onClick={() => setShowAddWait(true)}>
                      <Plus size={14} /> Chờ việc khác
                    </button>
                  )}
                </div>
                {openBlockers.length > 0 && (
                  <div className={styles.blockedBanner}>Còn chờ {openBlockers.length} việc xong trước rồi mới làm được việc này.</div>
                )}
                {blockers.length > 0 && (
                  <div className={styles.relationsList}>
                    {blockers.map((r) => (
                      <div key={r.id} className={styles.relationItem}>
                        <div className={styles.relationMeta}>
                          <span className={styles.relationTypeBadge}>{isOpen(r.toObject!.status) ? 'Chưa xong' : 'Đã xong'}</span>
                          <button type="button" className={styles.relationTitle} onClick={() => onSelectObject && onSelectObject(r.toObjectId)}>
                            {r.toObject!.title}
                          </button>
                        </div>
                        {!readOnly && (
                          <button className={styles.spaceChipRemove} onClick={() => handleDeleteRelation(r.id)} title="Bỏ chờ việc này" aria-label={`Bỏ chờ «${r.toObject!.title}»`}>
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                {showAddWait && (
                  <ObjectPicker candidates={waitCandidates} label="Chọn việc phải xong trước" onPick={(id) => void handleAddWait(id)} onCancel={() => setShowAddWait(false)} />
                )}
                {waitingOnMe.length > 0 && (
                  <div className={styles.planNote}>
                    Xong việc này sẽ mở khoá {waitingOnMe.length} việc:{' '}
                    {waitingOnMe.map((r, i) => (
                      <React.Fragment key={r.id}>
                        {i > 0 && ', '}
                        <button type="button" className={styles.linkBtn} onClick={() => onSelectObject && onSelectObject(r.fromObjectId)}>
                          {r.fromObject!.title}
                        </button>
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>
            )}

            {object.type === 'NOTE' && reviewOn && (
              <div className={styles.section}>
                <span className={styles.sectionTitle}>Thẻ ôn tập</span>
                <NoteCards noteId={object.id} dirty={isDirty} />
              </div>
            )}

            {/* Mục liên quan: lối đi sang mục khác (ghi chú, tài liệu…). Bản đồ và nhãn chỉ ở Ghi chú, Tài liệu, Sự kiện. */}
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <span className={styles.sectionTitle}>Mục liên quan</span>
                {!showAddRelation && !readOnly && (
                  <button className={styles.addSpaceBtn} onClick={() => setShowAddRelation(true)} aria-label="Thêm mục liên quan">
                    <Plus size={14} /> Thêm
                  </button>
                )}
                {object.type === 'NOTE' && (
                  <button
                    className={styles.addSpaceBtn}
                    onClick={() => router.push(spaceUrl(currentSpaceId, `/notes?view=map&focus=${object.id}`))}
                    title="Xem các mục quanh ghi chú này trên bản đồ"
                  >
                    Xem trên bản đồ
                  </button>
                )}
              </div>

              {showAddRelation && (
                <ObjectPicker candidates={relCandidates} label="Chọn mục liên quan" onPick={(id) => void handleCreateRelation(id)} onCancel={() => setShowAddRelation(false)} />
              )}

              <div className={styles.relationsList}>
                {related.map(({ rel, otherId, title: otherTitle, kind }) => (
                  <div key={rel.id} className={styles.relationItem}>
                    <div className={styles.relationMeta}>
                      <span className={styles.relationTypeBadge}>{kind}</span>
                      <button type="button" className={styles.relationTitle} onClick={() => onSelectObject && onSelectObject(otherId)} title="Bấm để mở">
                        {otherTitle || 'Mục liên quan'}
                      </button>
                      {object.type !== 'TASK' && renderRelationLabel(rel)}
                    </div>
                    {!readOnly && (
                      <button className={styles.spaceChipRemove} onClick={() => handleDeleteRelation(rel.id)} title="Gỡ khỏi Mục liên quan" aria-label={`Gỡ «${otherTitle ?? ''}» khỏi Mục liên quan`}>
                        <X size={14} />
                      </button>
                    )}
                  </div>
                ))}
                {related.length === 0 && !showAddRelation && <span className={styles.emptySpaceNote}>Chưa có mục liên quan</span>}
              </div>
            </div>
          </div>
        )}

        {/* Drawer Footer */}
        <div className={styles.footer}>
          <div className={styles.footerLeft}>
            {saving || isDirty ? (
              <span style={{ color: 'var(--text-muted)' }}>Đang lưu…</span>
            ) : (
              <span style={{ color: 'var(--success)' }}>● Đã lưu</span>
            )}
          </div>
          <div className={styles.footerRight}>
            <Button variant="primary" size="sm" onClick={() => void closeSafely()}>
              Đóng
            </Button>
          </div>
        </div>
      </div>

      {/* Delete Permanent Confirmation */}
      <ConfirmDialog
        open={confirmDoneBlocked}
        title="Việc này đang bị chặn"
        description={`Việc này còn chờ: ${openBlockers.map((r) => r.toObject!.title).join(', ')}. Vẫn đánh dấu là đã xong?`}
        confirmLabel="Vẫn đánh dấu xong"
        onConfirm={() => {
          setStatus('DONE');
          setIsDirty(true);
          setConfirmDoneBlocked(false);
        }}
        onCancel={() => setConfirmDoneBlocked(false)}
      />
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        title="Xoá vĩnh viễn"
        message="Hành động này sẽ xoá hoàn toàn đối tượng cùng các liên kết khỏi hệ thống và không thể khôi phục. Bạn có chắc chắn muốn xoá?"
        confirmLabel="Xoá vĩnh viễn"
        cancelLabel="Hủy"
        variant="danger"
        onConfirm={handleDeletePermanent}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </>
  );
}
