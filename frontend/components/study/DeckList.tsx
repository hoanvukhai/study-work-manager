'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Layers, Search, X } from 'lucide-react';
import { useDecks } from '@/hooks/useStudy';
import { useCreateObject } from '@/hooks/useObjects';
import { useScope } from '@/lib/scope-context';
import { fold } from '@/components/knowledge/LinkPicker';
import { renderHighlightedText } from '@/lib/highlight-match';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import styles from './Study.module.css';

/** % thẻ đã thuộc (khoảng ôn từ 21 ngày). */
export const learnedPct = (learned: number, total: number) => (total > 0 ? Math.round((learned / total) * 100) : 0);

/**
 * Tab «Bộ thẻ» của khu Học tập (QD-66): các bộ thẻ của Không gian (sửa gần đây trước), mỗi bộ ghi số thẻ, số đến hạn,
 * số thẻ mới và % đã thuộc; «＋ Bộ thẻ» đặt tên rồi mở trang bộ để thêm thẻ.
 */
export default function DeckList({ spaceId }: { spaceId?: string }) {
  const { href } = useScope();
  const router = useRouter();
  const toast = useToast();
  const { data: decks, isLoading } = useDecks(spaceId);
  const create = useCreateObject({ undoable: true });
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');
  const [query, setQuery] = useState('');

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = name.trim();
    if (!title || !spaceId) return;
    try {
      const deck = await create.mutateAsync({ type: 'DECK', title, spaceId });
      setName('');
      setNaming(false);
      router.push(href(`/review/decks/${deck.id}`));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tạo được bộ thẻ');
    }
  };

  const trimmedQuery = query.trim();
  const filteredDecks = useMemo(() => {
    if (!decks) return [];
    const q = fold(trimmedQuery);
    return q ? decks.filter((d) => fold(d.title).includes(q)) : decks;
  }, [decks, trimmedQuery]);

  return (
    <section className={styles.panel} aria-label="Bộ thẻ">
      <div className={styles.deckHead}>
        <div className={styles.panelTitle}>
          <Layers size={18} color="var(--primary-blue)" aria-hidden="true" />
          <span>Bộ thẻ</span>
          {decks && decks.length > 0 && <span className={styles.countPill}>{decks.length}</span>}
        </div>

        <div className={styles.deckHeadTools}>
          {decks && decks.length >= 3 && !naming && (
            <div className={styles.inlineSearch}>
              <Search size={14} className={styles.inlineSearchIcon} aria-hidden="true" />
              <input
                type="text"
                value={query}
                placeholder="Tìm bộ thẻ…"
                aria-label="Tìm bộ thẻ"
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && query) {
                    e.stopPropagation();
                    setQuery('');
                  }
                }}
              />
              {query && (
                <button type="button" className={styles.inlineSearchClear} aria-label="Xoá tìm kiếm" onClick={() => setQuery('')}>
                  <X size={13} />
                </button>
              )}
            </div>
          )}

          {naming ? (
            <form className={styles.deckNew} onSubmit={add}>
              <input
                className={styles.input}
                autoFocus
                value={name}
                aria-label="Tên bộ thẻ mới"
                placeholder="vd Từ vựng N3, Mạng máy tính chương 2"
                maxLength={255}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setNaming(false);
                    setName('');
                  }
                }}
              />
              <Button type="submit" size="sm" variant="primary" loading={create.isPending} disabled={!name.trim()}>
                Tạo
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setNaming(false);
                  setName('');
                }}
              >
                Huỷ
              </Button>
            </form>
          ) : (
            <Button size="sm" variant="primary" onClick={() => setNaming(true)} disabled={!spaceId}>
              ＋ Bộ thẻ
            </Button>
          )}
        </div>
      </div>

      {isLoading && <Skeleton height={120} />}
      {decks && decks.length === 0 && !naming && (
        <div className={styles.done}>Chưa có bộ thẻ nào. Tạo một bộ (vd mỗi chương, mỗi bài từ vựng một bộ) rồi thêm thẻ vào.</div>
      )}
      {decks && decks.length > 0 && filteredDecks.length === 0 && (
        <div className={styles.done}>Không có bộ thẻ nào khớp «{trimmedQuery}».</div>
      )}
      {filteredDecks.length > 0 && (
        <ul className={styles.deckList}>
          {filteredDecks.map((d) => {
            const pct = learnedPct(d.learned, d.total);
            return (
              <li key={d.id} className={styles.deckItem}>
                <Link href={href(`/review/decks/${d.id}`)} className={styles.deckLink}>
                  <span className={styles.deckTitle}>
                    {trimmedQuery ? renderHighlightedText(d.title, trimmedQuery, styles.searchMark) : d.title}
                  </span>
                  <span className={styles.deckMeta}>
                    {d.total} thẻ · {d.due} đến hạn · {d.newCount} mới
                  </span>
                  <span className={styles.deckProgress} title={`${d.learned}/${d.total} thẻ đã thuộc (khoảng ôn từ 21 ngày)`}>
                    <span className={styles.deckBar}>
                      <i style={{ width: `${pct}%` }} />
                    </span>
                    {pct}% đã thuộc
                  </span>
                </Link>
                {d.total > 0 && (
                  <Link href={href(`/review?deck=${d.id}`)} className={styles.deckStudy} aria-label={`Ôn bộ «${d.title}»`}>
                    Ôn
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
