'use client';

import React from 'react';
import Link from 'next/link';
import PageHead from '@/components/layout/PageHead';
import { useScope } from '@/lib/scope-context';
import { useUpdateSpace } from '@/hooks/useSpaces';
import { useToast } from '@/components/ui/Toast';
import { TOOLS, toolOn, type ToolInfo } from '@/lib/tools';
import styles from '@/components/ui/Page.module.css';

/** Thêm hoặc bỏ chức năng của một Không gian Tắt chỉ ẩn đi, dữ liệu vẫn giữ. */
export default function ToolsPage() {
  const { space } = useScope();
  const update = useUpdateSpace();
  const toast = useToast();

  if (!space) {
    return (
      <div className={styles.empty}>
        <p>Hãy chọn một Không gian ở ô trên cùng của menu để bật hoặc tắt chức năng cho nó.</p>
        <Link href="/spaces" className={styles.primary}>
          Xem các Không gian
        </Link>
      </div>
    );
  }

  const owner = !space.role || space.role === 'OWNER';
  const flip = (t: ToolInfo, on: boolean) =>
    update.mutate(
      { id: space.id, payload: { settings: { [t.key]: on } } },
      { onSuccess: () => toast.success(on ? `Đã bật «${t.label}»` : `Đã tắt «${t.label}». Dữ liệu vẫn được giữ.`), onError: () => toast.error('Không lưu được') },
    );

  const group = (title: string, g: ToolInfo['group'], always?: { title: string; sub: string }) => (
    <section className={styles.card} aria-label={title}>
      <h2>{title}</h2>
      {always && (
        <div className={styles.toolRow}>
          <div className={styles.main}>
            <div className={styles.title}>{always.title}</div>
            <div className={styles.sub}>{always.sub}</div>
          </div>
          <span className={styles.muted}>Luôn có</span>
        </div>
      )}
      {TOOLS.filter((t) => t.group === g).map((t) => {
        const lacks = !!t.requires && !toolOn(space.settings, t.requires);
        const need = lacks ? TOOLS.find((x) => x.key === t.requires)?.label : null;
        return (
          <label key={t.key} className={styles.toolRow}>
            <div className={styles.main}>
              <div className={styles.title}>{t.label}</div>
              <div className={styles.sub}>{lacks ? `Cần bật «${need}» trước. ` : ''}{t.hint}</div>
            </div>
            <input
              type="checkbox"
              role="switch"
              className={styles.switch}
              checked={toolOn(space.settings, t.key)}
              disabled={!owner || update.isPending || lacks}
              onChange={(e) => flip(t, e.target.checked)}
              aria-label={t.label}
            />
          </label>
        );
      })}
    </section>
  );

  return (
    <div>
      <PageHead title={`Chức năng của «${space.name}»`} sub="Bật những gì bạn cần dùng. Tắt chỉ ẩn đi, dữ liệu vẫn được giữ." />
      {!owner && <p className={styles.hint}>Chỉ chủ Không gian mới đổi được chức năng.</p>}
      {group('Làm', 'work', { title: 'Việc', sub: 'Danh sách việc, luôn có' })}
      {group('Học', 'learn', { title: 'Tập trung', sub: 'Đồng hồ Pomodoro, luôn có' })}
      {group('Tuỳ chọn', 'option')}
    </div>
  );
}
