'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarClock, CheckSquare, FileText, GitBranch, Layers, Link2, Plus, Search, Waypoints, X } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { useCreateObject, useObjects } from '@/hooks/useObjects';
import { useCreateRelation, useDeleteRelation, useObjectRelations } from '@/hooks/useRelations';
import { useToast } from '@/components/ui/Toast';
import { formatDue } from '@/lib/datetime';
import { featureOn } from '@/lib/features';
import { useSpaces } from '@/hooks/useSpaces';
import { spaceUrl } from '@/lib/space-url';
import { fold } from '@/lib/text';
import type { RelatedObjectSummary } from '@/lib/relations-api';
import styles from './NoteLinkDialog.module.css';

const LINK_TYPES = new Set(['RELATES_TO']);
const time = (iso?: string | null) => (iso ? new Date(iso).getTime() : 0);

const isDiagramItem = (n: { metadata?: unknown }) =>
  Boolean(n.metadata && typeof n.metadata === 'object' && !Array.isArray(n.metadata) && (n.metadata as Record<string, unknown>).kind === 'diagram');

interface Props {
  open: boolean;
  onClose: () => void;
  noteId: string;
  noteTitle: string;
  spaceId?: string;
}

/**
 * Hộp thoại quản lý liên kết trực tiếp từ thẻ ngoài danh sách `/notes` hoặc từ menu `⋯` của Sơ đồ:
 * - Xem và gỡ các mục đang nối ngay phía trên.
 * - Lọc không dấu và bấm nối nhanh nhiều mục (Việc · Sự kiện · Ghi chú · Sơ đồ · Bộ thẻ), hoặc gõ tên để tạo Việc mới và nối ngay.
 * - Có lối tắt chuyển sang «Nối trên bản đồ» ở chân hộp thoại.
 */
export default function NoteLinkDialog({ open, onClose, noteId, noteTitle, spaceId }: Props) {
  const { data: rel } = useObjectRelations(open ? noteId : '');
  const { data: notes = [] } = useObjects({ type: 'NOTE', spaceId }, { enabled: open && Boolean(spaceId) });
  const { data: tasks = [] } = useObjects({ type: 'TASK', spaceId, plain: true }, { enabled: open && Boolean(spaceId) });
  const { data: events = [] } = useObjects({ type: 'EVENT', spaceId }, { enabled: open && Boolean(spaceId) });
  const { data: spaces = [] } = useSpaces();
  const reviewOn = featureOn(spaces.find((sp) => sp.id === spaceId)?.settings, 'enableReview');
  const { data: decks = [] } = useObjects({ type: 'DECK', spaceId }, { enabled: open && Boolean(spaceId) && reviewOn });

  const createRel = useCreateRelation();
  const removeRel = useDeleteRelation(noteId);
  const createObject = useCreateObject();
  const toast = useToast();
  const [q, setQ] = useState('');

  const linkedItems = useMemo(() => {
    const out: { relId: string; item: RelatedObjectSummary }[] = [];
    const seen = new Set<string>();
    const add = (relId: string, item?: RelatedObjectSummary) => {
      if (!item || seen.has(item.id)) return;
      if (!reviewOn && item.type === 'DECK') return;
      if (item.type === 'NOTE' || item.type === 'TASK' || item.type === 'EVENT' || item.type === 'DECK') {
        seen.add(item.id);
        out.push({ relId, item });
      }
    };
    for (const r of rel?.outgoing ?? []) if (LINK_TYPES.has(r.relationType)) add(r.id, r.toObject);
    for (const r of rel?.incoming ?? []) if (LINK_TYPES.has(r.relationType)) add(r.id, r.fromObject);
    return out;
  }, [rel, reviewOn]);

  const groups = useMemo(() => {
    const linked = new Set(linkedItems.map((l) => l.item.id));
    const needle = fold(q.trim());
    const match = (t: string) => !needle || fold(t).includes(needle);

    const taskItems = tasks
      .filter((t) => !linked.has(t.id) && t.status !== 'CANCELLED' && match(t.title))
      .sort((a, b) => Number(a.status === 'DONE') - Number(b.status === 'DONE') || time(b.updatedAt) - time(a.updatedAt))
      .slice(0, 40)
      .map((t) => ({ id: t.id, title: t.title, hint: t.status === 'DONE' ? 'Xong' : t.dueDate ? formatDue(t.dueDate, false) : undefined }));

    const now = Date.now();
    const eventItems = events
      .filter((ev) => !linked.has(ev.id) && match(ev.title))
      .sort((a, b) => Math.abs(time(a.startAt) - now) - Math.abs(time(b.startAt) - now))
      .slice(0, 40)
      .map((ev) => ({ id: ev.id, title: ev.title, hint: ev.startAt ? formatDue(ev.startAt) : undefined }));

    const freeNotes = notes
      .filter((n) => n.id !== noteId && !linked.has(n.id) && match(n.title))
      .sort((a, b) => time(b.updatedAt) - time(a.updatedAt));

    const textNoteItems = freeNotes
      .filter((n) => !isDiagramItem(n))
      .slice(0, 40)
      .map((n) => ({ id: n.id, title: n.title }));

    const diagramItems = freeNotes
      .filter((n) => isDiagramItem(n))
      .slice(0, 40)
      .map((n) => ({ id: n.id, title: n.title }));

    const deckItems = (reviewOn ? decks : [])
      .filter((d) => !linked.has(d.id) && match(d.title))
      .sort((a, b) => time(b.updatedAt) - time(a.updatedAt))
      .slice(0, 40)
      .map((d) => ({ id: d.id, title: d.title }));

    const sections: { label: string; items: { id: string; title: string; hint?: string }[] }[] = [
      { label: 'Việc', items: taskItems },
      { label: 'Sự kiện', items: eventItems },
      { label: 'Ghi chú', items: textNoteItems },
      { label: 'Sơ đồ', items: diagramItems },
      { label: 'Bộ thẻ', items: deckItems },
    ];
    return sections.filter((g) => g.items.length > 0);
  }, [tasks, events, notes, decks, reviewOn, linkedItems, noteId, q]);

  const linkTo = (targetId: string, targetTitle: string) => {
    createRel.mutate(
      { fromObjectId: noteId, toObjectId: targetId, relationType: 'RELATES_TO' },
      {
        onSuccess: () => toast.success(`Đã liên kết với «${targetTitle}»`),
        onError: (e) => toast.error(e instanceof Error ? e.message : 'Không liên kết được'),
      },
    );
  };

  const unlinkRel = (relId: string) => {
    removeRel.mutate(relId, {
      onError: (e) => toast.error(e instanceof Error ? e.message : 'Không bỏ được liên kết'),
    });
  };

  const createAndLinkTask = async () => {
    const title = q.trim();
    if (!title || !spaceId) return;
    try {
      const created = await createObject.mutateAsync({ type: 'TASK', title, spaceId });
      setQ('');
      linkTo(created.id, created.title);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không tạo được việc');
    }
  };

  const renderChipIcon = (item: RelatedObjectSummary) => {
    if (item.type === 'TASK') return <CheckSquare size={12} aria-hidden="true" />;
    if (item.type === 'EVENT') return <CalendarClock size={12} aria-hidden="true" />;
    if (item.type === 'DECK') return <Layers size={12} aria-hidden="true" />;
    if (isDiagramItem(item)) return <GitBranch size={12} aria-hidden="true" />;
    return item.url ? <Link2 size={12} aria-hidden="true" /> : <FileText size={12} aria-hidden="true" />;
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Liên kết mục"
      description={`Chọn việc, sự kiện, ghi chú hoặc sơ đồ để nối với «${noteTitle}».`}
      maxWidth={480}
      footer={
        <div className={styles.footerRow}>
          <Link href={spaceUrl(spaceId, `/map?from=${noteId}`)} className={styles.mapLink} onClick={onClose}>
            <Waypoints size={14} aria-hidden="true" />
            <span>Nối trên bản đồ</span>
          </Link>
          <Button variant="primary" size="sm" onClick={onClose}>
            Xong
          </Button>
        </div>
      }
    >
      <div className={styles.wrap}>
        {linkedItems.length > 0 && (
          <div className={styles.linkedBox} role="group" aria-label="Đang liên kết">
            <span className={styles.linkedLabel}>Đang nối ({linkedItems.length})</span>
            <div className={styles.chips}>
              {linkedItems.map(({ relId, item }) => (
                <span key={relId} className={styles.chip}>
                  {renderChipIcon(item)}
                  <span className={styles.chipText}>{item.title}</span>
                  <button
                    type="button"
                    className={styles.chipRemove}
                    aria-label={`Bỏ liên kết với «${item.title}»`}
                    title="Bỏ liên kết"
                    onClick={() => unlinkRel(relId)}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        <div className={styles.searchBox}>
          <Search size={14} className={styles.searchIcon} aria-hidden="true" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Lọc theo tên, hoặc gõ tên việc mới…"
            aria-label="Tìm mục để liên kết"
            className={styles.searchInput}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault();
                const first = groups[0]?.items[0];
                if (first) linkTo(first.id, first.title);
                else if (q.trim()) void createAndLinkTask();
              }
            }}
          />
          {q && (
            <button type="button" className={styles.clearBtn} aria-label="Xoá lọc" onClick={() => setQ('')}>
              <X size={13} />
            </button>
          )}
        </div>

        <div className={styles.listScroll}>
          {groups.length === 0 ? (
            <p className={styles.emptyText}>{q.trim() ? 'Không có mục có sẵn trùng tên.' : 'Chưa có mục nào khác trong Không gian để nối.'}</p>
          ) : (
            groups.map((g) => (
              <div key={g.label} className={styles.groupBlock}>
                <div className={styles.groupHeading}>{g.label}</div>
                <ul className={styles.groupList} role="listbox" aria-label={g.label}>
                  {g.items.map((it) => (
                    <li key={it.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={false}
                        className={styles.optionBtn}
                        onClick={() => linkTo(it.id, it.title)}
                      >
                        <Plus size={13} className={styles.optionPlus} aria-hidden="true" />
                        <span className={styles.optionTitle}>{it.title}</span>
                        {it.hint && <span className={styles.optionHint}>{it.hint}</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>

        {q.trim() && spaceId && (
          <button type="button" className={styles.createTaskBtn} onClick={() => void createAndLinkTask()}>
            <Plus size={14} aria-hidden="true" />
            <span>Tạo việc mới «{q.trim()}» và nối ngay</span>
          </button>
        )}
      </div>
    </Dialog>
  );
}
