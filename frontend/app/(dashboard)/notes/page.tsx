'use client';

import React, { Suspense } from 'react';
import PageHead from '@/components/layout/PageHead';
import { useScope } from '@/lib/scope-context';
import { useCapture } from '@/components/capture/CaptureProvider';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import LibraryScreen from '@/components/screens/LibraryScreen';

/** Khu Ghi chú: một danh sách. Bản đồ đã thành khu riêng trên thanh trái (QD-58). */
function NotesInner() {
  const capture = useCapture();
  const { spaceId, space } = useScope();
  const canAdd = !!space;
  return (
    <div>
      <PageHead title="Ghi chú" sub="Thứ bạn tự viết. Liên kết và video lấy từ ngoài vào nằm ở khu Thư viện.">
        {/* Ghi chú mới mở thẳng trang viết, không hỏi tên trước (plan/12 «Thêm theo khu») */}
        {canAdd && (
          <Button variant="primary" onClick={() => capture.open({ type: 'NOTE', spaceId })}>
            ＋ Ghi chú mới
          </Button>
        )}
      </PageHead>
      <LibraryScreen embedded only="NOTE" />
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
