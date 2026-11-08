'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import { useScope } from '@/lib/scope-context';
import SpaceActions from '@/components/spaces/SpaceActions';
import styles from './ScopeBar.module.css';

/** Các trang không phụ thuộc phạm vi nên không hiện thanh này. */
const SKIP = ['/settings', '/admin', '/trash', '/archive', '/notifications', '/login', '/register'];

/** "Đang xem: Đại học › Cơ sở dữ liệu [✕]" — để không quên đang chọn một Không gian (spec/10 §4). */
export default function ScopeBar() {
  const pathname = usePathname();
  const { space, select } = useScope();

  if (!space || SKIP.some((p) => pathname.startsWith(p))) return null;

  return (
    <div className={styles.bar} role="status" aria-label="Phạm vi đang xem">
      <div className={styles.text}>
        <span className={styles.label}>Đang xem:</span>
        <button type="button" className={styles.crumb} onClick={() => select(space.id)} title="Về cả Không gian">
          {space.icon} {space.name}
        </button>
      </div>
      <div className={styles.tools}>
        <SpaceActions space={space} />
        <button type="button" className={styles.clear} onClick={() => select(undefined)} aria-label="Bỏ chọn, xem Tất cả" title="Xem Tất cả">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
