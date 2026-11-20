'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Plus, Search, Users } from 'lucide-react';
import { useScope } from '@/lib/scope-context';
import { usePinnedSpaces } from '@/lib/pinned-spaces';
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
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    const rank = (s: (typeof spaces)[number]) => (pins.ids.includes(s.id) ? 0 : !s.role || s.role === 'OWNER' ? 1 : 2);
    return spaces
      .filter((s) => !s.archivedAt && (!t || s.name.toLowerCase().includes(t)))
      .sort((a, b) => rank(a) - rank(b));
  }, [spaces, q, pins.ids]);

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
          {spaces.length >= 8 && (
            <label className={styles.search}>
              <Search size={14} />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm Không gian…" aria-label="Tìm Không gian" />
            </label>
          )}
          <div className={styles.sep}>Không gian</div>
          <div className={styles.list}>
            {list.length === 0 && <div className={styles.empty}>{spaces.length === 0 ? 'Chưa có Không gian nào' : 'Không có kết quả'}</div>}
            {list.map((s) => (
              <button key={s.id} type="button" role="option" aria-selected={space?.id === s.id} className={`${styles.opt} ${space?.id === s.id ? styles.optOn : ''}`} onClick={() => pick(s.id)}>
                <span className={styles.optIcon}>{s.icon || '📁'}</span>
                <span className={styles.optName}>{s.name}</span>
                {(s.isShared || (s.role && s.role !== 'OWNER')) && (
                  <span className={styles.shared} title={s.role && s.role !== 'OWNER' ? `Của ${s.ownerName ?? 'người khác'}` : 'Đã mời thành viên'}>
                    <Users size={12} /> Chung
                  </span>
                )}
                {space?.id === s.id && <Check size={14} />}
              </button>
            ))}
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
