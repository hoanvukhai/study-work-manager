'use client';

import React, { useEffect } from 'react';
import ErrorScreen from '@/components/ui/ErrorScreen';

/** Trang lỗi khi một màn hình gặp sự cố lúc hiển thị (plan/11 U5). «Thử lại» vẽ lại màn hình đó. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <ErrorScreen title="Đã có lỗi" text="Màn hình này gặp sự cố khi hiển thị. Bạn thử lại; nếu vẫn lỗi, tải lại trang hoặc quay về Trang chủ.">
      <button
        type="button"
        onClick={reset}
        style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: 'var(--primary-blue)', color: '#fff', fontSize: 14, cursor: 'pointer' }}
      >
        Thử lại
      </button>
    </ErrorScreen>
  );
}
