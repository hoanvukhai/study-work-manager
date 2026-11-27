'use client';

import React, { useMemo } from 'react';
import qrcode from 'qrcode-generator';

/**
 * Mã QR vẽ bằng SVG (thư viện qrcode-generator, không phụ thuộc gì thêm). Luôn nền trắng, điểm đen để camera đọc được
 * cả khi giao diện tối. Không dùng innerHTML.
 */
export default function QrCode({ value, size = 184, label }: { value: string; size?: number; label: string }) {
  const { path, count } = useMemo(() => {
    const q = qrcode(0, 'M');
    q.addData(value);
    q.make();
    const n = q.getModuleCount();
    let d = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    }
    return { path: d, count: n };
  }, [value]);
  const quiet = 4;
  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={`${-quiet} ${-quiet} ${count + quiet * 2} ${count + quiet * 2}`}
      shapeRendering="crispEdges"
      style={{ background: '#fff', borderRadius: 8, display: 'block' }}
    >
      <path d={path} fill="#000" />
    </svg>
  );
}
