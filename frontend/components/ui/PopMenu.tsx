'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MoreHorizontal } from 'lucide-react';
import styles from './PopMenu.module.css';

export type PopMenuItem =
  | { heading: string }
  | {
      label: string;
      onSelect: () => void;
      danger?: boolean;
      disabled?: boolean;
      dividerBefore?: boolean;
      /** Chữ mờ bên phải (vd «đang ở đây»). */
      hint?: string;
      /** Tên đọc cho trình đọc màn hình / test khi `label` có biểu tượng. */
      ariaLabel?: string;
    };

const isHeading = (it: PopMenuItem): it is { heading: string } => 'heading' in it;

/**
 * Nút ⋯ và menu của nó (Bảng, trang ghi chú). Menu nằm ngoài khung chứa (portal, vị trí cố định) nên không bị khung
 * cuộn cắt; bấm ra ngoài, Esc, cuộn trang thì đóng. Bấm trong menu không lan ra phần tử cha (vd không mở thẻ).
 * Nút có `aria-expanded` để CSS nơi dùng tô khi đang mở.
 */
export default function PopMenu({
  label,
  items,
  className,
  icon,
  width = 240,
}: {
  label: string;
  items: PopMenuItem[];
  className?: string;
  icon?: React.ReactNode;
  width?: number;
}) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pos) return;
    const outside = (e: Event) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || btnRef.current?.contains(t)) return;
      setPos(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setPos(null);
      btnRef.current?.focus();
    };
    const close = () => setPos(null);
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [pos]);

  const open = () => {
    const r = btnRef.current?.getBoundingClientRect();
    if (!r) return;
    const height =
      items.reduce((h, it) => h + (isHeading(it) ? 28 : 34 + (it.dividerBefore ? 9 : 0)), 0) + 12;
    const left = Math.max(8, Math.min(r.right - width, window.innerWidth - width - 8));
    const below = window.innerHeight - r.bottom;
    const top = below > height + 8 || r.top < height ? r.bottom + 4 : r.top - height - 4;
    setPos({ top, left });
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={className}
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={!!pos}
        draggable={false}
        onClick={(e) => {
          e.stopPropagation();
          if (pos) setPos(null);
          else open();
        }}
      >
        {icon ?? <MoreHorizontal size={16} />}
      </button>
      {pos &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={label}
            className={styles.menu}
            style={{ top: pos.top, left: pos.left, width, maxHeight: `calc(100vh - ${pos.top + 8}px)` }}
            onClick={(e) => e.stopPropagation()}
          >
            {items.map((it, i) =>
              isHeading(it) ? (
                <div key={i} className={styles.heading}>
                  {it.heading}
                </div>
              ) : (
                <React.Fragment key={i}>
                  {it.dividerBefore && <div className={styles.divider} role="separator" />}
                  <button
                    type="button"
                    role="menuitem"
                    aria-label={it.ariaLabel}
                    className={`${styles.item} ${it.danger ? styles.danger : ''}`}
                    disabled={it.disabled}
                    onClick={(e) => {
                      e.currentTarget.blur(); // bỏ chọn trước khi menu được gỡ
                      setPos(null);
                      it.onSelect();
                    }}
                  >
                    <span className={styles.label}>{it.label}</span>
                    {it.hint && <span className={styles.hint}>{it.hint}</span>}
                  </button>
                </React.Fragment>
              ),
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
