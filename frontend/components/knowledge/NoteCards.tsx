'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Check, ChevronDown, Layers, Plus } from 'lucide-react';
import { addCards } from '@/lib/study-api';
import { useDecks, STUDY_QUERY_KEY } from '@/hooks/useStudy';
import { useCreateObject } from '@/hooks/useObjects';
import { useCreateRelation } from '@/hooks/useRelations';
import { useToast } from '@/components/ui/Toast';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import styles from './NoteCards.module.css';

const MAX_FRONT = 500;
const MAX_BACK = 2000;
const NEW_DECK = '__new__';

/**
 * «Tạo thẻ» ngay trong trang ghi chú (#1): bôi đen một đoạn rồi bấm nút thì đoạn đó thành «Mặt sau», gõ câu hỏi ở «Mặt trước».
 * Thẻ gắn với ghi chú này (xem lại được nguồn); chọn bộ thẻ có sẵn hoặc tạo bộ mới tên theo ghi chú, nối sẵn với ghi chú.
 */
export default function NoteCards({
  noteId,
  noteTitle,
  spaceId,
  initialBack,
  onClose,
}: {
  noteId: string;
  noteTitle: string;
  spaceId: string;
  initialBack: string;
  onClose: () => void;
}) {
  const { data: decks } = useDecks(spaceId);
  const qc = useQueryClient();
  const toast = useToast();
  const createDeck = useCreateObject();
  const createRel = useCreateRelation();
  const [deckId, setDeckId] = useState('');
  const [deckName, setDeckName] = useState(noteTitle);
  const [front, setFront] = useState('');
  const [back, setBack] = useState(initialBack.slice(0, MAX_BACK));
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (anchorRef.current?.contains(e.target as Node | null)) return;
      setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [menuOpen]);

  // Chưa có bộ thẻ nào thì mặc định tạo bộ mới; chưa chọn thì lấy bộ đầu tiên
  const choice = deckId || (decks && decks.length > 0 ? decks[0].id : NEW_DECK);
  const isNew = choice === NEW_DECK;
  const currentDeckTitle = isNew ? '＋ Bộ thẻ mới…' : decks?.find((d) => d.id === choice)?.title ?? '＋ Bộ thẻ mới…';
  const ok = front.trim() && back.trim() && (!isNew || deckName.trim());

  const add = async () => {
    if (!ok || busy) return;
    setBusy(true);
    try {
      let target = choice;
      if (isNew) {
        const deck = await createDeck.mutateAsync({ type: 'DECK', title: deckName.trim().slice(0, 255), spaceId });
        target = deck.id;
        setDeckId(deck.id);
        createRel.mutate({ fromObjectId: noteId, toObjectId: deck.id, relationType: 'RELATES_TO' });
      }
      await addCards(target, [{ front: front.trim(), back: back.trim(), noteId }]);
      void qc.invalidateQueries({ queryKey: STUDY_QUERY_KEY });
      void qc.invalidateQueries({ queryKey: ['library'] });
      setAdded((n) => n + 1);
      setFront('');
      setBack('');
      toast.success('Đã thêm thẻ');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không thêm được thẻ');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title="Tạo thẻ từ ghi chú"
      description="Bôi đen một đoạn trong ghi chú rồi bấm «Tạo thẻ» để đưa đoạn đó vào Mặt sau; gõ câu hỏi ở Mặt trước."
      maxWidth={560}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {added > 0 ? `Xong (${added} thẻ)` : 'Đóng'}
          </Button>
          <Button variant="primary" onClick={() => void add()} loading={busy} disabled={!ok}>
            Thêm thẻ
          </Button>
        </>
      }
    >
      <div className={styles.form}>
        <div className={styles.field}>
          <span className={styles.fieldLabel}>Bộ thẻ</span>
          <div ref={anchorRef} className={styles.selectAnchor}>
            <button
              type="button"
              aria-label="Bộ thẻ"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className={styles.selectTrigger}
              onClick={() => setMenuOpen((v) => !v)}
            >
              {isNew ? (
                <Plus size={14} className={styles.selectIconBlue} aria-hidden="true" />
              ) : (
                <Layers size={14} className={styles.selectIcon} aria-hidden="true" />
              )}
              <span className={styles.selectTriggerLabel}>{currentDeckTitle}</span>
              <ChevronDown size={14} className={`${styles.selectCaret} ${menuOpen ? styles.selectCaretOpen : ''}`} aria-hidden="true" />
            </button>

            {menuOpen && (
              <div className={styles.selectPopover} role="menu" aria-label="Chọn bộ thẻ">
                {(decks ?? []).map((d) => {
                  const cur = choice === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      role="menuitem"
                      className={`${styles.selectOption} ${cur ? styles.selectOptionCurrent : ''}`}
                      onClick={() => {
                        setDeckId(d.id);
                        setMenuOpen(false);
                      }}
                    >
                      <Layers size={14} className={styles.selectIcon} aria-hidden="true" />
                      <span className={styles.selectOptionLabel}>{d.title}</span>
                      {cur && <Check size={14} className={styles.selectCheck} aria-hidden="true" />}
                    </button>
                  );
                })}
                <button
                  type="button"
                  role="menuitem"
                  className={`${styles.selectOption} ${isNew ? styles.selectOptionCurrent : ''}`}
                  onClick={() => {
                    setDeckId(NEW_DECK);
                    setMenuOpen(false);
                  }}
                >
                  <Plus size={14} className={styles.selectIconBlue} aria-hidden="true" />
                  <span className={styles.selectOptionLabel}>Bộ thẻ mới…</span>
                  {isNew && <Check size={14} className={styles.selectCheck} aria-hidden="true" />}
                </button>
              </div>
            )}
          </div>
        </div>

        {isNew && (
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Tên bộ thẻ mới</span>
            <input value={deckName} maxLength={255} aria-label="Tên bộ thẻ mới" onChange={(e) => setDeckName(e.target.value)} />
          </label>
        )}
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Mặt trước (câu hỏi)</span>
          <textarea rows={2} autoFocus value={front} maxLength={MAX_FRONT} aria-label="Mặt trước" onChange={(e) => setFront(e.target.value)} />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Mặt sau (đáp án)</span>
          <textarea rows={4} value={back} maxLength={MAX_BACK} aria-label="Mặt sau" onChange={(e) => setBack(e.target.value)} />
        </label>
      </div>
    </Dialog>
  );
}
