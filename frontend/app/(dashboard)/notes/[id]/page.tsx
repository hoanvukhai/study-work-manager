'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Archive, MoreHorizontal, Network, Trash2 } from 'lucide-react';
import { useObject, useObjects, useUpdateObject, useUpdateObjectLifecycle } from '@/hooks/useObjects';
import { useSpaces } from '@/hooks/useSpaces';
import { useToast } from '@/components/ui';
import { Skeleton } from '@/components/ui/Skeleton';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import LinkTextarea from '@/components/knowledge/LinkTextarea';
import MarkdownView from '@/components/knowledge/MarkdownView';
import LoopSection from '@/components/loop/LoopSection';
import SpawnDialog from '@/components/loop/SpawnDialog';
import NoteCards from '@/components/study/NoteCards';
import AttachmentsSection from '@/components/objects/AttachmentsSection';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import styles from './NotePage.module.css';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

/**
 * Trang ghi chú / tài liệu (spec/09 §5): nơi diễn ra phần "Tri". Tự lưu; bôi đen một đoạn để biến thành việc;
 * cột bên phải gom mọi thứ của vòng Tri–Hành (áp dụng, bài học, thẻ ôn, tệp).
 */
export default function NotePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const { data: note, isLoading, error } = useObject(id);
  const { data: allObjects = [] } = useObjects();
  const { data: spaces = [] } = useSpaces();
  const update = useUpdateObject({ reflectionMode: 'none' });
  const lifecycle = useUpdateObjectLifecycle();

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [mode, setMode] = useState<'edit' | 'view'>('view');
  const [save, setSave] = useState<SaveState>('idle');
  const [spawn, setSpawn] = useState<string | null>(null);
  const [selection, setSelection] = useState<{ text: string; x: number; y: number } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const loadedFor = useRef<string | null>(null);
  const server = useRef({ title: '', body: '' });
  const bodyRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Nạp một lần cho mỗi ghi chú (không ghi đè khi đang gõ)
  useEffect(() => {
    if (!note || loadedFor.current === note.id) return;
    loadedFor.current = note.id;
    setTitle(note.title);
    setBody(note.description ?? '');
    server.current = { title: note.title, body: note.description ?? '' };
    setMode(note.description ? 'view' : 'edit');
  }, [note]);

  const canEdit = note?.canEdit !== false;
  const dirty = !!note && (title.trim() !== server.current.title || body !== server.current.body);

  const flush = useCallback(() => {
    if (!note || !canEdit || !title.trim()) return;
    if (title.trim() === server.current.title && body === server.current.body) return;
    const payload = { title: title.trim(), description: body };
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
  }, [note, title, body, canEdit]);

  // Tự lưu sau 800ms ngừng gõ; lưu nốt khi rời trang
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(flush, 800);
    return () => clearTimeout(t);
  }, [dirty, title, body, flush]);
  const flushRef = useRef(flush);
  flushRef.current = flush;
  useEffect(() => () => flushRef.current(), []);

  const candidates = useMemo(() => allObjects.map((o) => ({ id: o.id, title: o.title, type: o.type })), [allObjects]);
  const resolve = useCallback((t: string) => candidates.find((c) => c.title.toLowerCase() === t.toLowerCase())?.id, [candidates]);

  // Bôi đen → nút nổi "＋ Tạo việc"
  const readSelection = useCallback(() => {
    const ta = textareaRef.current;
    let text = '';
    if (mode === 'edit' && ta && document.activeElement === ta) text = ta.value.slice(ta.selectionStart, ta.selectionEnd).trim();
    else text = window.getSelection()?.toString().trim() ?? '';
    if (!text || text.length < 2) return setSelection(null);
    const host = bodyRef.current?.getBoundingClientRect();
    if (!host) return;
    if (mode === 'edit') return setSelection({ text, x: 16, y: 8 });
    const r = window.getSelection()?.getRangeAt(0).getBoundingClientRect();
    if (!r) return;
    setSelection({ text, x: Math.max(8, r.left - host.left), y: r.bottom - host.top + 6 });
  }, [mode]);

  if (isLoading) return <Skeleton height={360} />;
  if (error || !note) {
    return (
      <div className={styles.missing}>
        <p>Không tìm thấy ghi chú này.</p>
        <Link href="/notes">← Về Ghi chú</Link>
      </div>
    );
  }
  if (note.type !== 'NOTE' && note.type !== 'REFERENCE') {
    router.replace(`/?open=${note.id}`);
    return null;
  }

  const firstSpace = note.spaceObjects?.[0]?.space;
  const spaceIds = note.spaceObjects?.map((s) => s.spaceId) ?? [];
  const cardsDirty = dirty;
  void spaces;

  return (
    <div>
      <div className={styles.crumb}>
        <Link href="/notes">Ghi chú</Link>
        {firstSpace && (
          <>
            <span>›</span>
            <Link href={`/spaces/${firstSpace.id}`}>
              {firstSpace.icon} {firstSpace.name}
            </Link>
          </>
        )}
        <span className={styles.grow} />
        <span className={`${styles.saveState} ${save === 'error' ? styles.saveErr : ''}`} aria-live="polite">
          {!canEdit ? 'Chỉ xem' : save === 'saving' || dirty ? 'Đang lưu…' : save === 'error' ? 'Chưa lưu được' : '● Đã lưu'}
        </span>
        <DropdownMenu
          trigger={
            <button type="button" className={styles.iconBtn} aria-label="Thêm tuỳ chọn">
              <MoreHorizontal size={18} />
            </button>
          }
          items={[
            { label: 'Xem trên bản đồ', icon: <Network size={14} />, onClick: () => router.push(`/notes?view=map`) },
            { label: 'Mở khung chi tiết (liên kết, không gian…)', icon: <MoreHorizontal size={14} />, onClick: () => setOpenId(note.id) },
            ...(note.isOwner !== false
              ? [
                  {
                    label: 'Lưu trữ',
                    icon: <Archive size={14} />,
                    onClick: () => lifecycle.mutate({ id: note.id, action: 'ARCHIVE' }, { onSuccess: () => router.push('/notes') }),
                  },
                  {
                    label: 'Bỏ vào Thùng rác',
                    icon: <Trash2 size={14} />,
                    danger: true,
                    onClick: () => lifecycle.mutate({ id: note.id, action: 'TRASH' }, { onSuccess: () => router.push('/notes') }),
                  },
                ]
              : []),
          ]}
        />
      </div>

      <input
        className={styles.titleInput}
        value={title}
        readOnly={!canEdit}
        maxLength={255}
        aria-label="Tiêu đề"
        placeholder="Tiêu đề"
        onChange={(e) => setTitle(e.target.value)}
      />
      {note.type === 'REFERENCE' && note.url && (
        <a className={styles.url} href={note.url} target="_blank" rel="noreferrer">
          🔗 {note.url}
        </a>
      )}

      <div className={styles.layout}>
        <section className={styles.doc} ref={bodyRef} onMouseUp={readSelection} onKeyUp={readSelection}>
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
              selfId={note.id}
              onOpen={(oid) => router.push(`/notes/${oid}`)}
              className={styles.editor}
              placeholder="Viết ghi chú ở đây… Dùng - [ ] cho danh sách việc, ## cho tiêu đề."
              textareaRef={textareaRef}
            />
          ) : body.trim() ? (
            <div className={styles.view}>
              <MarkdownView text={body} resolve={resolve} onOpen={(oid) => router.push(`/notes/${oid}`)} />
            </div>
          ) : (
            <p className={styles.emptyDoc}>Ghi chú còn trống. Bấm <strong>Soạn</strong> để bắt đầu viết.</p>
          )}

          {selection && canEdit && note.type === 'NOTE' && (
            <button
              type="button"
              className={styles.spawnFloat}
              style={{ left: selection.x, top: selection.y }}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setSpawn(selection.text);
                setSelection(null);
              }}
            >
              ＋ Tạo việc
            </button>
          )}
        </section>

        <aside className={styles.rail} aria-label="Vòng Tri–Hành">
          <LoopSection object={note} part="knowledge" onSelectObject={(oid) => (oid === note.id ? undefined : setOpenId(oid))} onSpawn={() => setSpawn('')} />
          {note.type === 'NOTE' && <NoteCards noteId={note.id} dirty={cardsDirty} />}
          <AttachmentsSection objectId={note.id} readOnly={!canEdit} />
        </aside>
      </div>

      {spawn !== null && (
        <SpawnDialog
          sourceId={note.id}
          sourceTitle={note.title}
          sourceType={note.type === 'REFERENCE' ? 'REFERENCE' : 'NOTE'}
          defaultSpaceIds={spaceIds}
          excerpt={spawn}
          onClose={() => setSpawn(null)}
        />
      )}
      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={(oid) => setOpenId(oid)} />}
    </div>
  );
}
