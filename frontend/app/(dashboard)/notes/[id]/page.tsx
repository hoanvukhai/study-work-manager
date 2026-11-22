'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { MoreHorizontal } from 'lucide-react';
import { OBJECTS_QUERY_KEY, useCopyWithUndo, useCreateObject, useMoveToSpaceWithUndo, useObject, useTrashWithUndo, useUpdateObject } from '@/hooks/useObjects';
import { useSpaces } from '@/hooks/useSpaces';
import { useScope } from '@/lib/scope-context';
import { useToast } from '@/components/ui';
import { Skeleton } from '@/components/ui/Skeleton';
import PopMenu, { type PopMenuItem } from '@/components/ui/PopMenu';
import MarkdownView from '@/components/knowledge/MarkdownView';
import NoteLinks from '@/components/knowledge/NoteLinks';
import { toggleStepAt } from '@/lib/steps';
import styles from './NotePage.module.css';
import { spaceUrl } from '@/lib/space-url';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

/** Trang của khu chứa từng loại mục (mở bằng `?open=`). */
const KHU_PAGE: Record<string, string> = { TASK: '/tasks', EVENT: '/calendar', REFERENCE: '/library' };

/** Tên lưu cho ghi chú chưa đặt tiêu đề; ô tiêu đề vẫn để trống. */
const UNTITLED = 'Ghi chú chưa đặt tên';

/**
 * Trang một ghi chú: chỉ để viết (QD-53). Tự lưu; ⋯ có Chuyển sang Không gian, Tạo bản sao ở, Xoá.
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
  const { data: spaces = [] } = useSpaces();
  const { spaceId: scopeId, space: scopeSpace, href } = useScope();
  const update = useUpdateObject();
  const create = useCreateObject();
  const trashWithUndo = useTrashWithUndo();
  const moveWithUndo = useMoveToSpaceWithUndo();
  const copyWithUndo = useCopyWithUndo();
  const creating = useRef(false);

  const [title, setTitle] = useState(() => (isNew ? (search.get('title') ?? '') : ''));
  const [body, setBody] = useState('');
  const [mode, setMode] = useState<'edit' | 'view'>(isNew ? 'edit' : 'view');
  const [save, setSave] = useState<SaveState>('idle');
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

  const effTitle = title.trim() || UNTITLED;
  const dirty = isNew ? !!title.trim() || !!body.trim() : !!note && (effTitle !== server.current.title || body !== server.current.body);

  const flush = useCallback(() => {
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
  }, [note, title, body, isNew, scopeId]);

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

  // Mở một ghi chú từ ngoài (hoặc từ Không gian khác) thì vào trong Không gian của chính nó (plan/14 §3.1)
  const ownSpaceId = note?.spaceObjects?.[0]?.space?.id;
  // Chỉ ghi chú có trang riêng. Việc, sự kiện, tài liệu mở khung chi tiết ở trang của khu chứa nó
  const elsewhere = note && note.type !== 'NOTE' ? (KHU_PAGE[note.type] ?? '/') : null;
  useEffect(() => {
    if (!note) return;
    if (elsewhere) router.replace(spaceUrl(ownSpaceId, `${elsewhere}?open=${note.id}`));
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

  const firstSpace = note?.spaceObjects?.[0]?.space ?? (isNew && scopeSpace ? { id: scopeSpace.id, name: scopeSpace.name, icon: scopeSpace.icon } : undefined);
  // ⋯: chuyển sang / tạo bản sao ở Không gian khác (giống Công việc, QD-46, QD-47)
  const currentSpaceId = note?.spaceObjects?.[0]?.space?.id;
  const otherSpaces = spaces.filter((sp) => sp.id !== currentSpaceId && !sp.archivedAt);
  const copyTargets = [...spaces.filter((sp) => sp.id === currentSpaceId), ...otherSpaces];
  const menuItems: PopMenuItem[] = !note
    ? []
    : [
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
        {note && <PopMenu label="Thêm tuỳ chọn" className={styles.iconBtn} icon={<MoreHorizontal size={18} />} items={menuItems} />}
      </div>

      <input
        className={styles.titleInput}
        value={title}
        maxLength={255}
        aria-label="Tiêu đề"
        placeholder={isNew ? 'Tiêu đề ghi chú' : 'Tiêu đề'}
        autoFocus={isNew && !search.get('title')}
        onChange={(e) => setTitle(e.target.value)}
      />

      {/* Liên kết tự đặt giữa các ghi chú (QD-54): bản đồ của khu Ghi chú vẽ các liên kết này */}
      {note && <NoteLinks noteId={note.id} spaceId={currentSpaceId} onOpen={(oid) => router.push(href(`/notes/${oid}`))} />}
      <div className={styles.layout}>
        <section className={styles.doc}>
          <div className={styles.docBar}>
            <div className={styles.seg} role="tablist" aria-label="Chế độ">
              <button type="button" role="tab" aria-selected={mode === 'view'} className={mode === 'view' ? styles.on : ''} onClick={() => setMode('view')}>
                Xem
              </button>
              <button type="button" role="tab" aria-selected={mode === 'edit'} className={mode === 'edit' ? styles.on : ''} onClick={() => setMode('edit')}>
                Soạn
              </button>
            </div>
          </div>

          {mode === 'edit' ? (
            <textarea
              ref={textareaRef}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className={styles.editor}
              aria-label="Nội dung ghi chú"
              placeholder="Viết ghi chú ở đây… Dùng - [ ] cho danh sách việc, ## cho tiêu đề."
            />
          ) : body.trim() ? (
            <div className={styles.view}>
              <MarkdownView text={body} onToggleStep={(line) => setBody((b) => toggleStepAt(b, line))} />
            </div>
          ) : (
            <p className={styles.emptyDoc}>Ghi chú còn trống. Bấm <strong>Soạn</strong> để bắt đầu viết.</p>
          )}
        </section>

      </div>

    </div>
  );
}
