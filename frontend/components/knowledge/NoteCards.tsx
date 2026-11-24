'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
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
 * Chưa dùng AI: do người dùng tự viết thẻ.
 */
export default function NoteCards({ noteId, noteTitle, spaceId, initialBack, onClose }: { noteId: string; noteTitle: string; spaceId: string; initialBack: string; onClose: () => void }) {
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

  // Chưa có bộ thẻ nào thì mặc định tạo bộ mới; chưa chọn thì lấy bộ đầu tiên
  const choice = deckId || (decks && decks.length > 0 ? decks[0].id : NEW_DECK);
  const isNew = choice === NEW_DECK;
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
        // Bộ thẻ mới nối sẵn với ghi chú, để mở ghi chú từ bộ thẻ và ngược lại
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
        <label className={styles.field}>
          <span>Bộ thẻ</span>
          <select value={choice} onChange={(e) => setDeckId(e.target.value)} aria-label="Bộ thẻ">
            {(decks ?? []).map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
            <option value={NEW_DECK}>＋ Bộ thẻ mới…</option>
          </select>
        </label>
        {isNew && (
          <label className={styles.field}>
            <span>Tên bộ thẻ mới</span>
            <input value={deckName} maxLength={255} aria-label="Tên bộ thẻ mới" onChange={(e) => setDeckName(e.target.value)} />
          </label>
        )}
        <label className={styles.field}>
          <span>Mặt trước (câu hỏi)</span>
          <textarea rows={2} autoFocus value={front} maxLength={MAX_FRONT} aria-label="Mặt trước" onChange={(e) => setFront(e.target.value)} />
        </label>
        <label className={styles.field}>
          <span>Mặt sau (đáp án)</span>
          <textarea rows={4} value={back} maxLength={MAX_BACK} aria-label="Mặt sau" onChange={(e) => setBack(e.target.value)} />
        </label>
      </div>
    </Dialog>
  );
}
