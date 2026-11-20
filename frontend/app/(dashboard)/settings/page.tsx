'use client';

import React, { Suspense } from 'react';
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
      <PageHead title="Cài đặt" sub="Tài khoản, thông báo, kết nối và dữ liệu của bạn. Lưu trữ và Thùng rác nằm ở thanh trái." />
      <ViewTabs variant="tabs" label="Nhóm cài đặt" options={TABS} value={tab} onChange={setTab} />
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
