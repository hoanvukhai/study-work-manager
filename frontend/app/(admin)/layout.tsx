'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, LogOut } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { APP_NAME } from '@/lib/brand';
import NotFound from '@/app/not-found';
import styles from './AdminLayout.module.css';

/**
 * Khung riêng của trang Quản trị (30/11, theo góp ý): tách khỏi khung người dùng nên không có thanh Không gian,
 * Trợ lý AI, ô thêm nhanh hay tìm kiếm. Không có nút vào từ menu tài khoản: quản trị viên tự gõ /admin.
 * Người chưa đăng nhập hoặc không phải quản trị viên thấy trang 404 như một địa chỉ không tồn tại.
 * Quyền thật vẫn do máy chủ kiểm tra (JwtAuthGuard, RolesGuard, AdminTwoFactorGuard).
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();

  if (loading) return <div className={styles.loading}>Đang tải…</div>;
  if (!user || user.role !== 'ADMIN') return <NotFound />;

  return (
    <div className={styles.shell}>
      <header className={styles.bar}>
        <span className={styles.brand}>{APP_NAME} · Quản trị</span>
        <span className={styles.spacer} />
        <span className={styles.who}>{user.email}</span>
        <Link href="/" className={styles.action}>
          <ArrowLeft size={15} aria-hidden="true" /> Về ứng dụng
        </Link>
        <button type="button" className={styles.action} onClick={() => logout()}>
          <LogOut size={15} aria-hidden="true" /> Đăng xuất
        </button>
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  );
}
