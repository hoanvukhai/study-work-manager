'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Globe, Pin, PinOff, Search } from 'lucide-react';
import PageHead from '@/components/layout/PageHead';
import CreateSpaceModal from '@/components/spaces/CreateSpaceModal';
import SpaceActions from '@/components/spaces/SpaceActions';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useScope } from '@/lib/scope-context';
import { usePinnedSpaces } from '@/lib/pinned-spaces';
import { TOOLS, toolOn } from '@/lib/features';
import { fold } from '@/lib/text';
import styles from '@/components/spaces/Spaces.module.css';
import { spaceUrl } from '@/lib/space-url';

type Filter = 'all' | 'pinned' | 'public';
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'pinned', label: 'Đã ghim' },
  { value: 'public', label: 'Công khai' },
];

/** Danh sách Không gian dạng thẻ: tìm, lọc, ghim; bấm thẻ để vào Tổng quan Không gian. */
export default function SpacesPage() {
  const router = useRouter();
  const toast = useToast();
  const { spaces, select } = useScope();
  const pins = usePinnedSpaces();
  const [creating, setCreating] = useState(false);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const all = useMemo(() => spaces.filter((s) => !s.archivedAt), [spaces]);
  const list = useMemo(() => {
    const t = fold(q.trim());
    return all.filter((s) => {
      if (t && !fold(s.name).includes(t) && !fold(s.goal ?? '').includes(t)) return false;
      if (filter === 'pinned') return pins.ids.includes(s.id);
      if (filter === 'public') return !!s.isPublic;
      return true;
    });
  }, [all, q, filter, pins.ids]);

  const togglePin = (id: string) => {
    if (!pins.toggle(id)) toast.info('Chỉ ghim được tối đa 5 Không gian. Hãy bỏ ghim một cái trước.');
  };

  return (
    <div>
      <PageHead title="Không gian" sub="Mỗi dự án, mảng việc hay chủ đề của bạn là một Không gian. Bên trong tự bật những chức năng cần dùng.">
        <Button variant="primary" onClick={() => setCreating(true)}>
          ＋ Tạo Không gian
        </Button>
      </PageHead>

      {all.length > 0 && (
        <div className={styles.bar}>
          <label className={styles.search}>
            <Search size={15} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm Không gian…" aria-label="Tìm Không gian" />
          </label>
          <div className={styles.filters} role="group" aria-label="Lọc Không gian">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                className={`${styles.filter} ${filter === f.value ? styles.filterOn : ''}`}
                aria-pressed={filter === f.value}
                onClick={() => setFilter(f.value)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {all.length === 0 ? (
        <div className={styles.empty}>
          <p>Bạn chưa có Không gian nào.</p>
          <Button variant="primary" onClick={() => setCreating(true)}>
            ＋ Tạo Không gian đầu tiên
          </Button>
        </div>
      ) : list.length === 0 ? (
        <div className={styles.empty}>
          <p>
            {filter === 'pinned' && !q
              ? 'Chưa ghim Không gian nào. Bấm biểu tượng ghim ở chân thẻ.'
              : filter === 'public' && !q
                ? 'Chưa có Không gian nào công khai. Bật ở Cài đặt Không gian → Chia sẻ.'
                : 'Không có Không gian nào khớp.'}
          </p>
        </div>
      ) : (
        <div className={styles.grid}>
          {list.map((s) => {
            const tools = TOOLS.filter((t) => toolOn(s.settings, t.key));
            const color = s.color || '#1a73e8';
            const pinned = pins.ids.includes(s.id);
            return (
              <article key={s.id} className={styles.card}>
                <div className={styles.strip} style={{ background: color }} />
                <button type="button" className={styles.open} onClick={() => select(s.id)} aria-label={`Mở Không gian ${s.name}`}>
                  <span className={styles.head}>
                    <span className={styles.icon} style={{ background: `${color}22` }}>
                      {s.icon || '📁'}
                    </span>
                    <h2 className={styles.name}>{s.name}</h2>
                    {s.isPublic && (
                      <span className={styles.shared} title="Ai có liên kết đều xem được (chỉ xem)">
                        <Globe size={11} /> Công khai
                      </span>
                    )}
                  </span>
                  {s.goal && <span className={styles.goal}>Mục tiêu: {s.goal}</span>}
                  <span className={styles.chips}>
                    {tools.length === 0 ? <span className={styles.chip}>Chỉ có Việc</span> : tools.map((t) => (
                      <span key={t.key} className={styles.chip}>
                        {t.label}
                      </span>
                    ))}
                  </span>
                </button>
                <div className={styles.foot}>
                  <span>{s._count?.spaceObjects ?? 0} mục</span>
                  <span className={styles.footBtns}>
                    <button type="button" className={`${styles.pin} ${pinned ? styles.pinOn : ''}`} onClick={() => togglePin(s.id)} aria-pressed={pinned} aria-label={pinned ? 'Bỏ ghim' : 'Ghim lên menu'} title={pinned ? 'Bỏ ghim' : 'Ghim lên menu'}>
                      {pinned ? <PinOff size={15} /> : <Pin size={15} />}
                    </button>
                    <SpaceActions space={s} />
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {creating && (
        <CreateSpaceModal
          onClose={() => setCreating(false)}
          onCreated={(created) => {
            setCreating(false);
            router.push(spaceUrl(created.id));
          }}
        />
      )}
      {spaces.length === 0 && <Skeleton height={1} />}
    </div>
  );
}
