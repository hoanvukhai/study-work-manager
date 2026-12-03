'use client';

import TodayScreen from '@/components/today/TodayScreen';
import SpaceOverview from '@/components/spaces/SpaceOverview';
import { useScope } from '@/lib/scope-context';

/** Tất cả → Hôm nay; một chủ đề → Tổng quan chủ đề. */
export default function TodayPage() {
  const { spaceId } = useScope();
  if (spaceId) return <SpaceOverview />;
  return <TodayScreen />;
}
