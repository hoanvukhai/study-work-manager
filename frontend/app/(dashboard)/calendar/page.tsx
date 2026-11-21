'use client';

import React, { Suspense } from 'react';
import PageHead from '@/components/layout/PageHead';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import { Skeleton } from '@/components/ui/Skeleton';
import { featureOn } from '@/lib/features';
import { useScope } from '@/lib/scope-context';
import CalendarScreen from '@/components/screens/CalendarScreen';
import FocusTab from '@/components/study/FocusTab';

/**
 * Ngoài: Lịch của mọi Không gian. Trong: khu Thời gian (plan/12 9.A) gồm tab Lịch và tab Tập trung (khi đã bật Tập trung).
 */
function CalendarInner() {
  const { level, space } = useScope();
  const inside = level === 'inside';
  const views = [
    { value: 'calendar', label: 'Lịch' },
    ...(inside && featureOn(space?.settings, 'enableFocus') ? [{ value: 'focus', label: 'Tập trung' }] : []),
  ];
  const [view, setView] = useViewParam(views);
  return (
    <div>
      <PageHead
        title={inside ? 'Thời gian' : 'Lịch — mọi Không gian'}
        sub={view === 'focus' ? 'Bấm giờ làm một việc, thời gian thật được ghi lại vào báo cáo tuần.' : 'Một lịch cho cả việc và sự kiện.'}
      >
        {views.length > 1 && <ViewTabs options={views} value={view} onChange={setView} label="Cách xem" />}
      </PageHead>
      {view === 'calendar' && <CalendarScreen embedded />}
      {view === 'focus' && <FocusTab />}
    </div>
  );
}

export default function CalendarPage() {
  return (
    <Suspense fallback={<Skeleton height={300} />}>
      <CalendarInner />
    </Suspense>
  );
}
