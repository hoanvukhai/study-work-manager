'use client';

import React, { Suspense } from 'react';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import { Skeleton } from '@/components/ui/Skeleton';
import ProfileSections, { type SettingsTab } from '@/components/settings/ProfileSections';
import styles from '@/components/spaces/SpaceSettings.module.css';

const TABS = [
  { value: 'account', label: 'Tài khoản' },
  { value: 'notifications', label: 'Thông báo' },
  { value: 'data', label: 'Dữ liệu' },
  { value: 'security', label: 'Bảo mật' },
];

function SettingsInner() {
  const [tab, setTab] = useViewParam(TABS, 'tab');
  return (
    <div className={styles.page}>
      <section className={styles.headerBand}>
        <div className={`${styles.headerInner} ${styles.headerInnerAccount}`}>
          <div className={styles.titleRow}>
            <div>
              <h1 className={styles.pageTitle}>Cài đặt</h1>
              <p className={styles.pageSub}>Tài khoản, thông báo, dữ liệu và bảo mật của bạn. Lưu trữ và Thùng rác nằm ở thanh trái.</p>
            </div>
          </div>
          <div className={styles.tabsWrap}>
            <ViewTabs variant="tabs" label="Nhóm cài đặt" options={TABS} value={tab} onChange={setTab} />
          </div>
        </div>
      </section>

      <div className={styles.bodyBand}>
        <div className={styles.bodyInner}>
          <ProfileSections tab={tab as SettingsTab} embedded />
        </div>
      </div>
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
