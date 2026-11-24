'use client';

import React from 'react';
import PageHead from '@/components/layout/PageHead';
import GraphScreen from '@/components/screens/GraphScreen';

/** Khu Bản đồ (QD-58): ghi chú, việc, sự kiện và bộ thẻ của Không gian, nối với nhau bằng liên kết bạn tự đặt. Luôn có, chỉ ở trong Không gian. */
export default function MapPage() {
  return (
    <div>
      <PageHead title="Bản đồ" sub="Ghi chú, việc, sự kiện và bộ thẻ của Không gian. Mỗi đường là một liên kết bạn tự đặt." />
      <GraphScreen />
    </div>
  );
}
