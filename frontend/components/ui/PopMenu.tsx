'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ChevronRight, MoreHorizontal } from 'lucide-react';
import styles from './PopMenu.module.css';

export type PopMenuItem =
  | { heading: string }
  | {
      label: string;
      onSelect?: () => void;
      /** Nếu có `submenuRender`, bấm vào dòng sẽ chuyển sang tầng con ngay trong khung PopMenu (kèm nút ← Quay lại). */
      submenuTitle?: string;
      submenuRender?: (close: () => void) => React.ReactNode;
      icon?: React.ReactNode;
      danger?: boolean;
      disabled?: boolean;
      dividerBefore?: boolean;
      hint?: string;
      ariaLabel?: string;
    };

const isHeading = (it: PopMenuItem): it is { heading: string } => 'heading' in it;

/**
 * Nút ⋯ và menu nổi (portal ra body, hỗ trợ cả danh sách hành động phẳng lẫn tầng con `▸` mượt mà).
 * Cuộn bên trong menu (ví dụ cuộn danh sách nhiều Không gian) không làm đóng menu.
 */
export default function PopMenu({
  label,
  items,
  className,
  icon,
  width = 248,
}: {
  label: string;
  items: PopMenuItem[];
  className?: string;
  icon?: React.ReactNode;
  width?: number;
}) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [subIndex, setSubIndex] = useState<number | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const closeMenu = () => {
    setPos(null);
    setSubIndex(null);
  };

  useEffect(() => {
    if (!pos) return;
    const outside = (e: Event) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || btnRef.current?.contains(t)) return;
      closeMenu();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const activeEl = document.activeElement as HTMLElement | null;
      // Nếu đang gõ tìm kiếm trong tầng con mà ô có chữ thì để ô tự xoá chữ trước
      if (activeEl && menuRef.current?.contains(activeEl) && activeEl.tagName === 'INPUT' && (activeEl as HTMLInputElement).value) {
        return;
      }
      e.stopPropagation();
      if (subIndex !== null) {
        if (activeEl && menuRef.current?.contains(activeEl)) activeEl.blur();
        setSubIndex(null);
        return;
      }
      closeMenu();
      btnRef.current?.focus();
    };
    const onScroll = (e: Event) => {
      // Cuộn danh sách bên trong chính PopMenu thì giữ nguyên, không đóng
      if (e.target instanceof Node && menuRef.current?.contains(e.target)) return;
      closeMenu();
    };
    const onResize = () => closeMenu();
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
    };
  }, [pos, subIndex]);

  const open = () => {
    const r = btnRef.current?.getBoundingClientRect();
    if (!r) return;
    const estHeight = Math.min(
      340,
      items.reduce((h, it) => h + (isHeading(it) ? 28 : 36 + (it.dividerBefore ? 9 : 0)), 0) + 16,
    );
    const left = Math.max(8, Math.min(r.right - width, window.innerWidth - width - 8));
    const below = window.innerHeight - r.bottom;
    const top = below > estHeight + 8 || r.top < estHeight ? r.bottom + 6 : Math.max(8, r.top - estHeight - 6);
    setSubIndex(null);
    setPos({ top, left });
  };

  const activeSub = subIndex !== null && !isHeading(items[subIndex]) ? items[subIndex] : null;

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
          if (pos) closeMenu();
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
            style={{ top: pos.top, left: pos.left, width, maxHeight: `calc(100vh - ${pos.top + 12}px)` }}
            onClick={(e) => e.stopPropagation()}
          >
            {activeSub?.submenuRender ? (
              <div className={styles.subPanel}>
                <div className={styles.subHeader}>
                  <button
                    type="button"
                    className={styles.backBtn}
                    onClick={() => setSubIndex(null)}
                    aria-label="Quay lại menu trước"
                  >
                    <ArrowLeft size={14} aria-hidden="true" />
                    <span>{activeSub.submenuTitle ?? activeSub.label}</span>
                  </button>
                </div>
                {activeSub.submenuRender(closeMenu)}
              </div>
            ) : (
              items.map((it, i) =>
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
                      aria-haspopup={it.submenuRender ? 'menu' : undefined}
                      className={`${styles.item} ${it.danger ? styles.danger : ''}`}
                      disabled={it.disabled}
                      onClick={(e) => {
                        if (it.submenuRender) {
                          setSubIndex(i);
                          return;
                        }
                        e.currentTarget.blur();
                        closeMenu();
                        it.onSelect?.();
                      }}
                    >
                      {it.icon && <span className={styles.itemIcon} aria-hidden="true">{it.icon}</span>}
                      <span className={styles.label}>{it.label}</span>
                      {it.hint && <span className={styles.hint}>{it.hint}</span>}
                      {it.submenuRender && <ChevronRight size={14} className={styles.subCaret} aria-hidden="true" />}
                    </button>
                  </React.Fragment>
                ),
              )
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
