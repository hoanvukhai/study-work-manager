'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { graphQueryKey, useKnowledgeGraph } from '@/hooks/useKnowledge';
import { useCreateRelation, useDeleteRelation } from '@/hooks/useRelations';
import { useCreateObject, useSetStatusWithUndo } from '@/hooks/useObjects';
import { useScope } from '@/lib/scope-context';
import { featureOn } from '@/lib/features';
import { useToast } from '@/components/ui/Toast';
import GraphView, { type PlaceReason } from '@/components/knowledge/GraphView';
import MapItemPanel, { TypeMark, nodeHint } from '@/components/knowledge/MapItemPanel';
import { fold } from '@/components/knowledge/LinkPicker';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { Skeleton } from '@/components/ui/Skeleton';
import { saveMapPositions, type GraphEdge, type GraphNode, type GraphResponse } from '@/lib/knowledge-api';
import type { Point } from '@/lib/graph-layout';
import type { ObjectType } from '@/lib/objects-api';
import styles from '@/components/knowledge/Knowledge.module.css';

/** Liên kết người dùng tự đặt (dòng «Liên kết» trên trang ghi chú, mục «Ghi chú» của việc, hoặc nối trên bản đồ). */
const LINK_TYPES = new Set(['RELATES_TO']);
/**
 * Loại mục lên bản đồ: ghi chú, việc (QD-58), sự kiện (QD-63, QD-65), bộ thẻ khi Không gian bật Học tập (QD-66).
 * Liên kết, video là ghi chú có nguồn (QD-61).
 */
const BASE_TYPES: ObjectType[] = ['NOTE', 'TASK', 'EVENT'];
const WITH_DECKS: ObjectType[] = ['NOTE', 'TASK', 'EVENT', 'DECK'];
type Shown = 'NOTE' | 'TASK' | 'EVENT' | 'DECK';
const SHOWN_TYPES: Shown[] = ['NOTE', 'TASK', 'EVENT', 'DECK'];
const ALL_SHOWN: Record<Shown, boolean> = { NOTE: true, TASK: true, EVENT: true, DECK: true };
const SHOWN_LABEL: Record<Shown, string> = { NOTE: 'Ghi chú', TASK: 'Việc', EVENT: 'Sự kiện', DECK: 'Bộ thẻ' };
/** «Đã nối»: chỉ mục có liên kết; «Tất cả»: cả mục chưa nối. Nhớ trong trình duyệt. */
type MapScope = 'linked' | 'all';
type MapDisplay = 'dots' | 'cards';
const SCOPE_KEY = 'orbit.map.scope';
const DISPLAY_KEY = 'orbit.map.display';
const MAX_RESULTS = 8;

/**
 * Khu Bản đồ (QD-58, thiết kế lại ở QD-65), như Obsidian: mỗi chấm tròn là một ghi chú, mỗi ô vuông là một việc (không
 * có Mốc và việc đã huỷ), mỗi hình thoi là một sự kiện, mỗi lục giác là một bộ thẻ (QD-66), mỗi đường là một liên kết
 * bạn tự đặt.
 * - Mặc định «Đã nối»: chỉ các mục có liên kết; «Tất cả» hiện cả mục chưa nối. Không gian chưa có liên kết nào thì mở
 *   ở «Tất cả». Bật tắt từng loại.
 * - Ô tìm: ra cả mục đang ẩn (không dấu cũng được); chọn là bản đồ đưa tới mục đó và chọn luôn.
 * - Bấm một mục: chọn (nó và các mục nối với nó rõ, phần còn lại mờ), mở khung bên phải để mở, xem, bỏ liên kết và
 *   «＋ Nối với…». Bấm lại mục đó, bấm chỗ trống hoặc Esc thì bỏ chọn. Mục đang chọn luôn hiện, kể cả khi đang ẩn.
 * `?from=<id>` («Nối trên bản đồ» ở trang ghi chú, khung chi tiết việc, sự kiện, trang bộ thẻ; QD-78): chế độ nối. Mục đó luôn
 *   có trên bản đồ (kể cả việc đã huỷ, khối giờ, lần cũ của sự kiện lặp), được chọn sẵn, hiện đủ các loại và cả mục chưa nối;
 *   thanh «Đang nối «…»» ở trên, bấm một mục thì nối, bấm lại thì bỏ nối (có Hoàn tác), «Xong» để ra chế độ thường,
 *   «← Về …» để quay lại mục. Việc, sự kiện, bộ thẻ chỉ nối với ghi chú.
 * Vị trí lưu trên máy chủ (QD-59): kéo chấm xong là lưu; mục mới tự đặt cạnh mục nó nối rồi lưu; lọc chỉ ẩn hiện,
 * không làm các chấm nhảy; «Xếp lại» tự xếp cả bản đồ, có Hoàn tác.
 */
/** Gọi tên và đường quay về của mục đang nối (QD-78). */
const CONNECT_NOUN: Record<string, string> = { NOTE: 'ghi chú', TASK: 'việc', EVENT: 'sự kiện', DECK: 'bộ thẻ' };
const connectBackPath = (n: GraphNode) =>
  n.type === 'NOTE' ? `/notes/${n.id}` : n.type === 'DECK' ? `/review/decks/${n.id}` : `${n.type === 'EVENT' ? '/calendar' : '/tasks'}?open=${n.id}`;

function GraphPageInner() {
  const router = useRouter();
  const params = useSearchParams();
  const fromParam = params.get('from');
  const qc = useQueryClient();
  const { spaceId, space, href } = useScope();
  const toast = useToast();
  const createRel = useCreateRelation();
  const removeRel = useDeleteRelation();
  const createObject = useCreateObject();
  const setStatusWithUndo = useSetStatusWithUndo();
  const [scope, setScopeState] = useState<MapScope>(fromParam ? 'all' : 'linked');
  const [displayMode, setDisplayModeState] = useState<MapDisplay>('dots');
  const [shown, setShown] = useState<Record<Shown, boolean>>(ALL_SHOWN);
  const [selectedId, setSelectedId] = useState<string | null>(fromParam);
  const [connectOpen, setConnectOpen] = useState(false);
  const [focus, setFocus] = useState<{ id: string | null; n: number }>({ id: null, n: 0 });
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [fitSignal, setFitSignal] = useState(0);

  // Học tập tắt thì bộ thẻ không lên bản đồ (khu đó đang ẩn)
  const MAP_TYPES = featureOn(space?.settings, 'enableReview') ? WITH_DECKS : BASE_TYPES;
  const { data, isLoading, isError } = useKnowledgeGraph(spaceId, MAP_TYPES, fromParam ?? undefined);

  // Mọi mục của bản đồ (kể cả đang ẩn vì lọc) và liên kết giữa chúng: mục nào cũng có chỗ, lọc chỉ ẩn hiện (QD-59)
  const allNodes = useMemo(() => (data?.nodes ?? []).filter((n) => MAP_TYPES.includes(n.type as ObjectType)), [data, MAP_TYPES]);
  const hasDecks = allNodes.some((n) => n.type === 'DECK');
  const allEdges = useMemo(() => {
    const ids = new Set(allNodes.map((n) => n.id));
    return (data?.edges ?? []).filter((e) => LINK_TYPES.has(e.relationType) && ids.has(e.from) && ids.has(e.to));
  }, [data, allNodes]);
  const positions = useMemo(() => {
    const m = new Map<string, Point>();
    for (const n of allNodes) if (n.x != null && n.y != null) m.set(n.id, { x: n.x, y: n.y });
    return m;
  }, [allNodes]);
  const nodeOf = (id: string | null) => (id ? allNodes.find((n) => n.id === id) : undefined);
  const titleOf = (id: string) => nodeOf(id)?.title ?? '';
  /** Chế độ nối (QD-78): mục đang nối, chỉ khi `?from=` trỏ tới một mục có trên bản đồ. */
  const connecting = fromParam ? (nodeOf(fromParam) ?? null) : null;

  // Phạm vi chọn lần trước; Không gian chưa có liên kết nào thì mở ở «Tất cả» (không lưu), nối xong vẫn giữ «Tất cả»
  const scopeReady = useRef(false);
  useEffect(() => {
    if (!data || scopeReady.current) return;
    scopeReady.current = true;
    if (fromParam) return;
    let saved: MapScope | null = null;
    try {
      const v = window.localStorage.getItem(SCOPE_KEY);
      if (v === 'linked' || v === 'all') saved = v;
    } catch {
      /* trình duyệt chặn bộ nhớ */
    }
    setScopeState(allEdges.length === 0 ? 'all' : (saved ?? 'linked'));
  }, [data, allEdges, fromParam]);
  const setScope = (s: MapScope) => {
    setScopeState(s);
    try {
      window.localStorage.setItem(SCOPE_KEY, s);
    } catch {
      /* bỏ qua */
    }
  };

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(DISPLAY_KEY);
      if (saved === 'dots' || saved === 'cards') setDisplayModeState(saved);
    } catch {
      /* bỏ qua */
    }
  }, []);
  const setDisplayMode = (m: MapDisplay) => {
    setDisplayModeState(m);
    try {
      window.localStorage.setItem(DISPLAY_KEY, m);
    } catch {
      /* bỏ qua */
    }
  };
  const toggleTaskDone = async (n: GraphNode) => {
    const next = n.status === 'DONE' ? 'TODO' : 'DONE';
    await setStatusWithUndo({ id: n.id, title: n.title, status: (n.status ?? 'TODO') as 'TODO' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED' }, next, { toast: true });
    void qc.invalidateQueries({ queryKey: graphQueryKey(spaceId, MAP_TYPES, fromParam ?? undefined) });
  };

  // Mục đang hiện: theo loại, theo phạm vi; mục đang chọn luôn hiện (vd vừa chọn từ ô tìm một mục chưa nối)
  const { visibleIds, linkedIds, typeIds } = useMemo(() => {
    const ids = new Set(allNodes.filter((n) => shown[n.type as Shown]).map((n) => n.id));
    const linked = new Set<string>();
    for (const e of allEdges) {
      if (ids.has(e.from) && ids.has(e.to)) {
        linked.add(e.from);
        linked.add(e.to);
      }
    }
    const visible = new Set(scope === 'all' ? ids : linked);
    if (selectedId) visible.add(selectedId);
    return { visibleIds: visible, linkedIds: linked, typeIds: ids };
  }, [allNodes, allEdges, shown, scope, selectedId]);
  const visibleNodes = allNodes.filter((n) => visibleIds.has(n.id));
  const visibleEdgeCount = allEdges.filter((e) => visibleIds.has(e.from) && visibleIds.has(e.to)).length;
  const noteCount = visibleNodes.filter((n) => n.type === 'NOTE').length;
  const taskCount = visibleNodes.filter((n) => n.type === 'TASK').length;
  const eventCount = visibleNodes.filter((n) => n.type === 'EVENT').length;
  const deckCount = visibleNodes.filter((n) => n.type === 'DECK').length;
  const unlinkedCount = typeIds.size - linkedIds.size;

  /** Lưu vị trí (QD-59): sửa bộ nhớ đệm ngay để bản đồ vẽ theo, rồi gửi lên máy chủ. «Xếp lại» thì cho hoàn tác. */
  const placeNodes = (changes: Map<string, Point>, reason: PlaceReason, previous?: Map<string, Point>) => {
    if (changes.size === 0) return;
    qc.setQueryData<GraphResponse>(graphQueryKey(spaceId, MAP_TYPES, fromParam ?? undefined), (old) =>
      old
        ? {
            ...old,
            nodes: old.nodes.map((n) => {
              const p = changes.get(n.id);
              return p ? { ...n, x: p.x, y: p.y } : n;
            }),
          }
        : old,
    );
    const list = Array.from(changes, ([id, p]) => ({ id, x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 }));
    saveMapPositions(list).catch((e) => toast.error(e instanceof Error ? e.message : 'Không lưu được vị trí trên bản đồ'));
    if (reason === 'relayout' && previous) {
      toast.success('Đã xếp lại bản đồ', {
        undoText: 'Hoàn tác',
        onUndo: () => {
          placeNodes(previous, 'auto');
          setFitSignal((x) => x + 1);
        },
      });
    }
  };

  const select = (id: string, opts?: { focus?: boolean; connect?: boolean }) => {
    setSelectedId(id);
    setConnectOpen(!!opts?.connect);
    if (opts?.focus) setFocus((f) => ({ id, n: f.n + 1 }));
  };
  const deselect = () => {
    setSelectedId(null);
    setConnectOpen(false);
    if (fromParam) router.replace(href('/map'));
  };

  /** «Xong»: ra chế độ nối, mục vừa nối vẫn đang chọn. */
  const finishConnect = () => router.replace(href('/map'));

  // «Nối trên bản đồ» từ mục khác (QD-78): vào chế độ nối: chọn mục đó, hiện đủ loại và cả mục chưa nối (một lần cho mỗi lần mở)
  const handledFrom = useRef<string | null>(null);
  useEffect(() => {
    if (!fromParam || !data || handledFrom.current === fromParam) return;
    handledFrom.current = fromParam;
    if (!allNodes.some((n) => n.id === fromParam)) {
      toast.error('Mục này không nối được trên bản đồ');
      setSelectedId(null);
      router.replace(href('/map'));
      return;
    }
    setShown(ALL_SHOWN);
    setScopeState('all');
    setOpenId(null);
    // Không phóng vào mục này: bản đồ vừa khung để thấy cả các mục khác mà bấm nối (QD-78)
    select(fromParam);
    setFitSignal((x) => x + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromParam, data, allNodes]);

  /** Bấm một mục khi đang nối: chưa nối thì nối, đã nối thì bỏ nối (có Hoàn tác). Việc, sự kiện, bộ thẻ chỉ nối với ghi chú. */
  const toggleLink = (id: string) => {
    if (!connecting || id === connecting.id) return;
    const target = nodeOf(id);
    if (!target) return;
    const existing = allEdges.find((e) => (e.from === connecting.id && e.to === id) || (e.from === id && e.to === connecting.id));
    if (existing) {
      removeEdge(existing);
      return;
    }
    if (connecting.type !== 'NOTE' && target.type !== 'NOTE') {
      toast.info('Việc, sự kiện, bộ thẻ chỉ nối với ghi chú');
      return;
    }
    createRel.mutate(
      { fromObjectId: connecting.id, toObjectId: id, relationType: 'RELATES_TO' },
      {
        onSuccess: (rel) =>
          toast.success(`Đã nối «${connecting.title}» – «${target.title}»`, {
            undoText: 'Hoàn tác',
            onUndo: () => removeRel.mutate(rel.id),
          }),
        onError: (e) => fail(e, 'Không nối được'),
      },
    );
  };

  // Mục đang chọn không còn trên bản đồ (bị xoá, chuyển đi) thì bỏ chọn
  useEffect(() => {
    if (selectedId && data && !allNodes.some((n) => n.id === selectedId)) {
      setSelectedId(null);
      setConnectOpen(false);
    }
  }, [selectedId, data, allNodes]);

  // Esc bỏ chọn (trừ khi đang gõ, đang mở khung chi tiết hay hộp thoại khác)
  useEffect(() => {
    if (!selectedId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || openId) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (document.querySelector('[data-modal-dialog="true"]')) return;
      if (connecting) finishConnect();
      else deselect();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, openId, fromParam, connecting]);

  // Ô tìm: mọi mục (kể cả đang ẩn), không dấu cũng được; các mục khớp rõ trên bản đồ, còn lại mờ
  const matches = useMemo(() => {
    const q = fold(query.trim());
    return q ? allNodes.filter((n) => fold(n.title).includes(q)) : [];
  }, [query, allNodes]);
  const results = matches.slice(0, MAX_RESULTS);
  const highlightIds = useMemo(() => (matches.length > 0 ? new Set(matches.map((n) => n.id)) : undefined), [matches]);
  const hiddenNote = (n: GraphNode) => (visibleIds.has(n.id) ? undefined : !shown[n.type as Shown] ? 'đang ẩn' : 'chưa nối');
  const pickResult = (id: string) => {
    setQuery('');
    setSearchOpen(false);
    const el = document.activeElement;
    if (el instanceof HTMLElement) el.blur();
    // Đang nối thì chỉ đưa bản đồ tới mục đó, mục đang nối vẫn đang chọn
    if (connecting) setFocus((f) => ({ id, n: f.n + 1 }));
    else select(id, { focus: true });
  };

  const fail = (e: unknown, msg: string) => toast.error(e instanceof Error ? e.message : msg);
  const link = (fromId: string, toId: string) =>
    createRel.mutate({ fromObjectId: fromId, toObjectId: toId, relationType: 'RELATES_TO' }, { onError: (e) => fail(e, 'Không nối được') });
  const createNote = async (fromId: string, title: string) => {
    if (!spaceId) return;
    try {
      const n = await createObject.mutateAsync({ type: 'NOTE', title, spaceId });
      link(fromId, n.id);
    } catch (e) {
      fail(e, 'Không tạo được ghi chú');
    }
  };
  const removeEdge = (e: GraphEdge) => {
    const label = `«${titleOf(e.from)}» – «${titleOf(e.to)}»`;
    removeRel.mutate(e.id, {
      onSuccess: () =>
        toast.success(`Đã bỏ liên kết ${label}`, {
          undoText: 'Hoàn tác',
          onUndo: () => createRel.mutate({ fromObjectId: e.from, toObjectId: e.to, relationType: e.relationType }),
        }),
      onError: (err) => fail(err, 'Không bỏ được liên kết'),
    });
  };
  /** «Mở»: ghi chú sang trang viết, bộ thẻ sang trang của bộ; việc, sự kiện mở khung chi tiết (khung bên phải đóng để không chồng hai khung). */
  const openItem = (n: GraphNode) => {
    if (n.type === 'NOTE' || n.type === 'DECK') {
      router.push(href(n.type === 'NOTE' ? `/notes/${n.id}` : `/review/decks/${n.id}`));
      return;
    }
    setOpenId(n.id);
    setSelectedId(null);
    setConnectOpen(false);
  };

  const selectedNode = nodeOf(selectedId);

  const emptyText = () => {
    if (allNodes.length === 0) return 'Không gian này chưa có ghi chú, việc hay sự kiện nào.';
    if (SHOWN_TYPES.every((t) => !shown[t])) return 'Chọn «Ghi chú», «Việc» hoặc «Sự kiện» để hiện lên bản đồ.';
    if (scope === 'linked') return 'Chưa có mục nào nối với nhau.';
    return 'Không có mục nào thuộc các loại đang chọn.';
  };

  return (
    <div className={styles.page}>
      {connecting && (
        <div className={styles.connectBar} role="status" aria-label="Đang nối">
          <span className={styles.connectText}>
            Đang nối <strong>«{connecting.title}»</strong> · bấm một {connecting.type === 'NOTE' ? 'mục' : 'ghi chú'} để nối, bấm lại để bỏ nối
          </span>
          <Link href={href(connectBackPath(connecting))} className={styles.connectBack}>
            ← Về {CONNECT_NOUN[connecting.type] ?? 'mục'}
          </Link>
          <button type="button" className={styles.connectDone} onClick={finishConnect}>
            Xong
          </button>
        </div>
      )}
      <div className={styles.toolbar}>
        <div className={styles.searchWrap}>
          <Search size={14} className={styles.searchIcon} aria-hidden="true" />
          <input
            className={`${styles.search} ${styles.searchInput}`}
            type="search"
            role="combobox"
            aria-expanded={searchOpen && results.length > 0}
            aria-controls="map-search-results"
            aria-autocomplete="list"
            placeholder="Tìm trên bản đồ…"
            aria-label="Tìm trên bản đồ"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchOpen(true);
              setActive(0);
            }}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setSearchOpen(false)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((i) => Math.min(i + 1, results.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((i) => Math.max(i - 1, 0));
              } else if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                const hit = results[active] ?? results[0];
                if (hit) {
                  e.preventDefault();
                  pickResult(hit.id);
                }
              } else if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                if (query) setQuery('');
                else e.currentTarget.blur();
              }
            }}
          />
          {searchOpen && query.trim() && (
            <div className={styles.suggest}>
              {results.length === 0 ? (
                <div className={styles.suggestEmpty}>Không có mục nào tên như vậy</div>
              ) : (
                <ul id="map-search-results" role="listbox" aria-label="Kết quả tìm" className={styles.resultList}>
                  {results.map((n, i) => {
                    const note = hiddenNote(n) ?? nodeHint(n);
                    return (
                      <li
                        key={n.id}
                        role="option"
                        aria-selected={i === active}
                        className={`${styles.suggestItem} ${i === active ? styles.suggestItemActive : ''}`}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          pickResult(n.id);
                        }}
                        onMouseEnter={() => setActive(i)}
                      >
                        <TypeMark type={n.type} kind={n.kind} />
                        <span className={styles.resultTitle}>{n.title}</span>
                        {note && <span className={styles.resultNote}>{note}</span>}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
        <div className={styles.modes} role="group" aria-label="Kiểu hiển thị bản đồ">
          {(
            [
              ['dots', 'Mạng chấm', 'Xem tổng quan dạng mạng chấm'],
              ['cards', 'Bảng thẻ', 'Biến mỗi mục thành khối thẻ đọc nhanh nội dung & tick việc trực tiếp'],
            ] as const
          ).map(([v, label, tip]) => (
            <button
              key={v}
              type="button"
              className={`${styles.modeBtn} ${displayMode === v ? styles.modeOn : ''}`}
              aria-pressed={displayMode === v}
              title={tip}
              onClick={() => setDisplayMode(v)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className={styles.modes} role="group" aria-label="Phạm vi bản đồ">
          {(
            [
              ['linked', 'Đã nối', 'Chỉ các mục đã nối với nhau'],
              ['all', 'Tất cả', 'Cả các mục chưa nối'],
            ] as const
          ).map(([v, label, tip]) => (
            <button
              key={v}
              type="button"
              className={`${styles.modeBtn} ${scope === v ? styles.modeOn : ''}`}
              aria-pressed={scope === v}
              title={tip}
              onClick={() => setScope(v)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className={styles.types} role="group" aria-label="Hiện trên bản đồ">
          {SHOWN_TYPES.filter((t) => t !== 'DECK' || hasDecks).map((t) => (
            <button
              key={t}
              type="button"
              className={`${styles.typeBtn} ${shown[t] ? styles.typeOn : ''}`}
              aria-pressed={shown[t]}
              onClick={() => setShown((v) => ({ ...v, [t]: !v[t] }))}
            >
              <TypeMark type={t} />
              {SHOWN_LABEL[t]}
            </button>
          ))}
        </div>
      </div>

      {data && (
        <p className={styles.countLine}>
          <span className={styles.count}>
            {noteCount} ghi chú · {taskCount} việc{eventCount > 0 ? ` · ${eventCount} sự kiện` : ''}
            {deckCount > 0 ? ` · ${deckCount} bộ thẻ` : ''} · {visibleEdgeCount} liên kết
          </span>
          {allEdges.length === 0 ? (
            <span>· chưa có liên kết nào: bấm một mục rồi «＋ Nối với…» để nối</span>
          ) : scope === 'linked' && unlinkedCount > 0 ? (
            <>
              <span>· còn {unlinkedCount} mục chưa nối</span>
              <button type="button" className={styles.linkBtn} onClick={() => setScope('all')}>
                Hiện tất cả
              </button>
            </>
          ) : scope === 'all' && unlinkedCount > 0 ? (
            <span>· {unlinkedCount} mục chưa nối</span>
          ) : null}
        </p>
      )}

      <div className={styles.body}>
        <div className={styles.canvas}>
          {isLoading && <Skeleton height="100%" />}
          {isError && <div className={styles.empty}>Không tải được bản đồ. Thử tải lại trang.</div>}
          {data && visibleIds.size === 0 && (
            <div className={styles.empty}>
              {emptyText()}
              {scope === 'linked' && unlinkedCount > 0 && (
                <>
                  <br />
                  <button type="button" className={styles.linkBtn} onClick={() => setScope('all')}>
                    Hiện tất cả {unlinkedCount} mục
                  </button>{' '}
                  rồi bấm một mục và chọn «＋ Nối với…».
                </>
              )}
            </div>
          )}
          {data && visibleIds.size > 0 && (
            <GraphView
              nodes={allNodes}
              edges={allEdges}
              visibleIds={visibleIds}
              positions={positions}
              onPlace={placeNodes}
              fitSignal={fitSignal}
              selectedId={selectedId}
              highlightIds={highlightIds}
              onSelect={(id) => (connecting ? toggleLink(id) : id === selectedId ? deselect() : select(id))}
              focusId={focus.id}
              focusSignal={focus.n}
              onBackgroundClick={selectedId && !connecting ? deselect : undefined}
              displayMode={displayMode}
              onToggleTaskDone={(n) => void toggleTaskDone(n)}
              onOpenNode={openItem}
            />
          )}
        </div>
        {selectedNode && (
          <MapItemPanel
            node={selectedNode}
            nodes={allNodes}
            edges={allEdges}
            connectOpen={connectOpen}
            onConnectOpen={setConnectOpen}
            onClose={deselect}
            onOpen={() => openItem(selectedNode)}
            onGo={(id) => (connecting ? setFocus((f) => ({ id, n: f.n + 1 })) : select(id, { focus: true }))}
            onLink={(toId) => link(selectedNode.id, toId)}
            onCreateNote={(title) => void createNote(selectedNode.id, title)}
            onUnlink={removeEdge}
          />
        )}
      </div>

      {data?.truncated && <div className={styles.warn}>Chỉ hiển thị 400 mục mới cập nhật nhất.</div>}

      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={(oid) => setOpenId(oid)} />}
    </div>
  );
}

export default function GraphScreen() {
  const { spaceId } = useScope();
  return (
    <Suspense fallback={<Skeleton height={400} />}>
      {/* Đổi Không gian: bắt đầu lại (phạm vi, mục đang chọn, ô tìm) */}
      <GraphPageInner key={spaceId ?? 'all'} />
    </Suspense>
  );
}
