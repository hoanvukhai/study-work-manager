'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Flag,
  LayoutGrid,
  Lightbulb,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Settings as SettingsIcon,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useLayout } from '@/lib/layout-context';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme-context';
import { APP_NAME, APP_TAGLINE } from '@/lib/brand';
import { useScope } from '@/lib/scope-context';
import { usePinnedSpaces } from '@/lib/pinned-spaces';
import { visibleNav } from '@/lib/tools';
import { usePendingReflections } from '@/hooks/useLoop';
import { useNotificationSettings } from '@/hooks/useNotifications';
import { useStudyStats } from '@/hooks/useStudy';
import { useCapture } from '@/components/capture/CaptureProvider';
import NotificationBell from '@/components/notifications/NotificationBell';
import SpaceActions from '@/components/spaces/SpaceActions';
import ObjectDetailDrawer from '../objects/ObjectDetailDrawer';
import CreateSpaceModal from '../spaces/CreateSpaceModal';
import AccountMenu from './AccountMenu';
import CommandPalette from './CommandPalette';
import SpacePicker from './SpacePicker';
import { useCommandPalette } from './useCommandPalette';
import styles from './Sidebar.module.css';

const ICONS: Record<string, React.ReactNode> = {
  tasks: <CheckCircle2 size={18} />,
  calendar: <CalendarIcon size={18} />,
  notes: <FileText size={18} />,
  milestones: <Flag size={18} />,
  learning: <Lightbulb size={18} />,
  review: <RefreshCw size={18} />,
};

/** Một thanh điều hướng duy nhất: chọn Không gian, tìm kiếm, thông báo, menu phẳng, cài đặt, tài khoản. */
export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { sidebarOpen, setSidebarOpen, collapsed, toggleCollapsed, isDesktop } = useLayout();
  const slim = collapsed && isDesktop;
  const { spaces, space, spaceId, select, href } = useScope();
  const capture = useCapture();
  const pins = usePinnedSpaces();
  const palette = useCommandPalette(isDesktop);

  const { data: notifSettings } = useNotificationSettings();
  const reflectOn = notifSettings ? notifSettings.enableReflect : true;
  const { data: pending } = usePendingReflections(1, 0, reflectOn, { spaceId });
  const pendingCount = reflectOn ? (pending?.total ?? 0) : 0;
  const { data: allStats } = useStudyStats();
  const { data: scopedStats } = useStudyStats({ spaceId });
  const dueCards = scopedStats?.dueNow ?? 0;

  const [showCreate, setShowCreate] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  // Tự đóng menu trượt trên điện thoại khi chuyển trang
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname, setSidebarOpen]);

  const nav = useMemo(() => visibleNav(spaces, space, (allStats?.totalCards ?? 0) > 0), [spaces, space, allStats?.totalCards]);
  const pinned = useMemo(() => pins.ids.map((id) => spaces.find((s) => s.id === id && !s.archivedAt)).filter((s) => !!s), [pins.ids, spaces]);
  const isActive = (path: string) => (path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`));
  const isOwner = !!space && (!space.role || space.role === 'OWNER');

  const link = (path: string, label: string, icon: React.ReactNode, extra?: React.ReactNode, plain = false) => (
    <Link key={path} href={plain ? path : href(path)} className={`${styles.navLink} ${isActive(path) ? styles.navLinkActive : ''}`} title={slim ? label : undefined}>
      {icon}
      <span>{label}</span>
      {extra}
    </Link>
  );

  return (
    <>
      {sidebarOpen && <div className={styles.backdrop} onClick={() => setSidebarOpen(false)} aria-hidden="true" />}

      <aside className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : ''} ${slim ? styles.slim : ''}`}>
        <div className={styles.brand}>
          <Link href="/" className={styles.brandLink}>
            <div className={styles.logoIcon}>TH</div>
            <span className={styles.brandText}>
              <span className={styles.brandName}>{APP_NAME}</span>
              <span className={styles.brandTagline}>{APP_TAGLINE}</span>
            </span>
          </Link>
          <button type="button" className={styles.collapseBtn} onClick={toggleCollapsed} aria-label={slim ? 'Mở rộng menu' : 'Thu gọn menu'} title={slim ? 'Mở rộng menu' : 'Thu gọn menu'}>
            {slim ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
          <button className={styles.closeMobileBtn} onClick={() => setSidebarOpen(false)} aria-label="Đóng thanh điều hướng">
            <X size={20} />
          </button>
        </div>

        {/* Nằm ngoài vùng cuộn: menu thả xuống của ô chọn, nút ⋯ và chuông không bị vùng cuộn cắt mất */}
        <div className={styles.topBlock}>
          <div className={styles.picker}>
            <SpacePicker compact={slim} onCreate={() => setShowCreate(true)} />
            {space && !slim && <SpaceActions space={space} align="left" />}
          </div>

          {isDesktop && (
            <div className={styles.toolsRow}>
              <button type="button" className={styles.searchBtn} onClick={() => palette.setOpen(true)} aria-label="Tìm kiếm" title="Tìm kiếm (Ctrl + K)">
                <Search size={16} />
                <span>Tìm kiếm</span>
                <kbd>Ctrl K</kbd>
              </button>
              <NotificationBell align="left" />
            </div>
          )}
        </div>

        <div className={styles.navContainer}>
          <div className={styles.navSection}>
            <button type="button" className={styles.addAction} onClick={() => capture.open()} title="Thêm mới (phím tắt: C)">
              <Plus size={18} />
              <span>Thêm</span>
              <kbd>C</kbd>
            </button>
            {link('/', space ? 'Tổng quan' : 'Hôm nay', <Sun size={18} />)}
            {link('/spaces', 'Không gian', <LayoutGrid size={18} />, undefined, true)}
          </div>

          {pinned.length > 0 && (
            <div className={styles.navSection} aria-label="Đã ghim">
              <span className={styles.sectionTitle} style={{ padding: '4px 12px' }}>Đã ghim</span>
              {pinned.map((s) => (
                <button
                  key={s!.id}
                  type="button"
                  className={`${styles.navLink} ${s!.id === spaceId ? styles.navLinkActive : ''}`}
                  onClick={() => select(s!.id)}
                  title={s!.name}
                >
                  <span className={styles.pinIcon}>{s!.icon || '📁'}</span>
                  <span className={styles.pinName}>{s!.name}</span>
                </button>
              ))}
            </div>
          )}

          <div className={styles.navSection}>
            {nav.map((it) =>
              link(it.href, it.label, ICONS[it.id], it.id === 'review' && dueCards > 0 ? <span className={styles.countMuted}>{dueCards}</span> : undefined),
            )}
            {link(
              '/reflect',
              'Đúc kết',
              <Sparkles size={18} />,
              pendingCount > 0 ? (
                <span className={styles.badge} aria-label={`${pendingCount} mục chờ đúc kết`}>
                  {pendingCount > 9 ? '9+' : pendingCount}
                </span>
              ) : undefined,
            )}
            {isOwner && link('/tools', 'Chức năng', <SlidersHorizontal size={18} />)}
          </div>

          <div className={`${styles.navSection} ${styles.bottomLinks}`}>
            {link('/settings', 'Cài đặt', <SettingsIcon size={18} />, undefined, true)}
            {user?.role === 'ADMIN' && link('/admin', 'Quản trị', <Shield size={18} />, undefined, true)}
          </div>
        </div>

        <div className={styles.footer}>
          <AccountMenu showName={!slim} />
          <button type="button" className={styles.themeBtn} onClick={toggleTheme} aria-label="Đổi giao diện sáng tối" title={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}>
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </aside>

      {isDesktop && <CommandPalette isOpen={palette.open} onClose={() => palette.setOpen(false)} onSelectObject={setOpenId} onCreateObject={() => capture.open()} />}
      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={setOpenId} />}

      {showCreate && (
        <CreateSpaceModal
          onClose={() => setShowCreate(false)}
          onCreated={(created) => {
            setShowCreate(false);
            router.push(`/?space=${created.id}`);
          }}
        />
      )}
    </>
  );
}
