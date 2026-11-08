'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Award,
  BookOpen,
  CalendarClock,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  Flag,
  GraduationCap,
  LayoutGrid,
  Lightbulb,
  Plus,
  RefreshCw,
  Settings as SettingsIcon,
  SlidersHorizontal,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useLayout } from '@/lib/layout-context';
import { APP_NAME, APP_TAGLINE } from '@/lib/brand';
import { useScope } from '@/lib/scope-context';
import { visibleNav, type NavItem } from '@/lib/tools';
import { usePendingReflections } from '@/hooks/useLoop';
import { useNotificationSettings } from '@/hooks/useNotifications';
import { useStudyStats } from '@/hooks/useStudy';
import { useCapture } from '@/components/capture/CaptureProvider';
import CreateSpaceModal from '../spaces/CreateSpaceModal';
import SpacePicker from './SpacePicker';
import styles from './Sidebar.module.css';

const ICONS: Record<string, React.ReactNode> = {
  tasks: <CheckCircle2 size={18} />,
  calendar: <CalendarIcon size={18} />,
  notes: <FileText size={18} />,
  milestones: <Flag size={18} />,
  study: <GraduationCap size={18} />,
  courses: <BookOpen size={18} />,
  learning: <Lightbulb size={18} />,
  timetable: <CalendarClock size={18} />,
  review: <RefreshCw size={18} />,
  grades: <Award size={18} />,
};

const GROUPS_KEY = 'nav-groups-closed';

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { sidebarOpen, setSidebarOpen, collapsed, toggleCollapsed, isDesktop } = useLayout();
  const slim = collapsed && isDesktop;
  const { spaces, space, spaceId, courseId, href } = useScope();
  const capture = useCapture();

  const { data: notifSettings } = useNotificationSettings();
  const reflectOn = notifSettings ? notifSettings.enableReflect : true;
  const { data: pending } = usePendingReflections(1, 0, reflectOn, { spaceId, courseId });
  const pendingCount = reflectOn ? (pending?.total ?? 0) : 0;
  const { data: allStats } = useStudyStats();
  const { data: scopedStats } = useStudyStats({ spaceId, courseId });
  const dueCards = scopedStats?.dueNow ?? 0;

  const [showCreate, setShowCreate] = useState(false);
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try {
      setClosed(JSON.parse(localStorage.getItem(GROUPS_KEY) ?? '{}'));
    } catch {
      /* chế độ riêng tư */
    }
  }, []);
  const toggleGroup = (g: string) =>
    setClosed((c) => {
      const next = { ...c, [g]: !c[g] };
      try {
        localStorage.setItem(GROUPS_KEY, JSON.stringify(next));
      } catch {
        /* bỏ qua */
      }
      return next;
    });

  // Tự đóng menu trượt trên điện thoại khi chuyển trang
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname, setSidebarOpen]);

  const nav = useMemo(() => visibleNav(spaces, space, (allStats?.totalCards ?? 0) > 0), [spaces, space, allStats?.totalCards]);
  const isActive = (path: string) => (path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`));
  const isOwner = !!space && (!space.role || space.role === 'OWNER');

  const link = (path: string, label: string, icon: React.ReactNode, extra?: React.ReactNode) => (
    <Link key={path} href={href(path)} className={`${styles.navLink} ${isActive(path) ? styles.navLinkActive : ''}`} title={slim ? label : undefined}>
      {icon}
      <span>{label}</span>
      {extra}
    </Link>
  );

  const group = (id: 'work' | 'study', title: string, items: NavItem[]) =>
    items.length === 0 ? null : (
      <div className={styles.navSection} key={id}>
        <button type="button" className={styles.groupHead} onClick={() => toggleGroup(id)} aria-expanded={!closed[id]}>
          <span className={styles.sectionTitle}>{title}</span>
          <ChevronDown size={14} className={closed[id] ? styles.chevClosed : ''} />
        </button>
        {(!closed[id] || slim) &&
          items.map((it) =>
            link(
              it.href,
              it.label,
              ICONS[it.id],
              it.id === 'review' && dueCards > 0 ? <span className={styles.countMuted}>{dueCards}</span> : undefined,
            ),
          )}
      </div>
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
          <button className={styles.closeMobileBtn} onClick={() => setSidebarOpen(false)} aria-label="Đóng thanh điều hướng">
            <X size={20} />
          </button>
        </div>

        <div className={styles.navContainer}>
          <div className={styles.picker}>
            <SpacePicker compact={slim} onCreate={() => setShowCreate(true)} />
          </div>

          <div className={styles.navSection}>
            <button type="button" className={styles.addAction} onClick={() => capture.open()} title="Thêm mới (phím tắt: C)">
              <Plus size={18} />
              <span>Thêm</span>
              <kbd>C</kbd>
            </button>
            {link('/', space ? 'Tổng quan' : 'Hôm nay', <Sun size={18} />)}
            {!space && link('/spaces', 'Không gian', <LayoutGrid size={18} />)}
          </div>

          {group('work', 'Công việc', nav.work)}
          {group('study', 'Học tập', nav.study)}

          <div className={styles.navSection} style={{ marginTop: 'auto' }}>
            {isOwner && link('/tools', 'Thêm chức năng', <SlidersHorizontal size={18} />)}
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
            {link('/settings', 'Cài đặt', <SettingsIcon size={18} />)}
          </div>
        </div>

        <div className={styles.footer}>
          <span className={styles.footerText}>{APP_NAME}</span>
          <button type="button" className={styles.collapseBtn} onClick={toggleCollapsed} aria-label={slim ? 'Mở rộng menu' : 'Thu gọn menu'} title={slim ? 'Mở rộng menu' : 'Thu gọn menu'}>
            {slim ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>
      </aside>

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
