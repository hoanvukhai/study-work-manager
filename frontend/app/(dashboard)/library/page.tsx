'use client';

import React, { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useScope } from '@/lib/scope-context';
import { Skeleton } from '@/components/ui/Skeleton';

/** Đường dẫn cũ /library chuyển sang khu Ghi chú; gộp tab link/video cũ vào tab Ghi chú. */
function LibraryRedirect() {
  const router = useRouter();
  const params = useSearchParams();
  const { href } = useScope();
  const view = params.get('view');
  useEffect(() => {
    const mapped = view === 'diagram' ? 'diagram' : view === 'note' || view === 'link' || view === 'video' ? 'note' : null;
    router.replace(href(mapped ? `/notes?view=${mapped}` : '/notes'));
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
