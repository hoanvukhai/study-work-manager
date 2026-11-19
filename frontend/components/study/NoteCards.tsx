'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNoteCards, useSyncCards } from '@/hooks/useStudy';
import { useToast } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import { getObject, updateObject } from '@/lib/objects-api';
import { syncNoteCards } from '@/lib/study-api';
import { appendCardLines, validCard } from '@/lib/cards-text';
import { AiCardsSuggest } from '@/components/ai/AiAssist';
import styles from './Study.module.css';

interface Props {
  noteId: string;
  /** Nội dung đang sửa chưa lưu → phải lưu trước khi tạo thẻ (thẻ lấy từ bản đã lưu). */
  dirty: boolean;
}

function dueLabel(iso: string): string {
  const diffMin = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  if (diffMin <= 0) return 'Cần ôn';
  if (diffMin < 60) return `Sau ${diffMin} phút`;
  if (diffMin < 24 * 60) return `Sau ${Math.round(diffMin / 60)} giờ`;
  return `Sau ${Math.round(diffMin / (24 * 60))} ngày`;
}

export default function NoteCards({ noteId, dirty }: Props) {
  const { data: cards = [] } = useNoteCards(noteId);
  const syncMutation = useSyncCards();
  const toast = useToast();
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [busy, setBusy] = useState(false);

  /** Thêm một thẻ: ghi dòng `Hỏi :: Đáp` vào mục «Ghi nhớ» của ghi chú rồi đồng bộ thẻ. */
  const addCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validCard(front, back)) return;
    setBusy(true);
    try {
      const note = await getObject(noteId);
      await updateObject(noteId, { description: appendCardLines(note.description, [`${front.trim()} :: ${back.trim()}`]) });
      await syncNoteCards(noteId);
      for (const k of [['objects'], ['study'], ['library']]) qc.invalidateQueries({ queryKey: k });
      toast.success('Đã thêm thẻ');
      setFront('');
      setBack('');
      setAdding(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thêm được thẻ');
    } finally {
      setBusy(false);
    }
  };

  const handleSync = async () => {
    try {
      const r = await syncMutation.mutateAsync(noteId);
      toast.success(
        r.total === 0
          ? 'Không tìm thấy dòng "Câu hỏi :: Trả lời" nào'
          : `Đã đồng bộ ${r.total} thẻ (mới ${r.created}, cập nhật ${r.updated}, xoá ${r.removed})`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tạo được thẻ ôn tập');
    }
  };

  return (
    <div className={styles.noteCards}>
      <div className={styles.noteCardsHint}>
        Viết mỗi thẻ trên một dòng: <code>Câu hỏi :: Trả lời</code>. Thẻ nào không còn trong nội dung sẽ bị xoá khi đồng bộ.
      </div>
      <div>
        <Button variant="outline" size="sm" onClick={handleSync} disabled={dirty || syncMutation.isPending}>
          {cards.length ? 'Đồng bộ thẻ ôn tập' : 'Tạo thẻ ôn tập'}
        </Button>
        {!adding && (
          <Button variant="ghost" size="sm" onClick={() => setAdding(true)} disabled={dirty}>
            ＋ Thêm thẻ
          </Button>
        )}
        {dirty && <span className={styles.noteCardsHint}> Hãy lưu thay đổi trước.</span>}
        {adding && (
          <form onSubmit={addCard} style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
            <input value={front} onChange={(e) => setFront(e.target.value)} placeholder="Câu hỏi" aria-label="Mặt trước của thẻ" maxLength={300} autoFocus style={{ padding: '6px 8px' }} />
            <input value={back} onChange={(e) => setBack(e.target.value)} placeholder="Trả lời" aria-label="Mặt sau của thẻ" maxLength={500} style={{ padding: '6px 8px' }} />
            <div style={{ display: 'flex', gap: 8 }}>
              <Button type="submit" size="sm" loading={busy} disabled={!validCard(front, back)}>
                Thêm thẻ
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setAdding(false)}>
                Bỏ
              </Button>
            </div>
          </form>
        )}
        <AiCardsSuggest noteId={noteId} dirty={dirty} />
      </div>
      {cards.map((c) => (
        <div key={c.id} className={styles.noteCardItem}>
          <span>
            {c.front} → {c.back}
          </span>
          <span className={styles.noteCardDue}>{dueLabel(c.dueAt)}</span>
        </div>
      ))}
    </div>
  );
}
