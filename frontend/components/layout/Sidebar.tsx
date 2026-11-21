'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Archive,
  Bell,
  ArrowLeft,
  BarChart3,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Home,
  LayoutGrid,
  Plus,
  Settings as SettingsIcon,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { useLayout } from '@/lib/layout-context';
import { APP_NAME, APP_TAGLINE } from '@/lib/brand';
import OrbitMark from '@/components/brand/OrbitMark';
import { useScope } from '@/lib/scope-context';
import { usePinnedSpaces } from '@/lib/pinned-spaces';
import { OUTSIDE_NAV, spaceTools } from '@/lib/features';
import { SPACE_TOOL_ICONS } from './spaceToolIcons';
import { useStudyStats } from '@/hooks/useStudy';
import { useCapture } from '@/components/capture/CaptureProvider';
import CreateSpaceModal from '../spaces/CreateSpaceModal';
import AccountMenu from './AccountMenu';
import SpaceSwitcher from './SpaceSwitcher';
import { useUnreadCount } from '@/hooks/useNotifications';
import { formatClock, useFocus } from '@/components/study/FocusProvider';
import styles from './Sidebar.module.css';
import { spaceUrl } from '@/lib/space-url';

/** Biểu tượng menu ngoài; công cụ bên trong Không gian lấy từ danh mục chung (plan/12 8.6). */
const ICONS: Record<string, React.ReactNode> = {
  home: <Home size={18} />,
  spaces: <LayoutGrid size={18} />,
  reports: <BarChart3 size={18} />,
  tasks: <CheckCircle2 size={18} />,
  calendar: <CalendarIcon size={18} />,
};

const toolIcon = (id: string) => {
  const Icon = SPACE_TOOL_ICONS[id];
  return Icon ? <Icon size={18} /> : <CalendarIcon size={18} />;
};

/**
 * Thanh trái của sảnh (ngoài) và ngăn kéo trên điện thoại (plan/12 7.1, 7.2, 7.10). Máy tính ở trong Không gian
 * dùng khung riêng SpaceShell (8.5); thanh này chỉ còn hiện phần «trong» trên điện thoại. Trên cùng: logo Orbit, rồi hàng tài khoản
 * (bấm tên mở Cài đặt, Quản trị, Giao diện, Đăng xuất) cạnh chuông Thông báo. Không có ô tìm kiếm, không có chân thanh.
 * Ngoài: ＋ Không gian mới, Trang chủ, Không gian, Tất cả việc, Lịch, Báo cáo tuần, Đã ghim, Lưu trữ, Thùng rác.
 * Trong: Không gian đang mở + ＋ Thêm, Tổng quan, Việc, Ghi chú, Lịch, tính năng.
 */
export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { sidebarOpen, setSidebarOpen, collapsed, toggleCollapsed, isDesktop } = useLayout();
  const slim = collapsed && isDesktop;
  const { spaces, space, spaceId, select, href, level, leave } = useScope();
  const capture = useCapture();
  const pins = usePinnedSpaces();

  const { data: scopedStats } = useStudyStats({ spaceId });
  const dueCards = scopedStats?.dueNow ?? 0;

  const [showCreate, setShowCreate] = useState(false);
  const focus = useFocus();
  const { data: unread } = useUnreadCount();
  const unreadCount = unread?.unreadCount ?? 0;

  // Tự đóng menu trượt trên điện thoại khi chuyển trang
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname, setSidebarOpen]);

  const tools = useMemo(() => spaceTools(space), [space]);
  const coreTools = tools.filter((t) => t.group === 'core');
  const featureTools = tools.filter((t) => t.group === 'feature');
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
            <div className={styles.logoIcon}>
              <OrbitMark size={20} />
            </div>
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

        <div className={styles.accountRow}>
          <AccountMenu compact={slim} />
          <Link href="/notifications" className={`${styles.iconBtn} ${styles.bellLink}`} aria-label={unreadCount > 0 ? `Thông báo, ${unreadCount} chưa đọc` : 'Thông báo'} title="Thông báo">
            <Bell size={18} />
            {unreadCount > 0 && <span className={styles.bellBadge}>{unreadCount > 99 ? '99+' : unreadCount}</span>}
          </Link>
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
              ? coreTools.map((t) => link(t.href, t.label, toolIcon(t.id)))
              : OUTSIDE_NAV.map((n) => link(n.href, n.label, ICONS[n.id] ?? <CalendarIcon size={18} />, undefined, true))}
          </div>

          {inside && featureTools.length > 0 && (
            <div className={styles.navSection} aria-label="Tính năng">
              {!slim && (
                <span className={styles.sectionTitle} style={{ padding: '4px 12px' }}>
                  Tính năng
                </span>
              )}
              {featureTools.map((f) => link(f.href, f.label, toolIcon(f.id), f.id === 'review' && dueCards > 0 ? <span className={styles.countMuted}>{dueCards}</span> : undefined))}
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
              href={focus.startedInSpace ? href('/calendar?view=focus', { spaceId: focus.startedInSpace }) : '/spaces'}
              className={`${styles.navLink} ${styles.focusLink}`}
              aria-label={`Đồng hồ tập trung ${formatClock(focus.secondsLeft)}`}
              title="Đồng hồ tập trung đang chạy"
            >
              <Timer size={18} />
              <span>Tập trung {formatClock(focus.secondsLeft)}</span>
            </Link>
          </div>
        )}
      </aside>


      {showCreate && (
        <CreateSpaceModal
          onClose={() => setShowCreate(false)}
          onCreated={(created) => {
            setShowCreate(false);
            router.push(spaceUrl(created.id));
          }}
        />
      )}
    </>
  );
}
