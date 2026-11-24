'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Layers, MoreHorizontal } from 'lucide-react';
import { OBJECTS_QUERY_KEY, useCopyWithUndo, useCreateObject, useMoveToSpaceWithUndo, useObject, useTrashWithUndo, useUpdateObject } from '@/hooks/useObjects';
import { useSpaces } from '@/hooks/useSpaces';
import { useScope } from '@/lib/scope-context';
import { useToast } from '@/components/ui';
import { Skeleton } from '@/components/ui/Skeleton';
import PopMenu, { type PopMenuItem } from '@/components/ui/PopMenu';
import NoteEditor from '@/components/knowledge/NoteEditor';
import NoteLinks from '@/components/knowledge/NoteLinks';
import NoteSource from '@/components/knowledge/NoteSource';
import NoteCards from '@/components/knowledge/NoteCards';
import NoteVideo, { seekTargetOf, type NoteVideoHandle } from '@/components/knowledge/NoteVideo';
import type { Editor } from '@tiptap/react';
import { extractToc } from '@/lib/toc';
import { downloadText, noteFileName, noteMarkdown, printNote } from '@/lib/note-export';
import { templateById, todayVN } from '@/lib/note-templates';
import { fetchVideoTitle, formatTime, timeLink, youtubeId } from '@/lib/youtube';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { RELATIONS_QUERY_KEY, useCreateRelation } from '@/hooks/useRelations';
import styles from './NotePage.module.css';
import { spaceUrl } from '@/lib/space-url';
import { featureOn } from '@/lib/features';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

/** Trang của khu chứa từng loại mục (mở bằng `?open=`). */
const KHU_PAGE: Record<string, string> = { TASK: '/tasks', EVENT: '/calendar', REFERENCE: '/notes' };

/** Tên lưu cho ghi chú chưa đặt tiêu đề; ô tiêu đề vẫn để trống. */
const UNTITLED = 'Ghi chú chưa đặt tên';

/** Gọi tên mục đang nối ở dòng «Ghi chú này nối với …». */
const FOR_NOUN: Record<string, string> = { TASK: 'việc', EVENT: 'sự kiện', DECK: 'bộ thẻ' };

/**
 * Trang một ghi chú: chỉ để viết (QD-53). Tự lưu; ⋯ có Chuyển sang Không gian, Tạo bản sao ở, Xoá.
 * `/notes/new` (plan/12 «Thêm theo khu»): trang viết mới, chưa có gì trên máy chủ; gõ chữ đầu tiên thì tạo ghi chú rồi
 * đổi đường dẫn sang `/notes/<id>` mà không tải lại trang. Để trống rồi rời đi thì không có gì được lưu.
 * `/notes/new?for=<id>` (QD-78, «＋ Ghi chú mới» ở việc, sự kiện, bộ thẻ): như trên, và ghi chú vừa tạo được nối luôn với mục đó
 * (cùng lúc tạo, nên không bao giờ có ghi chú trống bị bỏ lại); có dòng «← Về …» để quay lại mục.
 */
export default function NotePage() {
  const params = useParams<{ id: string }>();
  const pathname = usePathname();
  const search = useSearchParams();
  // Đọc id từ đường dẫn đang hiện: sau khi tạo, đường dẫn đổi sang /notes/<id> nhưng trang vẫn giữ nguyên
  const id = decodeURIComponent(/^\/notes\/([^/]+)/.exec(pathname)?.[1] ?? params.id);
  const isNew = id === 'new';
  const router = useRouter();
  const toast = useToast();
  const qc = useQueryClient();
  const { data: note, isLoading, error } = useObject(isNew ? '' : id);
  const { data: spaces = [] } = useSpaces();
  const { spaceId: scopeId, space: scopeSpace, href } = useScope();
  const update = useUpdateObject();
  const create = useCreateObject();
  const trashWithUndo = useTrashWithUndo();
  const moveWithUndo = useMoveToSpaceWithUndo();
  const copyWithUndo = useCopyWithUndo();
  const createRel = useCreateRelation();
  const creating = useRef(false);
  /** Mục sẽ nối với ghi chú mới (QD-78): đọc một lần khi mở trang viết mới, đường dẫn đổi sau khi tạo cũng không mất. */
  const forId = useRef(isNew ? search.get('for') : null).current;
  const { data: forItem } = useObject(forId ?? '');

  /** Mẫu chọn ở khu Ghi chú (G-3, Y-04): `/notes/new?tpl=…` điền sẵn tiêu đề và nội dung. */
  const tpl = useRef(isNew ? templateById(search.get('tpl')) : undefined).current;
  const [title, setTitle] = useState(() => (isNew ? (search.get('title') ?? tpl?.title(todayVN()) ?? '') : ''));
  const [body, setBody] = useState(() => (isNew ? (tpl?.body ?? '') : ''));
  /** Trình soạn tạo một lần cho mỗi ghi chú nạp từ máy chủ (ghi chú mới vừa được tạo thì giữ nguyên, không mất con trỏ). */
  const [editorKey, setEditorKey] = useState<string | null>(isNew ? 'new' : null);
  /** Ghi chú mà chữ trong ô đã nạp xong (hoặc vừa tạo): chưa nạp thì không được lưu, kẻo ghi đè ghi chú bằng nội dung trống. */
  const [readyId, setReadyId] = useState<string | null>(null);
  /** Việc đang mở trong khung chi tiết ngay trên trang ghi chú (bấm tên việc ở dòng «Liên kết», QD-56). */
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [save, setSave] = useState<SaveState>('idle');
  /** Hộp «Tạo thẻ» (#1): mở kèm đoạn đang bôi đen làm Mặt sau. */
  const [cardsFrom, setCardsFrom] = useState<string | null>(null);
  const loadedFor = useRef<string | null>(null);
  const editorRef = useRef<Editor | null>(null);
  const videoRef = useRef<NoteVideoHandle>(null);
  const server = useRef({ title: '', body: '' });

  // Nạp một lần cho mỗi ghi chú (không ghi đè khi đang gõ)
  useEffect(() => {
    if (!note || loadedFor.current === note.id) return;
    loadedFor.current = note.id;
    setTitle(note.title === UNTITLED ? '' : note.title);
    setBody(note.body ?? '');
    server.current = { title: note.title, body: note.body ?? '' };
    setEditorKey(note.id);
    setReadyId(note.id);
  }, [note]);

  const effTitle = title.trim() || UNTITLED;
  const dirty = isNew ? !!title.trim() || !!body.trim() : !!note && readyId === note.id && (effTitle !== server.current.title || body !== server.current.body);

  const flush = useCallback(() => {
    if (isNew) {
      // Ghi chú mới: tạo một lần khi đã có chữ
      if (creating.current || !scopeId || (!title.trim() && !body.trim())) return;
      creating.current = true;
      const payload = { title: effTitle, body };
      setSave('saving');
      create.mutate(
        { type: 'NOTE', title: payload.title, body: payload.body, spaceId: scopeId },
        {
          onSuccess: (created) => {
            qc.setQueryData([...OBJECTS_QUERY_KEY, created.id], created);
            loadedFor.current = created.id;
            setReadyId(created.id);
            server.current = { title: payload.title, body: payload.body };
            setSave('saved');
            if (forId) {
              createRel.mutate(
                { fromObjectId: forId, toObjectId: created.id, relationType: 'RELATES_TO' },
                { onError: (e) => toast.error(e instanceof Error ? e.message : 'Không nối được ghi chú với mục đó') },
              );
            }
            // Chỉ đổi đường dẫn khi vẫn đang ở trang viết mới (không đụng tới trang khác nếu đã rời đi)
            if (window.location.pathname === '/notes/new') window.history.replaceState(null, '', spaceUrl(scopeId, `/notes/${created.id}`));
          },
          onError: (e) => {
            creating.current = false;
            setSave('error');
            toast.error(e instanceof Error ? e.message : 'Không lưu được');
          },
        },
      );
      return;
    }
    if (!note || readyId !== note.id) return;
    if (effTitle === server.current.title && body === server.current.body) return;
    const payload = { title: effTitle, body };
    setSave('saving');
    update.mutate(
      { id: note.id, payload },
      {
        onSuccess: () => {
          server.current = { title: payload.title, body: payload.body };
          setSave('saved');
        },
        onError: (e) => {
          setSave('error');
          toast.error(e instanceof Error ? e.message : 'Không lưu được');
        },
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note, readyId, title, body, isNew, scopeId]);

  // Tự lưu sau 800ms ngừng gõ; lưu nốt khi rời trang
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(flush, 800);
    return () => clearTimeout(t);
  }, [dirty, title, body, flush]);
  const flushRef = useRef(flush);
  flushRef.current = flush;
  useEffect(() => () => flushRef.current(), []);

  // Mở một ghi chú từ ngoài (hoặc từ Không gian khác) thì vào trong Không gian của chính nó (plan/14 §3.1)
  const ownSpaceId = note?.spaceObjects?.[0]?.space?.id;
  // Ghi chú, bộ thẻ có trang riêng (bộ thẻ ở khu Học tập, QD-66). Việc, sự kiện mở khung chi tiết ở trang của khu chứa nó
  const elsewhere =
    note && note.type !== 'NOTE' ? (note.type === 'DECK' ? `/review/decks/${note.id}` : `${KHU_PAGE[note.type] ?? '/'}?open=${note.id}`) : null;
  useEffect(() => {
    if (!note) return;
    if (elsewhere) router.replace(spaceUrl(ownSpaceId, elsewhere));
    else if (ownSpaceId && scopeId !== ownSpaceId) router.replace(spaceUrl(ownSpaceId, `/notes/${id}`));
  }, [note, elsewhere, ownSpaceId, scopeId, id, router]);
  if (isNew && scopeId && !scopeSpace) return <Skeleton height={360} />;
  if (isNew && !scopeId) {
    return (
      <div className={styles.missing}>
        <p>Vào một Không gian để viết ghi chú.</p>
        <Link href="/spaces">Mở trang Không gian →</Link>
      </div>
    );
  }
  if (!isNew && isLoading) return <Skeleton height={360} />;
  if (!isNew && (error || !note)) {
    return (
      <div className={styles.missing}>
        <p>Không tìm thấy ghi chú này.</p>
        <Link href={href('/notes')}>← Về Ghi chú</Link>
      </div>
    );
  }
  if (note && note.type !== 'NOTE') return null;
  // Chờ chuyển sang ?space=<ownSpaceId> để layout không đổi shell làm gỡ/dựng lại giữa chừng (TD-5)
  if (ownSpaceId && scopeId !== ownSpaceId) return <Skeleton height={360} />;

  /** Lưu nguồn (QD-61); bỏ nguồn thì cho hoàn tác. */
  const saveSource = (next: string | null) =>
    new Promise<boolean>((resolve) => {
      if (!note) return resolve(false);
      const prev = note.url ?? null;
      update.mutate(
        { id: note.id, payload: { url: next } },
        {
          onSuccess: () => {
            resolve(true);
            // Dán link YouTube vào ghi chú chưa đặt tên: lấy tên video làm tiêu đề (#3)
            if (next && youtubeId(next) && !title.trim()) {
              void fetchVideoTitle(next).then((t) => t && setTitle((cur) => (cur.trim() ? cur : t)));
            }
            if (!next && prev) {
              toast.success('Đã bỏ nguồn của ghi chú', {
                undoText: 'Hoàn tác',
                onUndo: () => update.mutate({ id: note.id, payload: { url: prev } }),
              });
            }
          },
          onError: (e) => {
            toast.error(e instanceof Error ? e.message : 'Không lưu được nguồn');
            resolve(false);
          },
        },
      );
    });

  /** «Chèn mốc thời gian» (#3): liên kết «⏱ m:ss» tại con trỏ; bấm vào thì video nhảy tới đó. */
  const insertTime = (seconds: number) => {
    const ed = editorRef.current;
    const vid = youtubeId(note?.url);
    if (!ed || !vid) return;
    ed.chain()
      .focus()
      .insertContent([
        { type: 'text', text: `⏱ ${formatTime(seconds)}`, marks: [{ type: 'link', attrs: { href: timeLink(vid, seconds) } }] },
        { type: 'text', text: ' ' },
      ])
      .run();
  };
  /** Bấm liên kết mốc giờ của đúng video đang xem thì nhảy tới thay vì mở tab mới. */
  const onDocClick = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest('a');
    const href = a?.getAttribute('href');
    if (!href) return;
    const t = seekTargetOf(href, note?.url);
    if (t === null) return;
    e.preventDefault();
    e.stopPropagation();
    videoRef.current?.seek(t);
  };

  const toc = extractToc(body);
  /** Bấm một mục trong mục lục: cuộn tới tiêu đề tương ứng trong trình soạn. */
  const goHeading = (index: number) => {
    const el = editorRef.current?.view.dom.querySelectorAll('h1, h2, h3')[index];
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const firstSpace = note?.spaceObjects?.[0]?.space ?? (isNew && scopeSpace ? { id: scopeSpace.id, name: scopeSpace.name, icon: scopeSpace.icon } : undefined);
  // ⋯: chuyển sang / tạo bản sao ở Không gian khác (giống Công việc, QD-46, QD-47)
  const currentSpaceId = note?.spaceObjects?.[0]?.space?.id;
  // «Tạo thẻ» thuộc khu Học tập: tắt Học tập thì ẩn để không tạo bộ thẻ mồ côi (GC-1)
  const reviewOn = featureOn(spaces.find((sp) => sp.id === currentSpaceId)?.settings, 'enableReview');
  const otherSpaces = spaces.filter((sp) => sp.id !== currentSpaceId && !sp.archivedAt);
  const copyTargets = [...spaces.filter((sp) => sp.id === currentSpaceId), ...otherSpaces];
  const menuItems: PopMenuItem[] = !note
    ? []
    : [
        { heading: 'Xuất ghi chú' },
        {
          label: 'Tải về (.md)',
          onSelect: () => downloadText(noteFileName(effTitle), noteMarkdown(effTitle, body, note.url)),
        },
        {
          label: 'In bản gọn',
          onSelect: () => {
            const html = editorRef.current?.getHTML() ?? '';
            if (!printNote(effTitle, html)) toast.error('Trình duyệt chặn cửa sổ in. Hãy cho phép cửa sổ bật lên.');
          },
        },
        { heading: 'Chuyển sang Không gian' },
        ...(otherSpaces.length
          ? otherSpaces.map((sp) => ({
              label: `${sp.icon || '📁'} ${sp.name}`,
              ariaLabel: `Chuyển sang «${sp.name}»`,
              onSelect: () => {
                flush();
                if (currentSpaceId) void moveWithUndo({ id: note.id, title: effTitle, fromSpaceId: currentSpaceId }, sp);
              },
            }))
          : [{ label: 'Chưa có Không gian nào khác', onSelect: () => undefined, disabled: true }]),
        { heading: 'Tạo bản sao ở' },
        ...copyTargets.map((sp) => ({
          label: `${sp.icon || '📁'} ${sp.name}`,
          ariaLabel: `Tạo bản sao ở «${sp.name}»`,
          hint: sp.id === currentSpaceId ? 'đang ở đây' : undefined,
          onSelect: () => {
            flush();
            void copyWithUndo({ id: note.id, title: effTitle }, sp, (cid) => router.push(spaceUrl(sp.id, `/notes/${cid}`)));
          },
        })),
        {
          // Xoá ngay, không hỏi; thông báo có «Hoàn tác» (plan/12 «Xoá, hoàn tác và chia sẻ»)
          label: 'Xoá ghi chú',
          danger: true,
          dividerBefore: true,
          onSelect: () => {
            flush();
            void trashWithUndo({ id: note.id, title: effTitle }).then((ok) => ok && router.push(href('/notes')));
          },
        },
      ];

  return (
    <div>
      <div className={styles.crumb}>
        <Link href={href('/notes')}>Ghi chú</Link>
        {firstSpace && (
          <>
            <span>›</span>
            <Link href={spaceUrl(firstSpace.id)}>
              {firstSpace.icon} {firstSpace.name}
            </Link>
          </>
        )}
        <span className={styles.grow} />
        <span className={`${styles.saveState} ${save === 'error' ? styles.saveErr : ''}`} aria-live="polite">
          {isNew && !dirty ? 'Gõ để bắt đầu, tự lưu' : save === 'saving' || dirty ? 'Đang lưu…' : save === 'error' ? 'Chưa lưu được' : '● Đã lưu'}
        </span>
        {note && currentSpaceId && reviewOn && (
          <button
            type="button"
            className={styles.crumbBtn}
            title="Tạo thẻ ôn từ ghi chú này"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              const ed = editorRef.current;
              const { from, to } = ed?.state.selection ?? { from: 0, to: 0 };
              setCardsFrom(ed && to > from ? ed.state.doc.textBetween(from, to, '\n').trim() : '');
            }}
          >
            <Layers size={14} aria-hidden="true" />
            Tạo thẻ
          </button>
        )}
        {note && <PopMenu label="Thêm tuỳ chọn" className={styles.iconBtn} icon={<MoreHorizontal size={18} />} items={menuItems} />}
      </div>

      {forId && forItem && forItem.type !== 'NOTE' && (
        <p className={styles.forBar}>
          Ghi chú này nối với {FOR_NOUN[forItem.type] ?? 'mục'} «{forItem.title}»
          <Link href={spaceUrl(forItem.spaceObjects?.[0]?.spaceId ?? scopeId, forItem.type === 'DECK' ? `/review/decks/${forItem.id}` : `${KHU_PAGE[forItem.type] ?? '/tasks'}?open=${forItem.id}`)}>
            ← Về {FOR_NOUN[forItem.type] ?? 'mục'}
          </Link>
        </p>
      )}

      <input
        className={styles.titleInput}
        value={title}
        maxLength={255}
        aria-label="Tiêu đề"
        placeholder={isNew ? 'Tiêu đề ghi chú' : 'Tiêu đề'}
        autoFocus={isNew && !search.get('title')}
        onChange={(e) => setTitle(e.target.value)}
      />

      {/* Nguồn: liên kết hoặc video mà ghi chú ghi chép về (QD-61, Thư viện gộp vào Ghi chú) */}
      {note && <NoteSource url={note.url ?? null} onSave={saveSource} />}

      {/* Liên kết tự đặt với ghi chú khác và với việc (QD-54, QD-56) */}
      {note && (
        <NoteLinks
          noteId={note.id}
          spaceId={currentSpaceId}
          onOpenNote={(oid) => router.push(href(`/notes/${oid}`))}
          onOpenTask={(tid) => setOpenTaskId(tid)}
          mapHref={href(`/map?from=${note.id}`)}
          text={`${title}\n${body}`}
        />
      )}
      {note?.url && youtubeId(note.url) && <NoteVideo ref={videoRef} url={note.url} onInsertTime={insertTime} />}
      {toc.length >= 3 && (
        <details className={styles.toc}>
          <summary>Mục lục ({toc.length})</summary>
          <nav aria-label="Mục lục">
            {toc.map((t) => (
              <button key={t.index} type="button" className={styles[`tocL${t.level}` as 'tocL1']} onClick={() => goHeading(t.index)}>
                {t.text}
              </button>
            ))}
          </nav>
        </details>
      )}
      <div className={styles.layout}>
        <section className={styles.doc} onClickCapture={onDocClick}>
          {/* Soạn trực quan, lưu Markdown (QD-55); một chế độ, không còn Soạn / Xem */}
          {editorKey ? (
            <NoteEditor key={editorKey} value={body} onChange={setBody} autoFocus={isNew && !!search.get('title')} onEditor={(e) => (editorRef.current = e)} />
          ) : (
            <Skeleton height={300} />
          )}
        </section>

      </div>

      {note && currentSpaceId && reviewOn && cardsFrom !== null && (
        <NoteCards noteId={note.id} noteTitle={effTitle === UNTITLED ? 'Thẻ ôn' : effTitle} spaceId={currentSpaceId} initialBack={cardsFrom} onClose={() => setCardsFrom(null)} />
      )}

      {openTaskId && (
        <ObjectDetailDrawer
          objectId={openTaskId}
          onClose={() => {
            setOpenTaskId(null);
            void qc.invalidateQueries({ queryKey: RELATIONS_QUERY_KEY }); // tên, trạng thái, hạn của việc có thể vừa đổi
          }}
          onSelectObject={(oid) => setOpenTaskId(oid)}
          onOpenNote={(nid) => {
            setOpenTaskId(null);
            if (nid !== note?.id) router.push(href(`/notes/${nid}`));
          }}
        />
      )}
    </div>
  );
}
