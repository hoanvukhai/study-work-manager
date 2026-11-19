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
  { value: 'cards', label: 'Thẻ' },
  { value: 'map', label: 'Bản đồ' },
];

function NotesInner() {
  const [view, setView] = useViewParam(VIEWS);
  const capture = useCapture();
  const { spaceId } = useScope();
  return (
    <div>
      <PageHead title="Ghi chú" sub="Kiến thức của bạn: ghi chú và tài liệu, kèm tiến độ áp dụng, bài học và thẻ ôn.">
        <ViewTabs options={VIEWS} value={view} onChange={setView} label="Cách xem" />
        <Button variant="primary" onClick={() => capture.open({ type: 'NOTE', spaceId })}>
          ＋ Ghi chú
        </Button>
      </PageHead>
      {view === 'cards' && <LibraryScreen embedded />}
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
