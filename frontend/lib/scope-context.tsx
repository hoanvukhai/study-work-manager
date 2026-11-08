'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useSpaces } from '@/hooks/useSpaces';
import { useStudyStats } from '@/hooks/useStudy';
import { useToast } from '@/components/ui/Toast';
import type { Space } from './spaces-api';
import { navForPath, visibleNav } from './tools';

/**
 * Phạm vi xem: Tất cả hoặc một Không gian (`?space=`).
 * Nằm trên đường dẫn nên tải lại vẫn giữ; mở app mới (không có tham số) luôn là Tất cả.
 */
interface ScopeValue {
  spaceId?: string;
  space?: Space;
  spaces: Space[];
  /** Thêm phạm vi hiện tại (hoặc `over`) vào một đường dẫn. `null` = bỏ. */
  href: (path: string, over?: { spaceId?: string | null }) => string;
  /** Đổi phạm vi, ở nguyên trang đang xem (về Hôm nay nếu chức năng của trang đó đang tắt). */
  select: (spaceId?: string) => void;
}

const Ctx = createContext<ScopeValue>({ spaces: [], href: (p) => p, select: () => {} });

export function useScope() {
  return useContext(Ctx);
}

export function ScopeProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const toast = useToast();
  const { data: spaces = [], isSuccess: spacesLoaded, refetch: refetchSpaces } = useSpaces();
  const { data: stats } = useStudyStats();

  const spaceId = params.get('space') || undefined;
  const space = spaceId ? spaces.find((s) => s.id === spaceId) : undefined;

  const build = useCallback(
    (path: string, sid?: string | null) => {
      const [base, query = ''] = path.split('?');
      const q = new URLSearchParams(query);
      q.delete('space');
      q.delete('course'); // tham số cũ của phạm vi theo môn
      if (sid) q.set('space', sid);
      const qs = q.toString();
      return qs ? `${base}?${qs}` : base;
    },
    [],
  );

  // Mã không hợp lệ hoặc không có quyền → bỏ tham số, về Tất cả
  useEffect(() => {
    if (spaceId && spacesLoaded && !space) {
      // Danh sách có thể cũ (vừa nhận lời mời, vừa tạo Không gian): tải lại một lần rồi mới kết luận
      void refetchSpaces().then((r) => {
        if ((r.data ?? []).some((s) => s.id === spaceId)) return;
        toast.info('Không tìm thấy Không gian này, đang xem Tất cả');
        router.replace(build(pathname, null), { scroll: false });
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spaceId, spacesLoaded, space]);

  const href = useCallback(
    (path: string, over?: { spaceId?: string | null }) => build(path, over && 'spaceId' in over ? over.spaceId : spaceId),
    [build, spaceId],
  );

  const select = useCallback(
    (sid?: string) => {
      const target = sid ? spaces.find((s) => s.id === sid) : undefined;
      const vis = visibleNav(spaces, target, (stats?.totalCards ?? 0) > 0);
      const item = navForPath(pathname);
      let path = pathname;
      if (item && !vis.some((n) => n.id === item.id)) path = '/';
      if (pathname.startsWith('/notes/')) path = '/notes';
      if (pathname.startsWith('/tools') && !sid) path = '/';
      if (pathname.startsWith('/spaces') && sid) path = '/';
      const view = path === pathname ? params.get('view') : null;
      router.push(build(view ? `${path}?view=${view}` : path, sid), { scroll: false });
    },
    [spaces, stats?.totalCards, pathname, params, router, build],
  );

  const value = useMemo<ScopeValue>(
    () => ({ spaceId, space, spaces, href, select }),
    [spaceId, space, spaces, href, select],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
