'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Trash2,
  Plus,
  MoreVertical,
  Archive,
  X,
  Sun,
  CheckCircle2,
  FileText,
  RefreshCw,
  Sparkles,
  Settings as SettingsIcon,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useSpaces, useDeleteSpace, useUpdateSpace } from '@/hooks/useSpaces';
import { useLayout } from '@/lib/layout-context';
import { APP_NAME, APP_TAGLINE } from '@/lib/brand';
import { usePendingReflections } from '@/hooks/useLoop';
import { useNotificationSettings } from '@/hooks/useNotifications';
import { useToast } from '@/components/ui/Toast';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import CreateSpaceModal from '../spaces/CreateSpaceModal';
import { useCapture } from '@/components/capture/CaptureProvider';
import { useStudyStats } from '@/hooks/useStudy';
import styles from './Sidebar.module.css';

const NAV = [
  { label: 'Hôm nay', href: '/', icon: <Sun size={18} /> },
  { label: 'Việc', href: '/tasks', icon: <CheckCircle2 size={18} /> },
  { label: 'Ghi chú', href: '/notes', icon: <FileText size={18} /> },
  { label: 'Ôn tập', href: '/review', icon: <RefreshCw size={18} /> },
  { label: 'Đúc kết', href: '/reflect', icon: <Sparkles size={18} /> },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { sidebarOpen, setSidebarOpen, collapsed, toggleCollapsed, isDesktop } = useLayout();
  const slim = collapsed && isDesktop;
  const toast = useToast();

  const { data: spaces = [], isLoading } = useSpaces();
  const deleteSpaceMutation = useDeleteSpace();
  const updateSpaceMutation = useUpdateSpace();
  const { data: notifSettings } = useNotificationSettings();
  const reflectOn = notifSettings ? notifSettings.enableReflect : true;
  const { data: pending } = usePendingReflections(1, 0, reflectOn);
  const pendingCount = reflectOn ? (pending?.total ?? 0) : 0;

  const capture = useCapture();
  const { data: studyStats } = useStudyStats();
  const dueCards = studyStats?.dueNow ?? 0;
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [contextMenu, setContextMenu] = useState<{
    spaceId: string;
    spaceName: string;
    x: number;
    y: number;
  } | null>(null);

  // Dialog xác nhận xóa Space (thay window.confirm)
  const [deleteDialog, setDeleteDialog] = useState<{
    isOpen: boolean;
    spaceId: string;
    spaceName: string;
  }>({
    isOpen: false,
    spaceId: '',
    spaceName: '',
  });

  // Tự đóng drawer mobile khi chuyển trang
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname, setSidebarOpen]);

  // Đóng context menu khi click ra ngoài
  useEffect(() => {
    if (contextMenu) {
      const close = () => setContextMenu(null);
      window.addEventListener('click', close);
      return () => window.removeEventListener('click', close);
    }
  }, [contextMenu]);

  const handleArchive = async (spaceId: string, spaceName: string) => {
    setContextMenu(null);
    try {
      await updateSpaceMutation.mutateAsync({
        id: spaceId,
        payload: { isArchived: true },
      });
      toast.success(`Đã chuyển Không gian "${spaceName}" vào Lưu trữ`, {
        undoText: 'Hoàn tác',
        onUndo: async () => {
          await updateSpaceMutation.mutateAsync({
            id: spaceId,
            payload: { isArchived: false },
          });
          toast.info(`Đã khôi phục Không gian "${spaceName}"`);
        },
      });
      if (pathname === `/spaces/${spaceId}`) {
        router.push('/');
      }
    } catch {
      toast.error('Không thể lưu trữ Không gian');
    }
  };

  const confirmDeleteSpace = async () => {
    const { spaceId, spaceName } = deleteDialog;
    setDeleteDialog({ isOpen: false, spaceId: '', spaceName: '' });

    try {
      await deleteSpaceMutation.mutateAsync(spaceId);
      toast.success(`Đã xoá Không gian "${spaceName}". Các mục bên trong vẫn được giữ lại.`);
      if (pathname === `/spaces/${spaceId}`) {
        router.push('/');
      }
    } catch {
      toast.error('Không thể xoá Không gian');
    }
  };

  const isActive = (href: string) => pathname === href;
  const isNavActive = (href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <>
      {/* Backdrop cho mobile drawer */}
      {sidebarOpen && (
        <div
          className={styles.backdrop}
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : ''} ${slim ? styles.slim : ''}`}>
        {/* Brand */}
        <div className={styles.brand}>
          <Link href="/" className={styles.brandLink}>
            <div className={styles.logoIcon}>TH</div>
            <span className={styles.brandText}>
              <span className={styles.brandName}>{APP_NAME}</span>
              <span className={styles.brandTagline}>{APP_TAGLINE}</span>
            </span>
          </Link>
          <button
            className={styles.closeMobileBtn}
            onClick={() => setSidebarOpen(false)}
            aria-label="Đóng thanh điều hướng"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation items */}
        <div className={styles.navContainer}>
          <div className={styles.navSection}>
            <button
              type="button"
              className={styles.addAction}
              onClick={() => capture.open()}
              title="Thêm mới (phím tắt: C)"
            >
              <Plus size={18} />
              <span>Thêm</span>
              <kbd>C</kbd>
            </button>
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navLink} ${isNavActive(item.href) ? styles.navLinkActive : ''}`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.href === '/review' && dueCards > 0 && <span className={styles.countMuted}>{dueCards}</span>}
                {item.href === '/reflect' && pendingCount > 0 && (
                  <span className={styles.badge} aria-label={`${pendingCount} mục chờ đúc kết`}>
                    {pendingCount > 9 ? '9+' : pendingCount}
                  </span>
                )}
              </Link>
            ))}
          </div>

          {/* Spaces List */}
          <div className={styles.navSection}>
            <div className={styles.sectionHeader}>
              <span className={styles.sectionTitle}>Không gian</span>
              <button
                className={styles.addBtn}
                onClick={() => setShowCreateModal(true)}
                title="Tạo Không gian mới"
                aria-label="Tạo Không gian mới"
              >
                <Plus size={14} />
              </button>
            </div>

            {isLoading && (
              <div style={{ padding: '8px 12px', fontSize: '13px', color: 'var(--text-muted)' }}>
                Đang tải...
              </div>
            )}

            {!isLoading && spaces.length === 0 && (
              <div style={{ padding: '8px 12px', fontSize: '13px', color: 'var(--text-muted)' }}>
                Chưa có không gian nào
              </div>
            )}

            {spaces.map((space) => {
              const active = pathname === `/spaces/${space.id}`;
              return (
                <div
                  key={space.id}
                  className={`${styles.spaceItem} ${active ? styles.spaceItemActive : ''}`}
                  onClick={() => router.push(`/spaces/${space.id}`)}
                >
                  <div className={styles.spaceInfo}>
                    <span className={styles.spaceIcon}>{space.icon || '📁'}</span>
                    <span className={styles.spaceName}>{space.name}</span>
                  </div>

                  {space._count?.spaceObjects !== undefined && space._count.spaceObjects > 0 && (
                    <span className={styles.spaceCount}>{space._count.spaceObjects}</span>
                  )}

                  <button
                    className={styles.moreBtn}
                    onClick={(e) => {
                      e.stopPropagation();
                      const rect = e.currentTarget.getBoundingClientRect();
                      setContextMenu({
                        spaceId: space.id,
                        spaceName: space.name,
                        x: rect.right + 6,
                        y: rect.top,
                      });
                    }}
                    aria-label={`Tùy chọn ${space.name}`}
                  >
                    <MoreVertical size={14} />
                  </button>
                </div>
              );
            })}
          </div>

          <div className={styles.navSection} style={{ marginTop: 'auto' }}>
            <Link
              href="/settings"
              className={`${styles.navLink} ${pathname.startsWith('/settings') || isActive('/profile') ? styles.navLinkActive : ''}`}
            >
              <SettingsIcon size={18} />
              <span>Cài đặt</span>
            </Link>
          </div>
        </div>

        {/* Footer */}
        <div className={styles.footer}>
          <span className={styles.footerText}>{APP_NAME}</span>
          <button type="button" className={styles.collapseBtn} onClick={toggleCollapsed} aria-label={slim ? 'Mở rộng menu' : 'Thu gọn menu'} title={slim ? 'Mở rộng menu' : 'Thu gọn menu'}>
            {slim ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>
      </aside>

      {/* Context Menu for Space Options */}
      {contextMenu && (
        <div
          className={styles.contextMenu}
          style={{ top: contextMenu.y, left: Math.min(contextMenu.x, window.innerWidth - 180) }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            className={styles.contextMenuItem}
            onClick={() => handleArchive(contextMenu.spaceId, contextMenu.spaceName)}
          >
            <Archive size={15} />
            <span>Lưu trữ Không gian</span>
          </button>
          <button
            className={`${styles.contextMenuItem} ${styles.dangerItem}`}
            onClick={() => {
              const current = contextMenu;
              setContextMenu(null);
              setDeleteDialog({
                isOpen: true,
                spaceId: current.spaceId,
                spaceName: current.spaceName,
              });
            }}
          >
            <Trash2 size={15} />
            <span>Xoá Không gian</span>
          </button>
        </div>
      )}

      {/* ConfirmDialog thay confirm() của trình duyệt (UI-03, UI-05, QD-04) */}
      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        title={`Xoá Không gian "${deleteDialog.spaceName}"?`}
        message="Các mục bên trong vẫn được giữ lại an toàn trong hệ thống. Những mục không thuộc Không gian khác sẽ chuyển sang «Chưa xếp»."
        confirmText="Xoá Không gian"
        cancelText="Giữ lại"
        variant="danger"
        loading={deleteSpaceMutation.isPending}
        onConfirm={confirmDeleteSpace}
        onCancel={() => setDeleteDialog({ isOpen: false, spaceId: '', spaceName: '' })}
      />

      {/* Modal tạo Space */}
      {showCreateModal && (
        <CreateSpaceModal
          onClose={() => setShowCreateModal(false)}
          onCreated={(newSpace) => {
            setShowCreateModal(false);
            router.push(`/spaces/${newSpace.id}`);
          }}
        />
      )}
    </>
  );
}
