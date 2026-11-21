'use client';

import React from 'react';
import PageHead from '@/components/layout/PageHead';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import SpaceGeneralForm from '@/components/spaces/SpaceGeneralForm';
import SpaceFeaturesPanel from '@/components/spaces/SpaceFeaturesPanel';
import SpaceSharePanel from '@/components/spaces/SpaceSharePanel';
import SpaceDangerPanel from '@/components/spaces/SpaceDangerPanel';
import { useScope } from '@/lib/scope-context';

const TABS = [
  { value: 'general', label: 'Chung' },
  { value: 'features', label: 'Tính năng' },
  { value: 'share', label: 'Chia sẻ' },
  { value: 'danger', label: 'Lưu trữ & xoá' },
];

/** Cài đặt của một Không gian (plan/14 §3.7; bỏ phần mời 22/11: chỉ còn chia sẻ Riêng tư / Công khai). */
export default function SpaceSettingsPage() {
  const { space } = useScope();
  const [tab, setTab] = useViewParam(TABS, 'tab');
  if (!space) return null;

  return (
    <div>
      <PageHead title={`Cài đặt «${space.name}»`} sub="Chỉ áp dụng cho Không gian này." />
      <ViewTabs variant="tabs" label="Nhóm cài đặt Không gian" options={TABS} value={tab} onChange={setTab} />
      <div style={{ marginTop: 16 }}>
        {tab === 'general' && <SpaceGeneralForm space={space} />}
        {tab === 'features' && <SpaceFeaturesPanel space={space} />}
        {tab === 'share' && <SpaceSharePanel space={space} />}
        {tab === 'danger' && <SpaceDangerPanel space={space} />}
      </div>
    </div>
  );
}
