'use client';

import React, { Suspense } from 'react';
import PageHead from '@/components/layout/PageHead';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import { useScope } from '@/lib/scope-context';
import { useCapture } from '@/components/capture/CaptureProvider';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import LibraryScreen from '@/components/screens/LibraryScreen';
import GraphScreen from '@/components/screens/GraphScreen';

const VIEWS = [
  { value: 'cards', label: 'Tất cả' },
  { value: 'map', label: 'Bản đồ liên kết' },
];

function NotesInner() {
  const [view, setView] = useViewParam(VIEWS);
  const capture = useCapture();
  const { spaceId, space } = useScope();
  const canAdd = !!space && space.role !== 'VIEWER';
  return (
    <div>
      <PageHead title="Ghi chú" sub="Thứ bạn tự viết. Tệp, video và liên kết lấy từ ngoài vào nằm ở khu Thư viện.">
        <ViewTabs options={VIEWS} value={view} onChange={setView} label="Cách xem" />
        {/* Ghi chú mới mở thẳng trang viết, không hỏi tên trước (plan/12 «Thêm theo khu») */}
        {canAdd && (
          <Button variant="primary" onClick={() => capture.open({ type: 'NOTE', spaceId })}>
            ＋ Ghi chú mới
          </Button>
        )}
      </PageHead>
      {view === 'cards' && <LibraryScreen embedded only="NOTE" />}
      {view === 'map' && <GraphScreen embedded />}
    </div>
  );
}

export default function NotesPage() {
  return (
    <Suspense fallback={<Skeleton height={300} />}>
      <NotesInner />
    </Suspense>
  );
}
