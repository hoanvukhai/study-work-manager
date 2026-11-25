'use client';

import React from 'react';
import { Globe, Lock } from 'lucide-react';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import SpaceGeneralForm from '@/components/spaces/SpaceGeneralForm';
import SpaceFeaturesPanel from '@/components/spaces/SpaceFeaturesPanel';
import SpaceSharePanel from '@/components/spaces/SpaceSharePanel';
import SpaceDangerPanel from '@/components/spaces/SpaceDangerPanel';
import { useScope } from '@/lib/scope-context';
import styles from '@/components/spaces/SpaceSettings.module.css';

const TABS = [
  { value: 'general', label: 'Chung' },
  { value: 'features', label: 'Tính năng' },
  { value: 'share', label: 'Chia sẻ' },
  { value: 'danger', label: 'Lưu trữ & xoá' },
];

/** Cài đặt của một Không gian: Chung, Tính năng, Chia sẻ, Lưu trữ & xoá. */
export default function SpaceSettingsPage() {
  const { space } = useScope();
  const [tab, setTab] = useViewParam(TABS, 'tab');
  if (!space) return null;

  const itemCount = space._count?.spaceObjects ?? 0;

  return (
    <div className={styles.shell}>
      <header className={styles.hero}>
        <div className={styles.heroLeft}>
          <div className={styles.heroIcon} style={{ background: `${space.color}20`, borderColor: `${space.color}55` }}>
            {space.icon}
          </div>
          <div>
            <h1 className={styles.heroTitle}>Cài đặt «{space.name}»</h1>
            <p className={styles.heroSub}>Tuỳ chỉnh nhận diện, tính năng, quyền chia sẻ và vòng đời của Không gian này.</p>
          </div>
        </div>
        <div className={styles.heroBadges}>
          <span className={`${styles.statusPill} ${space.isPublic ? styles.statusPillPublic : ''}`}>
            {space.isPublic ? <Globe size={13} aria-hidden="true" /> : <Lock size={13} aria-hidden="true" />}
            <span>{space.isPublic ? 'Đang công khai' : 'Riêng tư'}</span>
          </span>
          <span className={styles.countPill}>{itemCount} mục</span>
        </div>
      </header>

      <ViewTabs variant="tabs" label="Nhóm cài đặt Không gian" options={TABS} value={tab} onChange={setTab} />

      <div className={styles.tabPanel}>
        {tab === 'general' && <SpaceGeneralForm space={space} />}
        {tab === 'features' && <SpaceFeaturesPanel space={space} />}
        {tab === 'share' && <SpaceSharePanel space={space} />}
        {tab === 'danger' && <SpaceDangerPanel space={space} />}
      </div>
    </div>
  );
}
