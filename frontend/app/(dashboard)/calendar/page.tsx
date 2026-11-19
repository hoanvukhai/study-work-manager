'use client';

import React, { Suspense } from 'react';
import PageHead from '@/components/layout/PageHead';
import { Skeleton } from '@/components/ui/Skeleton';
import { useScope } from '@/lib/scope-context';
import CalendarScreen from '@/components/screens/CalendarScreen';

export default function CalendarPage() {
  const { level } = useScope();
  return (
    <Suspense fallback={<Skeleton height={300} />}>
      <PageHead title={level === 'inside' ? 'Lịch' : 'Lịch — mọi Không gian'} sub="Một lịch cho cả việc và sự kiện." />
      <CalendarScreen embedded />
    </Suspense>
  );
}
