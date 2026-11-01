'use client';

import React from 'react';
import Link from 'next/link';
import { Archive, Trash2, Users } from 'lucide-react';
import PageHead from '@/components/layout/PageHead';
import ProfilePage from '../profile/page';

/** Cài đặt: tài khoản, thông báo, kết nối, dữ liệu. Kho lưu trữ và Thùng rác nằm ở đây (không còn trên thanh bên). */
export default function SettingsPage() {
  return (
    <div>
      <PageHead title="Cài đặt" sub="Tài khoản, thông báo, kết nối và dữ liệu của bạn.">
        <Link href="/archive" className="btn-link">
          <Archive size={15} /> Lưu trữ
        </Link>
        <Link href="/trash" className="btn-link">
          <Trash2 size={15} /> Thùng rác
        </Link>
      </PageHead>
      <ProfilePage />
    </div>
  );
}
