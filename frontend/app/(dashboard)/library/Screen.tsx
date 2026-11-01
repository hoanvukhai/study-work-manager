'use client';

import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { Library as LibraryIcon, Search } from 'lucide-react';
import { useLibrary } from '@/hooks/useLoop';
import { useSpaces } from '@/hooks/useSpaces';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import type { LibraryParams } from '@/lib/loop-api';
import styles from '@/components/loop/Loop.module.css';

const PAGE = 24;

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' });

/** Kho tri thức: mọi Ghi chú và Tài liệu kèm tình trạng "đang sống" của chúng (bài học, áp dụng, thẻ ôn). */
export default function LibraryScreen({ embedded = false, lockedSpaceId }: { embedded?: boolean; lockedSpaceId?: string }) {
  const [search, setSearch] = useState('');
  const [spaceIdState, setSpaceId] = useState('');
  const spaceId = lockedSpaceId ?? spaceIdState;
  const [type, setType] = useState<'' | 'NOTE' | 'REFERENCE'>('');
  const [has, setHas] = useState<'' | 'lessons' | 'applied' | 'cards'>('');
  const [sort, setSort] = useState<NonNullable<LibraryParams['sort']>>('updated');
  const [page, setPage] = useState(0);
  const router = useRouter();
  const [openId, setOpenId] = useState<string | null>(null);
  const q = useDebounced(search.trim(), 300);

  const { data: spaces = [] } = useSpaces();
  const { data, isLoading } = useLibrary({
    search: q || undefined,
    spaceId: spaceId || undefined,
    type: type || undefined,
    has: has || undefined,
    sort,
    limit: PAGE,
    offset: page * PAGE,
  });
  useEffect(() => setPage(0), [q, spaceId, type, has, sort]);

  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE)) : 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
{!embedded && (
      <div>
        <h1 style={{ margin: 0, fontSize: 24 }}>
          <LibraryIcon size={22} style={{ verticalAlign: '-3px', marginRight: 8 }} color="var(--loop-learn)" />
          Kho tri thức
        </h1>
        <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 14 }}>
          Mọi ghi chú và tài liệu của bạn, kèm số bài học đã đúc kết, tiến độ áp dụng và thẻ cần ôn — để thấy kiến thức nào đang “sống”.
        </p>
      </div>
)}

      <div className={styles.libraryBar}>
        <label className={styles.librarySearch}>
          <Search size={14} color="var(--text-secondary)" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm trong tiêu đề và nội dung…" aria-label="Tìm trong kho tri thức" />
        </label>
        {!lockedSpaceId && <select value={spaceId} onChange={(e) => setSpaceId(e.target.value)} aria-label="Lọc theo Không gian">
          <option value="">Mọi Không gian</option>
          {spaces.map((s) => (
            <option key={s.id} value={s.id}>
              {s.icon} {s.name}
            </option>
          ))}
        </select>}
        <select value={type} onChange={(e) => setType(e.target.value as typeof type)} aria-label="Lọc theo loại">
          <option value="">Ghi chú + Tài liệu</option>
          <option value="NOTE">Chỉ ghi chú</option>
          <option value="REFERENCE">Chỉ tài liệu</option>
        </select>
        <select value={has} onChange={(e) => setHas(e.target.value as typeof has)} aria-label="Lọc theo tình trạng">
          <option value="">Mọi tình trạng</option>
          <option value="lessons">Có bài học</option>
          <option value="applied">Đang áp dụng (còn việc chưa xong)</option>
          <option value="cards">Có thẻ cần ôn</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sắp xếp">
          <option value="updated">Mới sửa</option>
          <option value="recentLesson">Có bài học mới</option>
          <option value="lessons">Nhiều bài học nhất</option>
          <option value="title">Theo tên</option>
        </select>
      </div>

      {isLoading && <Skeleton height={220} />}
      {data && data.items.length === 0 && (
        <EmptyState icon={<LibraryIcon size={32} />} title="Chưa có gì phù hợp" description="Thử bỏ bớt bộ lọc, hoặc tạo ghi chú đầu tiên của bạn." />
      )}

      {data && data.items.length > 0 && (
        <>
          <div className={styles.libraryGrid}>
            {data.items.map((it) => (
              <button key={it.id} type="button" className={styles.libraryCard} onClick={() => (it.type === 'NOTE' ? router.push(`/notes/${it.id}`) : setOpenId(it.id))}>
                <div className={styles.libraryTitle}>
                  {it.type === 'NOTE' ? '📝' : '🔗'} {it.title}
                </div>
                <p className={styles.libraryExcerpt}>{it.excerpt || <em>(chưa có nội dung)</em>}</p>
                <div className={styles.libraryChips}>
                  {it.lessons > 0 && <span className={`${styles.chip} ${styles.chipLessons}`}>📚 {it.lessons} bài học</span>}
                  {it.applied.total > 0 && (
                    <span className={`${styles.chip} ${styles.chipApplied}`}>
                      → {it.applied.done}/{it.applied.total} đã áp dụng
                    </span>
                  )}
                  {it.cards.total > 0 && (
                    <span className={`${styles.chip} ${it.cards.due > 0 ? styles.chipPending : styles.chipSkipped}`}>
                      🗂 {it.cards.total} thẻ{it.cards.due > 0 ? ` · ${it.cards.due} cần ôn` : ''}
                    </span>
                  )}
                </div>
                <div className={styles.libraryFoot}>
                  <span>{it.spaces.map((s) => `${s.icon} ${s.name}`).join(' · ') || 'Hộp nhận'}</span>
                  <span>Sửa {fmt(it.updatedAt)}</span>
                </div>
              </button>
            ))}
          </div>
          {pages > 1 && (
            <div className={styles.pager}>
              <Button size="sm" variant="ghost" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                ← Trước
              </Button>
              <span>
                Trang {page + 1}/{pages} · {data.total} mục
              </span>
              <Button size="sm" variant="ghost" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}>
                Sau →
              </Button>
            </div>
          )}
        </>
      )}

      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={setOpenId} />}
    </div>
  );
}
