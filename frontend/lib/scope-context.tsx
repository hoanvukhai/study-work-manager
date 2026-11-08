'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useSpaces } from '@/hooks/useSpaces';
import { useCourse, useCourses } from '@/hooks/useCourses';
import { useStudyStats } from '@/hooks/useStudy';
import { useToast } from '@/components/ui/Toast';
import type { Space } from './spaces-api';
import type { CourseListItem } from './courses-api';
import { navForPath, visibleNav } from './tools';

/**
 * Phạm vi xem (spec/10 §4): Tất cả, một Không gian (`?space=`), hoặc một môn (`?space=&course=`).
 * Nằm trên đường dẫn nên tải lại vẫn giữ; mở app mới (không có tham số) luôn là Tất cả.
 */
interface ScopeValue {
  spaceId?: string;
  courseId?: string;
  space?: Space;
  course?: CourseListItem;
  spaces: Space[];
  /** Thêm phạm vi hiện tại (hoặc `over`) vào một đường dẫn. `null` = bỏ. */
  href: (path: string, over?: { spaceId?: string | null; courseId?: string | null }) => string;
  /** Đổi phạm vi, ở nguyên trang đang xem (về Hôm nay nếu chức năng của trang đó đang tắt). */
  select: (spaceId?: string, courseId?: string) => void;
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

  const rawSpace = params.get('space') || undefined;
  const rawCourse = params.get('course') || undefined;

  // SC5: có môn mà thiếu Không gian thì lấy Không gian của môn
  const orphanCourse = useCourse(rawCourse && !rawSpace ? rawCourse : undefined);
  const spaceId = rawSpace ?? (rawCourse ? orphanCourse.data?.spaceId : undefined);
  const space = spaceId ? spaces.find((s) => s.id === spaceId) : undefined;
  const { data: courses = [], isSuccess: coursesLoaded } = useCourses(spaceId, false, Boolean(spaceId && space));
  const course = rawCourse ? courses.find((c) => c.id === rawCourse) : undefined;

  const build = useCallback(
    (path: string, sid?: string | null, cid?: string | null) => {
      const [base, query = ''] = path.split('?');
      const q = new URLSearchParams(query);
      q.delete('space');
      q.delete('course');
      if (sid) q.set('space', sid);
      if (sid && cid) q.set('course', cid);
      const qs = q.toString();
      return qs ? `${base}?${qs}` : base;
    },
    [],
  );

  // SC4: mã không hợp lệ hoặc không có quyền → bỏ tham số, về Tất cả
  useEffect(() => {
    if (rawSpace && spacesLoaded && !space) {
      // Danh sách có thể cũ (vừa nhận lời mời, vừa tạo Không gian): tải lại một lần rồi mới kết luận
      void refetchSpaces().then((r) => {
        if ((r.data ?? []).some((s) => s.id === rawSpace)) return;
        toast.info('Không tìm thấy Không gian này, đang xem Tất cả');
        router.replace(build(pathname, null, null), { scroll: false });
      });
    } else if (rawSpace && rawCourse && coursesLoaded && !course) {
      toast.info('Không tìm thấy môn học này');
      router.replace(build(pathname + (params.get('view') ? `?view=${params.get('view')}` : ''), rawSpace, null), { scroll: false });
    } else if (!rawSpace && rawCourse && orphanCourse.data?.spaceId) {
      router.replace(build(pathname, orphanCourse.data.spaceId, rawCourse), { scroll: false });
    } else if (!rawSpace && rawCourse && orphanCourse.isError) {
      router.replace(build(pathname, null, null), { scroll: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawSpace, rawCourse, spacesLoaded, space, coursesLoaded, course, orphanCourse.data, orphanCourse.isError]);

  const href = useCallback(
    (path: string, over?: { spaceId?: string | null; courseId?: string | null }) => {
      const sid = over && 'spaceId' in over ? over.spaceId : spaceId;
      const cid = over && 'courseId' in over ? over.courseId : rawCourse;
      return build(path, sid, cid);
    },
    [build, spaceId, rawCourse],
  );

  const select = useCallback(
    (sid?: string, cid?: string) => {
      const target = sid ? spaces.find((s) => s.id === sid) : undefined;
      const vis = visibleNav(spaces, target, (stats?.totalCards ?? 0) > 0);
      const item = navForPath(pathname);
      let path = pathname;
      if (item && ![...vis.work, ...vis.study].some((n) => n.id === item.id)) path = '/';
      if (pathname.startsWith('/notes/')) path = '/notes';
      if (pathname.startsWith('/tools') && !sid) path = '/';
      if (pathname.startsWith('/spaces') && sid) path = '/';
      const view = path === pathname ? params.get('view') : null;
      router.push(build(view ? `${path}?view=${view}` : path, sid, cid), { scroll: false });
    },
    [spaces, stats?.totalCards, pathname, params, router, build],
  );

  const value = useMemo<ScopeValue>(
    () => ({ spaceId, courseId: course ? rawCourse : undefined, space, course, spaces, href, select }),
    [spaceId, course, rawCourse, space, spaces, href, select],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
