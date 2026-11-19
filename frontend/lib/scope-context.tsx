'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useSpaces } from '@/hooks/useSpaces';
import { useToast } from '@/components/ui/Toast';
import type { Space } from './spaces-api';
import { featureOn, isInsideOnly, isOutsideOnly, pageFeature } from './features';

/**
 * Hai tầng (plan/14): Ngoài = không có `?space=`, Trong = có `?space=<id>`.
 * Nằm trên đường dẫn nên tải lại vẫn giữ; mở app mới luôn ở Ngoài.
 */
interface ScopeValue {
  level: 'outside' | 'inside';
  spaceId?: string;
  space?: Space;
  spaces: Space[];
  /** Không gian dùng gần nhất (còn tồn tại, chưa lưu trữ), không có thì cái cũ nhất của mình. */
  defaultSpace?: Space;
  /** Thêm Không gian hiện tại (hoặc `over`) vào đường dẫn; trang chỉ-ngoài thì luôn bỏ. `null` = bỏ. */
  href: (path: string, over?: { spaceId?: string | null }) => string;
  /** Đổi Không gian: ở nguyên trang nếu trang đó có ở Không gian kia, không thì về Tổng quan. Không truyền = ra ngoài. */
  select: (spaceId?: string) => void;
  /** Ra ngoài (Trang chủ). */
  leave: () => void;
}

const Ctx = createContext<ScopeValue>({ level: 'outside', spaces: [], href: (p) => p, select: () => {}, leave: () => {} });

export function useScope() {
  return useContext(Ctx);
}

const LAST_KEY = 'last-space';
function readLast(): string | undefined {
  try {
    return localStorage.getItem(LAST_KEY) || undefined;
  } catch {
    return undefined;
  }
}
function writeLast(id: string) {
  try {
    localStorage.setItem(LAST_KEY, id);
  } catch {
    /* bỏ qua */
  }
}

export function ScopeProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const toast = useToast();
  const { data: spaces = [], isSuccess: spacesLoaded, refetch: refetchSpaces } = useSpaces();
  const [lastId, setLastId] = useState<string | undefined>(undefined);
  useEffect(() => setLastId(readLast()), []);

  const spaceId = params.get('space') || undefined;
  const space = spaceId ? spaces.find((s) => s.id === spaceId) : undefined;
  const level: 'outside' | 'inside' = spaceId ? 'inside' : 'outside';

  const build = useCallback((path: string, sid?: string | null) => {
    const [base, query = ''] = path.split('?');
    const q = new URLSearchParams(query);
    q.delete('space');
    q.delete('course');
    if (sid && !isOutsideOnly(base)) q.set('space', sid);
    const qs = q.toString();
    return qs ? `${base}?${qs}` : base;
  }, []);

  // Nhớ Không gian đang ở
  useEffect(() => {
    if (space && !space.archivedAt) {
      writeLast(space.id);
      setLastId(space.id);
    }
  }, [space]);

  // Một nơi duy nhất quyết định chuyển hướng theo hai tầng
  useEffect(() => {
    if (!spacesLoaded) return;
    if (spaceId && !space) {
      // Danh sách có thể cũ (vừa nhận lời mời, vừa tạo): tải lại một lần rồi mới kết luận
      void refetchSpaces().then((r) => {
        if ((r.data ?? []).some((s) => s.id === spaceId)) return;
        toast.info('Không tìm thấy Không gian');
        router.replace('/', { scroll: false });
      });
      return;
    }
    if (spaceId && isOutsideOnly(pathname)) {
      router.replace(build(pathname, null), { scroll: false });
      return;
    }
    if (!spaceId && isInsideOnly(pathname)) {
      // /notes/[id] tự thêm Không gian của mục (xem trang đó)
      if (pathname.startsWith('/notes/')) return;
      router.replace('/spaces', { scroll: false });
      return;
    }
    if (space) {
      const f = pageFeature(pathname);
      if (f && !featureOn(space.settings, f.key)) {
        toast.info(`Tính năng «${f.label}» đang tắt`);
        router.replace(build('/', space.id), { scroll: false });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spaceId, spacesLoaded, space, pathname]);

  const defaultSpace = useMemo(() => {
    const live = spaces.filter((s) => !s.archivedAt && (!s.role || s.role === 'OWNER' || s.role === 'EDITOR'));
    return live.find((s) => s.id === lastId) ?? [...live].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
  }, [spaces, lastId]);

  const href = useCallback(
    (path: string, over?: { spaceId?: string | null }) => build(path, over && 'spaceId' in over ? over.spaceId : spaceId),
    [build, spaceId],
  );

  const select = useCallback(
    (sid?: string) => {
      if (!sid) {
        router.push('/', { scroll: false });
        return;
      }
      const target = spaces.find((s) => s.id === sid);
      let path = '/';
      if (spaceId && !isOutsideOnly(pathname)) {
        const f = pageFeature(pathname);
        const ok = !f || featureOn(target?.settings, f.key);
        if (ok && pathname !== '/') path = pathname.startsWith('/notes/') ? '/notes' : pathname;
      }
      const view = path === pathname ? params.get('view') : null;
      router.push(build(view ? `${path}?view=${view}` : path, sid), { scroll: false });
    },
    [spaces, spaceId, pathname, params, router, build],
  );

  const leave = useCallback(() => router.push('/', { scroll: false }), [router]);

  const value = useMemo<ScopeValue>(
    () => ({ level, spaceId, space, spaces, defaultSpace, href, select, leave }),
    [level, spaceId, space, spaces, defaultSpace, href, select, leave],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
