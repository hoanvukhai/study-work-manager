'use client';

import React, { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

interface Props {
  /** Mở khung chi tiết của mục. */
  onOpen: (id: string) => void;
  /** Mở khung đúc kết của mục (khi có `&reflect=1`). */
  onReflect: (id: string) => void;
}

function Inner({ onOpen, onReflect }: Props) {
  const params = useSearchParams();
  const router = useRouter();
  const id = params.get('open');
  const reflect = params.get('reflect') === '1';

  useEffect(() => {
    if (!id) return;
    if (reflect) onReflect(id);
    else onOpen(id);
    router.replace('/'); // xoá tham số để tải lại trang không mở lại
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, reflect]);

  return null;
}

/**
 * `/?open=<id>` (và `&reflect=1`): mở khung chi tiết / khung đúc kết từ liên kết ở nơi khác
 * (toast "Mở ghi chú", thông báo đẩy). Đọc lại mỗi khi URL đổi, kể cả khi đang ở sẵn trang Tổng quan.
 */
export default function OpenFromUrl(props: Props) {
  return (
    <Suspense fallback={null}>
      <Inner {...props} />
    </Suspense>
  );
}
