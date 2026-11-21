'use client';

import React, { Suspense } from 'react';
import PageHead from '@/components/layout/PageHead';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import { useCapture } from '@/components/capture/CaptureProvider';
import { useScope } from '@/lib/scope-context';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import LibraryScreen from '@/components/screens/LibraryScreen';
import type { LibraryKind } from '@/lib/library-api';

const VIEWS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'file', label: 'Tệp' },
  { value: 'video', label: 'Video' },
  { value: 'link', label: 'Liên kết' },
];

/** Khu Thư viện (plan/12 9.B): thứ lấy từ ngoài vào, gồm tệp, video (YouTube) và liên kết web. Luôn có. */
function LibraryInner() {
  const [view, setView] = useViewParam(VIEWS);
  const capture = useCapture();
  const { spaceId, space } = useScope();
  const canAdd = !!space && space.role !== 'VIEWER';
  return (
    <div>
      <PageHead title="Thư viện" sub="Thứ bạn lấy từ ngoài vào: tệp, video và liên kết. Ghi chú tự viết nằm ở khu Ghi chú.">
        <ViewTabs options={VIEWS} value={view} onChange={setView} label="Loại tài liệu" />
        {canAdd && (
          <Button variant="primary" onClick={() => capture.open({ type: 'REFERENCE', spaceId })}>
            ＋ Tài liệu
          </Button>
        )}
      </PageHead>
      <LibraryScreen embedded only="REFERENCE" kind={view === 'all' ? undefined : (view as LibraryKind)} />
    </div>
  );
}

export default function LibraryPage() {
  return (
    <Suspense fallback={<Skeleton height={300} />}>
      <LibraryInner />
    </Suspense>
  );
}
