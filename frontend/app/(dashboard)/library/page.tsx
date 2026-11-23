'use client';

import React, { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useScope } from '@/lib/scope-context';
import { Skeleton } from '@/components/ui/Skeleton';

/**
 * Thư viện đã gộp vào Ghi chú (QD-61): liên kết, video là ghi chú có nguồn. Đường dẫn cũ /library chuyển sang khu Ghi chú,
 * giữ tab (Liên kết, Video).
 */
function LibraryRedirect() {
  const router = useRouter();
  const params = useSearchParams();
  const { href } = useScope();
  const view = params.get('view');
  useEffect(() => {
    router.replace(href(view === 'link' || view === 'video' ? `/notes?view=${view}` : '/notes'));
  }, [router, href, view]);
  return <Skeleton height={300} />;
}

export default function LibraryPage() {
  return (
    <Suspense fallback={<Skeleton height={300} />}>
      <LibraryRedirect />
    </Suspense>
  );
}
