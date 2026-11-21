'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Plus, Settings as SettingsIcon } from 'lucide-react';
import OrbitMark from '@/components/brand/OrbitMark';
import { useStudyStats } from '@/hooks/useStudy';
import { spaceTools } from '@/lib/features';
import { useScope } from '@/lib/scope-context';
import { SPACE_TOOL_ICONS } from './spaceToolIcons';
import styles from './SpaceRail.module.css';

/**
 * Thanh biểu tượng bên trong Không gian trên máy tính (plan/12 8.1). Trên cùng là lối về Trang chủ, có chữ hẳn hoi
 * (không giấu sau logo như Figma); rồi các khu của Không gian lấy từ danh mục chung (8.6); dưới cùng Cài đặt Không gian.
 * Đồng hồ Tập trung không còn ở đây: nằm ở thanh trên (plan/12 9.A).
 */
export default function SpaceRail() {
  const pathname = usePathname();
  const { space, spaceId, href, leave } = useScope();
  const { data: stats } = useStudyStats({ spaceId });
  const due = stats?.dueNow ?? 0;
  const tools = spaceTools(space);
  const isOwner = !!space && (!space.role || space.role === 'OWNER');
  const isActive = (path: string) => (path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`));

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
        {isOwner && (
          <Link href={href('/space-settings?tab=features')} className={`${styles.item} ${styles.muted}`} title="Bật thêm tính năng cho Không gian này">
            <span className={styles.iconWrap}>
              <Plus size={20} />
            </span>
            <span className={styles.label}>Tính năng</span>
          </Link>
        )}
      </nav>
      <div className={styles.bottom}>
        <Link
          href={href('/space-settings')}
          className={`${styles.item} ${isActive('/space-settings') ? styles.active : ''}`}
          aria-label="Cài đặt Không gian"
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
