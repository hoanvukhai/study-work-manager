'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './auth-context';

/** Không gian ghim lên menu: lưu theo từng tài khoản trên trình duyệt này (tối đa 5). */
export const MAX_PINNED = 5;
const EVENT = 'pinned-spaces-change';
const keyOf = (uid: string) => `pinned-spaces:${uid}`;

function read(uid: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(keyOf(uid)) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, MAX_PINNED) : [];
  } catch {
    return [];
  }
}

export function usePinnedSpaces() {
  const { user } = useAuth();
  const uid = user?.id ?? 'anon';
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => setIds(read(uid));
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [uid]);

  /** Trả về false khi đã đủ số lượng tối đa. */
  const toggle = useCallback(
    (id: string): boolean => {
      const cur = read(uid);
      let next: string[];
      if (cur.includes(id)) next = cur.filter((x) => x !== id);
      else if (cur.length >= MAX_PINNED) return false;
      else next = [...cur, id];
      try {
        localStorage.setItem(keyOf(uid), JSON.stringify(next));
      } catch {
        /* chế độ riêng tư: chỉ giữ trong phiên */
      }
      setIds(next);
      window.dispatchEvent(new Event(EVENT));
      return true;
    },
    [uid],
  );

  return { ids, isPinned: (id: string) => ids.includes(id), toggle };
}
