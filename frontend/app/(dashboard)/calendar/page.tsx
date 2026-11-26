'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import PageHead from '@/components/layout/PageHead';
import { Skeleton } from '@/components/ui/Skeleton';
import { featureOn } from '@/lib/features';
import { useCapture } from '@/components/capture/CaptureProvider';
import { Button } from '@/components/ui/Button';
import { useScope } from '@/lib/scope-context';
import CalendarScreen from '@/components/screens/CalendarScreen';
import FocusTab from '@/components/study/FocusTab';

/**
 * Ngoài: Lịch của mọi Không gian.
 * Trong: Thời gian (Lịch) và Tập trung (`?view=focus`, mở từ mục Tập trung trên thanh trái — không còn thanh chuyển tab Lịch | Tập trung).
 */
function CalendarInner() {
  const params = useSearchParams();
  const { level, space, spaceId } = useScope();
  const capture = useCapture();
  const inside = level === 'inside';
  const canAdd = inside && !!space;
  const focusEnabled = inside && featureOn(space?.settings, 'enableFocus');
  const isFocus = focusEnabled && params.get('view') === 'focus';

  return (
    <div>
      <PageHead
        title={isFocus ? 'Tập trung' : inside ? 'Thời gian' : 'Lịch — mọi Không gian'}
        sub={isFocus ? 'Bấm giờ làm một việc, thời gian thật được ghi lại vào báo cáo tuần.' : 'Một lịch cho cả việc và sự kiện.'}
      >
        {canAdd && !isFocus && (
          <Button variant="primary" onClick={() => capture.open({ type: 'EVENT', spaceId, fromCalendar: true })}>
            ＋ Sự kiện
          </Button>
        )}
      </PageHead>
      {isFocus ? <FocusTab /> : <CalendarScreen />}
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
