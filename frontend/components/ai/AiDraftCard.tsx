'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  Check,
  CheckSquare,
  ChevronDown,
  FilePlus2,
  FileText,
  Layers,
  ListChecks,
  Maximize2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { AiDraft, DraftCardItem, DraftEventItem, DraftPriority, DraftTaskItem } from '@/lib/ai-api';
import { createObject, getObject, updateObject } from '@/lib/objects-api';
import { addCards } from '@/lib/study-api';
import { buildSourcesPatch, MAX_NOTE_SOURCES, readNoteSources } from '@/lib/note-sources';
import { resourceLabel } from '@/lib/link-source';
import { useScope } from '@/lib/scope-context';
import { spaceUrl } from '@/lib/space-url';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import styles from './AiChatPanel.module.css';

interface Props {
  draft: AiDraft;
  defaultSpaceId?: string;
  decks?: { id: string; title: string }[];
  activeNote?: { id: string; title: string } | null;
  superseded?: boolean;
  appliedLabel?: string;
  onDraftChange?: (next: AiDraft) => void;
  onApplied: (label: string) => void;
}

const PRIORITY_ORDER: DraftPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

const PRIORITY_LABEL: Record<DraftPriority, string> = {
  LOW: 'Thấp',
  MEDIUM: 'Trung bình',
  HIGH: 'Cao',
  URGENT: 'Gấp',
};

function fmtEventRange(startAt: string, endAt: string): string {
  const s = new Date(`${startAt}:00+07:00`);
  const e = new Date(`${endAt}:00+07:00`);
  if (Number.isNaN(s.getTime())) return `${startAt} – ${endAt}`;
  const days = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const pad = (n: number) => String(n).padStart(2, '0');
  const dLabel = `${days[s.getDay()]}, ${pad(s.getDate())}/${pad(s.getMonth() + 1)}/${s.getFullYear()}`;
  const tStart = `${pad(s.getHours())}:${pad(s.getMinutes())}`;
  const tEnd = Number.isNaN(e.getTime()) ? '' : ` – ${pad(e.getHours())}:${pad(e.getMinutes())}`;
  return `${dLabel} · ${tStart}${tEnd}`;
}

function splitIsoLocal(dt: string): { date: string; time: string } {
  const [d = '', t = '09:00'] = dt.split('T');
  return { date: d.slice(0, 10), time: t.slice(0, 5) || '09:00' };
}

function todayIsoDate(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * Thẻ Bản nháp tương tác dưới tin nhắn AI:
 * - Hỗ trợ tự tay sửa trực tiếp từng dòng (tên, ưu tiên, ngày hạn, khung giờ, câu hỏi/đáp, thêm/xoá dòng) không tốn lượt AI.
 * - Với Ghi chú dài: có hộp thoại Xem & sửa rộng rãi và tuỳ chọn chèn nối tiếp vào cuối Ghi chú đang mở.
 * - Tự thu gọn nếu AI vừa sinh bản nháp cập nhật mới hơn ở tin nhắn bên dưới.
 */
export default function AiDraftCard({
  draft,
  defaultSpaceId,
  decks = [],
  activeNote = null,
  superseded = false,
  appliedLabel,
  onDraftChange,
  onApplied,
}: Props) {
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();
  const { spaces, defaultSpace } = useScope();

  const liveSpaces = useMemo(() => spaces.filter((s) => !s.archivedAt), [spaces]);
  const [targetSpaceId, setTargetSpaceId] = useState<string>(defaultSpaceId || defaultSpace?.id || liveSpaces[0]?.id || '');
  const [targetDeckId, setTargetDeckId] = useState<string>(decks[0]?.id || '__new__');
  const [newDeckTitle, setNewDeckTitle] = useState<string>('Bộ thẻ từ Trợ lý AI');
  const [noteSaveMode, setNoteSaveMode] = useState<'new' | 'append'>('new');

  const [spaceMenuOpen, setSpaceMenuOpen] = useState(false);
  const [deckMenuOpen, setDeckMenuOpen] = useState(false);
  const spaceWrapRef = useRef<HTMLDivElement>(null);
  const deckWrapRef = useRef<HTMLDivElement>(null);

  const [editing, setEditing] = useState(false);
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [expandSuperseded, setExpandSuperseded] = useState(false);

  const count = draft.kind === 'note' ? 1 : draft.items.length;
  const [picked, setPicked] = useState<Set<number>>(() => new Set(Array.from({ length: count }, (_, i) => i)));
  const [saving, setSaving] = useState(false);
  const [createdNoteId, setCreatedNoteId] = useState<string | null>(null);

  useEffect(() => {
    if (!activeNote && noteSaveMode === 'append') {
      setNoteSaveMode('new');
    }
  }, [activeNote, noteSaveMode]);

  useEffect(() => {
    if (!spaceMenuOpen && !deckMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (spaceMenuOpen && spaceWrapRef.current && !spaceWrapRef.current.contains(e.target as Node)) setSpaceMenuOpen(false);
      if (deckMenuOpen && deckWrapRef.current && !deckWrapRef.current.contains(e.target as Node)) setDeckMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSpaceMenuOpen(false);
        setDeckMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [spaceMenuOpen, deckMenuOpen]);

  const currentSpace = useMemo(
    () => liveSpaces.find((s) => s.id === targetSpaceId) ?? liveSpaces[0] ?? null,
    [liveSpaces, targetSpaceId],
  );
  const currentDeck = useMemo(
    () => decks.find((d) => d.id === targetDeckId) ?? null,
    [decks, targetDeckId],
  );

  const toggle = (idx: number) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });

  const commitDraft = (next: AiDraft) => {
    onDraftChange?.(next);
  };

  const removeItemAt = (idx: number) => {
    if (draft.kind === 'note') return;
    if (draft.items.length <= 1) {
      toast.info('Bản nháp cần giữ lại ít nhất 1 mục');
      return;
    }
    const nextPicked = new Set<number>();
    picked.forEach((p) => {
      if (p < idx) nextPicked.add(p);
      else if (p > idx) nextPicked.add(p - 1);
    });
    setPicked(nextPicked);

    if (draft.kind === 'tasks') {
      commitDraft({ ...draft, items: draft.items.filter((_, i) => i !== idx) });
    } else if (draft.kind === 'events') {
      commitDraft({ ...draft, items: draft.items.filter((_, i) => i !== idx) });
    } else if (draft.kind === 'steps') {
      commitDraft({ ...draft, items: draft.items.filter((_, i) => i !== idx) });
    } else if (draft.kind === 'cards') {
      commitDraft({ ...draft, items: draft.items.filter((_, i) => i !== idx) });
    }
  };

  const addBlankRow = () => {
    if (draft.kind === 'note') return;
    const newIndex = draft.items.length;
    setPicked((prev) => new Set(prev).add(newIndex));

    if (draft.kind === 'tasks') {
      const item: DraftTaskItem = { title: 'Việc mới', priority: 'MEDIUM' };
      commitDraft({ ...draft, items: [...draft.items, item] });
    } else if (draft.kind === 'events') {
      const d = todayIsoDate();
      const item: DraftEventItem = { title: 'Sự kiện mới', startAt: `${d}T09:00`, endAt: `${d}T10:00` };
      commitDraft({ ...draft, items: [...draft.items, item] });
    } else if (draft.kind === 'steps') {
      commitDraft({ ...draft, items: [...draft.items, 'Bước mới'] });
    } else if (draft.kind === 'cards') {
      const item: DraftCardItem = { front: 'Câu hỏi mới', back: 'Đáp án' };
      commitDraft({ ...draft, items: [...draft.items, item] });
    }
  };

  if (appliedLabel) {
    return (
      <div className={`${styles.draftCard} ${styles.draftApplied}`}>
        <div className={styles.draftAppliedRow}>
          <span className={styles.draftAppliedBadge}>
            <Check size={14} aria-hidden="true" />
            <span>{appliedLabel}</span>
          </span>
          {createdNoteId && (
            <button
              type="button"
              className={styles.draftLinkBtn}
              onClick={() => router.push(spaceUrl(targetSpaceId || undefined, `/notes/${createdNoteId}`))}
            >
              Mở ghi chú ↗
            </button>
          )}
        </div>
      </div>
    );
  }

  if (superseded && !expandSuperseded) {
    return (
      <div className={`${styles.draftCard} ${styles.draftSuperseded}`} role="region" aria-label="Bản nháp cũ đã cập nhật">
        <div className={styles.draftSupersededRow}>
          <span className={styles.draftSupersededText}>Đã cập nhật ở bản nháp mới hơn bên dưới</span>
          <button type="button" className={styles.draftLinkBtn} onClick={() => setExpandSuperseded(true)}>
            Xem lại bản cũ
          </button>
        </div>
      </div>
    );
  }

  const handleApply = async () => {
    setSaving(true);
    try {
      if (draft.kind === 'tasks') {
        const chosen = draft.items.filter((t, i) => picked.has(i) && t.title.trim().length > 0);
        if (chosen.length === 0) return;
        for (const t of chosen) {
          const validDue = t.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(t.dueDate.trim()) ? t.dueDate.trim() : undefined;
          await createObject({
            type: 'TASK',
            title: t.title.trim(),
            status: 'TODO',
            priority: t.priority ?? 'MEDIUM',
            ...(validDue ? { dueDate: new Date(`${validDue}T23:59:00`).toISOString() } : {}),
            ...(targetSpaceId ? { spaceId: targetSpaceId } : {}),
          });
        }
        await qc.invalidateQueries({ queryKey: ['objects'] });
        await qc.invalidateQueries({ queryKey: ['spaces'] });
        const msg = `Đã thêm ${chosen.length} việc mới`;
        onApplied(msg);
        toast.success(msg);
        return;
      }

      if (draft.kind === 'events') {
        const chosen = draft.items.filter((ev, i) => picked.has(i) && ev.title.trim().length > 0);
        if (chosen.length === 0) return;
        for (const ev of chosen) {
          const startDate = new Date(`${ev.startAt}:00+07:00`);
          const endDate = new Date(`${ev.endAt}:00+07:00`);
          if (Number.isNaN(startDate.getTime())) {
            throw new Error(`Ngày giờ không hợp lệ ở mục «${ev.title}»`);
          }
          const safeEnd =
            Number.isNaN(endDate.getTime()) || endDate.getTime() <= startDate.getTime()
              ? new Date(startDate.getTime() + 60 * 60_000)
              : endDate;
          await createObject({
            type: 'EVENT',
            title: ev.title.trim(),
            startAt: startDate.toISOString(),
            endAt: safeEnd.toISOString(),
            ...(targetSpaceId ? { spaceId: targetSpaceId } : {}),
          });
        }
        await qc.invalidateQueries({ queryKey: ['objects'] });
        await qc.invalidateQueries({ queryKey: ['calendar'] });
        await qc.invalidateQueries({ queryKey: ['spaces'] });
        const msg = `Đã thêm ${chosen.length} sự kiện vào Lịch`;
        onApplied(msg);
        toast.success(msg);
        return;
      }

      if (draft.kind === 'steps') {
        const chosen = draft.items.map((s) => s.trim()).filter((s, i) => picked.has(i) && s.length > 0);
        if (chosen.length === 0) return;
        if (!draft.targetTaskId) {
          toast.error('Hãy mở một Công việc cụ thể để thêm các bước vào việc đó');
          return;
        }
        const task = await getObject(draft.targetTaskId);
        const existing = Array.isArray(task.steps) ? task.steps : [];
        await updateObject(task.id, {
          steps: [...existing, ...chosen.map((text) => ({ text, done: false }))],
        });
        await qc.invalidateQueries({ queryKey: ['objects'] });
        await qc.invalidateQueries({ queryKey: ['object', task.id] });
        const msg = `Đã thêm ${chosen.length} bước vào «${task.title}»`;
        onApplied(msg);
        toast.success(msg);
        return;
      }

      if (draft.kind === 'cards') {
        const chosen = draft.items
          .map((c) => ({ front: c.front.trim(), back: c.back.trim() }))
          .filter((c, i) => picked.has(i) && c.front.length > 0 && c.back.length > 0);
        if (chosen.length === 0) return;
        let deckId = targetDeckId;
        if (!deckId || deckId === '__new__') {
          const title = newDeckTitle.trim() || 'Bộ thẻ từ Trợ lý AI';
          const created = await createObject({
            type: 'DECK',
            title,
            ...(targetSpaceId ? { spaceId: targetSpaceId } : {}),
          });
          deckId = created.id;
        }
        await addCards(deckId, chosen);
        await qc.invalidateQueries({ queryKey: ['study'] });
        await qc.invalidateQueries({ queryKey: ['objects'] });
        const msg = `Đã thêm ${chosen.length} thẻ ôn tập`;
        onApplied(msg);
        toast.success(msg);
        return;
      }

      if (draft.kind === 'note') {
        const cleanTitle = draft.title.trim() || 'Ghi chú từ Trợ lý AI';
        const cleanBody = draft.body.trim();
        if (!cleanBody) {
          toast.error('Nội dung ghi chú đang trống');
          return;
        }
        const draftSources = draft.sources ?? [];

        if (noteSaveMode === 'append' && activeNote) {
          const existing = await getObject(activeNote.id);
          const metaKind = (existing.metadata as Record<string, unknown> | null)?.kind;
          if (metaKind === 'diagram' || metaKind === 'mindmap' || metaKind === 'whiteboard') {
            toast.error('Sơ đồ đang mở không hỗ trợ nối văn bản trực tiếp, hãy chọn «Tạo mới» nhé');
            return;
          }
          const section = `## ${cleanTitle}\n\n${cleanBody}`;
          const nextBody = existing.body && existing.body.trim().length > 0 ? `${existing.body.trim()}\n\n---\n\n${section}` : section;
          const existingSources = readNoteSources(existing.url, existing.metadata);
          const mergedPatch =
            draftSources.length > 0
              ? buildSourcesPatch([...existingSources, ...draftSources], existing.metadata)
              : null;
          await updateObject(existing.id, {
            body: nextBody,
            ...(mergedPatch ? { url: mergedPatch.url, metadata: mergedPatch.metadata } : {}),
          });
          setCreatedNoteId(existing.id);
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('orbit:note-external-update', { detail: { id: existing.id, body: nextBody } }));
          }
          await qc.invalidateQueries({ queryKey: ['objects', existing.id] });
          await qc.invalidateQueries({ queryKey: ['objects'] });
          await qc.invalidateQueries({ queryKey: ['library'] });
          const msg = `Đã chèn nối vào cuối «${existing.title}»`;
          onApplied(msg);
          toast.success(msg);
          return;
        }

        const newPatch = draftSources.length > 0 ? buildSourcesPatch(draftSources, undefined) : null;
        const created = await createObject({
          type: 'NOTE',
          title: cleanTitle,
          body: cleanBody,
          ...(newPatch && newPatch.url ? { url: newPatch.url, metadata: newPatch.metadata } : {}),
          ...(targetSpaceId ? { spaceId: targetSpaceId } : {}),
        });
        setCreatedNoteId(created.id);
        await qc.invalidateQueries({ queryKey: ['objects'] });
        await qc.invalidateQueries({ queryKey: ['library'] });
        const msg = `Đã tạo ghi chú «${created.title}»`;
        onApplied(msg);
        toast.success(msg);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không thể lưu bản nháp');
    } finally {
      setSaving(false);
    }
  };

  const titleIcon =
    draft.kind === 'tasks' ? (
      <CheckSquare size={14} />
    ) : draft.kind === 'events' ? (
      <Calendar size={14} />
    ) : draft.kind === 'steps' ? (
      <ListChecks size={14} />
    ) : draft.kind === 'cards' ? (
      <Layers size={14} />
    ) : (
      <FileText size={14} />
    );

  const heading =
    draft.kind === 'tasks'
      ? `Bản nháp ${draft.items.length} việc cần làm`
      : draft.kind === 'events'
        ? `Bản nháp ${draft.items.length} lịch hẹn / sự kiện`
        : draft.kind === 'steps'
          ? `Bản nháp ${draft.items.length} bước thực hiện`
          : draft.kind === 'cards'
            ? `Bản nháp ${draft.items.length} thẻ ôn tập`
            : 'Bản nháp Ghi chú mới';

  return (
    <div className={styles.draftCard} role="region" aria-label={heading}>
      <div className={styles.draftHead}>
        <span className={styles.draftTitle}>
          <Sparkles size={13} className={styles.draftSpark} aria-hidden="true" />
          {titleIcon}
          <span>{heading}</span>
        </span>

        <div className={styles.draftHeadActions}>
          {superseded && expandSuperseded && (
            <button type="button" className={styles.draftEditToggle} onClick={() => setExpandSuperseded(false)}>
              Thu gọn
            </button>
          )}
          {draft.kind === 'note' ? (
            <button
              type="button"
              className={styles.draftEditToggle}
              onClick={() => setNoteModalOpen(true)}
              aria-label="Xem và chỉnh sửa ghi chú nháp"
            >
              <Maximize2 size={12} />
              <span>Xem & sửa</span>
            </button>
          ) : (
            <button
              type="button"
              className={`${styles.draftEditToggle} ${editing ? styles.draftEditToggleOn : ''}`}
              onClick={() => setEditing((v) => !v)}
              aria-label="Sửa tay bản nháp"
            >
              {editing ? <Check size={12} /> : <Pencil size={12} />}
              <span>{editing ? 'Xong' : 'Sửa tay'}</span>
            </button>
          )}
        </div>
      </div>

      {/* 1. Danh sách Công việc */}
      {draft.kind === 'tasks' && (
        <ul className={styles.draftList}>
          {draft.items.map((t, i) =>
            editing ? (
              <li key={i} className={styles.draftEditRow}>
                <div className={styles.draftEditTop}>
                  <input type="checkbox" checked={picked.has(i)} onChange={() => toggle(i)} />
                  <input
                    type="text"
                    className={styles.draftInlineInput}
                    value={t.title}
                    aria-label={`Tên việc nháp ${i + 1}`}
                    placeholder="Tên công việc…"
                    onChange={(e) => {
                      const next = draft.items.map((x, idx) => (idx === i ? { ...x, title: e.target.value } : x));
                      commitDraft({ ...draft, items: next });
                    }}
                  />
                  <button
                    type="button"
                    className={styles.draftRowDel}
                    onClick={() => removeItemAt(i)}
                    aria-label="Xoá dòng nháp"
                    title="Xoá dòng này"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                <div className={styles.draftEditSub}>
                  <button
                    type="button"
                    className={styles.draftMiniPill}
                    onClick={() => {
                      const cur = t.priority ?? 'MEDIUM';
                      const nextPr = PRIORITY_ORDER[(PRIORITY_ORDER.indexOf(cur) + 1) % PRIORITY_ORDER.length];
                      const next = draft.items.map((x, idx) => (idx === i ? { ...x, priority: nextPr } : x));
                      commitDraft({ ...draft, items: next });
                    }}
                    title="Bấm để đổi độ ưu tiên"
                  >
                    Ưu tiên: {PRIORITY_LABEL[t.priority ?? 'MEDIUM']}
                  </button>
                  <input
                    type="text"
                    className={styles.draftMiniDate}
                    value={t.dueDate ?? ''}
                    placeholder="Hạn YYYY-MM-DD"
                    maxLength={10}
                    aria-label={`Hạn việc nháp ${i + 1}`}
                    onChange={(e) => {
                      const v = e.target.value;
                      const next = draft.items.map((x, idx) => (idx === i ? { ...x, dueDate: v || undefined } : x));
                      commitDraft({ ...draft, items: next });
                    }}
                  />
                </div>
              </li>
            ) : (
              <li key={i}>
                <label className={styles.draftItem}>
                  <input type="checkbox" checked={picked.has(i)} onChange={() => toggle(i)} />
                  <span className={styles.draftItemText}>
                    <span>{t.title}</span>
                    {(t.priority || t.dueDate) && (
                      <span className={styles.draftMeta}>
                        {t.priority && <span className={styles.draftTag}>{PRIORITY_LABEL[t.priority]}</span>}
                        {t.dueDate && <span className={styles.draftTag}>{t.dueDate}</span>}
                      </span>
                    )}
                  </span>
                </label>
              </li>
            ),
          )}
        </ul>
      )}

      {/* 2. Danh sách Sự kiện / Lịch */}
      {draft.kind === 'events' && (
        <ul className={styles.draftList}>
          {draft.items.map((ev, i) => {
            const st = splitIsoLocal(ev.startAt);
            const en = splitIsoLocal(ev.endAt);
            return editing ? (
              <li key={i} className={styles.draftEditRow}>
                <div className={styles.draftEditTop}>
                  <input type="checkbox" checked={picked.has(i)} onChange={() => toggle(i)} />
                  <input
                    type="text"
                    className={styles.draftInlineInput}
                    value={ev.title}
                    aria-label={`Tên sự kiện nháp ${i + 1}`}
                    placeholder="Tên lịch hẹn / môn học…"
                    onChange={(e) => {
                      const next = draft.items.map((x, idx) => (idx === i ? { ...x, title: e.target.value } : x));
                      commitDraft({ ...draft, items: next });
                    }}
                  />
                  <button
                    type="button"
                    className={styles.draftRowDel}
                    onClick={() => removeItemAt(i)}
                    aria-label="Xoá dòng nháp"
                    title="Xoá dòng này"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                <div className={styles.draftEditSub}>
                  <input
                    type="text"
                    className={styles.draftMiniDate}
                    value={st.date}
                    placeholder="YYYY-MM-DD"
                    maxLength={10}
                    aria-label={`Ngày sự kiện nháp ${i + 1}`}
                    onChange={(e) => {
                      const d = e.target.value;
                      const next = draft.items.map((x, idx) =>
                        idx === i ? { ...x, startAt: `${d}T${st.time}`, endAt: `${d}T${en.time}` } : x,
                      );
                      commitDraft({ ...draft, items: next });
                    }}
                  />
                  <input
                    type="text"
                    className={styles.draftMiniTime}
                    value={st.time}
                    placeholder="08:00"
                    maxLength={5}
                    aria-label={`Giờ bắt đầu nháp ${i + 1}`}
                    onChange={(e) => {
                      const tm = e.target.value;
                      const next = draft.items.map((x, idx) => (idx === i ? { ...x, startAt: `${st.date}T${tm}` } : x));
                      commitDraft({ ...draft, items: next });
                    }}
                  />
                  <span className={styles.draftTimeSep}>–</span>
                  <input
                    type="text"
                    className={styles.draftMiniTime}
                    value={en.time}
                    placeholder="09:00"
                    maxLength={5}
                    aria-label={`Giờ kết thúc nháp ${i + 1}`}
                    onChange={(e) => {
                      const tm = e.target.value;
                      const next = draft.items.map((x, idx) => (idx === i ? { ...x, endAt: `${st.date}T${tm}` } : x));
                      commitDraft({ ...draft, items: next });
                    }}
                  />
                </div>
              </li>
            ) : (
              <li key={i}>
                <label className={styles.draftItem}>
                  <input type="checkbox" checked={picked.has(i)} onChange={() => toggle(i)} />
                  <span className={styles.draftItemText}>
                    <span>{ev.title}</span>
                    <span className={styles.draftMeta}>
                      <span className={styles.draftTag}>{fmtEventRange(ev.startAt, ev.endAt)}</span>
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}

      {/* 3. Danh sách Các bước */}
      {draft.kind === 'steps' && (
        <ul className={styles.draftList}>
          {draft.items.map((s, i) =>
            editing ? (
              <li key={i} className={styles.draftEditRow}>
                <div className={styles.draftEditTop}>
                  <input type="checkbox" checked={picked.has(i)} onChange={() => toggle(i)} />
                  <input
                    type="text"
                    className={styles.draftInlineInput}
                    value={s}
                    aria-label={`Bước nháp ${i + 1}`}
                    onChange={(e) => {
                      const next = draft.items.map((x, idx) => (idx === i ? e.target.value : x));
                      commitDraft({ ...draft, items: next });
                    }}
                  />
                  <button
                    type="button"
                    className={styles.draftRowDel}
                    onClick={() => removeItemAt(i)}
                    aria-label="Xoá dòng nháp"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </li>
            ) : (
              <li key={i}>
                <label className={styles.draftItem}>
                  <input type="checkbox" checked={picked.has(i)} onChange={() => toggle(i)} />
                  <span className={styles.draftItemText}>{s}</span>
                </label>
              </li>
            ),
          )}
        </ul>
      )}

      {/* 4. Danh sách Thẻ ôn tập */}
      {draft.kind === 'cards' && (
        <ul className={styles.draftList}>
          {draft.items.map((c, i) =>
            editing ? (
              <li key={i} className={styles.draftEditRow}>
                <div className={styles.draftEditTop}>
                  <input type="checkbox" checked={picked.has(i)} onChange={() => toggle(i)} />
                  <div className={styles.draftCardInputs}>
                    <input
                      type="text"
                      className={styles.draftInlineInput}
                      value={c.front}
                      placeholder="Câu hỏi mặt trước…"
                      aria-label={`Mặt trước thẻ nháp ${i + 1}`}
                      onChange={(e) => {
                        const next = draft.items.map((x, idx) => (idx === i ? { ...x, front: e.target.value } : x));
                        commitDraft({ ...draft, items: next });
                      }}
                    />
                    <input
                      type="text"
                      className={styles.draftInlineInput}
                      value={c.back}
                      placeholder="Đáp án mặt sau…"
                      aria-label={`Mặt sau thẻ nháp ${i + 1}`}
                      onChange={(e) => {
                        const next = draft.items.map((x, idx) => (idx === i ? { ...x, back: e.target.value } : x));
                        commitDraft({ ...draft, items: next });
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    className={styles.draftRowDel}
                    onClick={() => removeItemAt(i)}
                    aria-label="Xoá dòng nháp"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </li>
            ) : (
              <li key={i}>
                <label className={styles.draftItem}>
                  <input type="checkbox" checked={picked.has(i)} onChange={() => toggle(i)} />
                  <span className={styles.draftCardPreview}>
                    <strong>{c.front}</strong>
                    <span>{c.back}</span>
                  </span>
                </label>
              </li>
            ),
          )}
        </ul>
      )}

      {editing && draft.kind !== 'note' && (
        <button type="button" className={styles.draftAddRowBtn} onClick={addBlankRow}>
          <Plus size={13} />
          <span>Thêm dòng mới</span>
        </button>
      )}

      {/* 5. Xem trước Ghi chú */}
      {draft.kind === 'note' && (
        <div className={styles.draftNotePreview} onClick={() => setNoteModalOpen(true)} title="Bấm để xem toàn bộ & chỉnh sửa">
          <div className={styles.draftNoteTitle}>{draft.title}</div>
          <div className={styles.draftNoteBody}>
            {draft.body.length > 320 ? `${draft.body.slice(0, 320)}…` : draft.body}
          </div>
          {draft.sources && draft.sources.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
              {draft.sources.map((u) => (
                <span
                  key={u}
                  style={{
                    fontSize: 11,
                    padding: '2px 7px',
                    borderRadius: 999,
                    background: 'var(--primary-blue-subtle)',
                    color: 'var(--primary-blue)',
                    fontWeight: 600,
                  }}
                >
                  🔗 {resourceLabel(u)}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Chân thẻ: chọn đích lưu & nút Áp dụng */}
      <div className={styles.draftFooter}>
        {draft.kind === 'note' && activeNote && (
          <div className={styles.draftModeSeg} role="radiogroup" aria-label="Cách lưu ghi chú">
            <button
              type="button"
              role="radio"
              aria-checked={noteSaveMode === 'new'}
              className={`${styles.draftModeBtn} ${noteSaveMode === 'new' ? styles.draftModeBtnOn : ''}`}
              onClick={() => setNoteSaveMode('new')}
            >
              <FileText size={12} />
              <span>Tạo mới</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={noteSaveMode === 'append'}
              className={`${styles.draftModeBtn} ${noteSaveMode === 'append' ? styles.draftModeBtnOn : ''}`}
              onClick={() => setNoteSaveMode('append')}
              title={`Chèn nối xuống cuối ghi chú đang mở: ${activeNote.title}`}
            >
              <FilePlus2 size={12} />
              <span>Nối vào bài đang mở</span>
            </button>
          </div>
        )}

        {(draft.kind === 'tasks' ||
          draft.kind === 'events' ||
          (draft.kind === 'note' && noteSaveMode === 'new') ||
          (draft.kind === 'cards' && targetDeckId === '__new__')) &&
          liveSpaces.length > 0 && (
            <div className={styles.draftPickerWrap} ref={spaceWrapRef}>
              <button
                type="button"
                className={styles.draftPickerBtn}
                aria-label="Chọn Không gian lưu"
                aria-haspopup="menu"
                aria-expanded={spaceMenuOpen}
                onClick={() => setSpaceMenuOpen((v) => !v)}
              >
                <span className={styles.draftPickerText}>
                  {currentSpace ? `${currentSpace.icon || '📁'} ${currentSpace.name}` : 'Chọn Không gian'}
                </span>
                <ChevronDown size={13} className={styles.draftPickerCaret} />
              </button>
              {spaceMenuOpen && (
                <div className={styles.draftPickerMenu} role="menu" aria-label="Danh sách Không gian lưu">
                  {liveSpaces.map((s) => {
                    const checked = s.id === targetSpaceId;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={checked}
                        className={`${styles.draftPickerOption} ${checked ? styles.draftPickerOptionActive : ''}`}
                        onClick={() => {
                          setTargetSpaceId(s.id);
                          setSpaceMenuOpen(false);
                        }}
                      >
                        <span>{s.icon || '📁'}</span>
                        <span className={styles.draftPickerOptionName}>{s.name}</span>
                        {checked && <Check size={13} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        {draft.kind === 'cards' && (
          <div className={styles.draftDeckRow}>
            <div className={styles.draftPickerWrap} ref={deckWrapRef}>
              <button
                type="button"
                className={styles.draftPickerBtn}
                aria-label="Chọn Bộ thẻ lưu"
                aria-haspopup="menu"
                aria-expanded={deckMenuOpen}
                onClick={() => setDeckMenuOpen((v) => !v)}
              >
                <span className={styles.draftPickerText}>
                  {targetDeckId === '__new__' || !currentDeck ? '＋ Tạo bộ thẻ mới…' : `🗂 ${currentDeck.title}`}
                </span>
                <ChevronDown size={13} className={styles.draftPickerCaret} />
              </button>
              {deckMenuOpen && (
                <div className={styles.draftPickerMenu} role="menu" aria-label="Danh sách Bộ thẻ lưu">
                  {decks.map((d) => {
                    const checked = d.id === targetDeckId;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={checked}
                        className={`${styles.draftPickerOption} ${checked ? styles.draftPickerOptionActive : ''}`}
                        onClick={() => {
                          setTargetDeckId(d.id);
                          setDeckMenuOpen(false);
                        }}
                      >
                        <span>🗂</span>
                        <span className={styles.draftPickerOptionName}>{d.title}</span>
                        {checked && <Check size={13} />}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={targetDeckId === '__new__'}
                    className={`${styles.draftPickerOption} ${targetDeckId === '__new__' ? styles.draftPickerOptionActive : ''}`}
                    onClick={() => {
                      setTargetDeckId('__new__');
                      setDeckMenuOpen(false);
                    }}
                  >
                    <span>＋</span>
                    <span className={styles.draftPickerOptionName}>Tạo bộ thẻ mới…</span>
                    {targetDeckId === '__new__' && <Check size={13} />}
                  </button>
                </div>
              )}
            </div>
            {targetDeckId === '__new__' && (
              <input
                type="text"
                className={styles.draftInput}
                value={newDeckTitle}
                onChange={(e) => setNewDeckTitle(e.target.value)}
                placeholder="Tên bộ thẻ mới"
              />
            )}
          </div>
        )}

        <button
          type="button"
          className={styles.draftApplyBtn}
          disabled={saving || (draft.kind !== 'note' && picked.size === 0) || (draft.kind === 'steps' && !draft.targetTaskId)}
          onClick={handleApply}
        >
          {saving
            ? 'Đang lưu…'
            : draft.kind === 'note'
              ? noteSaveMode === 'append' && activeNote
                ? 'Chèn nối vào bài đang mở'
                : 'Tạo Ghi chú'
              : draft.kind === 'tasks'
                ? `Thêm ${picked.size} việc`
                : draft.kind === 'events'
                  ? `Thêm ${picked.size} sự kiện vào Lịch`
                  : draft.kind === 'steps'
                    ? draft.targetTaskId
                      ? `Thêm ${picked.size} bước`
                      : 'Mở 1 việc để thêm'
                    : `Thêm ${picked.size} thẻ`}
        </button>
      </div>

      {/* Hộp thoại Xem & chỉnh sửa toàn văn Ghi chú nháp (Portal ra body để căn giữa toàn màn hình) */}
      {draft.kind === 'note' &&
        typeof document !== 'undefined' &&
        createPortal(
          <Dialog
            open={noteModalOpen}
            onClose={() => setNoteModalOpen(false)}
            title="Xem & chỉnh sửa Ghi chú nháp"
            description="Bạn có thể chỉnh tiêu đề hoặc nội dung Markdown trước khi lưu vào Không gian."
            maxWidth={680}
            footer={
              <>
                <Button variant="outline" size="sm" onClick={() => setNoteModalOpen(false)}>
                  Xong
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  loading={saving}
                  onClick={() => {
                    setNoteModalOpen(false);
                    void handleApply();
                  }}
                >
                  {noteSaveMode === 'append' && activeNote ? 'Chèn nối vào bài đang mở' : 'Lưu thành Ghi chú'}
                </Button>
              </>
            }
          >
            <div className={styles.noteDialogBody}>
              <label className={styles.noteDialogLabel}>
                <span>Tiêu đề ghi chú</span>
                <input
                  type="text"
                  className={styles.noteDialogInput}
                  value={draft.title}
                  maxLength={200}
                  onChange={(e) => commitDraft({ ...draft, title: e.target.value })}
                />
              </label>
              <label className={styles.noteDialogLabel}>
                <span>Nội dung Markdown</span>
                <textarea
                  className={styles.noteDialogTextarea}
                  rows={12}
                  value={draft.body}
                  onChange={(e) => commitDraft({ ...draft, body: e.target.value })}
                />
              </label>
              <label className={styles.noteDialogLabel}>
                <span>Nguồn liên kết (mỗi dòng 1 URL, tối đa {MAX_NOTE_SOURCES} nguồn)</span>
                <textarea
                  className={styles.noteDialogTextarea}
                  rows={3}
                  placeholder="https://youtube.com/watch?v=…&#10;https://docs.google.com/document/d/…"
                  value={(draft.sources ?? []).join('\n')}
                  onChange={(e) => {
                    const lines = e.target.value
                      .split('\n')
                      .map((l) => l.trim())
                      .filter(Boolean)
                      .slice(0, MAX_NOTE_SOURCES);
                    commitDraft({ ...draft, sources: lines.length > 0 ? lines : undefined });
                  }}
                />
              </label>
            </div>
          </Dialog>,
          document.body,
        )}
    </div>
  );
}
