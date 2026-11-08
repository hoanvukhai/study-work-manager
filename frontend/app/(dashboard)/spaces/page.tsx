'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Users } from 'lucide-react';
import PageHead from '@/components/layout/PageHead';
import CreateSpaceModal from '@/components/spaces/CreateSpaceModal';
import { useScope } from '@/lib/scope-context';
import { TOOLS, toolOn } from '@/lib/tools';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from '@/components/courses/Courses.module.css';

/** Danh sách Không gian (spec/10 §7.3): mỗi thẻ ghi các chức năng đang bật; bấm để xem Tổng quan. */
export default function SpacesPage() {
  const router = useRouter();
  const { spaces, select } = useScope();
  const [creating, setCreating] = useState(false);
  const list = spaces.filter((s) => !s.archivedAt);

  return (
    <div>
      <PageHead title="Không gian" sub="Mỗi môn, mỗi dự án hay mảng việc của bạn là một Không gian. Bên trong tự bật những chức năng cần dùng.">
        <button type="button" className={styles.primary} onClick={() => setCreating(true)}>
          ＋ Tạo Không gian
        </button>
      </PageHead>

      {list.length === 0 ? (
        <div className={styles.empty}>
          <p>Bạn chưa có Không gian nào.</p>
          <button type="button" className={styles.primary} onClick={() => setCreating(true)}>
            ＋ Tạo Không gian đầu tiên
          </button>
        </div>
      ) : (
        <div className={styles.grid}>
          {list.map((s) => {
            const tools = TOOLS.filter((t) => t.group !== 'common' && toolOn(s.settings, t.key));
            const shared = s.isShared || (s.role && s.role !== 'OWNER');
            return (
              <button key={s.id} type="button" className={`${styles.card} ${styles.cardBtn}`} onClick={() => select(s.id, undefined)} style={{ textAlign: 'left', cursor: 'pointer' }}>
                <div className={styles.cardHead}>
                  <h2>
                    {s.icon} {s.name}
                  </h2>
                  {shared && (
                    <span className={`${styles.chip} ${styles.chipGrey}`}>
                      <Users size={11} /> Chung
                    </span>
                  )}
                </div>
                {s.goal && <div className={styles.sub}>Mục tiêu: {s.goal}</div>}
                <div className={styles.sub} style={{ marginTop: 8 }}>
                  {tools.map((t) => t.label).join(' · ') || 'Chỉ có Việc'}
                </div>
                <div className={styles.sub}>{s._count?.spaceObjects ?? 0} mục</div>
              </button>
            );
          })}
        </div>
      )}

      {creating && (
        <CreateSpaceModal
          onClose={() => setCreating(false)}
          onCreated={(created) => {
            setCreating(false);
            router.push(`/?space=${created.id}`);
          }}
        />
      )}
      {spaces.length === 0 && <Skeleton height={1} />}
    </div>
  );
}
