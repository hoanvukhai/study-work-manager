'use client';

import { useEffect, useState } from 'react';

/**
 * Phím tắt Ctrl+K và trạng thái hộp tìm kiếm.
 * `enabled = false` (điện thoại) để không bắt phím: lúc đó Header đã tự bắt Ctrl+K, nếu không sẽ mở hai hộp.
 */
export function useCommandPalette(enabled = true) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled]);
  return { open, setOpen };
}
