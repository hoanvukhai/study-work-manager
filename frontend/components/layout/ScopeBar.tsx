'use client';

import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { useScope } from '@/lib/scope-context';
import { useCourses } from '@/hooks/useCourses';
import { toolOn } from '@/lib/tools';
import SpaceActions from '@/components/spaces/SpaceActions';
import styles from './ScopeBar.module.css';

/** Các trang không phụ thuộc phạm vi nên không hiện thanh này. */
const SKIP = ['/settings', '/admin', '/trash', '/archive', '/notifications', '/login', '/register'];

/** "Đang xem: Đại học › Cơ sở dữ liệu [✕]" — để không quên đang chọn một Không gian (spec/10 §4). */
export default function ScopeBar() {
  const router = useRouter();
  const pathname = usePathname();
  const { space, spaceId, courseId, course, href, select } = useScope();
  const wantCourses = !!space && toolOn(space.settings, 'enableCourses');
  const { data: courses = [] } = useCourses(spaceId, false, wantCourses);

  if (!space || SKIP.some((p) => pathname.startsWith(p))) return null;

  return (
    <div className={styles.bar} role="status" aria-label="Phạm vi đang xem">
      <div className={styles.text}>
        <span className={styles.label}>Đang xem:</span>
        <button type="button" className={styles.crumb} onClick={() => select(space.id, undefined)} title="Về cả Không gian">
          {space.icon} {space.name}
        </button>
        {course && (
          <>
            <span className={styles.sep}>›</span>
            <strong className={styles.course}>{course.name}</strong>
          </>
        )}
      </div>
      <div className={styles.tools}>
        {wantCourses && courses.length > 0 && (
          <select
            className={styles.select}
            aria-label="Môn học"
            value={courseId ?? ''}
            onChange={(e) => router.push(href(pathname, { spaceId: space.id, courseId: e.target.value || null }), { scroll: false })}
          >
            <option value="">Mọi môn</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
        <SpaceActions space={space} courseCount={courses.length} />
        <button type="button" className={styles.clear} onClick={() => select(undefined, undefined)} aria-label="Bỏ chọn, xem Tất cả" title="Xem Tất cả">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
