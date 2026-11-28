'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileText,
  GitBranch,
  Layers,
  Link2,
  PenTool,
  Plus,
  Search,
  Waypoints,
  X,
} from 'lucide-react';
import { useCreateObject, useObject, useObjects } from '@/hooks/useObjects';
import MarkdownView from '@/components/knowledge/MarkdownView';
import { normalizeUrl, titleFromUrl } from '@/components/capture/AddForms';
import { useCreateRelation, useDeleteRelation, useObjectRelations } from '@/hooks/useRelations';
import { useToast } from '@/components/ui/Toast';
import { fold } from '@/lib/text';
import { readNoteSources } from '@/lib/note-sources';
import { resourceLabel } from '@/lib/link-source';
import type { RelatedObjectSummary } from '@/lib/relations-api';
import { safeHref } from '@/lib/safe-url';
import styles from './TaskNotes.module.css';

const LINK_TYPES = new Set(['RELATES_TO']);

/** Nội dung một ghi chú đọc ngay dưới chip (G-2), chỉ xem; sửa thì «Mở ghi chú». Hiển thị cả danh sách nguồn nếu có. */
function NotePreview({ id, onOpen }: { id: string; onOpen: () => void }) {
  const { data, isLoading } = useObject(id);
  const sources = data ? readNoteSources(data.url, data.metadata) : [];
  return (
    <div className={styles.preview} role="region" aria-label={`Nội dung «${data?.title ?? ''}»`}>
      {isLoading ? (
        <span className={styles.empty}>Đang tải…</span>
      ) : (
        <>
          {sources.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
              {sources.map((u) => (
                <a
                  key={u}
                  href={safeHref(u)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.chip}
                  style={{ fontSize: 12, textDecoration: 'none' }}
                  title={u}
                >
                  <ExternalLink size={11} aria-hidden="true" />
                  <span>{resourceLabel(u)}</span>
                </a>
              ))}
            </div>
          )}
          <MarkdownView text={data?.body ?? ''} emptyText="(Ghi chú chưa có nội dung)" compact />
        </>
      )}
      <button type="button" className={styles.previewOpen} onClick={onOpen}>
        Mở ghi chú để sửa →
      </button>
    </div>
  );
}

function isDiagramMeta(meta: unknown): boolean {
  return Boolean(meta && typeof meta === 'object' && (meta as Record<string, unknown>).kind === 'diagram');
}

/**
 * Mục «Ghi chú & Tài liệu» trong khung chi tiết việc, sự kiện và trang bộ thẻ:
 * - «＋ Ghi chú mới» (nút chính) + mũi tên «▾» mở chọn nhanh Đính kèm liên kết (URL ngay tại chỗ), Sơ đồ tư duy, Bảng vẽ tự do.
 * - «Gắn mục có sẵn»: tìm và gắn nhanh ghi chú, liên kết, sơ đồ, bộ thẻ, sự kiện đã có trong Không gian mà không cần rời trang.
 * - «Nối trên bản đồ»: mở khu Bản đồ ở chế độ nối trực quan.
 */
export default function TaskNotes({
  taskId,
  spaceId,
  itemType = 'TASK',
  readOnly = false,
  onOpenNote,
  onNewNote,
  onNewDiagram,
  onOpenMap,
  onViewAll,
}: {
  taskId: string;
  spaceId?: string;
  itemType?: 'TASK' | 'EVENT' | 'DECK';
  readOnly?: boolean;
  onOpenNote: (id: string) => void | Promise<void>;
  onNewNote?: () => void | Promise<void>;
  onNewDiagram?: (mode: 'mindmap' | 'whiteboard') => void | Promise<void>;
  onOpenMap?: () => void | Promise<void>;
  onViewAll?: () => void | Promise<void>;
}) {
  const { data: rel } = useObjectRelations(taskId);
  const createObj = useCreateObject();
  const createRel = useCreateRelation();
  const removeRel = useDeleteRelation();
  const toast = useToast();

  const [openId, setOpenId] = useState<string | null>(null);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [linkFormOpen, setLinkFormOpen] = useState(false);
  const [pickOpen, setPickOpen] = useState(false);
  const [pickQuery, setPickQuery] = useState('');

  const [urlDraft, setUrlDraft] = useState('');
  const [titleDraft, setTitleDraft] = useState('');
  const [titleTouched, setTitleTouched] = useState(false);
  const [linkErr, setLinkErr] = useState('');
  const [busyLink, setBusyLink] = useState(false);

  const addSplitRef = useRef<HTMLDivElement>(null);
  const pickAnchorRef = useRef<HTMLDivElement>(null);
  const linkFormRef = useRef<HTMLDivElement>(null);

  const noun = itemType === 'EVENT' ? 'sự kiện' : itemType === 'DECK' ? 'bộ thẻ' : 'việc';

  const { data: spaceObjects = [] } = useObjects(
    spaceId ? { spaceId } : undefined,
    { enabled: pickOpen && !!spaceId },
  );

  // Đóng menu tạo mới khi bấm ra ngoài hoặc Esc
  useEffect(() => {
    if (!addMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (addSplitRef.current?.contains(e.target as Node | null)) return;
      setAddMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setAddMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [addMenuOpen]);

  // Đóng Popover «Gắn mục có sẵn» khi bấm ra ngoài hoặc Esc
  useEffect(() => {
    if (!pickOpen) return;
    const onDown = (e: MouseEvent) => {
      if (pickAnchorRef.current?.contains(e.target as Node | null)) return;
      setPickOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setPickOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [pickOpen]);

  // Đóng thẻ dán liên kết khi nhấn Esc
  useEffect(() => {
    if (!linkFormOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setLinkFormOpen(false);
        setLinkErr('');
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [linkFormOpen]);

  const { links, allLinkedIds } = useMemo(() => {
    const out: { relId: string; item: RelatedObjectSummary }[] = [];
    const seenNotes = new Set<string>();
    const allIds = new Set<string>([taskId]);

    const collect = (relId: string, item?: RelatedObjectSummary) => {
      if (!item) return;
      allIds.add(item.id);
      if (item.type !== 'NOTE' || seenNotes.has(item.id)) return;
      seenNotes.add(item.id);
      out.push({ relId, item });
    };
    for (const r of rel?.outgoing ?? []) if (LINK_TYPES.has(r.relationType)) collect(r.id, r.toObject);
    for (const r of rel?.incoming ?? []) if (LINK_TYPES.has(r.relationType)) collect(r.id, r.fromObject);
    return { links: out, allLinkedIds: allIds };
  }, [rel, taskId]);

  const candidates = useMemo(() => {
    const q = fold(pickQuery.trim());
    const typeOrder: Record<string, number> = { NOTE: 0, DECK: 1, EVENT: 2, TASK: 3 };
    return spaceObjects
      .filter((o) => !allLinkedIds.has(o.id) && o.lifecycle === 'ACTIVE' && o.status !== 'CANCELLED')
      .filter((o) => !q || fold(o.title).includes(q))
      .sort((a, b) => (typeOrder[a.type] ?? 9) - (typeOrder[b.type] ?? 9))
      .slice(0, 20);
  }, [spaceObjects, allLinkedIds, pickQuery]);

  const fail = (e: unknown, msg: string) => toast.error(e instanceof Error ? e.message : msg);

  const autoLinkTitle = titleFromUrl(urlDraft);
  const shownLinkTitle = titleTouched ? titleDraft : autoLinkTitle;

  const submitInlineLink = async () => {
    if (!spaceId || busyLink) return;
    const normalized = normalizeUrl(urlDraft);
    if (!normalized) {
      setLinkErr('Liên kết chưa đúng định dạng (ví dụ: https://docs.google.com/…)');
      return;
    }
    const finalTitle = (shownLinkTitle.trim() || autoLinkTitle || normalized).slice(0, 255);
    setLinkErr('');
    setBusyLink(true);
    try {
      const created = await createObj.mutateAsync({
        type: 'NOTE',
        title: finalTitle,
        spaceId,
        url: normalized,
      });
      await createRel.mutateAsync({
        fromObjectId: taskId,
        toObjectId: created.id,
        relationType: 'RELATES_TO',
      });
      setUrlDraft('');
      setTitleDraft('');
      setTitleTouched(false);
      setLinkFormOpen(false);
      toast.success('Đã thêm ghi chú kèm nguồn');
    } catch (e) {
      fail(e, 'Không thêm được ghi chú kèm nguồn');
    } finally {
      setBusyLink(false);
    }
  };

  const attachExisting = async (targetId: string) => {
    try {
      await createRel.mutateAsync({
        fromObjectId: taskId,
        toObjectId: targetId,
        relationType: 'RELATES_TO',
      });
      setPickOpen(false);
      setPickQuery('');
    } catch (e) {
      fail(e, 'Không gắn được mục này');
    }
  };

  const renderCandidateIcon = (o: { type: string; url?: string | null; metadata?: unknown }) => {
    if (o.type === 'NOTE') {
      if (o.url) return <Link2 size={13} className={styles.candIconLink} aria-hidden="true" />;
      if (isDiagramMeta(o.metadata)) return <GitBranch size={13} className={styles.candIconDiagram} aria-hidden="true" />;
      return <FileText size={13} className={styles.candIconNote} aria-hidden="true" />;
    }
    if (o.type === 'DECK') return <Layers size={13} className={styles.candIconDeck} aria-hidden="true" />;
    if (o.type === 'EVENT') return <Calendar size={13} className={styles.candIconEvent} aria-hidden="true" />;
    return <CheckSquare size={13} className={styles.candIconTask} aria-hidden="true" />;
  };

  return (
    <div className={styles.wrap}>
      {links.length > 0 && (
        <div className={styles.chipList}>
          {links.map(({ relId, item }) => {
            const isLink = Boolean(item.url);
            const isDiagram = isDiagramMeta(item.metadata);
            const canPreview = !isDiagram;
            return (
              <span
                key={relId}
                className={`${styles.chip} ${isLink ? styles.chipLink : isDiagram ? styles.chipDiagram : ''}`}
              >
                {canPreview && (
                  <button
                    type="button"
                    className={styles.expand}
                    aria-expanded={openId === item.id}
                    aria-label={openId === item.id ? 'Thu gọn ghi chú' : 'Đọc ghi chú tại đây'}
                    title={openId === item.id ? 'Thu gọn' : 'Đọc ngay tại đây'}
                    onClick={() => setOpenId((cur) => (cur === item.id ? null : item.id))}
                  >
                    {openId === item.id ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  </button>
                )}
                {isLink ? (
                  <Link2 size={13} aria-hidden="true" className={styles.icon} />
                ) : isDiagram ? (
                  <GitBranch size={13} aria-hidden="true" className={styles.icon} />
                ) : (
                  <FileText size={13} aria-hidden="true" className={styles.icon} />
                )}
                <button type="button" className={styles.open} onClick={() => void onOpenNote(item.id)} title="Mở tài liệu">
                  {item.title}
                </button>
                {isLink && item.url && (
                  <a
                    href={safeHref(item.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.extLink}
                    title="Mở trang gốc trong thẻ mới"
                    aria-label={`Mở liên kết gốc «${item.title}»`}
                  >
                    <ExternalLink size={12} />
                  </a>
                )}
                {!readOnly && (
                  <button
                    type="button"
                    className={styles.remove}
                    aria-label={`Bỏ liên kết với «${item.title}»`}
                    title="Bỏ liên kết"
                    onClick={() => removeRel.mutate(relId, { onError: (e) => fail(e, 'Không bỏ được liên kết') })}
                  >
                    <X size={12} />
                  </button>
                )}
              </span>
            );
          })}
        </div>
      )}

      {links.length === 0 && readOnly && <span className={styles.empty}>Chưa có ghi chú hay tài liệu đính kèm</span>}

      {!readOnly && (
        <div className={styles.actionRow}>
          {onNewNote && (
            <div ref={addSplitRef} className={styles.splitWrap}>
              <button
                type="button"
                className={`${styles.addPrimary} ${spaceId ? styles.addPrimarySplit : ''}`}
                title={`Viết ghi chú mới cho ${noun} này`}
                onClick={() => void onNewNote()}
              >
                <Plus size={14} aria-hidden="true" />
                Ghi chú mới
              </button>
              {spaceId && (
                <button
                  type="button"
                  className={`${styles.addMoreBtn} ${addMenuOpen ? styles.addMoreBtnOpen : ''}`}
                  aria-label="Thêm loại tài liệu khác"
                  aria-haspopup="menu"
                  aria-expanded={addMenuOpen}
                  title="Ghi chú kèm nguồn, Sơ đồ tư duy hoặc Bảng vẽ"
                  onClick={() => {
                    setPickOpen(false);
                    setAddMenuOpen((v) => !v);
                  }}
                >
                  <ChevronDown size={13} aria-hidden="true" />
                </button>
              )}

              {addMenuOpen && spaceId && (
                <div className={styles.popover} role="menu" aria-label="Chọn loại tài liệu mới" data-inner-popover="true">
                  <button
                    type="button"
                    role="menuitem"
                    className={styles.menuOption}
                    onClick={() => {
                      setAddMenuOpen(false);
                      void onNewNote();
                    }}
                  >
                    <FileText size={14} className={styles.candIconNote} aria-hidden="true" />
                    <span>Ghi chú trống</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className={styles.menuOption}
                    onClick={() => {
                      setAddMenuOpen(false);
                      setLinkFormOpen(true);
                    }}
                  >
                    <Link2 size={14} className={styles.candIconLink} aria-hidden="true" />
                    <span>Ghi chú kèm nguồn (URL)…</span>
                  </button>
                  {onNewDiagram && (
                    <>
                      <button
                        type="button"
                        role="menuitem"
                        className={styles.menuOption}
                        onClick={() => {
                          setAddMenuOpen(false);
                          void onNewDiagram('mindmap');
                        }}
                      >
                        <GitBranch size={14} className={styles.candIconDiagram} aria-hidden="true" />
                        <span>Sơ đồ tư duy (Mindmap)</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        className={styles.menuOption}
                        onClick={() => {
                          setAddMenuOpen(false);
                          void onNewDiagram('whiteboard');
                        }}
                      >
                        <PenTool size={14} className={styles.candIconDiagram} aria-hidden="true" />
                        <span>Bảng vẽ tự do (Whiteboard)</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {spaceId && (
            <div ref={pickAnchorRef} className={styles.pickWrap}>
              <button
                type="button"
                className={`${styles.secondaryBtn} ${pickOpen ? styles.secondaryBtnActive : ''}`}
                aria-haspopup="menu"
                aria-expanded={pickOpen}
                onClick={() => {
                  setAddMenuOpen(false);
                  setPickOpen((v) => !v);
                }}
              >
                <Link2 size={13} aria-hidden="true" />
                <span>Gắn mục có sẵn</span>
              </button>

              {pickOpen && (
                <div className={`${styles.popover} ${styles.pickerPopover}`} role="menu" aria-label="Gắn mục có sẵn" data-inner-popover="true">
                  <div className={styles.pickerSearchWrap}>
                    <Search size={13} className={styles.pickerSearchIcon} aria-hidden="true" />
                    <input
                      autoFocus
                      type="text"
                      value={pickQuery}
                      placeholder="Tìm ghi chú, sơ đồ, bộ thẻ, sự kiện…"
                      aria-label="Tìm mục để gắn"
                      className={styles.pickerSearchInput}
                      onChange={(e) => setPickQuery(e.target.value)}
                    />
                  </div>
                  <div className={styles.pickerList}>
                    {candidates.length === 0 ? (
                      <div className={styles.pickerEmpty}>
                        {pickQuery.trim() ? 'Không có mục nào khớp từ khoá' : 'Chưa có mục nào khác trong Không gian'}
                      </div>
                    ) : (
                      candidates.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          role="menuitem"
                          className={styles.menuOption}
                          onClick={() => void attachExisting(c.id)}
                        >
                          {renderCandidateIcon(c)}
                          <span className={styles.menuOptionLabel}>{c.title}</span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {onOpenMap && (
            <button
              type="button"
              className={styles.secondaryBtn}
              title={`Nối ${noun} này trực quan trên Bản đồ`}
              onClick={() => void onOpenMap()}
            >
              <Waypoints size={13} aria-hidden="true" />
              <span>Nối trên bản đồ</span>
            </button>
          )}

          {links.length > 0 && onViewAll && (
            <button
              type="button"
              className={styles.secondaryBtn}
              title={`Xem tất cả tài liệu của ${noun} này trong khu Ghi chú`}
              onClick={() => void onViewAll()}
            >
              Xem tất cả
            </button>
          )}
        </div>
      )}

      {linkFormOpen && !readOnly && (
        <div ref={linkFormRef} className={styles.linkCard} data-inner-popover="true">
          <input
            autoFocus
            type="url"
            value={urlDraft}
            placeholder="Dán liên kết Google Docs, Drive, Figma, GitHub…"
            aria-label="Địa chỉ liên kết đính kèm"
            className={styles.linkInput}
            onChange={(e) => {
              setUrlDraft(e.target.value);
              if (linkErr) setLinkErr('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void submitInlineLink();
              }
            }}
          />
          <input
            type="text"
            value={shownLinkTitle}
            maxLength={255}
            placeholder="Tên hiển thị (tự điền theo liên kết)"
            aria-label="Tên liên kết đính kèm"
            className={styles.linkInput}
            onChange={(e) => {
              setTitleTouched(true);
              setTitleDraft(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void submitInlineLink();
              }
            }}
          />
          {linkErr && <p className={styles.linkError}>{linkErr}</p>}
          <div className={styles.linkActions}>
            <button
              type="button"
              className={styles.linkCancelBtn}
              onClick={() => {
                setLinkFormOpen(false);
                setLinkErr('');
              }}
            >
              Huỷ
            </button>
            <button
              type="button"
              className={styles.linkSubmitBtn}
              disabled={!urlDraft.trim() || busyLink}
              onClick={() => void submitInlineLink()}
            >
              {busyLink ? 'Đang gắn…' : 'Đính kèm'}
            </button>
          </div>
        </div>
      )}

      {openId && links.some((l) => l.item.id === openId) && <NotePreview id={openId} onOpen={() => void onOpenNote(openId)} />}
    </div>
  );
}
