'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Layers, MoreHorizontal, Redo2, RotateCcw, Trash2, Undo2 } from 'lucide-react';
import { OBJECTS_QUERY_KEY, useCopyWithUndo, useCreateObject, useDeleteObject, useMoveToSpaceWithUndo, useObject, useTrashWithUndo, useUpdateObject, useUpdateObjectLifecycle } from '@/hooks/useObjects';
import { trashDaysLeft } from '@/lib/objects-api';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useSpaces } from '@/hooks/useSpaces';
import SpacePickerList from '@/components/spaces/SpacePickerList';
import { useScope } from '@/lib/scope-context';
import { useToast } from '@/components/ui';
import { Skeleton } from '@/components/ui/Skeleton';
import PopMenu, { type PopMenuItem } from '@/components/ui/PopMenu';
import NoteEditor, { type EditorHistoryBridge } from '@/components/knowledge/NoteEditor';
import MindmapEditor from '@/components/knowledge/MindmapEditor';
import WhiteboardEditor from '@/components/knowledge/WhiteboardEditor';
import NoteLinks from '@/components/knowledge/NoteLinks';
import NoteSource from '@/components/knowledge/NoteSource';
import NoteCards from '@/components/knowledge/NoteCards';
import type { Editor } from '@tiptap/react';
import { extractToc } from '@/lib/toc';
import { downloadText, noteFileName, noteMarkdown, printNote } from '@/lib/note-export';
import { buildSourcesPatch, readNoteSources } from '@/lib/note-sources';
import { createDefaultMindmap, mindmapPlainText, mindmapToMarkdown, mindmapToSvg, parseMindmap, serializeMindmap } from '@/lib/mindmap';
import { createDefaultWhiteboard, parseWhiteboard, serializeWhiteboard, whiteboardPlainText, whiteboardToMarkdown, whiteboardToSvg } from '@/lib/whiteboard';
import { templateById, todayVN } from '@/lib/note-templates';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { useAiOptional } from '@/components/ai/AiProvider';
import { RELATIONS_QUERY_KEY, useCreateRelation } from '@/hooks/useRelations';
import styles from './NotePage.module.css';
import { spaceUrl } from '@/lib/space-url';
import { featureOn } from '@/lib/features';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

const KHU_PAGE: Record<string, string> = { TASK: '/tasks', EVENT: '/calendar' };
const UNTITLED_NOTE = 'Ghi chú chưa đặt tên';
const UNTITLED_DIAGRAM = 'Sơ đồ chưa đặt tên';
const UNTITLED_BOARD = 'Bảng vẽ chưa đặt tên';
const FOR_NOUN: Record<string, string> = { TASK: 'việc', EVENT: 'sự kiện', DECK: 'bộ thẻ' };

export default function NotePage() {
  const params = useParams<{ id: string }>();
  const pathname = usePathname();
  const search = useSearchParams();
  const id = decodeURIComponent(/^\/notes\/([^/]+)/.exec(pathname)?.[1] ?? params.id);
  const isNew = id === 'new';
  const router = useRouter();
  const toast = useToast();
  const qc = useQueryClient();
  const { data: note, isLoading, error } = useObject(isNew ? '' : id);
  const ai = useAiOptional();
  const aiRef = useRef(ai);
  aiRef.current = ai;
  useEffect(() => {
    if (!aiRef.current || !note?.id) return;
    const diag = Boolean(note.metadata && typeof note.metadata === 'object' && (note.metadata as Record<string, unknown>).kind === 'diagram');
    aiRef.current.setActiveObject({ id: note.id, type: 'NOTE', title: note.title || 'Ghi chú chưa đặt tên', isDiagram: diag });
    return () => aiRef.current?.setActiveObject(null);
  }, [note?.id, note?.title, note?.metadata]);
  const { data: spaces = [] } = useSpaces();
  const { spaceId: scopeId, space: scopeSpace, href } = useScope();
  const update = useUpdateObject();
  const create = useCreateObject();
  const lifecycleMut = useUpdateObjectLifecycle();
  const deleteMut = useDeleteObject();
  const trashWithUndo = useTrashWithUndo();
  const [confirmPurge, setConfirmPurge] = useState(false);
  const moveWithUndo = useMoveToSpaceWithUndo();
  const copyWithUndo = useCopyWithUndo();
  const createRel = useCreateRelation();
  const creating = useRef(false);

  const newDiagramFlag = useRef(isNew && search.get('kind') === 'diagram').current;
  const newDiagramMode = useRef<'mindmap' | 'whiteboard'>(search.get('mode') === 'whiteboard' ? 'whiteboard' : 'mindmap').current;
  const noteMeta = note?.metadata && typeof note.metadata === 'object' ? (note.metadata as Record<string, unknown>) : undefined;
  const isDiagram = isNew ? newDiagramFlag : noteMeta?.kind === 'diagram';
  const diagramType: 'mindmap' | 'whiteboard' = isNew
    ? newDiagramMode
    : noteMeta?.diagramType === 'whiteboard'
      ? 'whiteboard'
      : 'mindmap';
  const untitledLabel = !isDiagram ? UNTITLED_NOTE : diagramType === 'whiteboard' ? UNTITLED_BOARD : UNTITLED_DIAGRAM;

  const forId = useRef(isNew ? search.get('for') : null).current;
  const { data: forItem } = useObject(forId ?? '');

  const tpl = useRef(isNew && !newDiagramFlag ? templateById(search.get('tpl')) : undefined).current;
  const initialDiagramBody = useRef(
    newDiagramFlag
      ? newDiagramMode === 'whiteboard'
        ? serializeWhiteboard(createDefaultWhiteboard())
        : serializeMindmap(createDefaultMindmap(search.get('title') || 'Chủ đề chính'))
      : '',
  ).current;

  const [title, setTitle] = useState(() => (isNew ? (search.get('title') ?? tpl?.title(todayVN()) ?? '') : ''));
  const [body, setBody] = useState(() => (isNew ? (newDiagramFlag ? initialDiagramBody : (tpl?.body ?? '')) : ''));
  const [editorKey, setEditorKey] = useState<string | null>(isNew ? 'new' : null);
  const [readyId, setReadyId] = useState<string | null>(null);
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [save, setSave] = useState<SaveState>('idle');
  const [cardsFrom, setCardsFrom] = useState<string | null>(null);
  const [editorHistory, setEditorHistory] = useState<EditorHistoryBridge | null>(null);
  const historyRef = useRef<EditorHistoryBridge | null>(null);
  historyRef.current = editorHistory;
  const loadedFor = useRef<string | null>(null);
  const editorRef = useRef<Editor | null>(null);
  const server = useRef({ title: '', body: '' });

  // Hỗ trợ Ctrl+Z / Ctrl+Y cho Sơ đồ tư duy & Bảng vẽ ngay cả khi người dùng chưa bấm focus vào khung vẽ
  useEffect(() => {
    if (!isDiagram) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || !(e.ctrlKey || e.metaKey) || e.altKey) return;
      const el = e.target;
      if (el instanceof HTMLElement && (el.isContentEditable || el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT')) return;
      if (document.querySelector('[data-modal-dialog="true"], [role="alertdialog"]')) return;
      const k = e.key.toLowerCase();
      const isUndo = k === 'z' && !e.shiftKey;
      const isRedo = (k === 'z' && e.shiftKey) || (k === 'y' && !e.shiftKey && !e.metaKey);
      if (!isUndo && !isRedo) return;
      const h = historyRef.current;
      if (!h) return;
      e.preventDefault();
      if (isUndo && h.canUndo) h.undo();
      else if (isRedo && h.canRedo) h.redo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isDiagram]);

  // Khi Trợ lý AI «Chèn nối vào bài đang mở», cập nhật ngay nội dung trình soạn để không bị autosave cũ ghi đè
  useEffect(() => {
    if (!note?.id) return;
    const onExternalUpdate = (ev: Event) => {
      const detail = (ev as CustomEvent<{ id?: string; body?: string }>).detail;
      if (!detail || detail.id !== note.id || typeof detail.body !== 'string') return;
      server.current.body = detail.body;
      setBody(detail.body);
      setEditorKey(`${note.id}:${Date.now()}`);
    };
    window.addEventListener('orbit:note-external-update', onExternalUpdate);
    return () => window.removeEventListener('orbit:note-external-update', onExternalUpdate);
  }, [note?.id]);

  useEffect(() => {
    if (!note || loadedFor.current === note.id) return;
    loadedFor.current = note.id;
    const meta = note.metadata && typeof note.metadata === 'object' ? (note.metadata as Record<string, unknown>) : undefined;
    const isDiag = meta?.kind === 'diagram';
    const untitled = !isDiag ? UNTITLED_NOTE : meta?.diagramType === 'whiteboard' ? UNTITLED_BOARD : UNTITLED_DIAGRAM;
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
          ...(newDiagramFlag && { metadata: { kind: 'diagram', diagramType: newDiagramMode } }),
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
    if (!note || readyId !== note.id || note.lifecycle === 'TRASH') return;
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
  }, [note, readyId, title, body, isNew, newDiagramFlag, newDiagramMode, initialDiagramBody, scopeId]);

  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(flush, 800);
    return () => clearTimeout(t);
  }, [dirty, title, body, flush]);
  const flushRef = useRef(flush);
  flushRef.current = flush;
  useEffect(() => () => flushRef.current(), []);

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
  if (note && note.lifecycle === 'TRASH') {
    const days = trashDaysLeft(note.deletedAt);
    const kindWord = isDiagram ? (diagramType === 'whiteboard' ? 'Bảng vẽ' : 'Sơ đồ tư duy') : 'Ghi chú';
    return (
      <div className={`${styles.page} ${styles.pageDoc}`}>
        <header className={styles.topBar}>
          <div className={styles.crumbLeft}>
            <Link href={href(isDiagram ? '/notes?view=diagram' : '/notes')} className={styles.backLink}>
              <ArrowLeft size={14} aria-hidden="true" />
              <span>{isDiagram ? 'Sơ đồ' : 'Ghi chú'}</span>
            </Link>
          </div>
        </header>
        <div className={styles.docViewport}>
          <div className={styles.trashedBox} role="status" aria-label="Mục đang ở Thùng rác">
            <span className={styles.trashedIcon} aria-hidden="true">
              <Trash2 size={24} />
            </span>
            <h1 className={styles.trashedTitle}>{kindWord} này đang ở Thùng rác</h1>
            <p className={styles.trashedName}>«{note.title}»</p>
            <p className={styles.trashedDesc}>
              {days === 0 ? 'Sẽ tự xoá hẳn trong hôm nay.' : `Còn ${days} ngày trước khi tự xoá vĩnh viễn.`} Khôi phục để tiếp tục chỉnh sửa và tự động nối lại các liên kết cũ trên Bản đồ và Công việc.
            </p>
            <div className={styles.trashedActions}>
              <Button
                variant="primary"
                size="sm"
                loading={lifecycleMut.isPending}
                onClick={() =>
                  lifecycleMut.mutate(
                    { id: note.id, action: 'RESTORE' },
                    {
                      onSuccess: () => toast.success(`Đã khôi phục «${note.title}» cùng các liên kết cũ`),
                      onError: (e) => toast.error(e instanceof Error ? e.message : 'Không khôi phục được'),
                    },
                  )
                }
              >
                <RotateCcw size={14} /> Khôi phục ngay
              </Button>
              <Button
                variant="outline"
                size="sm"
                style={{ color: 'var(--danger)' }}
                onClick={() => setConfirmPurge(true)}
              >
                <Trash2 size={14} /> Xoá vĩnh viễn
              </Button>
              <Link href={href(isDiagram ? '/notes?view=diagram' : '/notes')} className={styles.trashedBackLink}>
                ← Về danh sách
              </Link>
            </div>
          </div>
        </div>
        <ConfirmDialog
          isOpen={confirmPurge}
          title="Xoá vĩnh viễn mục này?"
          message={`«${note.title}» và mọi đường nối tới nó sẽ bị xoá hoàn toàn, không thể khôi phục. Thẻ ôn tập đã tạo vẫn được giữ lại trong Bộ thẻ.`}
          confirmLabel="Xoá vĩnh viễn"
          cancelLabel="Hủy"
          variant="danger"
          onConfirm={() => {
            deleteMut.mutate(note.id, {
              onSuccess: () => {
                setConfirmPurge(false);
                toast.success(`Đã xoá vĩnh viễn «${note.title}»`);
                router.push(href(isDiagram ? '/notes?view=diagram' : '/notes'));
              },
              onError: () => toast.error('Không thể xoá vĩnh viễn'),
            });
          }}
          onCancel={() => setConfirmPurge(false)}
        />
      </div>
    );
  }

  const noteSources = note && !isDiagram ? readNoteSources(note.url, note.metadata) : [];

  const saveSources = (nextSources: string[]) =>
    new Promise<boolean>((resolve) => {
      if (!note) return resolve(false);
      const prevSources = readNoteSources(note.url, note.metadata);
      const patch = buildSourcesPatch(nextSources, note.metadata);
      update.mutate(
        { id: note.id, payload: patch },
        {
          onSuccess: () => {
            resolve(true);
            if (nextSources.length < prevSources.length) {
              toast.success('Đã bỏ nguồn của ghi chú', {
                undoText: 'Hoàn tác',
                onUndo: () => update.mutate({ id: note.id, payload: buildSourcesPatch(prevSources, note.metadata) }),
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

  const currentSpaceId = note?.spaceObjects?.[0]?.space?.id;
  const targetSpaceId = currentSpaceId ?? scopeId;

  /** Tạo Công việc trực tiếp từ một nhánh Sơ đồ tư duy và tự nối 2 chiều với sơ đồ. */
  const createTaskFromBranch = async (branchText: string) => {
    if (!targetSpaceId || !branchText.trim()) return;
    try {
      const task = await create.mutateAsync({ type: 'TASK', title: branchText.trim(), spaceId: targetSpaceId });
      if (note?.id) {
        await createRel.mutateAsync({ fromObjectId: note.id, toObjectId: task.id, relationType: 'RELATES_TO' });
        toast.success(`Đã tạo việc «${task.title}» và nối với sơ đồ`);
      } else {
        toast.success(`Đã tạo việc «${task.title}» trong Không gian`);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không tạo được việc từ nhánh');
    }
  };

  const toc = isDiagram ? [] : extractToc(body);
  const goHeading = (index: number) => {
    const el = editorRef.current?.view.dom.querySelectorAll('h1, h2, h3')[index];
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const firstSpace = note?.spaceObjects?.[0]?.space ?? (isNew && scopeSpace ? { id: scopeSpace.id, name: scopeSpace.name, icon: scopeSpace.icon } : undefined);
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
            const md = isDiagram
              ? diagramType === 'whiteboard'
                ? whiteboardToMarkdown(parseWhiteboard(body), effTitle)
                : mindmapToMarkdown(parseMindmap(body, effTitle))
              : noteMarkdown(effTitle, body, noteSources);
            downloadText(noteFileName(effTitle), md);
          },
        },
        ...(isDiagram
          ? [
              {
                label: 'Tải ảnh (.svg)',
                onSelect: () => {
                  const svg =
                    diagramType === 'whiteboard'
                      ? whiteboardToSvg(parseWhiteboard(body))
                      : mindmapToSvg(parseMindmap(body, effTitle));
                  downloadText(noteFileName(effTitle).replace(/\.md$/, '.svg'), svg);
                },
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
        {
          label: 'Chuyển sang Không gian',
          dividerBefore: true,
          disabled: otherSpaces.length === 0,
          hint: otherSpaces.length === 0 ? 'chưa có' : undefined,
          submenuTitle: 'Chuyển sang Không gian',
          submenuRender:
            otherSpaces.length > 0
              ? (close) => (
                  <SpacePickerList
                    spaces={otherSpaces}
                    ariaLabelPrefix="Chuyển sang"
                    onSelect={(sp) => {
                      close();
                      flush();
                      if (currentSpaceId) void moveWithUndo({ id: note.id, title: effTitle, fromSpaceId: currentSpaceId }, sp);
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
              pinFirstId={currentSpaceId}
              ariaLabelPrefix="Tạo bản sao ở"
              hintFor={(sp) => (sp.id === currentSpaceId ? 'đang ở đây' : undefined)}
              onSelect={(sp) => {
                close();
                flush();
                void copyWithUndo({ id: note.id, title: effTitle }, sp, (cid) => router.push(spaceUrl(sp.id, `/notes/${cid}`)));
              }}
            />
          ),
        },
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

  const mentionSourceText = isDiagram
    ? `${title}\n${diagramType === 'whiteboard' ? whiteboardPlainText(parseWhiteboard(body)) : mindmapPlainText(parseMindmap(body, title))}`
    : `${title}\n${body}`;

  return (
    <div className={`${styles.page} ${isDiagram ? styles.pageDiagram : styles.pageDoc}`}>
      <header className={styles.topBar}>
        <div className={styles.crumbLeft}>
          <Link href={href(isDiagram ? '/notes?view=diagram' : '/notes')} className={styles.backLink}>
            <ArrowLeft size={14} aria-hidden="true" />
            <span>{isDiagram ? 'Sơ đồ' : 'Ghi chú'}</span>
          </Link>
          {firstSpace && (
            <>
              <span className={styles.crumbSep}>›</span>
              <Link href={spaceUrl(firstSpace.id)} className={styles.spaceCrumb}>
                <span>{firstSpace.icon}</span>
                <span>{firstSpace.name}</span>
              </Link>
            </>
          )}
        </div>

        <div className={styles.crumbRight}>
          {editorKey && (
            <div className={styles.historyGroup} role="group" aria-label="Hoàn tác soạn thảo">
              <button
                type="button"
                className={styles.historyBtn}
                disabled={!editorHistory?.canUndo}
                aria-label="Hoàn tác (Ctrl+Z)"
                title="Hoàn tác (Ctrl+Z)"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editorHistory?.undo()}
              >
                <Undo2 size={15} />
              </button>
              <button
                type="button"
                className={styles.historyBtn}
                disabled={!editorHistory?.canRedo}
                aria-label="Làm lại (Ctrl+Y)"
                title="Làm lại (Ctrl+Y)"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editorHistory?.redo()}
              >
                <Redo2 size={15} />
              </button>
            </div>
          )}
          <span className={`${styles.saveState} ${save === 'error' ? styles.saveErr : ''}`} aria-live="polite">
            {isNew && !dirty
              ? isDiagram
                ? 'Đặt tên hoặc chỉnh sửa để tự lưu'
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
              <span>Tạo thẻ</span>
            </button>
          )}
          {note && <PopMenu label="Thêm tuỳ chọn" className={styles.iconBtn} icon={<MoreHorizontal size={18} />} items={menuItems} />}
        </div>
      </header>

      {isDiagram ? (
        <div className={styles.diagramStage}>
          <div className={styles.diagramMetaBand}>
            {forId && forItem && forItem.type !== 'NOTE' && (
              <p className={styles.forBar}>
                <span>
                  Ghi chú này nối với {FOR_NOUN[forItem.type] ?? 'mục'} «{forItem.title}»
                </span>
                <Link
                  href={spaceUrl(
                    forItem.spaceObjects?.[0]?.spaceId ?? scopeId,
                    forItem.type === 'DECK' ? `/review/decks/${forItem.id}` : `${KHU_PAGE[forItem.type] ?? '/tasks'}?open=${forItem.id}`,
                  )}
                >
                  ← Về {FOR_NOUN[forItem.type] ?? 'mục'}
                </Link>
              </p>
            )}
            <div className={styles.diagramHeadRow}>
              <input
                className={styles.diagramTitleInput}
                value={title}
                maxLength={255}
                aria-label="Tiêu đề"
                placeholder={diagramType === 'whiteboard' ? 'Tiêu đề bảng vẽ' : 'Tiêu đề sơ đồ'}
                autoFocus={isNew && !search.get('title')}
                onChange={(e) => setTitle(e.target.value)}
              />
              {note && (
                <div className={styles.diagramLinksInline}>
                  <NoteLinks
                    noteId={note.id}
                    spaceId={currentSpaceId}
                    onOpenNote={(oid) => router.push(href(`/notes/${oid}`))}
                    onOpenTask={(tid) => setOpenTaskId(tid)}
                    mapHref={href(`/map?from=${note.id}`)}
                    text={mentionSourceText}
                  />
                </div>
              )}
            </div>
          </div>

          <div className={styles.diagramLayout}>
            {editorKey ? (
              diagramType === 'whiteboard' ? (
                <WhiteboardEditor
                  key={editorKey}
                  value={body}
                  title={title}
                  onChange={setBody}
                  onCreateTaskFromShape={(shapeText) => void createTaskFromBranch(shapeText)}
                  onHistoryChange={setEditorHistory}
                />
              ) : (
                <MindmapEditor
                  key={editorKey}
                  value={body}
                  title={title}
                  onChange={setBody}
                  onCreateTaskFromBranch={(branchText) => void createTaskFromBranch(branchText)}
                  onHistoryChange={setEditorHistory}
                />
              )
            ) : (
              <Skeleton height={480} />
            )}
          </div>
        </div>
      ) : (
        <div className={styles.docViewport}>
          <article className={styles.paper}>
            <div className={styles.paperHead}>
              {forId && forItem && forItem.type !== 'NOTE' && (
                <p className={styles.forBar}>
                  <span>
                    Ghi chú này nối với {FOR_NOUN[forItem.type] ?? 'mục'} «{forItem.title}»
                  </span>
                  <Link
                    href={spaceUrl(
                      forItem.spaceObjects?.[0]?.spaceId ?? scopeId,
                      forItem.type === 'DECK' ? `/review/decks/${forItem.id}` : `${KHU_PAGE[forItem.type] ?? '/tasks'}?open=${forItem.id}`,
                    )}
                  >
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

              {note && (
                <div className={styles.metaZone}>
                  <NoteSource sources={noteSources} onSave={saveSources} />
                  <NoteLinks
                    noteId={note.id}
                    spaceId={currentSpaceId}
                    onOpenNote={(oid) => router.push(href(`/notes/${oid}`))}
                    onOpenTask={(tid) => setOpenTaskId(tid)}
                    mapHref={href(`/map?from=${note.id}`)}
                    text={mentionSourceText}
                  />
                </div>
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
            </div>

            <section className={styles.doc}>
              {editorKey ? (
                <NoteEditor
                  key={editorKey}
                  value={body}
                  onChange={setBody}
                  autoFocus={isNew && !!search.get('title')}
                  onEditor={(e) => (editorRef.current = e)}
                  onHistoryChange={setEditorHistory}
                />
              ) : (
                <Skeleton height={300} />
              )}
            </section>
          </article>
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
