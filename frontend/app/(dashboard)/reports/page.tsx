'use client';

import React from 'react';
import PageHead from '@/components/layout/PageHead';
import ReportsScreen from '@/components/screens/ReportsScreen';

export default function ReportsPage() {
  return (
    <div>
      <PageHead title="Báo cáo tuần" sub="Nhìn lại việc đã xong, thẻ đã ôn và thời gian tập trung trong tuần." />
      <ReportsScreen embedded />
    </div>
  );
}
