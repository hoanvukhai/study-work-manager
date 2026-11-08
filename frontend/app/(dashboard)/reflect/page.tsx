'use client';

import React, { Suspense } from 'react';
import PageHead from '@/components/layout/PageHead';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import { Skeleton } from '@/components/ui/Skeleton';
import ReportsScreen from '@/components/screens/ReportsScreen';
import ReflectionsScreen from '@/components/screens/ReflectionsScreen';

const VIEWS = [
  { value: 'week', label: 'Tuần này' },
  { value: 'journal', label: 'Nhật ký bài học' },
];

function ReflectInner() {
  const [view, setView] = useViewParam(VIEWS);
  return (
    <div>
      <PageHead title="Đúc kết" sub="Nhìn lại tuần và những điều bạn đã rút ra.">
        <ViewTabs options={VIEWS} value={view} onChange={setView} label="Cách xem" />
      </PageHead>
      {view === 'week' && <ReportsScreen embedded />}
      {view === 'journal' && <ReflectionsScreen embedded />}
    </div>
  );
}

export default function ReflectPage() {
  return (
    <Suspense fallback={<Skeleton height={300} />}>
      <ReflectInner />
    </Suspense>
  );
}
