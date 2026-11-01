'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { Archive, Trash2 } from 'lucide-react';
import PageHead from '@/components/layout/PageHead';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import { Skeleton } from '@/components/ui/Skeleton';
import ProfileSections, { type SettingsTab } from '@/components/settings/ProfileSections';

const TABS = [
  { value: 'account', label: 'Tài khoản' },
  { value: 'notifications', label: 'Thông báo' },
  { value: 'connect', label: 'Kết nối' },
  { value: 'data', label: 'Dữ liệu' },
  { value: 'security', label: 'Bảo mật' },
];

function SettingsInner() {
  const [tab, setTab] = useViewParam(TABS, 'tab');
  return (
    <div>
      <PageHead title="Cài đặt" sub="Tài khoản, thông báo, kết nối và dữ liệu của bạn." />
      <ViewTabs variant="tabs" label="Nhóm cài đặt" options={TABS} value={tab} onChange={setTab} />
      {tab === 'data' && (
        <div style={{ display: 'flex', gap: 8, margin: '0 0 14px', flexWrap: 'wrap' }}>
          <Link href="/archive" className="btn-link">
            <Archive size={15} /> Kho lưu trữ
          </Link>
          <Link href="/trash" className="btn-link">
            <Trash2 size={15} /> Thùng rác
          </Link>
        </div>
      )}
      <ProfileSections tab={tab as SettingsTab} embedded />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<Skeleton height={300} />}>
      <SettingsInner />
    </Suspense>
  );
}
