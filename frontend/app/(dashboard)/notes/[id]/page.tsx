'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Archive, MoreHorizontal, Network, Trash2 } from 'lucide-react';
import { OBJECTS_QUERY_KEY, useCreateObject, useObject, useObjects, useUpdateObject, useUpdateObjectLifecycle } from '@/hooks/useObjects';
import { useSpaces } from '@/hooks/useSpaces';
import { useScope } from '@/lib/scope-context';
import { featureOn } from '@/lib/features';
import { useUpdateSpace } from '@/hooks/useSpaces';
import { useToast } from '@/components/ui';
import { Skeleton } from '@/components/ui/Skeleton';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import LinkTextarea from '@/components/knowledge/LinkTextarea';
import MarkdownView from '@/components/knowledge/MarkdownView';
import NoteCards from '@/components/study/NoteCards';
import AttachmentsSection from '@/components/objects/AttachmentsSection';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import styles from './NotePage.module.css';
import { spaceUrl } from '@/lib/space-url';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

/** Trang của khu chứa từng loại mục (mở bằng `?open=`). */
const KHU_PAGE: Record<string, string> = { TASK: '/tasks', EVENT: '/calendar', REFERENCE: '/library' };

/** Tên lưu cho ghi chú chưa đặt tiêu đề; ô tiêu đề vẫn để trống. */
const UNTITLED = 'Ghi chú chưa đặt tên';

/**
 * Trang một ghi chú. Tự lưu; cột bên phải gom thẻ ôn và tệp đính kèm của ghi chú.
 * `/notes/new` (plan/12 «Thêm theo khu»): trang viết mới, chưa có gì trên máy chủ; gõ chữ đầu tiên thì tạo ghi chú rồi
 * đổi đường dẫn sang `/notes/<id>` mà không tải lại trang. Để trống rồi rời đi thì không có gì được lưu.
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
  const { data: allObjects = [] } = useObjects();
  const { data: spaces = [] } = useSpaces();
  const { spaceId: scopeId, space: scopeSpace, href } = useScope();
  const updateSpace = useUpdateSpace();
  const update = useUpdateObject();
  const create = useCreateObject();
  const lifecycle = useUpdateObjectLifecycle();
  const creating = useRef(false);

  const [title, setTitle] = useState(() => (isNew ? (search.get('title') ?? '') : ''));
  const [body, setBody] = useState('');
  const [mode, setMode] = useState<'edit' | 'view'>(isNew ? 'edit' : 'view');
  const [save, setSave] = useState<SaveState>('idle');
  const [openId, setOpenId] = useState<string | null>(null);
  const loadedFor = useRef<string | null>(null);
  const server = useRef({ title: '', body: '' });
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Nạp một lần cho mỗi ghi chú (không ghi đè khi đang gõ)
  useEffect(() => {
    if (!note || loadedFor.current === note.id) return;
    loadedFor.current = note.id;
    setTitle(note.title === UNTITLED ? '' : note.title);
    setBody(note.description ?? '');
    server.current = { title: note.title, body: note.description ?? '' };
    setMode(note.description ? 'view' : 'edit');
  }, [note]);

  const canEdit = isNew ? !!scopeSpace && scopeSpace.role !== 'VIEWER' : note?.canEdit !== false;
  const effTitle = title.trim() || UNTITLED;
  const dirty = isNew ? !!title.trim() || !!body.trim() : !!note && (effTitle !== server.current.title || body !== server.current.body);

  const flush = useCallback(() => {
    if (!canEdit) return;
    if (isNew) {
      // Ghi chú mới: tạo một lần khi đã có chữ
      if (creating.current || !scopeId || (!title.trim() && !body.trim())) return;
      creating.current = true;
      const payload = { title: effTitle, description: body };
      setSave('saving');
      create.mutate(
        { type: 'NOTE', title: payload.title, description: payload.description, spaceId: scopeId },
        {
          onSuccess: (created) => {
            qc.setQueryData([...OBJECTS_QUERY_KEY, created.id], created);
            loadedFor.current = created.id;
            server.current = { title: payload.title, body: payload.description };
            setSave('saved');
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
    if (!note) return;
    if (effTitle === server.current.title && body === server.current.body) return;
    const payload = { title: effTitle, description: body };
    setSave('saving');
    update.mutate(
      { id: note.id, payload },
      {
        onSuccess: () => {
          server.current = { title: payload.title, body: payload.description };
          setSave('saved');
        },
        onError: (e) => {
          setSave('error');
          toast.error(e instanceof Error ? e.message : 'Không lưu được');
        },
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note, title, body, canEdit, isNew, scopeId]);

  // Tự lưu sau 800ms ngừng gõ; lưu nốt khi rời trang
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(flush, 800);
    return () => clearTimeout(t);
  }, [dirty, title, body, flush]);
  const flushRef = useRef(flush);
  flushRef.current = flush;
  useEffect(() => () => flushRef.current(), []);

  // Mở từ Thêm nhanh đã có tên: con trỏ vào phần nội dung luôn (một lần, khi khung viết đã hiện)
  const focusedOnce = useRef(false);
  useEffect(() => {
    if (focusedOnce.current || !isNew || !scopeSpace) return;
    focusedOnce.current = true;
    if (search.get('title')) textareaRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNew, scopeSpace]);

  const candidates = useMemo(() => allObjects.map((o) => ({ id: o.id, title: o.title, type: o.type })), [allObjects]);
  const resolve = useCallback((t: string) => candidates.find((c) => c.title.toLowerCase() === t.toLowerCase())?.id, [candidates]);

  // Mở một ghi chú từ ngoài (hoặc từ Không gian khác) thì vào trong Không gian của chính nó (plan/14 §3.1)
  const ownSpaceId = note?.spaceObjects?.[0]?.space?.id;
  // Chỉ ghi chú có trang riêng. Việc, sự kiện, tài liệu mở khung chi tiết ở trang của khu chứa nó
  const elsewhere = note && note.type !== 'NOTE' ? (KHU_PAGE[note.type] ?? '/') : null;
  useEffect(() => {
    if (!note) return;
    if (elsewhere) router.replace(spaceUrl(ownSpaceId, `${elsewhere}?open=${note.id}`));
    else if (ownSpaceId && scopeId !== ownSpaceId) router.replace(spaceUrl(ownSpaceId, `/notes/${id}`));
  }, [note, elsewhere, ownSpaceId, scopeId, id, router]);
  // Liên kết [[…]] trong ghi chú: tới ghi chú khác thì sang trang của nó, tới mục khác thì mở khung chi tiết
  const openLinked = (oid: string) => {
    const t = candidates.find((c) => c.id === oid)?.type;
    if (t && t !== 'NOTE') setOpenId(oid);
    else router.push(href(`/notes/${oid}`));
  };

  if (isNew && scopeId && !scopeSpace) return <Skeleton height={360} />;
  if (isNew && (!scopeId || !canEdit)) {
    return (
      <div className={styles.missing}>
        <p>{!scopeId ? 'Vào một Không gian để viết ghi chú.' : 'Bạn chỉ có quyền xem Không gian này.'}</p>
        <Link href={scopeId ? href('/notes') : '/spaces'}>{scopeId ? '← Về Ghi chú' : 'Mở trang Không gian →'}</Link>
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

  const firstSpace = note?.spaceObjects?.[0]?.space ?? (isNew && scopeSpace ? { id: scopeSpace.id, name: scopeSpace.name, icon: scopeSpace.icon } : undefined);
  const cardsDirty = dirty;
  const noteSpace = spaces.find((sp) => sp.id === firstSpace?.id);
  const reviewOn = featureOn(noteSpace?.settings, 'enableReview');
  const isSpaceOwner = !noteSpace?.role || noteSpace.role === 'OWNER';
  const hasCardLines = /^.+\s::\s.+$/m.test(body);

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
          {!canEdit ? 'Chỉ xem' : isNew && !dirty ? 'Gõ để bắt đầu, tự lưu' : save === 'saving' || dirty ? 'Đang lưu…' : save === 'error' ? 'Chưa lưu được' : '● Đã lưu'}
        </span>
        {note && (
        <DropdownMenu
          trigger={
            <button type="button" className={styles.iconBtn} aria-label="Thêm tuỳ chọn">
              <MoreHorizontal size={18} />
            </button>
          }
          items={[
            { label: 'Xem trên bản đồ', icon: <Network size={14} />, onClick: () => router.push(href('/notes?view=map')) },
            { label: 'Mở khung chi tiết (liên kết, không gian…)', icon: <MoreHorizontal size={14} />, onClick: () => setOpenId(note.id) },
            ...(note.isOwner !== false
              ? [
                  {
                    label: 'Lưu trữ',
                    icon: <Archive size={14} />,
                    onClick: () => lifecycle.mutate({ id: note.id, action: 'ARCHIVE' }, { onSuccess: () => router.push(href('/notes')) }),
                  },
                  {
                    label: 'Bỏ vào Thùng rác',
                    icon: <Trash2 size={14} />,
                    danger: true,
                    onClick: () => lifecycle.mutate({ id: note.id, action: 'TRASH' }, { onSuccess: () => router.push(href('/notes')) }),
                  },
                ]
              : []),
          ]}
        />
        )}
      </div>

      <input
        className={styles.titleInput}
        value={title}
        readOnly={!canEdit}
        maxLength={255}
        aria-label="Tiêu đề"
        placeholder={isNew ? 'Tiêu đề ghi chú' : 'Tiêu đề'}
        autoFocus={isNew && !search.get('title')}
        onChange={(e) => setTitle(e.target.value)}
      />

      <div className={styles.layout}>
        <section className={styles.doc}>
          <div className={styles.docBar}>
            <div className={styles.seg} role="tablist" aria-label="Chế độ">
              <button type="button" role="tab" aria-selected={mode === 'view'} className={mode === 'view' ? styles.on : ''} onClick={() => setMode('view')}>
                Xem
              </button>
              {canEdit && (
                <button type="button" role="tab" aria-selected={mode === 'edit'} className={mode === 'edit' ? styles.on : ''} onClick={() => setMode('edit')}>
                  Soạn
                </button>
              )}
            </div>
            <span className={styles.tip}>Bôi đen một câu để biến nó thành việc · gõ <code>[[</code> để nhắc tới ghi chú khác · <code>Hỏi :: Đáp</code> thành thẻ ôn</span>
          </div>

          {mode === 'edit' && canEdit ? (
            <LinkTextarea
              value={body}
              onChange={setBody}
              candidates={candidates}
              selfId={note?.id}
              onOpen={openLinked}
              className={styles.editor}
              placeholder="Viết ghi chú ở đây… Dùng - [ ] cho danh sách việc, ## cho tiêu đề."
              textareaRef={textareaRef}
            />
          ) : body.trim() ? (
            <div className={styles.view}>
              <MarkdownView text={body} resolve={resolve} onOpen={openLinked} />
            </div>
          ) : (
            <p className={styles.emptyDoc}>Ghi chú còn trống. Bấm <strong>Soạn</strong> để bắt đầu viết.</p>
          )}
        </section>

        {note && (
        <aside className={styles.rail} aria-label="Thẻ ôn và tệp đính kèm">
          {note.type === 'NOTE' && reviewOn && <NoteCards noteId={note.id} dirty={cardsDirty} />}
          {note.type === 'NOTE' && !reviewOn && hasCardLines && (
            <div className={styles.hintBox}>
              Ghi chú có dòng «Hỏi :: Đáp». Bật Học tập để ôn các thẻ này.
              {isSpaceOwner && noteSpace && (
                <button
                  type="button"
                  className={styles.hintBtn}
                  disabled={updateSpace.isPending}
                  onClick={() => updateSpace.mutate({ id: noteSpace.id, payload: { settings: { enableReview: true } } }, { onSuccess: () => toast.success('Đã bật Học tập') })}
                >
                  Bật Học tập
                </button>
              )}
            </div>
          )}
          <AttachmentsSection objectId={note.id} readOnly={!canEdit} />
        </aside>
        )}
      </div>

      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={(oid) => setOpenId(oid)} />}
    </div>
  );
}
