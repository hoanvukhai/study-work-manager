'use client';

import { useRouter } from 'next/navigation';
import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpDown,
  CalendarDays,
  Check,
  CheckSquare,
  ChevronDown,
  ExternalLink,
  FileText,
  GitBranch,
  Layers,
  LayoutGrid,
  Library as LibraryIcon,
  Link2,
  List,
  MoreHorizontal,
  Search,
  Waypoints,
  X,
} from 'lucide-react';
import { useLibrary } from '@/hooks/useLibrary';
import { useCopyWithUndo, useMoveToSpaceWithUndo, useObject, useTrashWithUndo } from '@/hooks/useObjects';
import { useSpaces } from '@/hooks/useSpaces';
import { useScope } from '@/lib/scope-context';
import { renderHighlightedText } from '@/lib/highlight-match';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import PopMenu, { type PopMenuItem } from '@/components/ui/PopMenu';
import SpacePickerList from '@/components/spaces/SpacePickerList';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import NoteLinkDialog from '@/components/notes/NoteLinkDialog';
import type { LibraryItem, LibraryKind, LibraryParams } from '@/lib/library-api';
import { resourceLabel } from '@/lib/link-source';
import { safeHref } from '@/lib/safe-url';
import { spaceUrl } from '@/lib/space-url';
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

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' });

const hostOf = (url?: string | null) => {
  if (!url) return '';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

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

const LINK_OPTIONS: { value: '' | NonNullable<LibraryParams['link']>; label: string }[] = [
  { value: '', label: 'Nối với: tất cả' },
  { value: 'task', label: 'Có nối với việc' },
  { value: 'event', label: 'Có nối với sự kiện' },
  { value: 'deck', label: 'Có nối với bộ thẻ' },
  { value: 'none', label: 'Chưa nối với gì' },
];

const SORT_OPTIONS: { value: NonNullable<LibraryParams['sort']>; label: string }[] = [
  { value: 'updated', label: 'Mới sửa' },
  { value: 'title', label: 'Theo tên' },
];

export default function LibraryScreen({
  embedded = false,
  headerTop,
  kind,
  linkedTo,
  onClearLinked,
}: {
  embedded?: boolean;
  headerTop?: React.ReactNode;
  kind?: LibraryKind;
  linkedTo?: string;
  onClearLinked?: () => void;
}) {
  const [search, setSearch] = useState('');
  const { spaceId, href } = useScope();
  const type = 'NOTE' as const;
  const [sort, setSort] = useState<NonNullable<LibraryParams['sort']>>('updated');
  const [page, setPage] = useState(0);
  const [link, setLink] = useState<'' | NonNullable<LibraryParams['link']>>('');
  const [onlySource, setOnlySource] = useState(false);
  const [dense, setDense] = useState(false);
  const [openMenu, setOpenMenu] = useState<'link' | 'sort' | null>(null);

  const linkMenuRef = useRef<HTMLDivElement>(null);
  const sortMenuRef = useRef<HTMLDivElement>(null);

  const linkedObj = useObject(linkedTo ?? '');
  const { data: spaces = [] } = useSpaces();
  const trashWithUndo = useTrashWithUndo();
  const moveWithUndo = useMoveToSpaceWithUndo();
  const copyWithUndo = useCopyWithUndo();
  const router = useRouter();
  const [openId, setOpenId] = useState<string | null>(null);
  const [linkTarget, setLinkTarget] = useState<{ id: string; title: string; spaceId?: string } | null>(null);
  const q = useDebounced(search.trim(), 220);

  const buildMenuItems = (it: LibraryItem): PopMenuItem[] => {
    const ownSpaceId = it.spaces[0]?.id ?? spaceId;
    const otherSpaces = spaces.filter((sp) => sp.id !== ownSpaceId && !sp.archivedAt);
    const copyTargets = [...spaces.filter((sp) => sp.id === ownSpaceId), ...otherSpaces];
    return [
      {
        label: 'Mở',
        onSelect: () => openItem(it),
      },
      {
        label: 'Thêm liên kết…',
        dividerBefore: true,
        onSelect: () => setLinkTarget({ id: it.id, title: it.title, spaceId: ownSpaceId }),
      },
      {
        label: 'Nối trên bản đồ',
        onSelect: () => router.push(spaceUrl(ownSpaceId, `/map?from=${it.id}`)),
      },
      {
        label: 'Chuyển sang Không gian',
        dividerBefore: true,
        disabled: otherSpaces.length === 0 || !ownSpaceId,
        hint: otherSpaces.length === 0 ? 'chưa có' : undefined,
        submenuTitle: 'Chuyển sang Không gian',
        submenuRender:
          otherSpaces.length > 0 && ownSpaceId
            ? (close) => (
                <SpacePickerList
                  spaces={otherSpaces}
                  ariaLabelPrefix="Chuyển sang"
                  onSelect={(sp) => {
                    close();
                    void moveWithUndo({ id: it.id, title: it.title, fromSpaceId: ownSpaceId }, sp);
                  }}
                />
              )
            : undefined,
      },
      {
        label: 'Tạo bản sao ở…',
        submenuTitle: 'Tạo bản sao ở',
        submenuRender: (close) => (
          <SpacePickerList
            spaces={copyTargets}
            pinFirstId={ownSpaceId}
            ariaLabelPrefix="Tạo bản sao ở"
            hintFor={(sp) => (sp.id === ownSpaceId ? 'đang ở đây' : undefined)}
            onSelect={(sp) => {
              close();
              void copyWithUndo({ id: it.id, title: it.title }, sp, (cid) => router.push(spaceUrl(sp.id, `/notes/${cid}`)));
            }}
          />
        ),
      },
      {
        label: it.kind === 'diagram' ? 'Xoá sơ đồ' : 'Xoá ghi chú',
        danger: true,
        dividerBefore: true,
        onSelect: () => {
          void trashWithUndo({ id: it.id, title: it.title });
        },
      },
    ];
  };

  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: MouseEvent) => {
      const activeRef = openMenu === 'link' ? linkMenuRef : sortMenuRef;
      if (activeRef.current?.contains(e.target as Node | null)) return;
      setOpenMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [openMenu]);

  const { data, isLoading } = useLibrary({
    search: q || undefined,
    spaceId,
    type,
    kind,
    linkedTo,
    link: link || undefined,
    has: onlySource && kind !== 'diagram' ? 'source' : undefined,
    sort,
    limit: PAGE,
    offset: page * PAGE,
  });

  useEffect(() => {
    setPage(0);
    if (kind === 'diagram') setOnlySource(false);
  }, [q, spaceId, type, kind, sort, link, linkedTo]);

  const visibleItems = data?.items ?? [];
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE)) : 1;
  const hasQuery = !!search.trim();
  const activeQuery = search.trim();
  const currentLinkLabel = LINK_OPTIONS.find((o) => o.value === link)?.label ?? 'Nối với: tất cả';
  const currentSortLabel = SORT_OPTIONS.find((o) => o.value === sort)?.label ?? 'Mới sửa';

  const openItem = (it: LibraryItem) => {
    if (it.type === 'NOTE') router.push(href(`/notes/${it.id}`));
    else setOpenId(it.id);
  };

  const toolbarContent = (
    <div className={styles.libraryBar} role="search">
      <div className={`${styles.librarySearch} ${hasQuery ? styles.librarySearchHasQuery : ''}`}>
        <Search size={14} className={styles.librarySearchIcon} aria-hidden="true" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && search) {
              e.stopPropagation();
              setSearch('');
              return;
            }
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && visibleItems.length > 0) {
              if (e.ctrlKey || e.metaKey || visibleItems.length === 1) {
                e.preventDefault();
                openItem(visibleItems[0]);
              }
            }
          }}
          placeholder="Tìm trong tiêu đề và nội dung…"
          aria-label="Tìm trong kho ghi chú"
        />
        {hasQuery && (
          <span className={styles.librarySearchControls}>
            {data && (
              <span className={`${styles.libraryMatchBadge} ${visibleItems.length === 0 ? styles.libraryMatchZero : ''}`}>
                {visibleItems.length === 0 ? '0 kết quả' : `${data.total} mục`}
              </span>
            )}
            <button
              type="button"
              className={styles.librarySearchClear}
              aria-label="Xoá từ khoá tìm kiếm"
              title="Xoá tìm kiếm (Esc)"
              onClick={() => setSearch('')}
            >
              <X size={13} />
            </button>
          </span>
        )}
      </div>

      {!linkedTo && (
        <div ref={linkMenuRef} className={styles.filterAnchor}>
          <button
            type="button"
            aria-label="Nối với"
            aria-haspopup="menu"
            aria-expanded={openMenu === 'link'}
            className={`${styles.filterTrigger} ${link ? styles.filterTriggerActive : ''}`}
            onClick={() => setOpenMenu((cur) => (cur === 'link' ? null : 'link'))}
          >
            <Waypoints size={13} className={styles.filterIcon} aria-hidden="true" />
            <span>{currentLinkLabel}</span>
            <ChevronDown size={13} className={`${styles.filterCaret} ${openMenu === 'link' ? styles.filterCaretOpen : ''}`} aria-hidden="true" />
          </button>

          {openMenu === 'link' && (
            <div className={styles.filterPopover} role="menu" aria-label="Lọc theo liên kết">
              {LINK_OPTIONS.map((o) => {
                const current = link === o.value;
                return (
                  <button
                    key={o.value || 'ALL'}
                    type="button"
                    role="menuitem"
                    className={`${styles.filterOption} ${current ? styles.filterOptionCurrent : ''}`}
                    onClick={() => {
                      setLink(o.value);
                      setOpenMenu(null);
                    }}
                  >
                    <span className={styles.filterOptionLabel}>{o.label}</span>
                    {current && <Check size={14} className={styles.filterCheck} aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {kind !== 'diagram' && (
        <button
          type="button"
          aria-pressed={onlySource}
          className={`${styles.filterTrigger} ${onlySource ? styles.filterTriggerActive : ''}`}
          title="Chỉ hiện các ghi chú có đính kèm đường dẫn nguồn (URL)"
          onClick={() => {
            setOnlySource((v) => !v);
            setPage(0);
          }}
        >
          <Link2 size={13} className={styles.filterIcon} aria-hidden="true" />
          <span>Có nguồn</span>
        </button>
      )}

      <div ref={sortMenuRef} className={styles.filterAnchor}>
        <button
          type="button"
          aria-label="Sắp xếp"
          aria-haspopup="menu"
          aria-expanded={openMenu === 'sort'}
          className={styles.filterTrigger}
          onClick={() => setOpenMenu((cur) => (cur === 'sort' ? null : 'sort'))}
        >
          <ArrowUpDown size={13} className={styles.filterIcon} aria-hidden="true" />
          <span>{currentSortLabel}</span>
          <ChevronDown size={13} className={`${styles.filterCaret} ${openMenu === 'sort' ? styles.filterCaretOpen : ''}`} aria-hidden="true" />
        </button>

        {openMenu === 'sort' && (
          <div className={styles.filterPopover} role="menu" aria-label="Chọn cách sắp xếp">
            {SORT_OPTIONS.map((o) => {
              const current = sort === o.value;
              return (
                <button
                  key={o.value}
                  type="button"
                  role="menuitem"
                  className={`${styles.filterOption} ${current ? styles.filterOptionCurrent : ''}`}
                  onClick={() => {
                    setSort(o.value);
                    setOpenMenu(null);
                  }}
                >
                  <span className={styles.filterOptionLabel}>{o.label}</span>
                  {current && <Check size={14} className={styles.filterCheck} aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className={styles.libraryRightTools}>
        <div className={styles.libraryToggle} role="group" aria-label="Kiểu hiển thị">
          <button type="button" aria-pressed={!dense} aria-label="Dạng thẻ" title="Dạng thẻ" onClick={() => setDense(false)}>
            <LayoutGrid size={14} />
          </button>
          <button type="button" aria-pressed={dense} aria-label="Dạng danh sách" title="Dạng danh sách" onClick={() => setDense(true)}>
            <List size={14} />
          </button>
        </div>
      </div>
    </div>
  );

  const bodyContent = (
    <>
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
      {data && visibleItems.length === 0 && (
        <div className={styles.libraryEmptyWrap}>
          <EmptyState
            icon={<LibraryIcon size={32} />}
            title="Chưa có gì phù hợp"
            description={
              kind === 'diagram'
                ? 'Chưa có sơ đồ nào. Mở menu bên cạnh nút «Ghi chú mới» để vẽ sơ đồ tư duy hoặc bảng vẽ tự do đầu tiên.'
                : 'Thử bỏ bớt bộ lọc, hoặc tạo ghi chú đầu tiên của bạn.'
            }
          />
        </div>
      )}

      {data && visibleItems.length > 0 && (
        <>
          <div className={dense ? styles.libraryRows : styles.libraryGrid}>
            {visibleItems.map((it) => {
              const sources = it.sources && it.sources.length > 0 ? it.sources : it.url ? [it.url] : [];
              const hasUrl = sources.length > 0;
              const KindIcon = it.kind === 'diagram' ? GitBranch : hasUrl ? Link2 : FileText;
              const menuItems = buildMenuItems(it);
              const sourceMenuItems: PopMenuItem[] =
                sources.length > 1
                  ? [
                      { heading: `Nguồn đính kèm (${sources.length})` },
                      ...sources.map((u) => ({
                        label: `${resourceLabel(u)} · ${hostOf(u)}`,
                        onSelect: () => {
                          const hrefUrl = safeHref(u);
                          if (hrefUrl !== '#') window.open(hrefUrl, '_blank', 'noopener,noreferrer');
                        },
                      })),
                    ]
                  : [];
              if (dense) {
                return (
                  <div key={it.id} className={styles.libraryRowWrap}>
                    <button type="button" className={styles.libraryRow} onClick={() => openItem(it)}>
                      <div className={styles.libraryTitleRow}>
                        <KindIcon size={14} className={styles.libraryRowIcon} aria-hidden="true" />
                        <div className={styles.libraryTitle}>
                          {activeQuery ? renderHighlightedText(it.title, activeQuery, styles.searchMark) : it.title}
                        </div>
                      </div>
                      <LinkChips it={it} />
                      {(it.kind === 'diagram' || hasUrl) && (
                        <div className={styles.libraryChips}>
                          {it.kind === 'diagram' && (
                            <span className={`${styles.chip} ${styles.chipDiagram}`}>
                              <GitBranch size={11} aria-hidden="true" />
                              Sơ đồ
                            </span>
                          )}
                          {sources.slice(0, 2).map((u) => (
                            <span key={u} className={`${styles.chip} ${styles.chipLink}`}>
                              <Link2 size={11} aria-hidden="true" />
                              {resourceLabel(u)}
                            </span>
                          ))}
                          {sources.length > 2 && (
                            <span className={`${styles.chip} ${styles.chipLink}`}>+{sources.length - 2}</span>
                          )}
                        </div>
                      )}
                      <div className={styles.libraryFoot}>
                        <span>{spaceId ? '' : it.spaces.map((s) => `${s.icon} ${s.name}`).join(' · ')}</span>
                        <span>Sửa {fmt(it.updatedAt)}</span>
                      </div>
                    </button>
                    <div className={styles.libraryRowMenu}>
                      {sources.length === 1 && (
                        <a
                          href={safeHref(sources[0])}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.padletOpenLink}
                          title={`Mở ${hostOf(sources[0]) || 'nguồn'} ở tab mới`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          Mở nguồn <ExternalLink size={11} aria-hidden="true" />
                        </a>
                      )}
                      {sources.length > 1 && (
                        <PopMenu
                          label="Mở nguồn đính kèm"
                          className={styles.padletOpenLink}
                          width={240}
                          icon={
                            <>
                              Mở nguồn ({sources.length}) <ChevronDown size={11} aria-hidden="true" />
                            </>
                          }
                          items={sourceMenuItems}
                        />
                      )}
                      <PopMenu label="Thao tác khác" className={styles.cardMenuBtn} icon={<MoreHorizontal size={15} />} items={menuItems} />
                    </div>
                  </div>
                );
              }
              return (
                <article key={it.id} className={styles.libraryCard}>
                  <button type="button" className={styles.libraryCardMain} onClick={() => openItem(it)}>
                    <div className={styles.libraryTitleRow}>
                      <div className={styles.libraryTitle}>
                        {activeQuery ? renderHighlightedText(it.title, activeQuery, styles.searchMark) : it.title}
                      </div>
                    </div>
                    <p className={styles.libraryExcerpt}>
                      {it.excerpt ? (
                        activeQuery ? (
                          renderHighlightedText(it.excerpt, activeQuery, styles.searchMark)
                        ) : (
                          it.excerpt
                        )
                      ) : sources[0] ? (
                        hostOf(sources[0])
                      ) : (
                        <em>(chưa có nội dung)</em>
                      )}
                    </p>
                    <LinkChips it={it} />
                    {(it.kind === 'diagram' || hasUrl) && (
                      <div className={styles.libraryChips}>
                        {it.kind === 'diagram' && (
                          <span className={`${styles.chip} ${styles.chipDiagram}`}>
                            <GitBranch size={11} aria-hidden="true" />
                            Sơ đồ
                          </span>
                        )}
                        {sources.slice(0, 2).map((u) => (
                          <span key={u} className={`${styles.chip} ${styles.chipLink}`}>
                            <Link2 size={11} aria-hidden="true" />
                            {resourceLabel(u)}
                          </span>
                        ))}
                        {sources.length > 2 && (
                          <span className={`${styles.chip} ${styles.chipLink}`}>+{sources.length - 2}</span>
                        )}
                      </div>
                    )}
                  </button>
                  <div className={styles.libraryFoot}>
                    <span>{spaceId ? `Sửa ${fmt(it.updatedAt)}` : `${it.spaces.map((s) => `${s.icon} ${s.name}`).join(' · ')} · Sửa ${fmt(it.updatedAt)}`}</span>
                    <div className={styles.padletActions}>
                      {sources.length === 1 && (
                        <a
                          href={safeHref(sources[0])}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.padletOpenLink}
                          title={`Mở ${hostOf(sources[0]) || 'nguồn'} ở tab mới`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          Mở nguồn <ExternalLink size={11} aria-hidden="true" />
                        </a>
                      )}
                      {sources.length > 1 && (
                        <PopMenu
                          label="Mở nguồn đính kèm"
                          className={styles.padletOpenLink}
                          width={240}
                          icon={
                            <>
                              Mở nguồn ({sources.length}) <ChevronDown size={11} aria-hidden="true" />
                            </>
                          }
                          items={sourceMenuItems}
                        />
                      )}
                      <PopMenu label="Thao tác khác" className={styles.cardMenuBtn} icon={<MoreHorizontal size={15} />} items={menuItems} />
                    </div>
                  </div>
                </article>
              );
            })}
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
      {linkTarget && (
        <NoteLinkDialog
          open={Boolean(linkTarget)}
          onClose={() => setLinkTarget(null)}
          noteId={linkTarget.id}
          noteTitle={linkTarget.title}
          spaceId={linkTarget.spaceId}
        />
      )}
    </>
  );

  if (embedded && headerTop) {
    return (
      <div className={styles.notesStageRoot}>
        <header className={styles.notesHeaderBand}>
          {headerTop}
          {toolbarContent}
        </header>
        <div className={styles.notesViewport}>
          <div className={styles.notesInner}>{bodyContent}</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {!embedded && (
        <div>
          <h1 style={{ margin: 0, fontSize: 24 }}>
            <LibraryIcon size={22} style={{ verticalAlign: '-3px', marginRight: 8 }} color="var(--tone-learn)" />
            Kho ghi chú
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 14 }}>
            Ghi chú tự viết (có thể đính kèm nguồn) và sơ đồ trực quan của bạn.
          </p>
        </div>
      )}
      {toolbarContent}
      {bodyContent}
    </div>
  );
}
