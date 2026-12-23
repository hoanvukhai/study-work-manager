'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Globe, Pin, PinOff, Plus, Search, X } from 'lucide-react';
import CreateSpaceModal from '@/components/spaces/CreateSpaceModal';
import SpaceActions from '@/components/spaces/SpaceActions';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useScope } from '@/lib/scope-context';
import { usePinnedSpaces } from '@/lib/pinned-spaces';
import { renderHighlightedText } from '@/lib/highlight-match';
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

/** Danh sách chủ đề dạng thẻ: đồng bộ Thanh đầu trang 2 tầng + Mặt bàn xám đá dịu + Dark Mode 3 lớp. */
export default function SpacesPage() {
  const router = useRouter();
  const toast = useToast();
  const { spaces, select } = useScope();
  const pins = usePinnedSpaces();
  const [creating, setCreating] = useState(false);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const trimmedQ = q.trim();
  const all = useMemo(() => spaces.filter((s) => !s.archivedAt), [spaces]);
  const list = useMemo(() => {
    const t = fold(trimmedQ);
    return all.filter((s) => {
      if (t && !fold(s.name).includes(t) && !fold(s.goal ?? '').includes(t)) return false;
      if (filter === 'pinned') return pins.ids.includes(s.id);
      if (filter === 'public') return !!s.isPublic;
      return true;
    });
  }, [all, trimmedQ, filter, pins.ids]);

  const togglePin = (id: string) => {
    if (!pins.toggle(id)) toast.info('Chỉ ghim được tối đa 5 chủ đề. Hãy bỏ ghim một cái trước.');
  };

  return (
    <div className={styles.stageRoot}>
      <div className={styles.headerBand}>
        <div className={styles.topRow}>
          <div className={styles.titleGroup}>
            <h1 className={styles.pageTitle}>Chủ đề</h1>
            <p className={styles.pageSub}>Mỗi dự án, môn học hay mảng việc của bạn là một chủ đề. Bên trong tự bật những chức năng cần dùng.</p>
          </div>
          <button
            type="button"
            className={styles.primaryBtn}
            aria-label="＋ Tạo chủ đề"
            onClick={() => setCreating(true)}
          >
            <Plus size={15} aria-hidden="true" />
            <span>Tạo chủ đề</span>
          </button>
        </div>

        {all.length > 0 && (
          <div className={styles.bar}>
            <div className={`${styles.search} ${trimmedQ ? styles.searchActive : ''}`}>
              <Search size={14} className={styles.searchIcon} aria-hidden="true" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && q) {
                    e.stopPropagation();
                    setQ('');
                  }
                }}
                placeholder="Tìm chủ đề…"
                aria-label="Tìm chủ đề"
              />
              {trimmedQ && (
                <button type="button" className={styles.searchClear} aria-label="Xoá tìm kiếm" onClick={() => setQ('')}>
                  <X size={13} />
                </button>
              )}
            </div>
            <div className={styles.filters} role="group" aria-label="Lọc chủ đề">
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
      </div>

      <div className={styles.stageViewport}>
        <div className={styles.stageInner}>
          {all.length === 0 ? (
            <div className={styles.empty}>
              <p>Bạn chưa có chủ đề nào.</p>
              <Button variant="primary" onClick={() => setCreating(true)}>
                ＋ Tạo chủ đề đầu tiên
              </Button>
            </div>
          ) : list.length === 0 ? (
            <div className={styles.empty}>
              <p>
                {filter === 'pinned' && !q
                  ? 'Chưa ghim chủ đề nào. Bấm biểu tượng ghim ở chân thẻ.'
                  : filter === 'public' && !q
                    ? 'Chưa có chủ đề nào công khai. Bật ở Cài đặt chủ đề → Chia sẻ.'
                    : 'Không có chủ đề nào khớp.'}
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
                    <div className={styles.body}>
                      <div className={styles.strip} style={{ background: color }} />
                      <button type="button" className={styles.open} onClick={() => select(s.id)} aria-label={`Mở chủ đề ${s.name}`}>
                        <span className={styles.head}>
                          <span className={styles.icon} style={{ background: `${color}22` }}>
                            {s.icon || '📁'}
                          </span>
                          <h2 className={styles.name}>
                            {trimmedQ ? renderHighlightedText(s.name, trimmedQ, styles.searchMark) : s.name}
                          </h2>
                          {s.isPublic && (
                            <span className={styles.shared} title="Ai có liên kết đều xem được (chỉ xem)">
                              <Globe size={11} /> Công khai
                            </span>
                          )}
                        </span>
                        {s.goal && (
                          <span className={styles.goal}>
                            Mục tiêu: {trimmedQ ? renderHighlightedText(s.goal, trimmedQ, styles.searchMark) : s.goal}
                          </span>
                        )}
                        <span className={styles.chips}>
                          {tools.length === 0 ? (
                            <span className={styles.chip}>Chỉ có Việc</span>
                          ) : (
                            tools.map((t) => (
                              <span key={t.key} className={styles.chip}>
                                {t.label}
                              </span>
                            ))
                          )}
                        </span>
                      </button>
                    </div>
                    <div className={styles.foot}>
                      <span>{s._count?.spaceObjects ?? 0} mục</span>
                      <span className={styles.footBtns}>
                        <button
                          type="button"
                          className={`${styles.pin} ${pinned ? styles.pinOn : ''}`}
                          onClick={() => togglePin(s.id)}
                          aria-pressed={pinned}
                          aria-label={pinned ? 'Bỏ ghim' : 'Ghim lên menu'}
                          title={pinned ? 'Bỏ ghim' : 'Ghim lên menu'}
                        >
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

          {spaces.length === 0 && <Skeleton height={1} />}
        </div>
      </div>

      {creating && (
        <CreateSpaceModal
          onClose={() => setCreating(false)}
          onCreated={(created) => {
            setCreating(false);
            router.push(spaceUrl(created.id));
          }}
        />
      )}
    </div>
  );
}
