'use client';

import React, { Suspense } from 'react';
import PageHead from '@/components/layout/PageHead';
import { Skeleton } from '@/components/ui/Skeleton';
import CalendarScreen from '@/components/screens/CalendarScreen';

export default function CalendarPage() {
  return (
    <Suspense fallback={<Skeleton height={300} />}>
      <PageHead title="Lịch" sub="Một lịch cho cả việc, sự kiện và buổi học." />
      <CalendarScreen embedded />
    </Suspense>
  );
}
