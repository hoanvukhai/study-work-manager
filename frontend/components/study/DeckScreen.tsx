'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowLeftRight, ClipboardList, Copy, FileText, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { useAddCards, useDeck, useDeleteCard, useUpdateCard } from '@/hooks/useStudy';
import { useCopyWithUndo, useMoveToSpaceWithUndo, useTrashWithUndo, useUpdateObject } from '@/hooks/useObjects';
import { useSpaces } from '@/hooks/useSpaces';
import SpacePickerList from '@/components/spaces/SpacePickerList';
import { useScope } from '@/lib/scope-context';
import { spaceUrl } from '@/lib/space-url';
import { formatDue } from '@/lib/datetime';
import { parseCardLines, type DeckCard } from '@/lib/study-api';
import TaskNotes from '@/components/objects/TaskNotes';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import PopMenu, { type PopMenuItem } from '@/components/ui/PopMenu';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { learnedPct } from './DeckList';
import styles from './Study.module.css';

const MAX_FRONT = 500;

function cardStatus(c: DeckCard): string {
  if (c.isNew) return 'Mới';
  if (c.learned) return 'Đã thuộc';
  return new Date(c.dueAt).getTime() <= Date.now() ? 'Đến hạn' : `Ôn ${formatDue(c.dueAt, false)}`;
}

/** Một dòng thẻ: bấm để sửa (Enter lưu, Shift+Enter xuống dòng, Esc thôi), đảo mặt, xoá (có Hoàn tác). */
function CardRow({ card, noteHref, onSave, onDelete }: { card: DeckCard; noteHref?: string; onSave: (patch: { front?: string; back?: string }) => Promise<unknown>; onDelete: () => void }) {
  const [editing, setEditing] = useState(false);
  const [front, setFront] = useState(card.front);
  const [back, setBack] = useState(card.back);
  const canSwap = card.back.length <= MAX_FRONT;

  const start = () => {
    setFront(card.front);
    setBack(card.back);
    setEditing(true);
  };
  const save = async () => {
    const f = front.trim();
    const b = back.trim();
    if (!f || !b) return;
    if (f !== card.front || b !== card.back) await onSave({ front: f, back: b });
    setEditing(false);
  };
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') setEditing(false);
    else if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void save();
    }
  };

  if (editing) {
    return (
      <li className={`${styles.cardRow} ${styles.cardRowEditing}`}>
        <textarea className={styles.cardInput} value={front} rows={2} maxLength={MAX_FRONT} aria-label="Sửa mặt trước" autoFocus onChange={(e) => setFront(e.target.value)} onKeyDown={keys} />
        <textarea className={styles.cardInput} value={back} rows={2} maxLength={2000} aria-label="Sửa mặt sau" onChange={(e) => setBack(e.target.value)} onKeyDown={keys} />
        <span className={styles.cardActions}>
          <Button size="sm" variant="primary" onClick={() => void save()} disabled={!front.trim() || !back.trim()}>
            Lưu
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
            Thôi
          </Button>
        </span>
      </li>
    );
  }
  return (
    <li className={styles.cardRow}>
      <span className={styles.cardSide}>{card.front}</span>
      <span className={`${styles.cardSide} ${styles.cardSideBack}`}>{card.back}</span>
      <span className={styles.cardActions}>
        <span className={styles.cardStatus}>{cardStatus(card)}</span>
        {noteHref && (
          <Link href={noteHref} className={styles.iconBtn} title={`Ghi chú nguồn: ${card.noteTitle}`} aria-label={`Mở ghi chú nguồn «${card.noteTitle}»`}>
            <FileText size={14} />
          </Link>
        )}
        <button type="button" className={styles.iconBtn} title="Sửa" aria-label={`Sửa thẻ «${card.front}»`} onClick={start}>
          <Pencil size={14} />
        </button>
        <button
          type="button"
          className={styles.iconBtn}
          title={canSwap ? 'Đảo mặt trước và mặt sau' : 'Mặt sau dài quá 500 ký tự nên không đổi lên mặt trước được'}
          aria-label={`Đảo mặt thẻ «${card.front}»`}
          disabled={!canSwap}
          onClick={() => void onSave({ front: card.back, back: card.front })}
        >
          <ArrowLeftRight size={14} />
        </button>
        <button type="button" className={`${styles.iconBtn} ${styles.iconDanger}`} title="Xoá (có Hoàn tác)" aria-label={`Xoá thẻ «${card.front}»`} onClick={onDelete}>
          <Trash2 size={14} />
        </button>
      </span>
    </li>
  );
}

/** Hộp «Dán nhiều thẻ»: mỗi dòng một thẻ, hai mặt cách nhau bằng Tab (dán từ Excel, Google Sheets, Quizlet) hoặc « - ». */
function BulkAddDialog({ onClose, onAdd }: { onClose: () => void; onAdd: (cards: { front: string; back: string }[]) => Promise<boolean> }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const parsed = useMemo(() => parseCardLines(text), [text]);
  const add = async () => {
    if (parsed.cards.length === 0) return;
    setBusy(true);
    const ok = await onAdd(parsed.cards);
    setBusy(false);
    if (ok) onClose();
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title="Dán nhiều thẻ"
      description="Mỗi dòng một thẻ. Hai mặt cách nhau bằng dấu Tab (chép từ Excel, Google Sheets, Quizlet) hoặc « - »."
      maxWidth={620}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Huỷ
          </Button>
          <Button variant="primary" onClick={() => void add()} loading={busy} disabled={parsed.cards.length === 0}>
            {parsed.cards.length > 0 ? `Thêm ${parsed.cards.length} thẻ` : 'Thêm'}
          </Button>
        </>
      }
    >
      <textarea
        className={styles.bulkInput}
        rows={10}
        autoFocus
        value={text}
        aria-label="Các thẻ, mỗi dòng một thẻ"
        placeholder={'Container là gì? - Bản đang chạy của một image\nVolume - Nơi lưu dữ liệu ngoài container'}
        onChange={(e) => setText(e.target.value)}
      />
      <p className={styles.hint} aria-live="polite">
        {parsed.cards.length > 0 ? `Sẽ thêm ${parsed.cards.length} thẻ` : 'Chưa nhận ra thẻ nào'}
        {parsed.skipped > 0 ? ` · bỏ qua ${parsed.skipped} dòng không có Tab hay « - »` : ''}
      </p>
      {parsed.cards.length > 0 && (
        <ul className={styles.bulkPreview}>
          {parsed.cards.slice(0, 3).map((c, i) => (
            <li key={i}>
              <b>{c.front}</b> → {c.back}
            </li>
          ))}
          {parsed.cards.length > 3 && <li>… và {parsed.cards.length - 3} thẻ nữa</li>}
        </ul>
      )}
    </Dialog>
  );
}

/** Đổi danh sách thẻ thành các dòng «mặt trước ⇥ mặt sau» (bỏ xuống dòng/tab bên trong thẻ) để dán vào Quizlet, Anki, bảng tính. */
function formatCardsForCopy(cards: DeckCard[]): string {
  const clean = (s: string) => s.replace(/[\r\n\t]+/g, ' ').trim();
  return cards.map((c) => `${clean(c.front)}\t${clean(c.back)}`).join('\n');
}

/**
 * Trang một bộ thẻ (QD-66): tên (bấm để đổi), số thẻ, % đã thuộc, «Ôn bộ này»; mục «Ghi chú» nối bộ với ghi chú (như
 * việc, sự kiện); dòng thêm thẻ (Tab sang mặt sau, Enter là thêm và gõ tiếp), «Dán nhiều thẻ», «Sao chép các thẻ»; danh sách thẻ mới thêm
 * ở trên: sửa, đảo mặt, xoá (có Hoàn tác). Xoá bộ thì vào Thùng rác.
 */
export default function DeckScreen({ deckId }: { deckId: string }) {
  const { href, spaceId } = useScope();
  const router = useRouter();
  const toast = useToast();
  const { data: deck, isLoading, isError } = useDeck(deckId);
  const { data: spaces = [] } = useSpaces();
  const addCards = useAddCards(deckId);
  const updateCard = useUpdateCard();
  const deleteCard = useDeleteCard();
  const updateObject = useUpdateObject();
  const trash = useTrashWithUndo();
  const moveWithUndo = useMoveToSpaceWithUndo();
  const copyWithUndo = useCopyWithUndo();
  const [renaming, setRenaming] = useState(false);
  const [title, setTitle] = useState('');
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [bulk, setBulk] = useState(false);
  const [copyFallback, setCopyFallback] = useState<string | null>(null);
  const frontRef = useRef<HTMLTextAreaElement>(null);
  const backRef = useRef<HTMLTextAreaElement>(null);
  const copyAreaRef = useRef<HTMLTextAreaElement>(null);

  // Mở từ ngoài hoặc từ Không gian khác thì vào trong Không gian của chính bộ thẻ (như trang ghi chú)
  useEffect(() => {
    if (deck?.spaceId && deck.spaceId !== spaceId) router.replace(spaceUrl(deck.spaceId, `/review/decks/${deck.id}`));
  }, [deck?.spaceId, deck?.id, spaceId, router]);

  useEffect(() => {
    if (copyFallback !== null) copyAreaRef.current?.select();
  }, [copyFallback]);

  if (isLoading) return <Skeleton height={300} />;
  if (isError || !deck) return <div className={styles.done}>Không tìm thấy bộ thẻ này (có thể đã bị xoá).</div>;
  const inTrash = deck.lifecycle !== 'ACTIVE';
  const pct = learnedPct(deck.learned, deck.total);
  const newestFirst = [...deck.cards].reverse();

  const currentSpaceId = deck.spaceId ?? spaceId;
  const otherSpaces = spaces.filter((sp) => sp.id !== currentSpaceId && !sp.archivedAt);
  const copyTargets = [...spaces.filter((sp) => sp.id === currentSpaceId), ...otherSpaces];
  const menuItems: PopMenuItem[] = inTrash
    ? []
    : [
        {
          label: 'Chuyển sang Không gian',
          disabled: otherSpaces.length === 0,
          hint: otherSpaces.length === 0 ? 'chưa có' : undefined,
          submenuTitle: 'Chuyển sang Không gian',
          submenuRender:
            otherSpaces.length > 0
              ? (close) => (
                  <SpacePickerList
                    spaces={otherSpaces}
                    ariaLabelPrefix="Chuyển sang"
                    onSelect={(sp) => {
                      close();
                      if (currentSpaceId) void moveWithUndo({ id: deck.id, title: deck.title, fromSpaceId: currentSpaceId }, sp);
                    }}
                  />
                )
              : undefined,
        },
        {
          label: 'Tạo bản sao ở…',
          submenuTitle: 'Tạo bản sao ở',
          submenuRender: (close) => (
            <SpacePickerList
              spaces={copyTargets}
              pinFirstId={currentSpaceId}
              ariaLabelPrefix="Tạo bản sao ở"
              hintFor={(sp) => (sp.id === currentSpaceId ? 'đang ở đây' : undefined)}
              onSelect={(sp) => {
                close();
                void copyWithUndo({ id: deck.id, title: deck.title }, sp).then((created) => {
                  if (created) router.push(spaceUrl(sp.id, `/review/decks/${created.id}`));
                });
              }}
            />
          ),
        },
        {
          label: 'Xoá bộ thẻ',
          danger: true,
          dividerBefore: true,
          onSelect: () => {
            void trash({ id: deck.id, title: deck.title }).then((ok) => ok && router.push(href('/review?view=decks')));
          },
        },
      ];

  const rename = async () => {
    const t = title.trim();
    setRenaming(false);
    if (!t || t === deck.title) return;
    try {
      await updateObject.mutateAsync({ id: deck.id, payload: { title: t } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không đổi được tên');
    }
  };
  const addOne = async () => {
    const f = front.trim();
    const b = back.trim();
    if (!f) return frontRef.current?.focus();
    if (!b) return backRef.current?.focus();
    const res = await addCards([{ front: f, back: b }]);
    if (res) {
      setFront('');
      setBack('');
      frontRef.current?.focus();
    }
  };
  const addKeys = (side: 'front' | 'back') => (e: React.KeyboardEvent) => {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    if (side === 'front' && !back.trim()) backRef.current?.focus();
    else void addOne();
  };

  const copyCards = async () => {
    if (!deck || deck.cards.length === 0) return;
    const text = formatCardsForCopy(deck.cards);
    try {
      if (!navigator.clipboard?.writeText) throw new Error('no-clipboard');
      await navigator.clipboard.writeText(text);
      toast.success(`Đã chép ${deck.cards.length} thẻ. Dán được vào Quizlet, Anki hay bảng tính.`);
    } catch {
      setCopyFallback(text);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.deckTop}>
        <Link href={href('/review?view=decks')} className={styles.backLink}>
          <ArrowLeft size={14} aria-hidden="true" /> Bộ thẻ
        </Link>
        <div className={styles.deckHeadRow}>
          {renaming ? (
            <input
              className={`${styles.input} ${styles.deckTitleInput}`}
              autoFocus
              value={title}
              maxLength={255}
              aria-label="Tên bộ thẻ"
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => void rename()}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void rename();
                else if (e.key === 'Escape') setRenaming(false);
              }}
            />
          ) : (
            <h1 className={styles.deckName}>
              <button
                type="button"
                className={styles.deckNameBtn}
                title="Bấm để đổi tên"
                disabled={inTrash}
                onClick={() => {
                  setTitle(deck.title);
                  setRenaming(true);
                }}
              >
                {deck.title}
              </button>
            </h1>
          )}
          {!inTrash && <PopMenu label="Thêm tuỳ chọn" className={styles.iconBtn} icon={<MoreHorizontal size={18} />} items={menuItems} />}
        </div>
        <p className={styles.deckMeta}>
          {deck.total} thẻ · {deck.due} đến hạn · {deck.newCount} mới · {pct}% đã thuộc
        </p>
        {inTrash && <p className={styles.trashNote}>Bộ thẻ này đang ở Thùng rác. Khôi phục ở Thùng rác để dùng tiếp.</p>}
        <div className={styles.deckNotes} role="group" aria-label="Ghi chú của bộ thẻ">
          <span className={styles.deckNotesLabel}>
            <FileText size={14} aria-hidden="true" />
            Ghi chú
          </span>
          <TaskNotes
            taskId={deck.id}
            itemType="DECK"
            readOnly={inTrash}
            onOpenNote={(id) => router.push(href(`/notes/${id}`))}
            onNewNote={() => router.push(href(`/notes/new?for=${deck.id}`))}
            onOpenMap={() => router.push(href(`/map?from=${deck.id}`))}
            onViewAll={() => router.push(href(`/notes?task=${deck.id}`))}
          />
        </div>
        {!inTrash && (
          <div className={styles.deckActions}>
            {deck.total > 0 && (
              <Link href={href(`/review?deck=${deck.id}`)} className={styles.primaryLink}>
                Ôn bộ này
              </Link>
            )}
            {deck.total >= 2 && (
              <Link href={href(`/review?view=quiz&deck=${deck.id}`)} className={styles.secondaryLink}>
                Kiểm tra bộ này
              </Link>
            )}
            <Button variant="outline" size="sm" onClick={() => setBulk(true)}>
              <ClipboardList size={14} aria-hidden="true" /> Dán nhiều thẻ
            </Button>
            {deck.total > 0 && (
              <Button variant="outline" size="sm" onClick={() => void copyCards()}>
                <Copy size={14} aria-hidden="true" /> Sao chép các thẻ
              </Button>
            )}
          </div>
        )}
      </div>

      <section className={styles.panel} aria-label="Thẻ trong bộ">
        {!inTrash && (
          <div className={styles.addRow}>
            <textarea
              ref={frontRef}
              className={styles.cardInput}
              rows={2}
              value={front}
              maxLength={MAX_FRONT}
              placeholder="Mặt trước (câu hỏi, thuật ngữ)"
              aria-label="Mặt trước của thẻ mới"
              autoFocus={deck.total === 0}
              onChange={(e) => setFront(e.target.value)}
              onKeyDown={addKeys('front')}
            />
            <textarea
              ref={backRef}
              className={styles.cardInput}
              rows={2}
              value={back}
              maxLength={2000}
              placeholder="Mặt sau (đáp án, nghĩa)"
              aria-label="Mặt sau của thẻ mới"
              onChange={(e) => setBack(e.target.value)}
              onKeyDown={addKeys('back')}
            />
            <Button variant="primary" onClick={() => void addOne()} disabled={!front.trim() || !back.trim()}>
              Thêm thẻ
            </Button>
          </div>
        )}
        {!inTrash && <p className={styles.hint}>Tab sang mặt sau, Enter là thêm rồi gõ thẻ tiếp; Shift+Enter để xuống dòng.</p>}
        {deck.total === 0 ? (
          <div className={styles.done}>Bộ này chưa có thẻ nào.</div>
        ) : (
          <ul className={styles.cardList} aria-label="Các thẻ">
            {newestFirst.map((c) => (
              <CardRow
                key={c.id}
                card={c}
                noteHref={c.noteId ? href(`/notes/${c.noteId}`) : undefined}
                onSave={(patch) => updateCard(c.id, patch)}
                onDelete={() => void deleteCard(c)}
              />
            ))}
          </ul>
        )}
      </section>

      {bulk && <BulkAddDialog onClose={() => setBulk(false)} onAdd={async (cards) => !!(await addCards(cards))} />}
      <Dialog
        open={copyFallback !== null}
        onClose={() => setCopyFallback(null)}
        title="Sao chép các thẻ"
        description="Trình duyệt không cho ghi thẳng vào bộ nhớ tạm. Bấm Ctrl+C để chép danh sách thẻ bên dưới."
        maxWidth={620}
        footer={
          <Button variant="primary" onClick={() => setCopyFallback(null)}>
            Đóng
          </Button>
        }
      >
        <textarea
          ref={copyAreaRef}
          className={styles.bulkInput}
          rows={10}
          readOnly
          value={copyFallback ?? ''}
          aria-label="Nội dung các thẻ để sao chép"
          onFocus={(e) => e.currentTarget.select()}
        />
      </Dialog>
    </div>
  );
}
