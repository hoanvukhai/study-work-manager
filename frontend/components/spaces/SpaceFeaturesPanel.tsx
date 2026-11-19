'use client';

import React from 'react';
import { useUpdateSpace } from '@/hooks/useSpaces';
import { useToast } from '@/components/ui/Toast';
import { FEATURES, featureOn, type FeatureInfo } from '@/lib/features';
import type { Space } from '@/lib/spaces-api';
import styles from '@/components/ui/Page.module.css';

/** Tab «Tính năng»: bật Mốc, Ôn tập, Tập trung. Tắt chỉ ẩn đi, dữ liệu vẫn giữ. */
export default function SpaceFeaturesPanel({ space, readOnly }: { space: Space; readOnly?: boolean }) {
  const update = useUpdateSpace();
  const toast = useToast();
  const flip = (f: FeatureInfo, on: boolean) =>
    update.mutate(
      { id: space.id, payload: { settings: { [f.key]: on } } },
      { onSuccess: () => toast.success(on ? `Đã bật «${f.label}»` : `Đã tắt «${f.label}». Dữ liệu vẫn được giữ.`), onError: () => toast.error('Không lưu được') },
    );
  return (
    <section className={styles.card} aria-label="Tính năng" style={{ maxWidth: 640 }}>
      <p className={styles.hint}>Việc, Ghi chú, Lịch, Bảng Kanban và Bản đồ luôn có. Bật thêm những gì bạn cần.</p>
      {FEATURES.map((f) => (
        <label key={f.key} className={styles.toolRow}>
          <div className={styles.main}>
            <div className={styles.title}>
              {f.label} <span className={styles.muted}>· {f.tag}</span>
            </div>
            <div className={styles.sub}>{f.hint}</div>
          </div>
          <input
            type="checkbox"
            role="switch"
            className={styles.switch}
            checked={featureOn(space.settings, f.key)}
            disabled={readOnly || update.isPending}
            onChange={(e) => flip(f, e.target.checked)}
            aria-label={f.label}
          />
        </label>
      ))}
    </section>
  );
}
