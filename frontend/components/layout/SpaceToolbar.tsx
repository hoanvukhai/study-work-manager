'use client';

import React from 'react';
import Link from 'next/link';
import { SlidersHorizontal } from 'lucide-react';
import { useScope } from '@/lib/scope-context';
import { useUpdateSpace } from '@/hooks/useSpaces';
import { useToast } from '@/components/ui/Toast';
import { TOOLS, toolOn, type ToolInfo } from '@/lib/tools';
import styles from './SpaceToolbar.module.css';

/** Thanh công cụ của Không gian đang chọn (menu thứ ba): bật hoặc tắt từng công cụ, tắt chỉ ẩn đi, dữ liệu vẫn giữ. */
export default function SpaceToolbar() {
  const { space, href } = useScope();
  const update = useUpdateSpace();
  const toast = useToast();
  if (!space) return null;
  const owner = !space.role || space.role === 'OWNER';

  const flip = (t: ToolInfo, on: boolean) =>
    update.mutate(
      { id: space.id, payload: { settings: { [t.key]: on } } },
      { onSuccess: () => toast.success(on ? `Đã bật «${t.label}»` : `Đã tắt «${t.label}». Dữ liệu vẫn được giữ.`), onError: () => toast.error('Không lưu được') },
    );

  return (
    <div className={styles.bar} role="toolbar" aria-label={`Công cụ của ${space.name}`}>
      <span className={styles.label} title={space.name}>Công cụ</span>
      {TOOLS.map((t) => {
        const lacks = !!t.requires && !toolOn(space.settings, t.requires);
        const on = toolOn(space.settings, t.key);
        return (
          <button
            key={t.key}
            type="button"
            className={`${styles.chip} ${on ? styles.chipOn : ''}`}
            aria-pressed={on}
            disabled={!owner || update.isPending || lacks}
            title={owner ? `${on ? 'Tắt' : 'Bật'}: ${t.hint}` : 'Chỉ chủ Không gian mới đổi được'}
            onClick={() => flip(t, !on)}
          >
            {t.label}
          </button>
        );
      })}
      {owner && (
        <Link href={href('/tools')} className={styles.more}>
          <SlidersHorizontal size={14} /> Chức năng
        </Link>
      )}
    </div>
  );
}
