'use client';

import React from 'react';
import { useUpdateSpace } from '@/hooks/useSpaces';
import { useToast } from '@/components/ui/Toast';
import { KHU_GROUPS, featureOn, type SettingRow } from '@/lib/features';
import type { Space } from '@/lib/spaces-api';
import styles from '@/components/ui/Page.module.css';

/**
 * Tab «Tính năng» (plan/12 9.D): công tắc duy nhất của Không gian, xếp theo khu. Khu luôn có chỉ có công tắc cho tính năng nhỏ
 * của nó; khu Học tập bật tắt cả khu. Tắt chỉ ẩn đi, dữ liệu vẫn giữ.
 */
export default function SpaceFeaturesPanel({ space, readOnly }: { space: Space; readOnly?: boolean }) {
  const update = useUpdateSpace();
  const toast = useToast();
  const flip = (row: SettingRow, on: boolean) =>
    update.mutate(
      { id: space.id, payload: { settings: { [row.key]: on } } },
      { onSuccess: () => toast.success(on ? `Đã bật «${row.label}»` : `Đã tắt «${row.label}». Dữ liệu vẫn được giữ.`), onError: () => toast.error('Không lưu được') },
    );
  return (
    <div aria-label="Tính năng" style={{ maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <p className={styles.hint} style={{ margin: 0 }}>
        Mỗi khu là một mục trên thanh bên trái. Tính năng nhỏ hiện thành tab hoặc nút trong khu của nó.
      </p>
      {KHU_GROUPS.map((g) => (
        <section key={g.id} className={styles.card} aria-label={g.label}>
          <div className={styles.toolRow} style={{ cursor: 'default' }}>
            <div className={styles.main}>
              <div className={styles.title}>
                {g.label} {g.always && <span className={styles.muted}>· luôn có</span>}
              </div>
              <div className={styles.sub}>{g.intro}</div>
            </div>
          </div>
          {g.rows.map((row) => (
            <label key={row.key} className={styles.toolRow}>
              <div className={styles.main}>
                <div className={styles.title}>{row.label}</div>
                <div className={styles.sub}>{row.hint}</div>
              </div>
              <input
                type="checkbox"
                role="switch"
                className={styles.switch}
                checked={featureOn(space.settings, row.key)}
                disabled={readOnly || update.isPending}
                onChange={(e) => flip(row, e.target.checked)}
                aria-label={row.label}
              />
            </label>
          ))}
        </section>
      ))}
    </div>
  );
}
