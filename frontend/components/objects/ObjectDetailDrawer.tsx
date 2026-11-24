'use client';

import React, { useState, useEffect, useRef } from 'react';
import { formatMinutes, isoToLocalInput, localInputToIso, parseMinutes, shortMinutes } from '@/lib/datetime';
import {
  X,
  CheckSquare,
  FileText,
  Calendar,
  Link2,
  Layers,
  Trash2,
  Plus,
  ExternalLink,
  MoreHorizontal,
  Timer,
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
  useRecordEdit,
} from '@/hooks/useObjects';
import { useFocusOf } from '@/hooks/useStudy';
import { useSpaces } from '@/hooks/useSpaces';
import {
  useObjectRelations,
  useCreateRelation,
  useDeleteRelation,
  useUpdateRelationLabel,
} from '@/hooks/useRelations';
import MilestoneField from './MilestoneField';
import { RELATION_LABELS, ObjectRelationItem } from '@/lib/relations-api';
import MarkdownView from '@/components/knowledge/MarkdownView';
import TaskNotes from './TaskNotes';
import RecurrenceField, { RecurrenceValue } from '@/components/objects/RecurrenceField';
import { useLayout } from '@/lib/layout-context';
import { useRouter } from 'next/navigation';
import { spaceUrl } from '@/lib/space-url';
import { featureOn } from '@/lib/features';
import { joinDescription, parseSteps, withoutSteps, type StepItem } from '@/lib/steps';
import StepsCard from './StepsCard';
import AiStepsSuggest from '@/components/ai/AiSteps';
import { useColumns } from '@/hooks/useColumns';
import { columnOf, GROUP_LABEL, GROUP_ORDER } from '@/lib/columns-api';
import { useToast } from '@/components/ui/Toast';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import DateTimeInput from '@/components/ui/DateTimeInput';

interface Props {
  objectId: string | null;
  onClose: () => void;
  onSelectObject?: (id: string) => void;
  /** Mở một ghi chú (mục «Ghi chú» của việc, QD-56). Không truyền thì sang trang ghi chú. */
  onOpenNote?: (id: string) => void;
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
  DECK: {
    label: 'Bộ thẻ',
    icon: <Layers size={16} />,
    color: 'var(--tag-deck-text)',
    bg: 'var(--tag-deck-bg)',
  },
};

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: 'LOW', label: 'Thấp' },
  { value: 'MEDIUM', label: 'Trung bình' },
  { value: 'HIGH', label: 'Cao' },
  { value: 'URGENT', label: 'Khẩn cấp' },
];

/** Khi chưa tải được cột của Không gian: chọn theo nhóm (tên thống nhất với cột mặc định, QD-49). */
const STATUSES: { value: TaskStatus; label: string }[] = [
  { value: 'TODO', label: 'Cần làm' },
  { value: 'IN_PROGRESS', label: 'Đang làm' },
  { value: 'DONE', label: 'Xong' },
  { value: 'CANCELLED', label: 'Đã huỷ' },
];

interface PickCandidate {
  id: string;
  title: string;
  type: ObjectType;
}

/** Ô tìm rồi chọn một mục (dùng cho «Mục liên quan»). Enter chọn mục đầu, Esc đóng. */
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

/**
 * Khung chi tiết dùng chung cho mọi loại mục (QD-46): việc thì tập trung vào xử lý việc
 * (trạng thái, hạn, các bước); thứ của khu khác chỉ là lối đi sang (Mục liên quan).
 */
export default function ObjectDetailDrawer({
  objectId,
  onClose,
  onSelectObject,
  onOpenNote,
}: Props) {
  const { data: object, isLoading } = useObject(objectId || '');
  const recordEdit = useRecordEdit();
  // Thời gian tập trung gắn với việc (Y-05): ghi dưới ô Ước lượng khi đã có phiên
  const { data: focus } = useFocusOf(object?.type === 'TASK' ? object.id : null);
  const { data: spaces = [] } = useSpaces();
  const { isDesktop } = useLayout();
  // Máy tính: khung gắn bên cạnh trang (không tối nền, nội dung co lại) nên vẫn bấm được việc khác
  useEffect(() => {
    if (!isDesktop || !objectId) return;
    document.body.classList.add('dock-open');
    return () => document.body.classList.remove('dock-open');
  }, [isDesktop, objectId]);
  const { data: relations } = useObjectRelations(objectId || '');
  // Cột trạng thái tự đặt của Không gian chứa việc (QD-49)
  const { data: columns = [] } = useColumns(object?.type === 'TASK' ? object?.spaceObjects?.[0]?.spaceId : null);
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

  // Bộ thẻ có trang riêng ở khu Học tập (QD-66): mở bộ thẻ từ nơi khác (`?open=`, mục liên quan) là sang trang của bộ
  useEffect(() => {
    if (object?.type !== 'DECK') return;
    onClose();
    router.push(spaceUrl(object.spaceObjects?.[0]?.spaceId, `/review/decks/${object.id}`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [object?.id, object?.type]);

  // Local form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('TODO');
  /** Cột đã chọn ở ô Trạng thái; chỉ gửi lên khi người dùng chọn (columnTouched). */
  const [columnId, setColumnId] = useState<string | null>(null);
  const [columnTouched, setColumnTouched] = useState(false);
  const [priority, setPriority] = useState<Priority>('MEDIUM');
  const [dueDate, setDueDate] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [url, setUrl] = useState('');
  const [estimated, setEstimated] = useState('');
  const [recurrence, setRecurrence] = useState<RecurrenceValue | null>(null);

  // UI state
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showAddRelation, setShowAddRelation] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  /** Mô tả: không bấm là xem, bấm vào là soạn, bấm ra ngoài là xem (QD-46). */
  const [descEditing, setDescEditing] = useState(false);
  /** Chữ đang gõ ở ô mô tả, giữ nguyên dấu cách, xuống dòng ở cuối (mô tả lưu thì bỏ khoảng trắng cuối). */
  const [proseDraft, setProseDraft] = useState<string | null>(null);

  const drawerRef = useRef<HTMLDivElement>(null);
  const descRef = useRef<HTMLTextAreaElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);

  // Sync state when object loads or changes
  useEffect(() => {
    setDescEditing(false);
    setShowAddRelation(false);
    setShowMoreMenu(false);
  }, [objectId]);

  useEffect(() => {
    if (object) {
      setTitle(object.title || '');
      setDescription(object.description || '');
      setProseDraft(null);
      setStatus(object.status || 'TODO');
      setColumnId(object.columnId ?? null);
      setColumnTouched(false);
      setPriority(object.priority || 'MEDIUM');
      setDueDate(isoToLocalInput(object.dueDate));
      setStartAt(isoToLocalInput(object.startAt));
      setEndAt(isoToLocalInput(object.endAt));
      setUrl(object.url || '');
      setEstimated(shortMinutes(object.estimatedMinutes));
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
        else if (descEditing) setDescEditing(false);
        else {
          // Bỏ chọn ô đang gõ trước khi đóng: lưu nốt chữ đang gõ, và không gỡ một ô đang được chọn
          if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
          void closeRef.current();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showMoreMenu, showAddRelation, descEditing, onClose]);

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
    if (!descEditing) {
      setProseDraft(null);
      return;
    }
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
  }, [isDirty, title, description, status, columnId, priority, dueDate, startAt, endAt, url, estimated, recurrence]);

  if (!objectId) return null;

  const handleSave = async (silent = false) => {
    if (!object || !title.trim() || saving) return;
    // Ước lượng gõ tay («45p», «2h», «1h30»): không hiểu thì giữ giá trị cũ, báo một dòng
    const est = estimated.trim() ? parseMinutes(estimated) : null;
    const estOk = !estimated.trim() || (est !== null && est >= 1 && est <= 10080);
    if (!estOk) toast.error(`Chưa hiểu ước lượng «${estimated.trim()}», giữ như cũ. Gõ như 45p, 2h, 1h30`);
    // Ngày bắt đầu của việc (Dòng thời gian): không được sau hạn; sai thì chưa lưu, chờ sửa lại một trong hai ngày
    if (object.type === 'TASK') {
      const s = localInputToIso(startAt);
      const d = localInputToIso(dueDate);
      if (s && d && new Date(s).getTime() > new Date(d).getTime()) {
        toast.error('Ngày bắt đầu phải trước hoặc cùng ngày với hạn. Sửa lại một trong hai ngày.');
        return;
      }
    }
    setSaving(true);
    try {
      const payload: UpdateObjectPayload = {
        title: title.trim(),
        description: description.trim() || null,
        ...(object.type === 'TASK' && {
          status,
          ...(columnTouched && { columnId }),
          priority,
          dueDate: localInputToIso(dueDate),
          startAt: localInputToIso(startAt),
          ...(estOk && { estimatedMinutes: est }),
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
      // Hoàn tác khi sửa (Y-46): ghi đúng các trường vừa đổi vào ↶ ↷
      recordEdit(object, payload, saved);
      if (!silent) toast.success('Đã lưu thay đổi');
      if (saved.nextOccurrenceId) toast.info('Đã tạo lần lặp kế tiếp của công việc này');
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

  /** Mở ghi chú từ mục «Ghi chú» của việc: lưu nốt chỗ đang sửa, rồi theo nơi gọi hoặc sang trang ghi chú. */
  const openNote = async (noteId: string) => {
    if (isDirty && title.trim()) await handleSave(true);
    if (onOpenNote) onOpenNote(noteId);
    else router.push(spaceUrl(object?.spaceObjects?.[0]?.spaceId, `/notes/${noteId}`));
  };

  /** «Nối trên bản đồ» (QD-58, QD-65): lưu nốt chỗ đang sửa, rồi mở khu Bản đồ với việc này đang chọn, mở sẵn «＋ Nối với…». */
  const openMap = async () => {
    if (!object) return;
    if (isDirty && title.trim()) await handleSave(true);
    router.push(spaceUrl(object.spaceObjects?.[0]?.spaceId, `/map?from=${object.id}`));
  };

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

  /**
   * Mô tả và Các bước (QD-46): giao diện tách hai phần, nhưng vẫn lưu chung trong mô tả (dòng `- [ ] …` ở cuối).
   * Ô mô tả chỉ thấy phần chữ; các bước sửa ở khối riêng. Tự lưu như mọi chỗ sửa khác.
   */
  const splitSteps = object?.type === 'TASK' && object?.kind !== 'MILESTONE';
  const prose = splitSteps ? withoutSteps(description) : description;
  const stepItems: StepItem[] = splitSteps ? parseSteps(description).map(({ text, done }) => ({ text, done })) : [];
  const handleProse = (v: string) => {
    setProseDraft(v);
    setDescription(splitSteps ? joinDescription(v, stepItems) : v);
    setIsDirty(true);
    // mục khác: đang gõ thì giữ ô soạn (kể cả khi vừa gõ chữ đầu tiên); việc thì ô gõ luôn mở
    if (object?.type !== 'TASK') setDescEditing(true);
  };
  const handleSteps = (next: StepItem[]) => {
    setDescription(joinDescription(prose, next));
    setIsDirty(true);
  };
  const finishTask = () => {
    setStatus('DONE');
    setColumnId(null);
    setColumnTouched(false);
    setIsDirty(true);
  };

  const handleDeleteRelation = async (relationId: string) => {
    try {
      await deleteRelationMutation.mutateAsync(relationId);
    } catch {
      toast.error('Không gỡ được');
    }
  };

  // Việc trong Mốc (PARENT_OF chỉ còn từ Mốc tới việc, QD-46). «Đang chờ» đã bỏ (QD-48).
  const children = (relations?.outgoing ?? []).filter((r) => r.relationType === 'PARENT_OF' && r.toObject);
  const childrenDone = children.filter((r) => r.toObject!.status === 'DONE').length;
  const childrenTotal = children.filter((r) => r.toObject!.status !== 'CANCELLED').length;

  // Mục liên quan: mọi liên kết trừ Mốc
  const PLAN_TYPES = ['PARENT_OF'];
  const relKind = (rel: ObjectRelationItem, dir: 'out' | 'in') => {
    if (rel.relationType === 'SPAWNED_FROM' || rel.relationType === 'LEARNED_FROM' || rel.relationType === 'LEARN_FOR') return RELATION_LABELS[rel.relationType];
    if (rel.relationType === 'REFERENCES') return dir === 'out' ? 'Tài liệu' : 'Dùng làm tài liệu ở';
    return 'Liên quan';
  };
  const related = [
    ...(relations?.outgoing ?? [])
      .filter((r) => !PLAN_TYPES.includes(r.relationType))
      .map((r) => ({ rel: r, otherId: r.toObjectId, title: r.toObject?.title, type: r.toObject?.type, kind: relKind(r, 'out') })),
    ...(relations?.incoming ?? [])
      .filter((r) => !PLAN_TYPES.includes(r.relationType))
      .map((r) => ({ rel: r, otherId: r.fromObjectId, title: r.fromObject?.title, type: r.fromObject?.type, kind: relKind(r, 'in') })),
  ];
  const relatedIds = new Set(related.map((r) => r.otherId));
  // Việc (QD-56) và sự kiện (QD-63): ghi chú nối ở mục «Ghi chú»; liên kết khác (vd khối giờ ↔ việc) hiện ở «Liên kết khác»
  const isTask = object?.type === 'TASK';
  const isEvent = object?.type === 'EVENT';
  const withNotes = isTask || isEvent;
  const relatedShown = withNotes ? related.filter((r) => r.type !== 'NOTE') : related;

  const currentSpaceId = object?.spaceObjects?.[0]?.spaceId;
  const availableSpaces = spaces.filter((s) => s.id !== currentSpaceId && !s.archivedAt);
  const copyTargets = [...spaces.filter((s) => s.id === currentSpaceId), ...availableSpaces];
  const currentSpace = object?.spaceObjects?.[0]?.space;
  // Tính năng nhỏ chỉ hiện khi Không gian của mục đang bật (plan/12 9.D)
  const itemSpace = spaces.find((s) => s.id === currentSpaceId);
  const milestonesOn = featureOn(itemSpace?.settings, 'enableMilestones');
  const steps = { done: stepItems.filter((x) => x.done).length, total: stepItems.length };
  const readOnly = object?.lifecycle === 'TRASH';
  const inSpaceFirst = (a: PickCandidate & { spaceObjects?: { spaceId: string }[] }, b: PickCandidate & { spaceObjects?: { spaceId: string }[] }) =>
    Number(b.spaceObjects?.[0]?.spaceId === currentSpaceId) - Number(a.spaceObjects?.[0]?.spaceId === currentSpaceId);
  const relCandidates = allObjects.filter((o) => o.id !== objectId && !relatedIds.has(o.id)).sort(inSpaceFirst);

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
                    {columns.length > 0 ? (
                      // Các cột của Không gian, gom theo nhóm (QD-49)
                      <select
                        className={styles.propInput}
                        aria-label="Trạng thái"
                        value={columnOf({ status, columnId }, columns)?.id ?? ''}
                        onChange={(e) => {
                          const c = columns.find((x) => x.id === e.target.value);
                          if (!c) return;
                          setStatus(c.group);
                          setColumnId(c.id);
                          setColumnTouched(true);
                          setIsDirty(true);
                        }}
                      >
                        {GROUP_ORDER.map((g) => {
                          const list = columns.filter((c) => c.group === g);
                          return list.length > 0 ? (
                            <optgroup key={g} label={GROUP_LABEL[g]}>
                              {list.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </optgroup>
                          ) : null;
                        })}
                      </select>
                    ) : (
                      <select
                        className={styles.propInput}
                        aria-label="Trạng thái"
                        value={status}
                        onChange={(e) => {
                          setStatus(e.target.value as TaskStatus);
                          setIsDirty(true);
                        }}
                      >
                        {STATUSES.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    )}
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
                  {/* Ngày bắt đầu (24/11): không bắt buộc; có thì Dòng thời gian vẽ thanh từ ngày này tới hạn */}
                  <div className={styles.propItem} style={{ gridColumn: 'span 2' }}>
                    <label className={styles.propLabel}>Ngày bắt đầu</label>
                    <DateTimeInput
                      dateOnly
                      aria-label="Ngày bắt đầu"
                      value={startAt ? startAt.slice(0, 10) : ''}
                      onChange={(v) => {
                        setStartAt(v ? `${v}T00:00` : '');
                        setIsDirty(true);
                      }}
                    />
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
                    <label className={styles.propLabel} htmlFor="drawer-estimate">
                      Ước lượng thời gian
                    </label>
                    <input
                      id="drawer-estimate"
                      type="text"
                      className={styles.propInput}
                      placeholder="VD: 45p, 2h, 1h30"
                      value={estimated}
                      onChange={(e) => {
                        setEstimated(e.target.value);
                        setIsDirty(true);
                      }}
                      onBlur={() => {
                        const m = parseMinutes(estimated);
                        if (m) setEstimated(shortMinutes(m));
                      }}
                    />
                    {estimated.trim() && (
                      <span className={styles.propHint} aria-live="polite">
                        {parseMinutes(estimated) ? `= ${formatMinutes(parseMinutes(estimated))}` : 'Chưa hiểu: gõ như 45p, 2h, 1h30'}
                      </span>
                    )}
                    {focus && focus.minutes > 0 && (
                      <span className={styles.focusLine} title="Cộng các phiên Tập trung đã chọn việc này">
                        <Timer size={13} aria-hidden="true" /> Đã tập trung {formatMinutes(focus.minutes)} ({focus.sessions} phiên)
                      </span>
                    )}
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

            {/* Mô tả: ô viết to.
                Việc: chỉ để soạn (ô gõ thường, luôn sửa được, không có [[ ]]; Kho ý tưởng Y-51).
                Mục khác: trống thì gõ luôn; có chữ thì xem, bấm để sửa, bấm ra ngoài là xem. */}
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <span className={styles.sectionTitle}>{object.type === 'TASK' ? 'Mô tả' : 'Nội dung'}</span>
              </div>
              {object.type === 'TASK' ? (
                <textarea
                  ref={descRef}
                  className={`${styles.textarea} ${styles.descBox}`}
                  placeholder="Viết mô tả cho việc này…"
                  aria-label="Mô tả"
                  value={proseDraft ?? prose}
                  readOnly={readOnly}
                  onChange={(e) => handleProse(e.target.value)}
                  onBlur={() => setProseDraft(null)}
                />
              ) : descEditing || !prose.trim() ? (
                <div
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDescEditing(false);
                  }}
                >
                  <textarea
                    ref={descRef}
                    className={`${styles.textarea} ${styles.descBox}`}
                    placeholder="Nhập nội dung…"
                    aria-label="Nội dung"
                    value={proseDraft ?? prose}
                    onChange={(e) => handleProse(e.target.value)}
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
                  <MarkdownView text={prose} />
                </div>
              )}
            </div>

            {/* Các bước: khối riêng, hai chế độ tick / sửa (QD-46, QD-50) */}
            {splitSteps && (
              <div className={styles.section}>
                <StepsCard
                  key={object.id}
                  steps={stepItems}
                  onChange={handleSteps}
                  readOnly={readOnly}
                  onFinish={status !== 'DONE' && !readOnly ? finishTask : undefined}
                  header={
                    <>
                      <span className={styles.sectionTitle}>Các bước</span>
                      {steps.total > 0 && (
                        <span className={`${styles.stepCount} ${steps.done === steps.total ? styles.stepCountDone : ''}`} aria-label={`Đã xong ${steps.done} trên ${steps.total} bước`}>
                          {steps.done}/{steps.total} bước
                        </span>
                      )}
                    </>
                  }
                />
                {/* ✨ Gợi ý các bước (Y-33): chỉ hiện khi máy chủ đã bật AI */}
                {!readOnly && (
                  <AiStepsSuggest
                    objectId={object.id}
                    beforeAsk={isDirty && title.trim() ? () => handleSave(true) : undefined}
                    onAdd={(add) => handleSteps([...stepItems, ...add.map((text) => ({ text, done: false }))])}
                  />
                )}
              </div>
            )}

            {/* Việc, sự kiện: mục «Ghi chú» (nối với ghi chú, QD-56, QD-63) */}
            {withNotes && (
              <div className={styles.section}>
                <div className={styles.sectionHeader}>
                  <span className={styles.sectionTitle}>Ghi chú</span>
                </div>
                <TaskNotes
                  taskId={object.id}
                  taskTitle={title || object.title}
                  itemType={isEvent ? 'EVENT' : 'TASK'}
                  spaceId={currentSpaceId}
                  readOnly={readOnly}
                  onOpenNote={openNote}
                  onOpenMap={isTask && currentSpaceId ? openMap : undefined}
                />
              </div>
            )}

            {/* Mục liên quan: lối đi sang mục khác (tài liệu, sự kiện…). Việc chỉ còn xem / gỡ liên kết cũ («Liên kết khác»); chọn thêm làm ở khu đó. */}
            {(!withNotes || relatedShown.length > 0) && (
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <span className={styles.sectionTitle}>{withNotes ? 'Liên kết khác' : 'Mục liên quan'}</span>
                {!withNotes && !showAddRelation && !readOnly && (
                  <button className={styles.addSpaceBtn} onClick={() => setShowAddRelation(true)} aria-label="Thêm mục liên quan">
                    <Plus size={14} /> Thêm
                  </button>
                )}
              </div>

              {showAddRelation && !withNotes && (
                <ObjectPicker candidates={relCandidates} label="Chọn mục liên quan" onPick={(id) => void handleCreateRelation(id)} onCancel={() => setShowAddRelation(false)} />
              )}

              <div className={styles.relationsList}>
                {relatedShown.map(({ rel, otherId, title: otherTitle, kind }) => (
                  <div key={rel.id} className={styles.relationItem}>
                    <div className={styles.relationMeta}>
                      <span className={styles.relationTypeBadge}>{kind}</span>
                      <button type="button" className={styles.relationTitle} onClick={() => onSelectObject && onSelectObject(otherId)} title="Bấm để mở">
                        {otherTitle || 'Mục liên quan'}
                      </button>
                      {object.type !== 'TASK' && renderRelationLabel(rel)}
                    </div>
                    {!readOnly && (
                      <button className={styles.spaceChipRemove} onClick={() => handleDeleteRelation(rel.id)} title="Gỡ liên kết" aria-label={`Gỡ «${otherTitle ?? ''}» khỏi Mục liên quan`}>
                        <X size={14} />
                      </button>
                    )}
                  </div>
                ))}
                {relatedShown.length === 0 && !showAddRelation && <span className={styles.emptySpaceNote}>Chưa có mục liên quan</span>}
              </div>
            </div>
            )}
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
