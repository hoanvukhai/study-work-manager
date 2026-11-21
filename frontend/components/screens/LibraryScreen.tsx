'use client';

import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { Library as LibraryIcon, Search } from 'lucide-react';
import { useLibrary } from '@/hooks/useLibrary';
import { useScope } from '@/lib/scope-context';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import type { LibraryKind, LibraryParams } from '@/lib/library-api';
import styles from '@/components/shared/Shared.module.css';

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

const KIND_LABEL: Record<LibraryKind, string> = { file: 'Tệp', video: 'Video', link: 'Liên kết' };
const hostOf = (url?: string | null) => {
  if (!url) return '';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

/**
 * Danh sách dạng thẻ. `only="NOTE"`: các Ghi chú (khu Ghi chú, tab Tất cả). `only="REFERENCE"`: các Tài liệu (khu Thư viện),
 * lọc thêm theo `kind` (tệp, video, liên kết).
 */
export default function LibraryScreen({ embedded = false, only = 'NOTE', kind }: { embedded?: boolean; only?: 'NOTE' | 'REFERENCE'; kind?: LibraryKind }) {
  const [search, setSearch] = useState('');
  const { spaceId, href } = useScope();
  const type = only;
  const isLib = only === 'REFERENCE';
  const [has, setHas] = useState<'' | 'cards'>('');
  const [sort, setSort] = useState<NonNullable<LibraryParams['sort']>>('updated');
  const [page, setPage] = useState(0);
  const router = useRouter();
  const [openId, setOpenId] = useState<string | null>(null);
  const q = useDebounced(search.trim(), 300);

  const { data, isLoading } = useLibrary({
    search: q || undefined,
    spaceId,
    type,
    kind: isLib ? kind : undefined,
    has: !isLib && has ? has : undefined,
    sort,
    limit: PAGE,
    offset: page * PAGE,
  });
  useEffect(() => setPage(0), [q, spaceId, type, kind, has, sort]);

  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE)) : 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
{!embedded && (
      <div>
        <h1 style={{ margin: 0, fontSize: 24 }}>
          <LibraryIcon size={22} style={{ verticalAlign: '-3px', marginRight: 8 }} color="var(--tone-learn)" />
          {isLib ? 'Thư viện' : 'Kho ghi chú'}
        </h1>
        <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 14 }}>
          {isLib ? 'Tệp, video và liên kết bạn đã lấy về.' : 'Mọi ghi chú của bạn, kèm số thẻ ôn của từng mục.'}
        </p>
      </div>
)}

      <div className={styles.libraryBar}>
        <label className={styles.librarySearch}>
          <Search size={14} color="var(--text-secondary)" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm trong tiêu đề và nội dung…" aria-label={isLib ? 'Tìm trong Thư viện' : 'Tìm trong kho ghi chú'} />
        </label>
        {!isLib && (
          <select value={has} onChange={(e) => setHas(e.target.value as typeof has)} aria-label="Lọc theo thẻ ôn">
            <option value="">Tất cả</option>
            <option value="cards">Có thẻ cần ôn</option>
          </select>
        )}
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sắp xếp">
          <option value="updated">Mới sửa</option>
          <option value="title">Theo tên</option>
        </select>
      </div>

      {isLoading && <Skeleton height={220} />}
      {data && data.items.length === 0 && (
        <EmptyState icon={<LibraryIcon size={32} />} title="Chưa có gì phù hợp" description={isLib ? 'Thử bỏ bớt bộ lọc, hoặc thêm tài liệu đầu tiên bằng nút ＋ Tài liệu.' : 'Thử bỏ bớt bộ lọc, hoặc tạo ghi chú đầu tiên của bạn.'} />
      )}

      {data && data.items.length > 0 && (
        <>
          <div className={styles.libraryGrid}>
            {data.items.map((it) => (
              <button key={it.id} type="button" className={styles.libraryCard} onClick={() => (it.type === 'NOTE' ? router.push(href(`/notes/${it.id}`)) : setOpenId(it.id))}>
                <div className={styles.libraryTitle}>
                  {it.type === 'NOTE' ? '' : ''} {it.title}
                </div>
                <p className={styles.libraryExcerpt}>{it.excerpt || (isLib && it.url ? hostOf(it.url) : <em>(chưa có nội dung)</em>)}</p>
                <div className={styles.libraryChips}>
                  {isLib && it.kind && (
                    <span className={`${styles.chip} ${styles.chipSkipped}`}>
                      {KIND_LABEL[it.kind]}
                      {it.kind === 'file' && it.attachments ? ` · ${it.attachments}` : ''}
                    </span>
                  )}
                  {it.cards.total > 0 && (
                    <span className={`${styles.chip} ${it.cards.due > 0 ? styles.chipPending : styles.chipSkipped}`}>
                      {it.cards.total} thẻ{it.cards.due > 0 ? ` · ${it.cards.due} cần ôn` : ''}
                    </span>
                  )}
                </div>
                <div className={styles.libraryFoot}>
                  <span>{it.spaces.map((s) => `${s.icon} ${s.name}`).join(' · ')}</span>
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
