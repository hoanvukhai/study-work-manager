'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CalendarClock, Check, GitBranch, Layers, Link2, Plus, Waypoints, X } from 'lucide-react';
import { useCreateObject, useObjects, useSetStatusWithUndo } from '@/hooks/useObjects';
import { RELATIONS_QUERY_KEY, useCreateRelation, useDeleteRelation, useObjectRelations } from '@/hooks/useRelations';
import { useToast } from '@/components/ui/Toast';
import { formatDue } from '@/lib/datetime';
import { fold } from '@/lib/text';
import { featureOn } from '@/lib/features';
import { useScope } from '@/lib/scope-context';
import type { RelatedObjectSummary } from '@/lib/relations-api';
import type { TaskStatus } from '@/lib/objects-api';
import LinkPicker, { type PickItem } from './LinkPicker';
import styles from './NoteLinks.module.css';

/** Liên kết người dùng tự đặt (không tính Mốc → việc). */
const LINK_TYPES = new Set(['RELATES_TO']);
const time = (iso?: string | null) => (iso ? new Date(iso).getTime() : 0);
const noteSubKind = (n: { url?: string | null; metadata?: unknown }): 'diagram' | 'link' | 'note' =>
  n.metadata && typeof n.metadata === 'object' && !Array.isArray(n.metadata) && (n.metadata as Record<string, unknown>).kind === 'diagram'
    ? 'diagram'
    : n.url
      ? 'link'
      : 'note';

/**
 * Dòng «Liên kết» trên trang ghi chú (QD-54, QD-56, QD-63): ghi chú, việc, sự kiện đã nối, như Obsidian nhưng không gõ ký hiệu.
 * Ghi chú: chip bấm để mở. Việc: chip có ô tick (đổi trạng thái chính việc đó) và hạn, bấm tên mở khung chi tiết.
 * Sự kiện: chip kèm ngày giờ, bấm mở khung chi tiết. Bộ thẻ (QD-66, khi Không gian bật Học tập): chip bấm mở trang bộ thẻ.
 * «＋» mở ngay danh sách các nhóm Việc · Sự kiện · Ghi chú · Bộ thẻ của Không gian (gần đây trước); gõ tên rồi «＋ Việc mới»
 * là tạo việc và nối luôn. Liên kết hai chiều: bên kia cũng thấy.
 */
export default function NoteLinks({
  noteId,
  spaceId,
  onOpenNote,
  onOpenTask,
  mapHref,
  text = '',
  hideActions = false,
}: {
  noteId: string;
  spaceId?: string;
  onOpenNote: (id: string) => void;
  /** Mở khung chi tiết một việc hoặc sự kiện. */
  onOpenTask: (id: string) => void;
  /** «Nối trên bản đồ»: mở khu Bản đồ với ghi chú này đang chọn, mở sẵn «＋ Nối với…» (QD-58, QD-65). */
  mapHref?: string;
  /** Tiêu đề và nội dung ghi chú đang viết, để gợi ý nối với mục được nhắc tới (#5). */
  text?: string;
  /** Chế độ thu gọn trên Sơ đồ: chỉ hiện chip các mục đã nối (nếu chưa có thì ẩn hoàn toàn), bỏ 2 nút «+ Thêm liên kết» / «Nối trên bản đồ». */
  hideActions?: boolean;
}) {
  const { data: rel } = useObjectRelations(noteId);
  const { data: notes = [] } = useObjects({ type: 'NOTE', spaceId });
  const { data: tasks = [] } = useObjects({ type: 'TASK', spaceId, plain: true });
  const { data: events = [] } = useObjects({ type: 'EVENT', spaceId });
  const { href, spaces } = useScope();
  const router = useRouter();
  // Bộ thẻ thuộc khu Học tập: Học tập tắt thì không hiện, không nối
  const reviewOn = featureOn(spaces.find((sp) => sp.id === spaceId)?.settings, 'enableReview');
  const { data: decks = [] } = useObjects({ type: 'DECK', spaceId }, { enabled: reviewOn });
  const createRel = useCreateRelation();
  const removeRel = useDeleteRelation();
  const createObject = useCreateObject();
  const setStatus = useSetStatusWithUndo();
  const qc = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const deferredText = useDeferredValue(text);

  const { noteLinks, taskLinks, eventLinks, deckLinks } = useMemo(() => {
    const notesOut: { relId: string; item: RelatedObjectSummary }[] = [];
    const tasksOut: { relId: string; item: RelatedObjectSummary }[] = [];
    const eventsOut: { relId: string; item: RelatedObjectSummary }[] = [];
    const decksOut: { relId: string; item: RelatedObjectSummary }[] = [];
    const seen = new Set<string>();
    const add = (relId: string, item?: RelatedObjectSummary) => {
      if (!item || seen.has(item.id)) return;
      if (item.type === 'NOTE') notesOut.push({ relId, item });
      else if (item.type === 'TASK') tasksOut.push({ relId, item });
      else if (item.type === 'EVENT') eventsOut.push({ relId, item });
      else if (item.type === 'DECK') decksOut.push({ relId, item });
      else return;
      seen.add(item.id);
    };
    for (const r of rel?.outgoing ?? []) if (LINK_TYPES.has(r.relationType)) add(r.id, r.toObject);
    for (const r of rel?.incoming ?? []) if (LINK_TYPES.has(r.relationType)) add(r.id, r.fromObject);
    // Việc chưa xong lên trước
    tasksOut.sort((a, b) => Number(a.item.status === 'DONE') - Number(b.item.status === 'DONE'));
    // Sự kiện theo thời gian
    eventsOut.sort((a, b) => time(a.item.startAt) - time(b.item.startAt));
    decksOut.sort((a, b) => a.item.title.localeCompare(b.item.title, 'vi'));
    return { noteLinks: notesOut, taskLinks: tasksOut, eventLinks: eventsOut, deckLinks: reviewOn ? decksOut : [] };
  }, [rel, reviewOn]);

  const groups = useMemo(() => {
    const linked = new Set([...noteLinks, ...taskLinks, ...eventLinks, ...deckLinks].map((l) => l.item.id));
    const taskItems: PickItem[] = tasks
      .filter((t) => !linked.has(t.id) && t.status !== 'CANCELLED')
      .sort((a, b) => Number(a.status === 'DONE') - Number(b.status === 'DONE') || time(b.updatedAt) - time(a.updatedAt))
      .slice(0, 60)
      .map((t) => ({ id: t.id, title: t.title, hint: t.status === 'DONE' ? 'Xong' : t.dueDate ? formatDue(t.dueDate, false) : undefined }));
    const freeNotes = notes
      .filter((n) => n.id !== noteId && !linked.has(n.id))
      .sort((a, b) => time(b.updatedAt) - time(a.updatedAt));
    const textNoteItems: PickItem[] = freeNotes
      .filter((n) => noteSubKind(n) !== 'diagram')
      .slice(0, 60)
      .map((n) => ({ id: n.id, title: n.title }));
    const diagramNoteItems: PickItem[] = freeNotes
      .filter((n) => noteSubKind(n) === 'diagram')
      .slice(0, 60)
      .map((n) => ({ id: n.id, title: n.title }));
    // Sự kiện gần hôm nay nhất lên trước (sắp tới và vừa qua)
    const now = Date.now();
    const eventItems: PickItem[] = events
      .filter((ev) => !linked.has(ev.id))
      .sort((a, b) => Math.abs(time(a.startAt) - now) - Math.abs(time(b.startAt) - now))
      .slice(0, 60)
      .map((ev) => ({ id: ev.id, title: ev.title, hint: ev.startAt ? formatDue(ev.startAt) : undefined }));
    const deckItems: PickItem[] = (reviewOn ? decks : [])
      .filter((d) => !linked.has(d.id))
      .sort((a, b) => time(b.updatedAt) - time(a.updatedAt))
      .slice(0, 60)
      .map((d) => ({ id: d.id, title: d.title }));
    return [
      { label: 'Việc', items: taskItems },
      ...(eventItems.length > 0 ? [{ label: 'Sự kiện', items: eventItems }] : []),
      { label: 'Ghi chú', items: textNoteItems },
      ...(diagramNoteItems.length > 0 ? [{ label: 'Sơ đồ', items: diagramNoteItems }] : []),
      ...(deckItems.length > 0 ? [{ label: 'Bộ thẻ', items: deckItems }] : []),
    ];
  }, [tasks, notes, events, decks, reviewOn, noteLinks, taskLinks, eventLinks, deckLinks, noteId]);

  /** #5 «Có nhắc tới»: việc, sự kiện, ghi chú, bộ thẻ chưa nối mà tên xuất hiện trong nội dung (không dấu, không phân biệt hoa thường). */
  const mentions = useMemo(() => {
    const hay = fold(deferredText);
    if (hay.length < 4) return [];
    const linked = new Set([...noteLinks, ...taskLinks, ...eventLinks, ...deckLinks].map((l) => l.item.id));
    const pool: { id: string; title: string; kind: 'Việc' | 'Sự kiện' | 'Ghi chú' | 'Bộ thẻ' }[] = [
      ...tasks.filter((t) => t.status !== 'CANCELLED').map((t) => ({ id: t.id, title: t.title, kind: 'Việc' as const })),
      ...events.map((e) => ({ id: e.id, title: e.title, kind: 'Sự kiện' as const })),
      ...notes.filter((n) => n.id !== noteId).map((n) => ({ id: n.id, title: n.title, kind: 'Ghi chú' as const })),
      ...(reviewOn ? decks : []).map((d) => ({ id: d.id, title: d.title, kind: 'Bộ thẻ' as const })),
    ];
    const seen = new Set<string>();
    const out: typeof pool = [];
    for (const it of pool) {
      const t = fold(it.title.trim());
      // Tên quá ngắn (vd «Họp») sẽ trùng bừa bãi; ghi chú chưa đặt tên cũng bỏ qua
      if (t.length < 4 || seen.has(t) || linked.has(it.id) || dismissed.has(it.id) || it.title === 'Ghi chú chưa đặt tên') continue;
      if (!hay.includes(t)) continue;
      seen.add(t);
      out.push(it);
      if (out.length >= 5) break;
    }
    return out;
  }, [deferredText, tasks, events, notes, decks, reviewOn, noteLinks, taskLinks, eventLinks, deckLinks, dismissed, noteId]);

  const fail = (e: unknown, msg: string) => toast.error(e instanceof Error ? e.message : msg);
  const link = (targetId: string) =>
    createRel.mutate({ fromObjectId: noteId, toObjectId: targetId, relationType: 'RELATES_TO' }, { onError: (e) => fail(e, 'Không liên kết được') });
  const unlink = (relId: string) => removeRel.mutate(relId, { onError: (e) => fail(e, 'Không bỏ được liên kết') });

  const newTask = async (title: string) => {
    setOpen(false);
    try {
      const t = await createObject.mutateAsync({ type: 'TASK', title, spaceId });
      link(t.id);
    } catch (e) {
      fail(e, 'Không tạo được việc');
    }
  };

  const toggle = async (t: RelatedObjectSummary) => {
    const next: TaskStatus = t.status === 'DONE' ? 'TODO' : 'DONE';
    await setStatus({ id: t.id, title: t.title, status: t.status as TaskStatus }, next);
    void qc.invalidateQueries({ queryKey: RELATIONS_QUERY_KEY });
  };

  const totalLinked = noteLinks.length + taskLinks.length + eventLinks.length + deckLinks.length;
  if (hideActions && totalLinked === 0) return null;

  return (
    <>
    <div className={styles.row} role="group" aria-label="Liên kết">
      <span className={styles.label}>
        <Link2 size={14} aria-hidden="true" />
        Liên kết
      </span>
      {noteLinks.map(({ relId, item }) => {
        const sub = noteSubKind(item);
        return (
          <span key={relId} className={styles.chip}>
            {sub === 'diagram' && <GitBranch size={12} aria-hidden="true" style={{ color: '#db2777' }} />}
            {sub === 'link' && <Link2 size={12} aria-hidden="true" style={{ color: '#0891b2' }} />}
            <button
              type="button"
              className={styles.chipOpen}
              onClick={() => onOpenNote(item.id)}
              title={sub === 'diagram' ? 'Mở sơ đồ' : sub === 'link' ? 'Mở liên kết' : 'Mở ghi chú'}
            >
              {item.title}
            </button>
            <button type="button" className={styles.chipRemove} aria-label={`Bỏ liên kết với «${item.title}»`} title="Bỏ liên kết" onClick={() => unlink(relId)}>
              <X size={12} />
            </button>
          </span>
        );
      })}
      {taskLinks.map(({ relId, item }) => {
        const done = item.status === 'DONE';
        return (
          <span key={relId} className={`${styles.chip} ${styles.task} ${done ? styles.taskDone : ''}`}>
            <button
              type="button"
              role="checkbox"
              aria-checked={done}
              aria-label={`Xong «${item.title}»`}
              title={done ? 'Mở lại việc' : 'Đánh dấu xong'}
              className={`${styles.tick} ${done ? styles.tickOn : ''}`}
              onClick={() => void toggle(item)}
            >
              {done && <Check size={10} strokeWidth={3} />}
            </button>
            <button type="button" className={styles.chipOpen} onClick={() => onOpenTask(item.id)} title="Mở việc">
              {item.title}
            </button>
            {item.dueDate && !done && <span className={styles.due}>{formatDue(item.dueDate, false)}</span>}
            <button type="button" className={styles.chipRemove} aria-label={`Bỏ liên kết với «${item.title}»`} title="Bỏ liên kết" onClick={() => unlink(relId)}>
              <X size={12} />
            </button>
          </span>
        );
      })}
      {eventLinks.map(({ relId, item }) => (
        <span key={relId} className={`${styles.chip} ${styles.event}`}>
          <CalendarClock size={13} aria-hidden="true" className={styles.eventIcon} />
          <button type="button" className={styles.chipOpen} onClick={() => onOpenTask(item.id)} title="Mở sự kiện">
            {item.title}
          </button>
          {item.startAt && <span className={styles.due}>{formatDue(item.startAt)}</span>}
          <button type="button" className={styles.chipRemove} aria-label={`Bỏ liên kết với «${item.title}»`} title="Bỏ liên kết" onClick={() => unlink(relId)}>
            <X size={12} />
          </button>
        </span>
      ))}
      {deckLinks.map(({ relId, item }) => (
        <span key={relId} className={`${styles.chip} ${styles.deck}`}>
          <Layers size={13} aria-hidden="true" className={styles.eventIcon} />
          <button type="button" className={styles.chipOpen} onClick={() => router.push(href(`/review/decks/${item.id}`))} title="Mở bộ thẻ">
            {item.title}
          </button>
          <button type="button" className={styles.chipRemove} aria-label={`Bỏ liên kết với «${item.title}»`} title="Bỏ liên kết" onClick={() => unlink(relId)}>
            <X size={12} />
          </button>
        </span>
      ))}
      {!hideActions && (
        <div className={styles.addWrap}>
          <button type="button" className={styles.add} aria-label="Thêm liên kết" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            <Plus size={14} aria-hidden="true" />
            {totalLinked === 0 && 'Thêm liên kết'}
          </button>
          {open && (
            <LinkPicker
              className={styles.picker}
              label={reviewOn ? 'Chọn việc, sự kiện, ghi chú hoặc bộ thẻ để liên kết' : 'Chọn việc, sự kiện hoặc ghi chú để liên kết'}
              groups={groups}
              onClose={() => setOpen(false)}
              onPick={(it) => {
                setOpen(false);
                link(it.id);
              }}
              create={{ needsText: true, label: (q) => (q ? `＋ Việc mới «${q}»` : '＋ Việc mới: gõ tên vào ô trên'), onCreate: (q) => void newTask(q) }}
            />
          )}
        </div>
      )}
      {!hideActions && mapHref && (
        <Link href={mapHref} className={styles.mapLink} title="Nối ghi chú này với nhiều ghi chú, việc trên bản đồ">
          <Waypoints size={13} aria-hidden="true" />
          Nối trên bản đồ
        </Link>
      )}
    </div>
    {mentions.length > 0 && (
      <div className={styles.mentions} role="group" aria-label="Có nhắc tới">
        <span className={styles.label}>Có nhắc tới</span>
        {mentions.map((m) => (
          <span key={m.id} className={styles.mention}>
            <button type="button" className={styles.mentionLink} aria-label={`Nối với ${m.kind.toLowerCase()} «${m.title}»`} title={`Nối ghi chú này với ${m.kind.toLowerCase()} này`} onClick={() => link(m.id)}>
              <Plus size={12} aria-hidden="true" />
              {m.title}
              <em>{m.kind}</em>
            </button>
            <button type="button" className={styles.chipRemove} aria-label={`Bỏ gợi ý «${m.title}»`} title="Bỏ gợi ý" onClick={() => setDismissed((d) => new Set(d).add(m.id))}>
              <X size={12} />
            </button>
          </span>
        ))}
      </div>
    )}
    </>
  );
}
