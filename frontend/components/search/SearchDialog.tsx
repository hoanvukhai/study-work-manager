'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, CheckSquare, FileText, Layers, Search, SquareStack, X } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { useItemOpener } from '@/components/objects/ItemOpener';
import { useScope } from '@/lib/scope-context';
import { renderHighlightedText } from '@/lib/highlight-match';
import { searchInSpace, type SearchGroup, type SearchGroupType, type SearchResultItem } from '@/lib/search-api';
import styles from './SearchDialog.module.css';

interface SearchApi {
  openSearch: () => void;
}

const Ctx = createContext<SearchApi>({ openSearch: () => undefined });

export function useSearch(): SearchApi {
  return useContext(Ctx);
}

const GROUP_LABEL: Record<SearchGroupType, string> = {
  TASK: 'Việc',
  NOTE: 'Ghi chú',
  EVENT: 'Sự kiện',
  DECK: 'Bộ thẻ',
  CARD: 'Thẻ',
};

function groupIcon(type: SearchGroupType): React.ReactNode {
  if (type === 'TASK') return <CheckSquare size={15} />;
  if (type === 'NOTE') return <FileText size={15} />;
  if (type === 'EVENT') return <Calendar size={15} />;
  if (type === 'DECK') return <Layers size={15} />;
  return <SquareStack size={15} />;
}

/** Bỏ qua phím tắt khi người dùng đang gõ trong ô nhập hoặc trình soạn ghi chú (plan/12 7.8, QD-91). */
function isEditingTarget(target: EventTarget | null): boolean {
  const el = target instanceof HTMLElement ? target : document.activeElement instanceof HTMLElement ? document.activeElement : null;
  if (!el) return false;
  return Boolean(el.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'));
}

function SearchModal({ spaceId, href, open, onClose }: { spaceId: string; href: (p: string) => string; open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { openItem } = useItemOpener();
  const [query, setQuery] = useState('');
  const [groups, setGroups] = useState<SearchGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchedFor, setSearchedFor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const flat = useMemo(() => {
    const out: { type: SearchGroupType; item: SearchResultItem }[] = [];
    for (const g of groups) {
      for (const item of g.items) out.push({ type: g.type, item });
    }
    return out;
  }, [groups]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setGroups([]);
      setSearchedFor(null);
      setError(null);
      setLoading(false);
      setActiveIdx(0);
      return;
    }
    const id = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [open, spaceId]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (q.length < 2) {
      setGroups([]);
      setSearchedFor(null);
      setError(null);
      setLoading(false);
      return;
    }

    const ac = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError(null);
      void searchInSpace(spaceId, q, ac.signal)
        .then((res) => {
          if (ac.signal.aborted) return;
          setGroups(res.groups);
          setSearchedFor(q);
          setActiveIdx(0);
          setLoading(false);
        })
        .catch((err) => {
          if (ac.signal.aborted) return;
          setGroups([]);
          setSearchedFor(q);
          setError(err instanceof Error ? err.message : 'Không tìm được');
          setLoading(false);
        });
    }, 250);

    return () => {
      window.clearTimeout(timer);
      ac.abort();
    };
  }, [open, spaceId, query]);

  useEffect(() => {
    optionRefs.current[activeIdx]?.scrollIntoView({ block: 'nearest' });
  }, [activeIdx, flat.length]);

  const pick = (type: SearchGroupType, item: SearchResultItem) => {
    onClose();
    if (type === 'TASK' || type === 'EVENT') {
      openItem(item.id);
    } else if (type === 'NOTE') {
      router.push(href(`/notes/${item.id}`));
    } else if (type === 'DECK') {
      router.push(href(`/review/decks/${item.id}`));
    } else {
      router.push(href(`/review/decks/${item.deckId ?? item.id}`));
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && flat.length > 0) {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, flat.length - 1));
    } else if (e.key === 'ArrowUp' && flat.length > 0) {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && !e.nativeEvent.isComposing && flat[activeIdx]) {
      e.preventDefault();
      pick(flat[activeIdx].type, flat[activeIdx].item);
    }
  };

  let runningIndex = 0;

  return (
    <Dialog open={open} onClose={onClose} maxWidth={600}>
      <div className={styles.head}>
        <Search size={18} className={styles.headIcon} aria-hidden="true" />
        <input
          ref={inputRef}
          className={styles.input}
          type="search"
          autoFocus
          value={query}
          aria-label="Tìm trong Không gian"
          placeholder="Tìm việc, ghi chú, sự kiện, bộ thẻ, thẻ…"
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
        />
        <kbd className={styles.kbd}>Esc</kbd>
        <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Đóng">
          <X size={16} />
        </button>
      </div>

      {query.trim().length < 2 ? (
        <div className={styles.state}>Gõ ít nhất 2 ký tự để tìm trong Không gian này (có thể gõ không dấu).</div>
      ) : loading ? (
        <div className={styles.state}>Đang tìm…</div>
      ) : error ? (
        <div className={styles.state}>{error}</div>
      ) : groups.length === 0 ? (
        <div className={styles.state}>Không tìm thấy gì cho «{searchedFor ?? query.trim()}»</div>
      ) : (
        <div className={styles.list} role="listbox" aria-label="Kết quả tìm trong Không gian">
          {groups.map((g) => (
            <div key={g.type} className={styles.group} role="presentation">
              <div className={styles.groupHead}>
                <span>{GROUP_LABEL[g.type]}</span>
                <span>{g.total}</span>
              </div>
              {g.items.map((item) => {
                const idx = runningIndex++;
                const active = idx === activeIdx;
                return (
                  <button
                    key={`${g.type}-${item.id}`}
                    ref={(el) => {
                      optionRefs.current[idx] = el;
                    }}
                    type="button"
                    role="option"
                    aria-selected={active}
                    className={`${styles.option} ${active ? styles.optionActive : ''}`}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => pick(g.type, item)}
                  >
                    <span className={styles.optionTop}>
                      <span className={styles.optionIcon} aria-hidden="true">
                        {groupIcon(g.type)}
                      </span>
                      <span className={styles.optionTitle}>
                        {renderHighlightedText(item.title, query.trim(), styles.searchMark)}
                      </span>
                      {g.type === 'CARD' && item.deckTitle && <span className={styles.badge}>{item.deckTitle}</span>}
                    </span>
                    {item.snippet && (
                      <span className={styles.snippet}>
                        {renderHighlightedText(item.snippet, query.trim(), styles.searchMark)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </Dialog>
  );
}

/** Hộp tìm chung toàn Không gian (Ctrl+K / ⌘K, nút trên thanh Không gian và thanh điện thoại; QD-91). */
export function SearchProvider({ children }: { children: React.ReactNode }) {
  const { level, spaceId, href } = useScope();
  const inside = level === 'inside' && Boolean(spaceId);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!inside) setOpen(false);
  }, [inside]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!inside) return;
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        if (isEditingTarget(e.target)) return;
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inside]);

  const openSearch = useCallback(() => {
    if (inside) setOpen(true);
  }, [inside]);
  const api = useMemo(() => ({ openSearch }), [openSearch]);

  return (
    <Ctx.Provider value={api}>
      {children}
      {inside && spaceId && <SearchModal spaceId={spaceId} href={href} open={open} onClose={() => setOpen(false)} />}
    </Ctx.Provider>
  );
}
