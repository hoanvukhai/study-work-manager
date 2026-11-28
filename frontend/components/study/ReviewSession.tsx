'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpenCheck, FileText, Layers } from 'lucide-react';
import { useDueCards, useReviewCard } from '@/hooks/useStudy';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useScope } from '@/lib/scope-context';
import type { Grade } from '@/lib/study-api';
import styles from './Study.module.css';

const GRADES: { grade: Grade; label: string; keyHint: string; className: string }[] = [
  { grade: 'AGAIN', label: 'Quên', keyHint: '1', className: styles.gradeAgain },
  { grade: 'HARD', label: 'Khó', keyHint: '2', className: styles.gradeHard },
  { grade: 'GOOD', label: 'Nhớ', keyHint: '3', className: styles.gradeGood },
  { grade: 'EASY', label: 'Dễ', keyHint: '4', className: styles.gradeEasy },
];

export function formatInterval(minutes: number): string {
  if (minutes < 60) return `${minutes} phút`;
  if (minutes < 24 * 60) return `${Math.round(minutes / 60)} giờ`;
  const days = Math.round(minutes / (24 * 60));
  if (days < 30) return `${days} ngày`;
  return `${Math.round(days / 30)} tháng`;
}

/**
 * «Ôn hôm nay» của khu Học tập (QD-66): thẻ đã học đến hạn trước, rồi thẻ mới (tối đa 20 thẻ mới mỗi ngày mỗi Không
 * gian). Ôn mọi bộ của Không gian, hoặc một bộ (`deckId`). Lật thẻ, chấm 4 mức; mỗi nút ghi kèm lần ôn tới.
 */
export default function ReviewSession({ spaceId, deckId, deckTitle, onPickDecks }: { spaceId?: string; deckId?: string; deckTitle?: string; onPickDecks?: () => void }) {
  const { href } = useScope();
  const { data, isLoading, isError, refetch } = useDueCards(20, { spaceId, deckId });
  const reviewMutation = useReviewCard();
  const toast = useToast();

  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [reviewed, setReviewed] = useState(0);

  const cards = data?.cards ?? [];
  const card = cards[index];

  const grade = useCallback(
    async (g: Grade) => {
      if (!card || reviewMutation.isPending) return;
      try {
        await reviewMutation.mutateAsync({ id: card.id, grade: g });
        setReviewed((n) => n + 1);
        setRevealed(false);
        setIndex((i) => i + 1);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Không lưu được kết quả ôn');
      }
    },
    [card, reviewMutation, toast],
  );

  // Phím tắt nhanh 1–4 khi đã lật đáp án (bỏ qua nếu đang ở ô nhập liệu hoặc mở hộp thoại)
  useEffect(() => {
    if (!card || !revealed) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (document.querySelector('[data-modal-dialog="true"]')) return;
      const idxKey = Number(e.key) - 1;
      if (idxKey >= 0 && idxKey < GRADES.length) {
        e.preventDefault();
        void grade(GRADES[idxKey].grade);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [card, revealed, grade]);

  const startAgain = async () => {
    setIndex(0);
    setRevealed(false);
    setReviewed(0);
    await refetch();
  };

  return (
    <section className={styles.panel} aria-label="Ôn tập thẻ">
      <div className={styles.panelTitle}>
        <BookOpenCheck size={18} color="var(--primary-blue)" aria-hidden="true" />
        <span>{deckId ? `Ôn bộ «${deckTitle ?? '…'}»` : 'Ôn hôm nay'}</span>
        {deckId && (
          <Link href={href('/review')} className={styles.panelLink}>
            Ôn mọi bộ
          </Link>
        )}
      </div>

      {isLoading && <Skeleton height={180} />}
      {isError && <div className={styles.done}>Không tải được thẻ ôn tập.</div>}

      {data && data.totalCards === 0 && (
        <div className={styles.done}>
          {deckId ? 'Bộ này chưa có thẻ nào.' : 'Chưa có thẻ nào. Tạo một bộ thẻ rồi thêm thẻ để bắt đầu ôn.'}
          {onPickDecks && (
            <div style={{ marginTop: 12 }}>
              <Button variant="outline" size="sm" onClick={onPickDecks}>
                Đến «Bộ thẻ»
              </Button>
            </div>
          )}
        </div>
      )}

      {data && data.totalCards > 0 && !card && (
        <div className={styles.done}>
          {reviewed > 0 ? `Xong! Bạn đã ôn ${reviewed} thẻ.` : 'Hôm nay không còn thẻ nào cần ôn.'}
          <div style={{ marginTop: 12 }}>
            <Button variant="outline" size="sm" onClick={startAgain}>
              Kiểm tra lại thẻ đến hạn
            </Button>
          </div>
        </div>
      )}

      {card && (
        <>
          <div className={styles.progressRow}>
            <span className={styles.progressCount}>
              {index + 1}/{cards.length}
              {data && data.dueCount > cards.length ? ` (còn ${data.dueCount - cards.length} thẻ nữa)` : ''}
            </span>
            <div className={styles.progressTrack}>
              <div className={styles.progressFill} style={{ width: `${(index / cards.length) * 100}%` }} />
            </div>
          </div>
          {data && data.newToday > 0 && index === 0 && (
            <div className={styles.hint}>
              Hôm nay có {data.newToday} thẻ mới (tối đa {data.newLimit} thẻ mới mỗi ngày).
            </div>
          )}

          <div className={`${styles.cardFace} ${revealed ? styles.cardFaceRevealed : ''}`}>
            <div className={styles.cardMeta}>
              {!deckId && (
                <span className={styles.chip}>
                  <Layers size={12} aria-hidden="true" /> {card.deckTitle}
                </span>
              )}
              {card.isNew && <span className={`${styles.chip} ${styles.chipNew}`}>Thẻ mới</span>}
              {card.contextReason && <span className={`${styles.chip} ${styles.chipContext}`}>{card.contextReason}</span>}
            </div>
            <div className={styles.cardLabel}>Mặt trước</div>
            <div className={styles.cardText}>{card.front}</div>
            {revealed && (
              <div className={styles.cardAnswerWrap}>
                <div className={styles.cardLabel}>Đáp án</div>
                <div className={styles.cardAnswer}>{card.back}</div>
              </div>
            )}
            {revealed && card.noteId && (
              <Link href={href(`/notes/${card.noteId}`)} className={styles.sourceLink}>
                <FileText size={13} aria-hidden="true" />
                Mở ghi chú «{card.noteTitle}»
              </Link>
            )}
          </div>

          {!revealed ? (
            <Button variant="primary" className={styles.revealBtn} onClick={() => setRevealed(true)}>
              Hiện đáp án
            </Button>
          ) : (
            <>
              <div className={styles.gradeRow}>
                {GRADES.map((g) => (
                  <button
                    key={g.grade}
                    type="button"
                    className={`${styles.gradeBtn} ${g.className}`}
                    disabled={reviewMutation.isPending}
                    onClick={() => grade(g.grade)}
                  >
                    <span>{g.label}</span>
                    <small>{formatInterval(card.previewMinutes[g.grade])}</small>
                  </button>
                ))}
              </div>
              <div className={styles.hint}>Dưới tên mỗi nút là lúc thẻ quay lại để ôn (phím nhanh 1–4)</div>
            </>
          )}
        </>
      )}
    </section>
  );
}
