'use client';

import React, { createContext, Suspense, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import ObjectDetailDrawer from './ObjectDetailDrawer';

interface OpenerApi {
  /** Mở khung chi tiết của một mục ngay tại trang đang đứng (không đổi trang, không rời Không gian). */
  openItem: (id: string) => void;
}
const Ctx = createContext<OpenerApi>({ openItem: () => {} });

export function useItemOpener(): OpenerApi {
  return useContext(Ctx);
}

/** `?open=<id>` ở bất kỳ trang nào: mở khung chi tiết rồi bỏ riêng tham số đó, giữ nguyên trang và Không gian. */
function OpenParam({ onOpen }: { onOpen: (id: string) => void }) {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const id = params.get('open');
  useEffect(() => {
    if (!id) return;
    onOpen(id);
    const rest = new URLSearchParams(params.toString());
    rest.delete('open');
    const qs = rest.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return null;
}

/**
 * Một khung chi tiết dùng chung cho các lối mở từ nơi khác: đường dẫn `?open=<id>` (thông báo đẩy, liên kết tới một
 * việc, sự kiện hay tài liệu) và nút «Mở» sau khi thêm. Bấm vào một dòng trong trang thì trang tự mở khung của nó.
 * Luật mở: ghi chú mở trang riêng `/notes/<id>`; việc, sự kiện, tài liệu mở khung chi tiết.
 */
export function ItemOpenerProvider({ children }: { children: React.ReactNode }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const openItem = useCallback((id: string) => setOpenId(id), []);
  const api = useMemo(() => ({ openItem }), [openItem]);
  return (
    <Ctx.Provider value={api}>
      {children}
      <Suspense fallback={null}>
        <OpenParam onOpen={openItem} />
      </Suspense>
      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={(id) => setOpenId(id)} />}
    </Ctx.Provider>
  );
}
