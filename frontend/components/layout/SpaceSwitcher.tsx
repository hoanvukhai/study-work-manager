'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Pin, Plus, Search } from 'lucide-react';
import { useScope } from '@/lib/scope-context';
import { usePinnedSpaces } from '@/lib/pinned-spaces';
import { fold } from '@/lib/text';
import styles from './SpaceSwitcher.module.css';

/** ▾ đổi Không gian ở đầu menu trong (plan/14 §3.3): đã ghim trước, rồi của mình, rồi chung; ＋ Tạo Không gian. */
export default function SpaceSwitcher({ onCreate, compact = false, variant = 'field' }: { onCreate: () => void; compact?: boolean; variant?: 'field' | 'title' }) {
  const { spaces, space, select } = useScope();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const pins = usePinnedSpaces();
  const activeSpaces = useMemo(() => spaces.filter((s) => !s.archivedAt), [spaces]);
  const list = useMemo(() => {
    const t = fold(q.trim());
    const rank = (s: (typeof spaces)[number]) => (pins.ids.includes(s.id) ? 0 : 1);
    return activeSpaces
      .filter((s) => !t || fold(s.name).includes(t))
      .sort((a, b) => rank(a) - rank(b));
  }, [activeSpaces, q, pins.ids]);

  const pick = (id: string) => {
    setOpen(false);
    setQ('');
    select(id);
  };

  return (
    <div className={`${styles.wrap} ${compact ? styles.compact : ''} ${variant === 'title' ? styles.title : ''}`} ref={box}>
      <button type="button" className={styles.trigger} onClick={() => setOpen((v) => !v)} aria-haspopup="listbox" aria-expanded={open} aria-label="Chọn Không gian" title={space?.name}>
        <span className={styles.icon}>{space?.icon || '📁'}</span>
        <span className={styles.name}>{space?.name ?? 'Không gian'}</span>
        <ChevronDown size={14} className={styles.chev} />
      </button>
      {open && (
        <div className={styles.menu} role="listbox" aria-label="Không gian">
          {activeSpaces.length >= 6 && (
            <label className={styles.search}>
              <Search size={14} />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Tìm Không gian…"
                aria-label="Tìm Không gian"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing && list[0]) {
                    e.preventDefault();
                    pick(list[0].id);
                  } else if (e.key === 'Escape' && q) {
                    e.stopPropagation();
                    setQ('');
                  }
                }}
              />
            </label>
          )}
          <div className={styles.sep}>Không gian</div>
          <div className={styles.list}>
            {list.length === 0 && <div className={styles.empty}>{spaces.length === 0 ? 'Chưa có Không gian nào' : 'Không có kết quả'}</div>}
            {list.map((s) => {
              const isCurrent = space?.id === s.id;
              const isPinned = pins.ids.includes(s.id);
              return (
                <button key={s.id} type="button" role="option" aria-selected={isCurrent} className={`${styles.opt} ${isCurrent ? styles.optOn : ''}`} onClick={() => pick(s.id)}>
                  <span className={styles.optIcon}>{s.icon || '📁'}</span>
                  <span className={styles.optName}>{s.name}</span>
                  {isPinned && !isCurrent && <Pin size={11} className={styles.pinMark} aria-hidden="true" />}
                  {isCurrent && <Check size={14} />}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className={`${styles.opt} ${styles.create}`}
            onClick={() => {
              setOpen(false);
              onCreate();
            }}
          >
            <Plus size={15} />
            <span className={styles.optName}>Tạo Không gian</span>
          </button>
        </div>
      )}
    </div>
  );
}
