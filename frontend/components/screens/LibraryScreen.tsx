'use client';

import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { CalendarDays, CheckSquare, GitBranch, Layers, LayoutGrid, Library as LibraryIcon, Link2, List, Search, X } from 'lucide-react';
import { useLibrary } from '@/hooks/useLibrary';
import { useObject } from '@/hooks/useObjects';
import { useScope } from '@/lib/scope-context';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import type { LibraryItem, LibraryKind, LibraryParams } from '@/lib/library-api';
import { resourceLabel } from '@/lib/link-source';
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

const hostOf = (url?: string | null) => {
  if (!url) return '';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

/**
 * Danh sách ghi chú dạng thẻ (khu Ghi chú). Thư viện đã gộp vào Ghi chú (QD-61): ghi chú có nguồn hiện nhãn nguồn
 * (YouTube, Google Docs…); `kind` lọc theo nguồn (tab Liên kết, Video).
 */
const LINK_ICON = { TASK: CheckSquare, EVENT: CalendarDays, DECK: Layers } as const;

/** Mục đã nối hiện trên thẻ: biểu tượng loại + tên; việc đã xong thì mờ đi, để ghi chú đang dùng nổi lên. */
function LinkChips({ it }: { it: LibraryItem }) {
  if (it.links.length === 0) return null;
  return (
    <div className={styles.libraryLinks} aria-label="Đã nối với">
      {it.links.map((l) => {
        const Icon = LINK_ICON[l.type as keyof typeof LINK_ICON] ?? CheckSquare;
        return (
          <span key={l.id} className={`${styles.libraryLink} ${l.status === 'DONE' ? styles.libraryLinkDone : ''}`}>
            <Icon size={11} aria-hidden="true" />
            {l.title}
          </span>
        );
      })}
      {it.linkCount > it.links.length && <span className={styles.libraryLink}>+{it.linkCount - it.links.length}</span>}
    </div>
  );
}

const LINK_OPTIONS = [
  { value: '', label: 'Nối với: tất cả' },
  { value: 'task', label: 'Có nối với việc' },
  { value: 'event', label: 'Có nối với sự kiện' },
  { value: 'deck', label: 'Có nối với bộ thẻ' },
  { value: 'none', label: 'Chưa nối với gì' },
];

export default function LibraryScreen({ embedded = false, kind, linkedTo, onClearLinked }: { embedded?: boolean; kind?: LibraryKind; linkedTo?: string; onClearLinked?: () => void }) {
  const [search, setSearch] = useState('');
  const { spaceId, href } = useScope();
  const type = 'NOTE' as const;
  const [sort, setSort] = useState<NonNullable<LibraryParams['sort']>>('updated');
  const [page, setPage] = useState(0);
  const [link, setLink] = useState<'' | NonNullable<LibraryParams['link']>>('');
  const [dense, setDense] = useState(false);
  const linkedObj = useObject(linkedTo ?? '');
  const router = useRouter();
  const [openId, setOpenId] = useState<string | null>(null);
  const q = useDebounced(search.trim(), 300);

  const { data, isLoading } = useLibrary({
    search: q || undefined,
    spaceId,
    type,
    kind,
    linkedTo,
    link: link || undefined,
    sort,
    limit: PAGE,
    offset: page * PAGE,
  });
  useEffect(() => setPage(0), [q, spaceId, type, kind, sort, link, linkedTo]);

  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE)) : 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
{!embedded && (
      <div>
        <h1 style={{ margin: 0, fontSize: 24 }}>
          <LibraryIcon size={22} style={{ verticalAlign: '-3px', marginRight: 8 }} color="var(--tone-learn)" />
          Kho ghi chú
        </h1>
        <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 14 }}>
          Ghi chú tự viết, liên kết lưu về và sơ đồ tư duy của bạn.
        </p>
      </div>
)}

      <div className={styles.libraryBar}>
        <label className={styles.librarySearch}>
          <Search size={14} color="var(--text-secondary)" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm trong tiêu đề và nội dung…" aria-label="Tìm trong kho ghi chú" />
        </label>
        {!linkedTo && (
          <select value={link} onChange={(e) => setLink(e.target.value as typeof link)} aria-label="Nối với">
            {LINK_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        )}
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sắp xếp">
          <option value="updated">Mới sửa</option>
          <option value="title">Theo tên</option>
        </select>
        <div className={styles.libraryToggle} role="group" aria-label="Kiểu hiển thị">
          <button type="button" aria-pressed={!dense} aria-label="Dạng thẻ" title="Dạng thẻ" onClick={() => setDense(false)}>
            <LayoutGrid size={14} />
          </button>
          <button type="button" aria-pressed={dense} aria-label="Dạng danh sách" title="Dạng danh sách" onClick={() => setDense(true)}>
            <List size={14} />
          </button>
        </div>
      </div>

      {linkedTo && (
        <div className={styles.libraryScope} role="status" aria-label="Đang lọc theo mục">
          Ghi chú nối với «{linkedObj.data?.title ?? '…'}»
          {onClearLinked && (
            <button type="button" onClick={onClearLinked} aria-label="Bỏ lọc theo mục này" title="Xem tất cả ghi chú">
              <X size={13} />
            </button>
          )}
        </div>
      )}

      {isLoading && <Skeleton height={220} />}
      {data && data.items.length === 0 && (
        <EmptyState
          icon={<LibraryIcon size={32} />}
          title="Chưa có gì phù hợp"
          description={
            kind === 'diagram'
              ? 'Chưa có sơ đồ nào. Bấm «＋ Sơ đồ» để vẽ sơ đồ tư duy đầu tiên.'
              : kind === 'link'
                ? 'Chưa có liên kết nào. Thêm nhanh bằng nút «＋ Từ liên kết».'
                : 'Thử bỏ bớt bộ lọc, hoặc tạo ghi chú đầu tiên của bạn.'
          }
        />
      )}

      {data && data.items.length > 0 && (
        <>
          <div className={dense ? styles.libraryRows : styles.libraryGrid}>
            {data.items.map((it) => (
              <button key={it.id} type="button" className={dense ? styles.libraryRow : styles.libraryCard} onClick={() => (it.type === 'NOTE' ? router.push(href(`/notes/${it.id}`)) : setOpenId(it.id))}>
                <div className={styles.libraryTitle}>
                  {it.title}
                </div>
                {!dense && <p className={styles.libraryExcerpt}>{it.excerpt || (it.url ? hostOf(it.url) : <em>(chưa có nội dung)</em>)}</p>}
                <LinkChips it={it} />
                <div className={styles.libraryChips}>
                  {it.kind === 'diagram' && (
                    <span className={`${styles.chip} ${styles.chipSkipped}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <GitBranch size={11} aria-hidden="true" />
                      Sơ đồ
                    </span>
                  )}
                  {it.kind === 'link' && (
                    <span className={`${styles.chip} ${styles.chipSkipped}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Link2 size={11} aria-hidden="true" />
                      {resourceLabel(it.url)}
                    </span>
                  )}
                </div>
                <div className={styles.libraryFoot}>
                  {/* Nhãn Không gian chỉ cần ở tầng ngoài, nơi gom mục của nhiều Không gian */}
                  <span>{spaceId ? '' : it.spaces.map((s) => `${s.icon} ${s.name}`).join(' · ')}</span>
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
