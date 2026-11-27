'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CalendarDays } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import { featureOn } from '@/lib/features';
import { useScope } from '@/lib/scope-context';
import CalendarScreen from '@/components/screens/CalendarScreen';
import FocusTab from '@/components/study/FocusTab';
import styles from '@/components/screens/CalendarPage.module.css';

/**
 * Ngoài: Lịch của mọi Không gian.
 * Trong: Thời gian (Lịch) và Tập trung (`?view=focus`, mở từ mục Tập trung trên thanh trái — không còn thanh chuyển tab Lịch | Tập trung).
 */
function CalendarInner() {
  const params = useSearchParams();
  const { level, space, href } = useScope();
  const inside = level === 'inside';
  const focusEnabled = inside && featureOn(space?.settings, 'enableFocus');
  const isFocus = focusEnabled && params.get('view') === 'focus';

  if (isFocus) {
    return (
      <div className={styles.stageRoot}>
        <div className={styles.headerBand}>
          <div className={styles.topRow}>
            <div className={styles.titleGroup}>
              <h1 className={styles.pageTitle}>Tập trung</h1>
              <p className={styles.pageSub}>Bấm giờ làm một việc, thời gian thật được ghi lại vào báo cáo tuần.</p>
            </div>
            <div className={styles.actionsCluster}>
              <Link href={href('/calendar')} className={styles.toolBtn}>
                <CalendarDays size={14} aria-hidden="true" />
                <span>Xem lịch</span>
              </Link>
            </div>
          </div>
        </div>
        <div className={styles.focusViewport}>
          <FocusTab />
        </div>
      </div>
    );
  }

  return (
    <CalendarScreen
      title={inside ? 'Thời gian' : 'Lịch — mọi Không gian'}
      sub="Một lịch cho cả việc và sự kiện."
    />
  );
}

export default function CalendarPage() {
  return (
    <Suspense fallback={<Skeleton height={300} />}>
      <CalendarInner />
    </Suspense>
  );
}
