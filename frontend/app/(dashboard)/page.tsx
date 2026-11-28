'use client';

import TodayScreen from '@/components/today/TodayScreen';
import SpaceOverview from '@/components/spaces/SpaceOverview';
import { useScope } from '@/lib/scope-context';

/** Tất cả → Hôm nay; một Không gian → Tổng quan Không gian. */
export default function TodayPage() {
  const { spaceId } = useScope();
  if (spaceId) return <SpaceOverview />;
  return <TodayScreen />;
}
