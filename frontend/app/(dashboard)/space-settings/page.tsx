'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import PageHead from '@/components/layout/PageHead';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import SpaceGeneralForm from '@/components/spaces/SpaceGeneralForm';
import SpaceFeaturesPanel from '@/components/spaces/SpaceFeaturesPanel';
import SpaceMembersPanel from '@/components/spaces/SpaceMembersPanel';
import SpaceActivityPanel from '@/components/spaces/SpaceActivityPanel';
import SpaceDangerPanel from '@/components/spaces/SpaceDangerPanel';
import { useScope } from '@/lib/scope-context';

/** Cài đặt của một Không gian (plan/14 §3.7). Chủ thấy 5 tab; thành viên chỉ thấy Thành viên và nút Rời. */
export default function SpaceSettingsPage() {
  const { space } = useScope();
  const router = useRouter();
  const owner = !space?.role || space.role === 'OWNER';
  const shared = !!space?.isShared || (!!space?.role && space.role !== 'OWNER');
  const tabs = owner
    ? [
        { value: 'general', label: 'Chung' },
        { value: 'features', label: 'Tính năng' },
        { value: 'members', label: 'Thành viên & chia sẻ' },
        ...(shared ? [{ value: 'activity', label: 'Hoạt động' }] : []),
        { value: 'danger', label: 'Lưu trữ & xoá' },
      ]
    : [{ value: 'members', label: 'Thành viên' }, { value: 'activity', label: 'Hoạt động' }];
  const [tab, setTab] = useViewParam(tabs, 'tab');
  if (!space) return null;

  return (
    <div>
      <PageHead title={`Cài đặt «${space.name}»`} sub="Chỉ áp dụng cho Không gian này." />
      <ViewTabs variant="tabs" label="Nhóm cài đặt Không gian" options={tabs} value={tab} onChange={setTab} />
      <div style={{ marginTop: 16 }}>
        {tab === 'general' && <SpaceGeneralForm space={space} />}
        {tab === 'features' && <SpaceFeaturesPanel space={space} />}
        {tab === 'members' && <SpaceMembersPanel spaceId={space.id} onLeft={() => router.push('/spaces')} />}
        {tab === 'activity' && <SpaceActivityPanel spaceId={space.id} />}
        {tab === 'danger' && <SpaceDangerPanel space={space} />}
      </div>
    </div>
  );
}
