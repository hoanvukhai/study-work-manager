'use client';

import React from 'react';
import { Globe, Lock } from 'lucide-react';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import SpaceGeneralForm from '@/components/spaces/SpaceGeneralForm';
import SpaceFeaturesPanel from '@/components/spaces/SpaceFeaturesPanel';
import SpaceSharePanel from '@/components/spaces/SpaceSharePanel';
import SpaceTrashPanel from '@/components/spaces/SpaceTrashPanel';
import SpaceDangerPanel from '@/components/spaces/SpaceDangerPanel';
import { useScope } from '@/lib/scope-context';
import styles from '@/components/spaces/SpaceSettings.module.css';

const TABS = [
  { value: 'general', label: 'Chung' },
  { value: 'features', label: 'Tính năng' },
  { value: 'share', label: 'Chia sẻ' },
  { value: 'trash', label: 'Thùng rác' },
  { value: 'danger', label: 'Lưu trữ & xoá' },
];

/** Cài đặt của một Không gian: dải đầu trang + Tab trải toàn bề ngang kiểu Firebase, nội dung căn giữa gọn gàng. */
export default function SpaceSettingsPage() {
  const { space } = useScope();
  const [tab, setTab] = useViewParam(TABS, 'tab');
  if (!space) return null;

  const itemCount = space._count?.spaceObjects ?? 0;

  return (
    <div className={styles.page}>
      <section className={styles.headerBand}>
        <div className={styles.headerInner}>
          <div className={styles.titleRow}>
            <div>
              <h1 className={styles.pageTitle}>Cài đặt Không gian</h1>
            </div>
            <div className={styles.heroBadges}>
              <span className={`${styles.statusPill} ${space.isPublic ? styles.statusPillPublic : ''}`}>
                {space.isPublic ? <Globe size={13} aria-hidden="true" /> : <Lock size={13} aria-hidden="true" />}
                <span>{space.isPublic ? 'Đang công khai' : 'Riêng tư'}</span>
              </span>
              <span className={styles.countPill}>{itemCount} mục</span>
            </div>
          </div>

          <div className={styles.tabsWrap}>
            <ViewTabs variant="tabs" label="Nhóm cài đặt Không gian" options={TABS} value={tab} onChange={setTab} />
          </div>
        </div>
      </section>

      <div className={styles.bodyBand}>
        <div className={styles.bodyInner}>
          {tab === 'general' && <SpaceGeneralForm space={space} />}
          {tab === 'features' && <SpaceFeaturesPanel space={space} />}
          {tab === 'share' && <SpaceSharePanel space={space} />}
          {tab === 'trash' && <SpaceTrashPanel space={space} />}
          {tab === 'danger' && <SpaceDangerPanel space={space} />}
        </div>
      </div>
    </div>
  );
}
