'use client';

import React from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import styles from './ViewTabs.module.css';

export interface ViewOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  count?: number;
}

/** Chuyển "cách xem" của một trang qua tham số ?view= (giữ được khi tải lại và gửi liên kết). */
export function useViewParam(options: ViewOption[], key = 'view'): [string, (v: string) => void] {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const raw = params.get(key);
  const value = options.some((o) => o.value === raw) ? (raw as string) : options[0].value;
  const set = (v: string) => {
    const next = new URLSearchParams(params.toString());
    if (v === options[0].value) next.delete(key);
    else next.set(key, v);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  return [value, set];
}

/** Nút phân đoạn (Danh sách | Bảng | Lịch). `variant="tabs"` hiện dạng thẻ gạch chân. */
export default function ViewTabs({ options, value, onChange, variant = 'segment', label }: { options: ViewOption[]; value: string; onChange: (v: string) => void; variant?: 'segment' | 'tabs'; label: string }) {
  return (
    <div className={variant === 'tabs' ? styles.tabs : styles.segment} role="tablist" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" aria-selected={o.value === value} className={o.value === value ? styles.on : ''} onClick={() => onChange(o.value)}>
          {o.icon && <span className={styles.icon} aria-hidden="true">{o.icon}</span>}
          {o.label}
          {o.count !== undefined && <span className={styles.count}>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}
