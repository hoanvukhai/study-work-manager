'use client';

import TodayScreen from '@/components/today/TodayScreen';
import SpaceOverview from '@/components/spaces/SpaceOverview';
import CourseOverview from '@/components/courses/CourseOverview';
import { useScope } from '@/lib/scope-context';

/** Tất cả → Hôm nay; một Không gian → Tổng quan Không gian; một môn → Tổng quan môn (spec/10 §7). */
export default function TodayPage() {
  const { spaceId, courseId } = useScope();
  if (courseId) return <CourseOverview />;
  if (spaceId) return <SpaceOverview />;
  return <TodayScreen />;
}
