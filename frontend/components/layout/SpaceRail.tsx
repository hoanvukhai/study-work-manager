'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Settings as SettingsIcon, Timer } from 'lucide-react';
import OrbitMark from '@/components/brand/OrbitMark';
import { useFocus } from '@/components/study/FocusProvider';
import { useStudyStats } from '@/hooks/useStudy';
import { featureOn, spaceTools } from '@/lib/features';
import { useScope } from '@/lib/scope-context';
import { SPACE_TOOL_ICONS } from './spaceToolIcons';
import styles from './SpaceRail.module.css';

/**
 * Thanh biểu tượng bên trong Không gian trên máy tính (100% thuộc về Không gian đang mở):
 * - Trên cùng: lối về Trang chủ.
 * - Giữa: các khu đang bật của Không gian.
 * - Dưới cùng: Bắt đầu Tập trung (khi bật tính năng) và Cài đặt Không gian.
 */
export default function SpaceRail() {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const { space, spaceId, href, leave } = useScope();
  const { data: stats } = useStudyStats({ spaceId });
  const focus = useFocus();
  const due = stats?.dueNow ?? 0;
  const focusEnabled = !!space && featureOn(space.settings, 'enableFocus');
  const tools = spaceTools(space);
  const inFocusView = pathname === '/calendar' && params.get('view') === 'focus';
  const isActive = (path: string) => {
    if (path === '/') return pathname === '/';
    if (path === '/calendar' && inFocusView) return false;
    return pathname === path || pathname.startsWith(`${path}/`);
  };

  return (
    <aside className={styles.rail} aria-label="Công cụ của Không gian">
      <Link href="/" className={styles.home} onClick={() => leave()} title="Về Trang chủ">
        <OrbitMark size={20} />
        <span className={styles.label}>Trang chủ</span>
      </Link>
      <div className={styles.sep} aria-hidden="true" />
      <nav className={styles.tools} aria-label="Công cụ">
        {tools.map((t) => {
          const Icon = SPACE_TOOL_ICONS[t.id];
          const active = isActive(t.href);
          const count = t.id === 'review' ? due : 0;
          return (
            <Link
              key={t.id}
              href={href(t.href)}
              className={`${styles.item} ${active ? styles.active : ''}`}
              aria-current={active ? 'page' : undefined}
              title={count > 0 ? `${t.label} · ${count} thẻ đến hạn` : t.label}
            >
              <span className={styles.iconWrap}>
                {Icon && <Icon size={20} />}
                {count > 0 && (
                  <span className={styles.badge} aria-hidden="true">
                    {count > 99 ? '99+' : count}
                  </span>
                )}
              </span>
              <span className={styles.label}>{t.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className={styles.bottom}>
        <div className={styles.sep} aria-hidden="true" />
        {focusEnabled && (
          <button
            type="button"
            className={`${styles.item} ${inFocusView ? styles.active : ''} ${focus.active ? styles.focusRunning : ''}`}
            aria-label="Mở trang Tập trung"
            aria-current={inFocusView ? 'page' : undefined}
            title={focus.active ? 'Đồng hồ tập trung đang chạy — mở trang Tập trung' : 'Mở trang Tập trung'}
            onClick={() => router.push(href('/calendar?view=focus'))}
          >
            <span className={styles.iconWrap}>
              <Timer size={20} />
              {focus.active && <span className={styles.liveDot} aria-hidden="true" />}
            </span>
            <span className={styles.label}>Tập trung</span>
          </button>
        )}
        <Link
          href={href('/space-settings')}
          className={`${styles.item} ${isActive('/space-settings') ? styles.active : ''}`}
          aria-label="Cài đặt Không gian"
          aria-current={isActive('/space-settings') ? 'page' : undefined}
          title="Cài đặt Không gian"
        >
          <span className={styles.iconWrap}>
            <SettingsIcon size={20} />
          </span>
          <span className={styles.label}>Cài đặt</span>
        </Link>
      </div>
    </aside>
  );
}
