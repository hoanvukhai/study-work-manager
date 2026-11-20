'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Archive,
  ArrowLeft,
  BarChart3,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Flag,
  Home,
  LayoutDashboard,
  LayoutGrid,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Settings as SettingsIcon,
  Shield,
  Sun,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { useLayout } from '@/lib/layout-context';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme-context';
import { APP_NAME, APP_TAGLINE } from '@/lib/brand';
import { useScope } from '@/lib/scope-context';
import { usePinnedSpaces } from '@/lib/pinned-spaces';
import { CORE_NAV, OUTSIDE_NAV, insideFeatures } from '@/lib/features';
import { useStudyStats } from '@/hooks/useStudy';
import { useCapture } from '@/components/capture/CaptureProvider';
import CreateSpaceModal from '../spaces/CreateSpaceModal';
import AccountMenu from './AccountMenu';
import SpaceSwitcher from './SpaceSwitcher';
import CommandPalette from './CommandPalette';
import NotificationBell from '@/components/notifications/NotificationBell';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { formatClock, useFocus } from '@/components/study/FocusProvider';
import styles from './Sidebar.module.css';

const ICONS: Record<string, React.ReactNode> = {
  home: <Home size={18} />,
  spaces: <LayoutGrid size={18} />,
  reports: <BarChart3 size={18} />,
  overview: <LayoutDashboard size={18} />,
  tasks: <CheckCircle2 size={18} />,
  calendar: <CalendarIcon size={18} />,
  notes: <FileText size={18} />,
  milestones: <Flag size={18} />,
  focus: <Timer size={18} />,
  review: <RefreshCw size={18} />,
};

/**
 * Thanh điều hướng duy nhất (plan/12 7.1, 7.2): Tìm kiếm và Thông báo trên cùng, Cài đặt, Sáng/Tối, Tài khoản ở chân.
 * Ngoài: ＋ Không gian mới, Trang chủ, Không gian, Tất cả việc, Lịch, Báo cáo tuần, Đã ghim, Lưu trữ, Thùng rác.
 * Trong: Không gian đang mở + ＋ Thêm, Tổng quan, Việc, Ghi chú, Lịch, tính năng.
 */
export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { sidebarOpen, setSidebarOpen, collapsed, toggleCollapsed, isDesktop } = useLayout();
  const slim = collapsed && isDesktop;
  const { spaces, space, spaceId, select, href, level, leave } = useScope();
  const capture = useCapture();
  const pins = usePinnedSpaces();

  const { data: scopedStats } = useStudyStats({ spaceId });
  const dueCards = scopedStats?.dueNow ?? 0;

  const [showCreate, setShowCreate] = useState(false);
  const focus = useFocus();
  const [searchOpen, setSearchOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  // Tự đóng menu trượt trên điện thoại khi chuyển trang
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname, setSidebarOpen]);

  const features = useMemo(() => insideFeatures(space), [space]);
  const inside = level === 'inside' && !!space;
  // Chỉ thêm mục được ở trong một Không gian và không phải người chỉ xem (plan/12 7.3)
  const canAdd = inside && space?.role !== 'VIEWER';
  const pinned = useMemo(() => pins.ids.map((id) => spaces.find((s) => s.id === id && !s.archivedAt)).filter((s) => !!s), [pins.ids, spaces]);
  const isActive = (full: string) => {
    const path = full.split('?')[0];
    return path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`);
  };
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

        {inside && (
          <div className={styles.topBlock}>
            <Link href="/" className={styles.navLink} title="Về Trang chủ" onClick={() => leave()}>
              <ArrowLeft size={18} />
              <span>Trang chủ</span>
            </Link>
            <div className={styles.picker}>
              <SpaceSwitcher compact={slim} onCreate={() => setShowCreate(true)} />
              {!slim && (
                <Link href={href('/space-settings')} className={styles.gear} aria-label="Cài đặt Không gian" title="Cài đặt Không gian">
                  <SettingsIcon size={16} />
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Nằm ngoài vùng cuộn để khung thông báo không bị cắt */}
        <div className={styles.toolsBlock}>
          <div className={styles.toolsRow}>
            <button type="button" className={styles.searchBtn} onClick={() => setSearchOpen(true)} aria-label="Tìm kiếm" title="Tìm kiếm">
              <Search size={15} />
              <span>Tìm kiếm…</span>
            </button>
            <NotificationBell align="left" />
          </div>
        </div>

        <div className={styles.navContainer}>
          <div className={styles.navSection}>
            {inside ? (
              canAdd && (
                <button type="button" className={styles.addAction} onClick={() => capture.open()} title="Thêm việc, ghi chú, sự kiện hoặc tài liệu vào Không gian này">
                  <Plus size={18} />
                  <span>Thêm</span>
                </button>
              )
            ) : (
              <button type="button" className={styles.addAction} onClick={() => setShowCreate(true)} title="Tạo Không gian mới">
                <Plus size={18} />
                <span>Không gian mới</span>
              </button>
            )}
            {inside
              ? CORE_NAV.map((n) => link(n.href, n.label, ICONS[n.id] ?? <CalendarIcon size={18} />))
              : OUTSIDE_NAV.map((n) => link(n.href, n.label, ICONS[n.id] ?? <CalendarIcon size={18} />, undefined, true))}
          </div>

          {inside && features.length > 0 && (
            <div className={styles.navSection} aria-label="Tính năng">
              {!slim && (
                <span className={styles.sectionTitle} style={{ padding: '4px 12px' }}>
                  Tính năng
                </span>
              )}
              {features.map((f) => link(f.href, f.label, ICONS[f.id], f.id === 'review' && dueCards > 0 ? <span className={styles.countMuted}>{dueCards}</span> : undefined))}
            </div>
          )}
          {inside && isOwner && (
            <div className={styles.navSection}>
              {link('/space-settings?tab=features', '+ Thêm tính năng', <Plus size={18} />)}
            </div>
          )}

          {!inside && pinned.length > 0 && (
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

          {!inside && (
            <div className={`${styles.navSection} ${styles.bottomLinks}`}>
              {link('/archive', 'Lưu trữ', <Archive size={18} />, undefined, true)}
              {link('/trash', 'Thùng rác', <Trash2 size={18} />, undefined, true)}
            </div>
          )}
        </div>

        {focus.active && (
          <div className={styles.focusBlock}>
            <Link
              href={focus.startedInSpace ? href('/focus', { spaceId: focus.startedInSpace }) : '/spaces'}
              className={`${styles.navLink} ${styles.focusLink}`}
              aria-label={`Đồng hồ tập trung ${formatClock(focus.secondsLeft)}`}
              title="Đồng hồ tập trung đang chạy"
            >
              <Timer size={18} />
              <span>Tập trung {formatClock(focus.secondsLeft)}</span>
            </Link>
          </div>
        )}

        <div className={styles.footer}>
          <AccountMenu showName={!slim} />
          <Link href="/settings" className={styles.themeBtn} aria-label="Cài đặt" title="Cài đặt">
            <SettingsIcon size={16} />
          </Link>
          {user?.role === 'ADMIN' && (
            <Link href="/admin" className={styles.themeBtn} aria-label="Quản trị" title="Quản trị">
              <Shield size={16} />
            </Link>
          )}
          <button type="button" className={styles.themeBtn} onClick={toggleTheme} aria-label="Đổi giao diện sáng tối" title={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}>
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </aside>

      <CommandPalette isOpen={searchOpen} onClose={() => setSearchOpen(false)} onSelectObject={setOpenId} onCreateObject={canAdd ? () => capture.open() : undefined} />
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
