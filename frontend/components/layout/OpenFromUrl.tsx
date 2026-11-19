'use client';

import React, { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

interface Props {
  /** Mở khung chi tiết của mục. */
  onOpen: (id: string) => void;
}

function Inner({ onOpen }: Props) {
  const params = useSearchParams();
  const router = useRouter();
  const id = params.get('open');

  useEffect(() => {
    if (!id) return;
    onOpen(id);
    router.replace('/'); // xoá tham số để tải lại trang không mở lại
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return null;
}

/**
 * `/?open=<id>`: mở khung chi tiết từ liên kết ở nơi khác (toast "Mở ghi chú", thông báo đẩy).
 * Đọc lại mỗi khi URL đổi, kể cả khi đang ở sẵn trang Tổng quan.
 */
export default function OpenFromUrl(props: Props) {
  return (
    <Suspense fallback={null}>
      <Inner {...props} />
    </Suspense>
  );
}
