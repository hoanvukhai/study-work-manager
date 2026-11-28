'use client';

import React, { useState, useEffect, useRef } from 'react';
import { formatMinutes, isoToLocalInput, localDateKey, localInputToIso } from '@/lib/datetime';
import {
  X,
  Check,
  ChevronDown,
  CheckSquare,
  FileText,
  Calendar,
  Layers,
  Trash2,
  Plus,
  Copy,
  FolderInput,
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
import type { ObjectRelationItem } from '@/lib/relations-api';
import TaskNotes from './TaskNotes';
import RecurrenceField, { RecurrenceValue } from '@/components/objects/RecurrenceField';
import { useLayout } from '@/lib/layout-context';
import { useRouter } from 'next/navigation';
import { spaceUrl } from '@/lib/space-url';
import type { StepItem } from '@/lib/steps';
import StepsCard from './StepsCard';
import { useAiOptional } from '@/components/ai/AiProvider';
import { useColumns } from '@/hooks/useColumns';
import { columnOf, GROUP_LABEL, GROUP_ORDER } from '@/lib/columns-api';
import { useToast } from '@/components/ui/Toast';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import PopMenu from '@/components/ui/PopMenu';
import SpacePickerList from '@/components/spaces/SpacePickerList';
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
  DECK: {
    label: 'Bộ thẻ',
    icon: <Layers size={16} />,
    color: 'var(--tag-deck-text)',
    bg: 'var(--tag-deck-bg)',
  },
};

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: 'URGENT', label: 'Khẩn cấp' },
  { value: 'HIGH', label: 'Cao' },
  { value: 'MEDIUM', label: 'Trung bình' },
  { value: 'LOW', label: 'Thấp' },
];

/** Khi chưa tải được cột của Không gian: chọn theo nhóm (ẩn Đã huỷ khỏi thao tác tay, chỉ giữ khi mục cũ đã mang trạng thái đó). */
const STATUSES: { value: TaskStatus; label: string }[] = [
  { value: 'TODO', label: 'Cần làm' },
  { value: 'IN_PROGRESS', label: 'Đang làm' },
  { value: 'DONE', label: 'Xong' },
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
  const ai = useAiOptional();
  const aiRef = useRef(ai);
  aiRef.current = ai;
  const keepAiContextOnCloseRef = useRef(false);

  // Tương tác loại trừ lẫn nhau ở mép phải: mở Khung chi tiết thì tự đóng Ngăn Trợ lý AI
  useEffect(() => {
    if (!objectId) return;
    aiRef.current?.closeAi();
  }, [objectId]);

  // Báo cho Trợ lý AI biết mục đang mở trong khung chi tiết; nếu đóng khung để chuyển sang mở AI thì giữ lại chip ngữ cảnh
  useEffect(() => {
    if (!aiRef.current || !object || (object.type !== 'TASK' && object.type !== 'EVENT')) return;
    keepAiContextOnCloseRef.current = false;
    aiRef.current.setActiveObject({ id: object.id, type: object.type, title: object.title });
    return () => {
      if (!keepAiContextOnCloseRef.current) {
        aiRef.current?.setActiveObject(null);
      }
    };
  }, [object?.id, object?.type, object?.title]);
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

  // Bộ thẻ có trang riêng ở khu Học tập (QD-66), ghi chú có trang viết riêng (QD-53, QD-76: không còn nội dung trong khung này):
  // mở một trong hai từ nơi khác (`?open=`, mục liên quan) là sang đúng trang của nó
  useEffect(() => {
    if (object?.type !== 'DECK' && object?.type !== 'NOTE') return;
    onClose();
    router.push(spaceUrl(object.spaceObjects?.[0]?.spaceId, object.type === 'DECK' ? `/review/decks/${object.id}` : `/notes/${object.id}`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [object?.id, object?.type]);

  // Local form state
  const [title, setTitle] = useState('');
  /** Các bước của việc (QD-76); chỉ Việc thường (không phải Mốc) dùng. */
  const [stepItems, setStepItems] = useState<StepItem[]>([]);
  const [status, setStatus] = useState<TaskStatus>('TODO');
  /** Cột đã chọn ở ô Trạng thái; chỉ gửi lên khi người dùng chọn (columnTouched). */
  const [columnId, setColumnId] = useState<string | null>(null);
  const [columnTouched, setColumnTouched] = useState(false);
  const [priority, setPriority] = useState<Priority>('MEDIUM');
  const [dueDate, setDueDate] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [recurrence, setRecurrence] = useState<RecurrenceValue | null>(null);

  // UI state
  const [showAddRelation, setShowAddRelation] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [openPropMenu, setOpenPropMenu] = useState<'status' | 'priority' | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const drawerRef = useRef<HTMLDivElement>(null);
  const statusAnchorRef = useRef<HTMLDivElement>(null);
  const priorityAnchorRef = useRef<HTMLDivElement>(null);
  const relationPickerRef = useRef<HTMLDivElement>(null);
  const hadInnerLayerOnDownRef = useRef(false);

  // Sync state when object loads or changes
  useEffect(() => {
    setShowAddRelation(false);
    setOpenPropMenu(null);
  }, [objectId]);

  useEffect(() => {
    if (!openPropMenu) return;
    const onDown = (e: MouseEvent) => {
      const activeRef = openPropMenu === 'status' ? statusAnchorRef : priorityAnchorRef;
      if (activeRef.current?.contains(e.target as Node | null)) return;
      setOpenPropMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpenPropMenu(null);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [openPropMenu]);

  useEffect(() => {
    if (!showAddRelation) return;
    const onDown = (e: MouseEvent) => {
      if (relationPickerRef.current?.contains(e.target as Node | null)) return;
      setShowAddRelation(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [showAddRelation]);

  useEffect(() => {
    if (object) {
      setTitle(object.title || '');
      setStepItems(object.steps ?? []);
      setStatus(object.status || 'TODO');
      setColumnId(object.columnId ?? null);
      setColumnTouched(false);
      setPriority(object.priority || 'MEDIUM');
      setDueDate(isoToLocalInput(object.dueDate));
      setStartAt(isoToLocalInput(object.startAt));
      setEndAt(isoToLocalInput(object.endAt));
      setRecurrence(object.recurrence ?? null);
      setIsDirty(false);
    }
  }, [object]);

  const closeRef = useRef<() => Promise<void>>(async () => undefined);
  const currentObjectIdRef = useRef(objectId);
  currentObjectIdRef.current = objectId;

  const openPropMenuRef = useRef(openPropMenu);
  openPropMenuRef.current = openPropMenu;
  const showAddRelationRef = useRef(showAddRelation);
  showAddRelationRef.current = showAddRelation;
  const editingLabelIdRef = useRef(editingLabelId);
  editingLabelIdRef.current = editingLabelId;

  /** Trả về ô nhập chữ/số/ngày đang giữ con trỏ nhấp nháy bên trong Khung chi tiết (Tiêu đề, Các bước, Hạn chót, Khoảng lặp…). */
  const getFocusedInputInsideDrawer = (): HTMLElement | null => {
    const active = document.activeElement;
    if (!(active instanceof HTMLElement) || !drawerRef.current?.contains(active)) return null;
    if (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable) {
      if (active instanceof HTMLInputElement && (active.type === 'checkbox' || active.type === 'radio')) {
        return null;
      }
      return active;
    }
    return null;
  };

  /** Kiểm tra xem bên trong Khung chi tiết có đang mở bất kỳ Popover / Bảng lịch nào hoặc đang đặt con trỏ sửa ô chữ nào không. */
  const hasOpenInnerLayer = () =>
    Boolean(
      openPropMenuRef.current ||
        showAddRelationRef.current ||
        editingLabelIdRef.current ||
        document.querySelector(
          '[data-modal-dialog], [role="dialog"], [role="alertdialog"], [role="menu"], [data-calendar-popover], [data-inner-popover]',
        ) ||
        drawerRef.current?.querySelector('input[aria-label="Bước mới"]') ||
        getFocusedInputInsideDrawer(),
    );

  // Máy tính: bấm nhả chuột tại chỗ vào vùng trống bên ngoài khung thì tắt lớp con / thoát ô đang sửa trước; lần bấm sau mới tự lưu & đóng khung
  useEffect(() => {
    if (!isDesktop || !objectId) return;
    let downInfo: { x: number; y: number; inside: boolean; hadInnerLayer: boolean } | null = null;

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) {
        downInfo = null;
        return;
      }
      const t = e.target as Node | null;
      downInfo = {
        x: e.clientX,
        y: e.clientY,
        inside: !!(t && drawerRef.current?.contains(t)),
        hadInnerLayer: hasOpenInnerLayer(),
      };
    };

    const onMouseUp = (e: MouseEvent) => {
      const start = downInfo;
      downInfo = null;
      if (!start || start.inside || e.button !== 0) return;
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 5) return;
      if (document.querySelector('[data-modal-dialog], [role="alertdialog"]')) return;

      // Nếu lúc bắt đầu bấm đang mở Popover / Lịch hoặc đang đặt con trỏ sửa Tiêu đề / Các bước / Ngày giờ, cú click 1 chỉ đóng Popover hoặc chốt thoát ô sửa đó
      if (start.hadInnerLayer) {
        const stillFocused = getFocusedInputInsideDrawer();
        if (stillFocused) stillFocused.blur();
        return;
      }

      const el = e.target instanceof Element ? e.target : null;
      if (!el || drawerRef.current?.contains(el)) return;
      if (
        el.closest(
          'button, a, input, select, textarea, label, [role="button"], [role="tab"], [role="menu"], [role="menuitem"], [role="option"], [role="checkbox"], [role="dialog"], [role="alertdialog"], [role="listbox"], [role="status"], [data-card-id], [data-modal-dialog], [data-calendar-popover]',
        )
      ) {
        return;
      }

      if (document.activeElement instanceof HTMLElement && drawerRef.current?.contains(document.activeElement)) {
        document.activeElement.blur();
      }
      void closeRef.current();
    };

    document.addEventListener('mousedown', onMouseDown, true);
    document.addEventListener('mouseup', onMouseUp, true);
    return () => {
      document.removeEventListener('mousedown', onMouseDown, true);
      document.removeEventListener('mouseup', onMouseUp, true);
    };
  }, [isDesktop, objectId]);

  // Tự đóng khung chi tiết khi người dùng mở Trợ lý AI hoặc chuyển tab chế độ xem
  useEffect(() => {
    if (!objectId) return;
    const onExternalClose = (ev: Event) => {
      const detail = (ev as CustomEvent<{ keepAiContext?: boolean }>).detail;
      if (detail?.keepAiContext) keepAiContextOnCloseRef.current = true;
      if (document.activeElement instanceof HTMLElement && drawerRef.current?.contains(document.activeElement)) {
        document.activeElement.blur();
      }
      void closeRef.current();
    };
    window.addEventListener('orbit:close-detail-drawer', onExternalClose);
    return () => window.removeEventListener('orbit:close-detail-drawer', onExternalClose);
  }, [objectId]);

  // Handle ESC key to close layer by layer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.querySelector('[data-modal-dialog], [role="menu"], [data-calendar-popover]')) return;
        const focusedInput = getFocusedInputInsideDrawer();
        if (focusedInput) {
          e.stopPropagation();
          focusedInput.blur();
          return;
        }
        if (showAddRelation) setShowAddRelation(false);
        else {
          if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
          void closeRef.current();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showAddRelation, onClose]);

  // Tự lưu 800ms sau khi ngừng sửa (spec/09: một kiểu lưu duy nhất). Dùng ref để luôn gọi bản handleSave mới nhất.
  const saveRef = useRef<(silent?: boolean) => Promise<void>>(async () => undefined);
  useEffect(() => {
    if (!isDirty || !title.trim()) return;
    const t = setTimeout(() => void saveRef.current(true), 800);
    return () => clearTimeout(t);
  }, [isDirty, title, stepItems, status, columnId, priority, dueDate, startAt, endAt, recurrence]);

  if (!objectId) return null;

  /** Việc có «Các bước» (QD-76). */
  const splitSteps = object?.type === 'TASK';

  const handleSave = async (silent = false) => {
    if (!object || !title.trim() || saving) return;
    setSaving(true);
    try {
      const payload: UpdateObjectPayload = {
        title: title.trim(),
        ...(splitSteps && { steps: stepItems }),
        ...(object.type === 'TASK' && {
          status,
          ...(columnTouched && { columnId }),
          priority,
          dueDate: localInputToIso(dueDate),
        }),
        ...((object.type === 'TASK' || object.type === 'EVENT') && { recurrence }),
        ...(object.type === 'EVENT' && {
          priority,
          startAt: localInputToIso(startAt),
          endAt: localInputToIso(endAt),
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
    const closingId = objectId;
    if (isDirty && title.trim()) await handleSave(true);
    if (currentObjectIdRef.current === closingId) onClose();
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

  /** Chuyển sang Không gian khác: không hỏi, có Hoàn tác (QD-46). */
  const handleMove = async (target: { id: string; name: string }) => {
    if (!object) return;
    const fromSpaceId = object.spaceObjects?.[0]?.spaceId;
    if (!fromSpaceId) return;
    if (isDirty && title.trim()) await handleSave(true);
    await moveWithUndo({ id: object.id, title: title.trim() || object.title, fromSpaceId }, target);
  };

  /** Tạo bản sao (QD-47) ở Không gian đã chọn; bản gốc giữ nguyên. Lưu nốt chỗ đang sửa để bản sao có đủ. */
  const handleCopy = async (target: { id: string; name: string }) => {
    if (!object) return;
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

  /** «Nối trên bản đồ» (QD-58, QD-65, QD-78): lưu nốt chỗ đang sửa, rồi mở khu Bản đồ ở chế độ nối với mục này. */
  const openMap = async () => {
    if (!object) return;
    if (isDirty && title.trim()) await handleSave(true);
    onClose();
    router.push(spaceUrl(object.spaceObjects?.[0]?.spaceId, `/map?from=${object.id}`));
  };

  /** «＋ Ghi chú mới» (QD-78): lưu nốt chỗ đang sửa, rồi sang trang viết ghi chú trống, nối sẵn với mục này. */
  const newNote = async () => {
    if (!object) return;
    if (isDirty && title.trim()) await handleSave(true);
    onClose();
    router.push(spaceUrl(object.spaceObjects?.[0]?.spaceId, `/notes/new?for=${object.id}`));
  };

  /** Tạo Sơ đồ tư duy / Bảng vẽ mới nối sẵn với mục này. */
  const newDiagram = async (mode: 'mindmap' | 'whiteboard') => {
    if (!object) return;
    if (isDirty && title.trim()) await handleSave(true);
    onClose();
    router.push(spaceUrl(object.spaceObjects?.[0]?.spaceId, `/notes/new?for=${object.id}&kind=diagram&mode=${mode}`));
  };

  /** «Xem tất cả» (G-1): sang khu Ghi chú, lọc theo mục này. */
  const viewNotes = async () => {
    if (!object) return;
    if (isDirty && title.trim()) await handleSave(true);
    onClose();
    router.push(spaceUrl(object.spaceObjects?.[0]?.spaceId, `/notes?task=${object.id}`));
  };

  /** Mục liên quan: chỉ còn liên kết thường `RELATES_TO` (QD-84). */
  const handleCreateRelation = async (targetId: string) => {
    if (!object) return;
    try {
      await createRelationMutation.mutateAsync({
        fromObjectId: object.id,
        toObjectId: targetId,
        relationType: 'RELATES_TO',
      });
      setShowAddRelation(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thêm được mục liên quan');
    }
  };

  /**
   * Các bước (QD-46, QD-76): cột `steps` riêng của việc (không còn mô tả). Chỉ Việc thường có, Mốc không.
   * Tự lưu như mọi chỗ sửa khác.
   */
  const handleSteps = (next: StepItem[]) => {
    setStepItems(next);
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

  const related = [
    ...(relations?.outgoing ?? [])
      .map((r) => ({ rel: r, otherId: r.toObjectId, title: r.toObject?.title, type: r.toObject?.type, kind: 'Liên quan' })),
    ...(relations?.incoming ?? [])
      .map((r) => ({ rel: r, otherId: r.fromObjectId, title: r.fromObject?.title, type: r.fromObject?.type, kind: 'Liên quan' })),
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
  const steps = { done: stepItems.filter((x) => x.done).length, total: stepItems.length };
  const readOnly = object?.lifecycle === 'TRASH';
  const inSpaceFirst = (a: PickCandidate & { spaceObjects?: { spaceId: string }[] }, b: PickCandidate & { spaceObjects?: { spaceId: string }[] }) =>
    Number(b.spaceObjects?.[0]?.spaceId === currentSpaceId) - Number(a.spaceObjects?.[0]?.spaceId === currentSpaceId);
  const relCandidates = allObjects.filter((o) => o.id !== objectId && !relatedIds.has(o.id)).sort(inSpaceFirst);

  return (
    <>
      {!isDesktop && (
        <div
          className={styles.overlay}
          onMouseDownCapture={() => {
            hadInnerLayerOnDownRef.current = hasOpenInnerLayer();
          }}
          onClick={() => {
            if (hadInnerLayerOnDownRef.current) {
              hadInnerLayerOnDownRef.current = false;
              const stillFocused = getFocusedInputInsideDrawer();
              if (stillFocused) stillFocused.blur();
              return;
            }
            void closeSafely();
          }}
        />
      )}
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
                <span>{TYPE_CONFIG[object.type].label}</span>
              </span>
            )}
          </div>

          <div className={styles.headerRight}>
            {object?.lifecycle === 'ACTIVE' && (
              <PopMenu
                label="Thao tác khác"
                className={styles.iconBtn}
                width={248}
                items={[
                  {
                    label: 'Chuyển sang Không gian',
                    icon: <FolderInput size={14} />,
                    disabled: availableSpaces.length === 0,
                    hint: availableSpaces.length === 0 ? 'chưa có' : undefined,
                    submenuTitle: 'Chuyển sang Không gian',
                    submenuRender:
                      availableSpaces.length > 0
                        ? (close) => (
                            <SpacePickerList
                              spaces={availableSpaces}
                              ariaLabelPrefix="Chuyển sang"
                              onSelect={(s) => {
                                close();
                                void handleMove(s);
                              }}
                            />
                          )
                        : undefined,
                  },
                  {
                    label: 'Tạo bản sao ở…',
                    icon: <Copy size={14} />,
                    submenuTitle: 'Tạo bản sao ở',
                    submenuRender: (close) => (
                      <SpacePickerList
                        spaces={copyTargets}
                        pinFirstId={currentSpaceId}
                        ariaLabelPrefix="Tạo bản sao ở"
                        hintFor={(s) => (s.id === currentSpaceId ? 'đang ở đây' : undefined)}
                        onSelect={(s) => {
                          close();
                          void handleCopy(s);
                        }}
                      />
                    ),
                  },
                ]}
              />
            )}
            {object?.lifecycle === 'ACTIVE' && (
              <button
                className={styles.iconBtn}
                onClick={handleTrash}
                aria-label="Xoá mục này"
                title={
                  object.type === 'TASK' || object.type === 'EVENT'
                    ? 'Xoá (hoàn tác được ngay bằng ↶ hoặc Ctrl+Z)'
                    : 'Xoá (hoàn tác được ngay; khôi phục ở Thùng rác Không gian trong 30 ngày)'
                }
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

            {/* Properties Grid based on Object Type */}
            <div className={styles.propsGrid}>
              {object.type === 'TASK' &&
                (() => {
                  const activeCol = columns.length > 0 ? columnOf({ status, columnId }, columns) : undefined;
                  const activeGroup: TaskStatus = activeCol?.group ?? status;
                  const activeStatusLabel =
                    columns.length > 0
                      ? activeCol?.name ?? GROUP_LABEL[status]
                      : STATUSES.find((s) => s.value === status)?.label ?? 'Đã huỷ';
                  const visibleGroups = GROUP_ORDER.filter((g) => g !== 'CANCELLED' || status === 'CANCELLED');
                  const hasMultiSubCols = columns.some(
                    (c) => columns.filter((x) => x.group === c.group && (x.group !== 'CANCELLED' || status === 'CANCELLED')).length > 1,
                  );

                  const now = new Date();
                  const toMon = (8 - now.getDay()) % 7 || 7;
                  const quickDues = [
                    { label: 'Hôm nay', day: localDateKey(now) },
                    { label: 'Ngày mai', day: localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)) },
                    { label: 'Đầu tuần sau', day: localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + toMon)) },
                  ];
                  const activeDueDay = dueDate.slice(0, 10);

                  return (
                    <>
                      <div className={styles.propItem}>
                        <label className={styles.propLabel}>Trạng thái</label>
                        <div ref={statusAnchorRef} className={styles.selectAnchor}>
                          <button
                            type="button"
                            aria-label="Trạng thái"
                            aria-haspopup="menu"
                            aria-expanded={openPropMenu === 'status'}
                            disabled={readOnly}
                            className={`${styles.selectTrigger} ${
                              activeGroup === 'DONE'
                                ? styles.selectTriggerDone
                                : activeGroup === 'IN_PROGRESS'
                                  ? styles.selectTriggerProgress
                                  : ''
                            }`}
                            onClick={() => setOpenPropMenu((cur) => (cur === 'status' ? null : 'status'))}
                          >
                            <span className={`${styles.dot} ${styles[`statusDot${activeGroup}`]}`} aria-hidden="true" />
                            <span className={styles.selectTriggerLabel}>{activeStatusLabel}</span>
                            <ChevronDown
                              size={14}
                              className={`${styles.selectCaret} ${openPropMenu === 'status' ? styles.selectCaretOpen : ''}`}
                              aria-hidden="true"
                            />
                          </button>

                          {openPropMenu === 'status' && (
                            <div className={styles.selectPopover} role="menu" aria-label="Chọn trạng thái">
                              {columns.length > 0
                                ? visibleGroups.map((g, gIdx) => {
                                    const list = columns.filter((c) => c.group === g);
                                    if (list.length === 0) return null;
                                    return (
                                      <React.Fragment key={g}>
                                        {hasMultiSubCols && (
                                          <div className={`${styles.selectGroupLabel} ${gIdx > 0 ? styles.selectGroupSep : ''}`}>
                                            {GROUP_LABEL[g]}
                                          </div>
                                        )}
                                        {list.map((c) => {
                                          const current = activeCol?.id === c.id;
                                          return (
                                            <button
                                              key={c.id}
                                              type="button"
                                              role="menuitem"
                                              className={`${styles.selectOption} ${current ? styles.selectOptionCurrent : ''}`}
                                              onClick={() => {
                                                setStatus(c.group);
                                                setColumnId(c.id);
                                                setColumnTouched(true);
                                                setIsDirty(true);
                                                setOpenPropMenu(null);
                                              }}
                                            >
                                              <span className={`${styles.dot} ${styles[`statusDot${c.group}`]}`} aria-hidden="true" />
                                              <span className={styles.selectOptionLabel}>{c.name}</span>
                                              {current && <Check size={14} className={styles.selectCheck} aria-hidden="true" />}
                                            </button>
                                          );
                                        })}
                                      </React.Fragment>
                                    );
                                  })
                                : [...STATUSES, ...(status === 'CANCELLED' ? [{ value: 'CANCELLED' as TaskStatus, label: 'Đã huỷ' }] : [])].map((s) => {
                                    const current = status === s.value;
                                    return (
                                      <button
                                        key={s.value}
                                        type="button"
                                        role="menuitem"
                                        className={`${styles.selectOption} ${current ? styles.selectOptionCurrent : ''}`}
                                        onClick={() => {
                                          setStatus(s.value);
                                          setIsDirty(true);
                                          setOpenPropMenu(null);
                                        }}
                                      >
                                        <span className={`${styles.dot} ${styles[`statusDot${s.value}`]}`} aria-hidden="true" />
                                        <span className={styles.selectOptionLabel}>{s.label}</span>
                                        {current && <Check size={14} className={styles.selectCheck} aria-hidden="true" />}
                                      </button>
                                    );
                                  })}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className={styles.propItem}>
                        <label className={styles.propLabel}>Độ ưu tiên</label>
                        <div ref={priorityAnchorRef} className={styles.selectAnchor}>
                          <button
                            type="button"
                            aria-label="Độ ưu tiên"
                            aria-haspopup="menu"
                            aria-expanded={openPropMenu === 'priority'}
                            disabled={readOnly}
                            className={`${styles.selectTrigger} ${
                              priority === 'URGENT' ? styles.selectTriggerUrgent : priority === 'HIGH' ? styles.selectTriggerHigh : ''
                            }`}
                            onClick={() => setOpenPropMenu((cur) => (cur === 'priority' ? null : 'priority'))}
                          >
                            <span className={`${styles.dot} ${styles[`prioDot${priority}`]}`} aria-hidden="true" />
                            <span className={styles.selectTriggerLabel}>
                              {PRIORITIES.find((p) => p.value === priority)?.label ?? 'Trung bình'}
                            </span>
                            <ChevronDown
                              size={14}
                              className={`${styles.selectCaret} ${openPropMenu === 'priority' ? styles.selectCaretOpen : ''}`}
                              aria-hidden="true"
                            />
                          </button>

                          {openPropMenu === 'priority' && (
                            <div className={styles.selectPopover} role="menu" aria-label="Chọn độ ưu tiên">
                              {PRIORITIES.map((p) => {
                                const current = priority === p.value;
                                return (
                                  <button
                                    key={p.value}
                                    type="button"
                                    role="menuitem"
                                    className={`${styles.selectOption} ${current ? styles.selectOptionCurrent : ''}`}
                                    onClick={() => {
                                      setPriority(p.value);
                                      setIsDirty(true);
                                      setOpenPropMenu(null);
                                    }}
                                  >
                                    <span className={`${styles.dot} ${styles[`prioDot${p.value}`]}`} aria-hidden="true" />
                                    <span className={styles.selectOptionLabel}>{p.label}</span>
                                    {current && <Check size={14} className={styles.selectCheck} aria-hidden="true" />}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className={styles.propItem} style={{ gridColumn: '1 / -1' }}>
                        <label className={styles.propLabel}>Hạn chót</label>
                        <DateTimeInput
                          clearable
                          disabled={readOnly}
                          aria-label="Hạn chót"
                          value={dueDate}
                          onChange={(v) => {
                            setDueDate(v);
                            setIsDirty(true);
                          }}
                        />
                        {!readOnly && (
                          <div className={styles.dueQuickRow} role="group" aria-label="Chọn nhanh hạn chót">
                            {quickDues.map((qItem) => {
                              const activeDay = activeDueDay === qItem.day;
                              return (
                                <button
                                  key={qItem.label}
                                  type="button"
                                  className={`${styles.dueQuickPill} ${activeDay ? styles.dueQuickPillActive : ''}`}
                                  onClick={() => {
                                    const timePart = dueDate.length >= 16 ? dueDate.slice(11, 16) : '23:59';
                                    setDueDate(`${qItem.day}T${timePart}`);
                                    setIsDirty(true);
                                  }}
                                >
                                  {qItem.label}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        {focus && focus.minutes > 0 && (
                          <span className={styles.focusLine} title="Cộng các phiên Tập trung đã chọn việc này">
                            <Timer size={13} aria-hidden="true" /> Đã tập trung {formatMinutes(focus.minutes)} ({focus.sessions} phiên)
                          </span>
                        )}
                      </div>
                    </>
                  );
                })()}

              {object.type === 'EVENT' && (
                <>
                  <div className={styles.propItem}>
                    <label className={styles.propLabel}>Bắt đầu</label>
                    <DateTimeInput
                      clearable
                      disabled={readOnly}
                      aria-label="Bắt đầu"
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
                      clearable
                      disabled={readOnly}
                      aria-label="Kết thúc"
                      value={endAt}
                      onChange={(v) => {
                        setEndAt(v);
                        setIsDirty(true);
                      }}
                    />
                  </div>
                  <div className={styles.propItem}>
                    <label className={styles.propLabel}>Độ ưu tiên</label>
                    <div ref={priorityAnchorRef} className={styles.selectAnchor}>
                      <button
                        type="button"
                        aria-label="Độ ưu tiên"
                        aria-haspopup="menu"
                        aria-expanded={openPropMenu === 'priority'}
                        disabled={readOnly}
                        className={`${styles.selectTrigger} ${
                          priority === 'URGENT' ? styles.selectTriggerUrgent : priority === 'HIGH' ? styles.selectTriggerHigh : ''
                        }`}
                        onClick={() => setOpenPropMenu((cur) => (cur === 'priority' ? null : 'priority'))}
                      >
                        <span className={`${styles.dot} ${styles[`prioDot${priority}`]}`} aria-hidden="true" />
                        <span className={styles.selectTriggerLabel}>
                          {PRIORITIES.find((p) => p.value === priority)?.label ?? 'Trung bình'}
                        </span>
                        <ChevronDown
                          size={14}
                          className={`${styles.selectCaret} ${openPropMenu === 'priority' ? styles.selectCaretOpen : ''}`}
                          aria-hidden="true"
                        />
                      </button>

                      {openPropMenu === 'priority' && (
                        <div className={styles.selectPopover} role="menu" aria-label="Chọn độ ưu tiên">
                          {PRIORITIES.map((p) => {
                            const current = priority === p.value;
                            return (
                              <button
                                key={p.value}
                                type="button"
                                role="menuitem"
                                className={`${styles.selectOption} ${current ? styles.selectOptionCurrent : ''}`}
                                onClick={() => {
                                  setPriority(p.value);
                                  setIsDirty(true);
                                  setOpenPropMenu(null);
                                }}
                              >
                                <span className={`${styles.dot} ${styles[`prioDot${p.value}`]}`} aria-hidden="true" />
                                <span className={styles.selectOptionLabel}>{p.label}</span>
                                {current && <Check size={14} className={styles.selectCheck} aria-hidden="true" />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {(object.type === 'TASK' || object.type === 'EVENT') && (
              <div className={styles.section}>
                <span className={styles.sectionTitle}>Lặp lại</span>
                <RecurrenceField
                  value={recurrence}
                  disabled={readOnly}
                  onChange={(v) => {
                    setRecurrence(v);
                    setIsDirty(true);
                  }}
                  hasDate={object.type === 'TASK' ? Boolean(dueDate) : Boolean(startAt)}
                  noun={object.type === 'TASK' ? 'công việc' : 'sự kiện'}
                />
              </div>
            )}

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
              </div>
            )}

            {/* Việc, sự kiện: mục «Ghi chú & Tài liệu» (ghi chú, liên kết, sơ đồ + gắn nhanh mục có sẵn) */}
            {withNotes && (
              <div className={styles.section}>
                <div className={styles.sectionHeader}>
                  <span className={styles.sectionTitle}>Ghi chú & Tài liệu</span>
                </div>
                <TaskNotes
                  taskId={object.id}
                  spaceId={currentSpaceId}
                  itemType={isEvent ? 'EVENT' : 'TASK'}
                  readOnly={readOnly}
                  onOpenNote={openNote}
                  onNewNote={currentSpaceId ? newNote : undefined}
                  onNewDiagram={currentSpaceId ? newDiagram : undefined}
                  onViewAll={currentSpaceId ? viewNotes : undefined}
                  onOpenMap={currentSpaceId ? openMap : undefined}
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
                <div ref={relationPickerRef}>
                  <ObjectPicker candidates={relCandidates} label="Chọn mục liên quan" onPick={(id) => void handleCreateRelation(id)} onCancel={() => setShowAddRelation(false)} />
                </div>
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
