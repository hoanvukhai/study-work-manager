'use client';

import React from 'react';
import { useUpdateSpace } from '@/hooks/useSpaces';
import { useToast } from '@/components/ui/Toast';
import { KHU_GROUPS, featureOn, type SettingRow } from '@/lib/features';
import type { Space } from '@/lib/spaces-api';
import pageStyles from '@/components/ui/Page.module.css';
import settingsStyles from './SpaceSettings.module.css';

/**
 * Tab «Tính năng»:
 * - Phần 1: các khu có công tắc bật/tắt (Công việc, Thời gian, Học tập).
 * - Phần 2: tóm tắt các khu luôn có (Ghi chú, Bản đồ) gọn gàng trong một thẻ lưới 2 cột, không còn các thẻ trống trải.
 */
export default function SpaceFeaturesPanel({ space, readOnly }: { space: Space; readOnly?: boolean }) {
  const update = useUpdateSpace();
  const toast = useToast();
  const flip = (row: SettingRow, on: boolean) =>
    update.mutate(
      { id: space.id, payload: { settings: { [row.key]: on } } },
      { onSuccess: () => toast.success(on ? `Đã bật «${row.label}»` : `Đã tắt «${row.label}». Dữ liệu vẫn được giữ.`), onError: () => toast.error('Không lưu được') },
    );

  const configurable = KHU_GROUPS.filter((g) => g.rows.length > 0);
  const alwaysOnly = KHU_GROUPS.filter((g) => g.rows.length === 0);

  return (
    <div aria-label="Tính năng" className={settingsStyles.tabPanel}>
      <p className={settingsStyles.sectionHint}>
        Mỗi chức năng là một biểu tượng trên thanh bên trái. Tính năng nhỏ hiện thành tab hoặc đồng hồ trong trang của chức năng đó; tắt đi chỉ ẩn giao diện, dữ liệu vẫn giữ nguyên.
      </p>

      <div className={settingsStyles.sectionGroup}>
        <p className={settingsStyles.sectionLabel}>Tính năng bật / tắt</p>
        {configurable.map((g) => (
          <section key={g.id} className={settingsStyles.panelCard} aria-label={g.label}>
            <div className={pageStyles.toolRow} style={{ paddingTop: 0, cursor: 'default' }}>
              <div className={pageStyles.main}>
                <div className={pageStyles.title} style={{ fontWeight: 600 }}>
                  {g.label} {g.always && <span className={pageStyles.muted}>· luôn có</span>}
                </div>
                <div className={pageStyles.sub}>{g.intro}</div>
              </div>
            </div>
            {g.rows.map((row) => (
              <label key={row.key} className={pageStyles.toolRow} style={{ cursor: readOnly ? 'default' : 'pointer' }}>
                <div className={pageStyles.main}>
                  <div className={pageStyles.title}>{row.label}</div>
                  <div className={pageStyles.sub}>{row.hint}</div>
                </div>
                <input
                  type="checkbox"
                  role="switch"
                  className={pageStyles.switch}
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

      {alwaysOnly.length > 0 && (
        <div className={settingsStyles.sectionGroup}>
          <p className={settingsStyles.sectionLabel}>Các chức năng mặc định</p>
          <section className={settingsStyles.panelCard} aria-label="Các chức năng mặc định">
            <div className={settingsStyles.alwaysGrid} style={{ marginTop: 0 }}>
              {alwaysOnly.map((g) => (
                <div key={g.id} className={settingsStyles.alwaysItem}>
                  <div className={settingsStyles.alwaysHead}>
                    <span>{g.label}</span>
                    <span className={settingsStyles.alwaysBadge}>Luôn có</span>
                  </div>
                  <div className={settingsStyles.alwaysDesc}>{g.intro}</div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
