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
import MindmapEditor from '@/components/knowledge/MindmapEditor';
import NoteLinks from '@/components/knowledge/NoteLinks';
import NoteSource from '@/components/knowledge/NoteSource';
import NoteCards from '@/components/knowledge/NoteCards';
import type { Editor } from '@tiptap/react';
import { extractToc } from '@/lib/toc';
import { downloadText, noteFileName, noteMarkdown, printNote } from '@/lib/note-export';
import { createDefaultMindmap, mindmapPlainText, mindmapToMarkdown, mindmapToSvg, parseMindmap, serializeMindmap } from '@/lib/mindmap';
import { templateById, todayVN } from '@/lib/note-templates';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { RELATIONS_QUERY_KEY, useCreateRelation } from '@/hooks/useRelations';
import styles from './NotePage.module.css';
import { spaceUrl } from '@/lib/space-url';
import { featureOn } from '@/lib/features';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

/** Trang của khu chứa từng loại mục (mở bằng `?open=`). */
const KHU_PAGE: Record<string, string> = { TASK: '/tasks', EVENT: '/calendar' };

/** Tên lưu cho ghi chú/sơ đồ chưa đặt tiêu đề; ô tiêu đề vẫn để trống. */
const UNTITLED_NOTE = 'Ghi chú chưa đặt tên';
const UNTITLED_DIAGRAM = 'Sơ đồ chưa đặt tên';

/** Gọi tên mục đang nối ở dòng «Ghi chú này nối với …». */
const FOR_NOUN: Record<string, string> = { TASK: 'việc', EVENT: 'sự kiện', DECK: 'bộ thẻ' };

/**
 * Trang một ghi chú hoặc sơ đồ tư duy: tự lưu sau 800ms; nối 2 chiều với mọi mục khác trong Không gian và hiện trên Bản đồ.
 * - `/notes/new`: ghi chú mới (gõ chữ đầu tiên mới tạo trên máy chủ).
 * - `/notes/new?kind=diagram`: sơ đồ tư duy mới (tự lưu khi đặt tên hoặc sửa nhánh).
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

  const newDiagramFlag = useRef(isNew && search.get('kind') === 'diagram').current;
  const isDiagram = isNew
    ? newDiagramFlag
    : !!note?.metadata && typeof note.metadata === 'object' && (note.metadata as Record<string, unknown>).kind === 'diagram';
  const untitledLabel = isDiagram ? UNTITLED_DIAGRAM : UNTITLED_NOTE;

  /** Mục sẽ nối với ghi chú mới (QD-78): đọc một lần khi mở trang viết mới. */
  const forId = useRef(isNew ? search.get('for') : null).current;
  const { data: forItem } = useObject(forId ?? '');

  /** Mẫu chọn ở khu Ghi chú (G-3, Y-04): `/notes/new?tpl=…` điền sẵn tiêu đề và nội dung. */
  const tpl = useRef(isNew && !newDiagramFlag ? templateById(search.get('tpl')) : undefined).current;
  const initialDiagramBody = useRef(
    newDiagramFlag ? serializeMindmap(createDefaultMindmap(search.get('title') || 'Chủ đề chính')) : '',
  ).current;

  const [title, setTitle] = useState(() => (isNew ? (search.get('title') ?? tpl?.title(todayVN()) ?? '') : ''));
  const [body, setBody] = useState(() => (isNew ? (newDiagramFlag ? initialDiagramBody : (tpl?.body ?? '')) : ''));
  const [editorKey, setEditorKey] = useState<string | null>(isNew ? 'new' : null);
  const [readyId, setReadyId] = useState<string | null>(null);
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [save, setSave] = useState<SaveState>('idle');
  const [cardsFrom, setCardsFrom] = useState<string | null>(null);
  const loadedFor = useRef<string | null>(null);
  const editorRef = useRef<Editor | null>(null);
  const server = useRef({ title: '', body: '' });

  // Nạp một lần cho mỗi ghi chú/sơ đồ (không ghi đè khi đang sửa)
  useEffect(() => {
    if (!note || loadedFor.current === note.id) return;
    loadedFor.current = note.id;
    const isDiag = !!note.metadata && typeof note.metadata === 'object' && (note.metadata as Record<string, unknown>).kind === 'diagram';
    const untitled = isDiag ? UNTITLED_DIAGRAM : UNTITLED_NOTE;
    setTitle(note.title === untitled ? '' : note.title);
    setBody(note.body ?? '');
    server.current = { title: note.title, body: note.body ?? '' };
    setEditorKey(note.id);
    setReadyId(note.id);
  }, [note]);

  const effTitle = title.trim() || untitledLabel;
  const dirty = isNew
    ? newDiagramFlag
      ? !!title.trim() || body !== initialDiagramBody
      : !!title.trim() || !!body.trim()
    : !!note && readyId === note.id && (effTitle !== server.current.title || body !== server.current.body);

  const flush = useCallback(() => {
    if (isNew) {
      const hasContent = newDiagramFlag ? !!title.trim() || body !== initialDiagramBody : !!title.trim() || !!body.trim();
      if (creating.current || !scopeId || !hasContent) return;
      creating.current = true;
      const payload = { title: effTitle, body };
      setSave('saving');
      create.mutate(
        {
          type: 'NOTE',
          title: payload.title,
          body: payload.body,
          spaceId: scopeId,
          ...(newDiagramFlag && { metadata: { kind: 'diagram', diagramType: 'mindmap' } }),
        },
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
  }, [note, readyId, title, body, isNew, newDiagramFlag, initialDiagramBody, scopeId]);

  // Tự lưu sau 800ms ngừng thao tác; lưu nốt khi rời trang
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(flush, 800);
    return () => clearTimeout(t);
  }, [dirty, title, body, flush]);
  const flushRef = useRef(flush);
  flushRef.current = flush;
  useEffect(() => () => flushRef.current(), []);

  // Mở một mục từ ngoài (hoặc từ Không gian khác) thì vào trong Không gian của chính nó
  const ownSpaceId = note?.spaceObjects?.[0]?.space?.id;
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
        <p>Vào một Không gian để tạo {isDiagram ? 'sơ đồ' : 'ghi chú'}.</p>
        <Link href="/spaces">Mở trang Không gian →</Link>
      </div>
    );
  }
  if (!isNew && isLoading) return <Skeleton height={360} />;
  if (!isNew && (error || !note)) {
    return (
      <div className={styles.missing}>
        <p>Không tìm thấy mục này.</p>
        <Link href={href('/notes')}>← Về Ghi chú</Link>
      </div>
    );
  }
  if (note && note.type !== 'NOTE') return null;
  if (ownSpaceId && scopeId !== ownSpaceId) return <Skeleton height={360} />;

  /** Lưu nguồn liên kết; bỏ nguồn thì cho hoàn tác. */
  const saveSource = (next: string | null) =>
    new Promise<boolean>((resolve) => {
      if (!note) return resolve(false);
      const prev = note.url ?? null;
      update.mutate(
        { id: note.id, payload: { url: next } },
        {
          onSuccess: () => {
            resolve(true);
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

  const toc = isDiagram ? [] : extractToc(body);
  const goHeading = (index: number) => {
    const el = editorRef.current?.view.dom.querySelectorAll('h1, h2, h3')[index];
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const firstSpace = note?.spaceObjects?.[0]?.space ?? (isNew && scopeSpace ? { id: scopeSpace.id, name: scopeSpace.name, icon: scopeSpace.icon } : undefined);
  const currentSpaceId = note?.spaceObjects?.[0]?.space?.id;
  const reviewOn = featureOn(spaces.find((sp) => sp.id === currentSpaceId)?.settings, 'enableReview');
  const otherSpaces = spaces.filter((sp) => sp.id !== currentSpaceId && !sp.archivedAt);
  const copyTargets = [...spaces.filter((sp) => sp.id === currentSpaceId), ...otherSpaces];
  const menuItems: PopMenuItem[] = !note
    ? []
    : [
        { heading: isDiagram ? 'Xuất sơ đồ' : 'Xuất ghi chú' },
        {
          label: 'Tải về (.md)',
          onSelect: () => {
            const md = isDiagram ? mindmapToMarkdown(parseMindmap(body, effTitle)) : noteMarkdown(effTitle, body, note.url);
            downloadText(noteFileName(effTitle), md);
          },
        },
        ...(isDiagram
          ? [
              {
                label: 'Tải ảnh (.svg)',
                onSelect: () => downloadText(noteFileName(effTitle).replace(/\.md$/, '.svg'), mindmapToSvg(parseMindmap(body, effTitle))),
              },
            ]
          : [
              {
                label: 'In bản gọn',
                onSelect: () => {
                  const html = editorRef.current?.getHTML() ?? '';
                  if (!printNote(effTitle, html)) toast.error('Trình duyệt chặn cửa sổ in. Hãy cho phép cửa sổ bật lên.');
                },
              },
            ]),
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
          label: isDiagram ? 'Xoá sơ đồ' : 'Xoá ghi chú',
          danger: true,
          dividerBefore: true,
          onSelect: () => {
            flush();
            void trashWithUndo({ id: note.id, title: effTitle }).then((ok) => ok && router.push(href(isDiagram ? '/notes?view=diagram' : '/notes')));
          },
        },
      ];

  const mentionSourceText = isDiagram ? `${title}\n${mindmapPlainText(parseMindmap(body, title))}` : `${title}\n${body}`;

  return (
    <div>
      <div className={styles.crumb}>
        <Link href={href(isDiagram ? '/notes?view=diagram' : '/notes')}>{isDiagram ? 'Sơ đồ' : 'Ghi chú'}</Link>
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
          {isNew && !dirty
            ? isDiagram
              ? 'Đặt tên hoặc thêm nhánh để tự lưu'
              : 'Gõ để bắt đầu, tự lưu'
            : save === 'saving' || dirty
              ? 'Đang lưu…'
              : save === 'error'
                ? 'Chưa lưu được'
                : '● Đã lưu'}
        </span>
        {note && !isDiagram && currentSpaceId && reviewOn && (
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
        placeholder={isDiagram ? 'Tiêu đề sơ đồ' : isNew ? 'Tiêu đề ghi chú' : 'Tiêu đề'}
        autoFocus={isNew && !search.get('title')}
        onChange={(e) => setTitle(e.target.value)}
      />

      {/* Nguồn liên kết (chỉ hiện cho ghi chú/liên kết, không hiện cho sơ đồ) */}
      {note && !isDiagram && <NoteSource url={note.url ?? null} onSave={saveSource} />}

      {/* Liên kết 2 chiều với ghi chú khác, liên kết, sơ đồ khác, việc, sự kiện, bộ thẻ + nối trên Bản đồ */}
      {note && (
        <NoteLinks
          noteId={note.id}
          spaceId={currentSpaceId}
          onOpenNote={(oid) => router.push(href(`/notes/${oid}`))}
          onOpenTask={(tid) => setOpenTaskId(tid)}
          mapHref={href(`/map?from=${note.id}`)}
          text={mentionSourceText}
        />
      )}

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

      {isDiagram ? (
        <div className={styles.diagramLayout}>
          {editorKey ? <MindmapEditor key={editorKey} value={body} title={title} onChange={setBody} /> : <Skeleton height={480} />}
        </div>
      ) : (
        <div className={styles.layout}>
          <section className={styles.doc}>
            {editorKey ? (
              <NoteEditor key={editorKey} value={body} onChange={setBody} autoFocus={isNew && !!search.get('title')} onEditor={(e) => (editorRef.current = e)} />
            ) : (
              <Skeleton height={300} />
            )}
          </section>
        </div>
      )}

      {note && !isDiagram && currentSpaceId && reviewOn && cardsFrom !== null && (
        <NoteCards noteId={note.id} noteTitle={effTitle === UNTITLED_NOTE ? 'Thẻ ôn' : effTitle} spaceId={currentSpaceId} initialBack={cardsFrom} onClose={() => setCardsFrom(null)} />
      )}

      {openTaskId && (
        <ObjectDetailDrawer
          objectId={openTaskId}
          onClose={() => {
            setOpenTaskId(null);
            void qc.invalidateQueries({ queryKey: RELATIONS_QUERY_KEY });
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
