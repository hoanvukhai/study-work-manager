'use client';

import { useState } from 'react';

/** Trạng thái hộp tìm kiếm, mở bằng nút Tìm kiếm (đã bỏ phím tắt Ctrl+K, plan/12 7.8). */
export function useCommandPalette() {
  const [open, setOpen] = useState(false);
  return { open, setOpen };
}
