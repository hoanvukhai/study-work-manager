'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Button, Dialog, useToast } from '@/components/ui';
import LinkTextarea from '@/components/knowledge/LinkTextarea';
import { useCreateReflection, useLoopInfo, useUndoReflection } from '@/hooks/useLoop';
import { useObject, useObjects } from '@/hooks/useObjects';
import { getObjects } from '@/lib/objects-api';
import type { ReflectDialogState } from './ReflectionProvider';
import { AiLessonButton } from './AiAssist';
import styles from './Loop.module.css';

const LESSON_MAX = 5000;
const PLACEHOLDERS = [
  'Điều gì đã xảy ra, điều gì hiệu quả?',
  'Vì sao? Điều đó có ý nghĩa gì?',
  'Lần sau bạn sẽ làm khác thế nào?',
];

type Target = 'SOURCE' | 'OTHER' | 'NEW';
const draftKey = (id: string) => `reflect-draft:${id}`;

function readDraft(id: string): string {
  try {
    return sessionStorage.getItem(draftKey(id)) ?? '';
  } catch {
    return '';
  }
}
function writeDraft(id: string, text: string) {
  try {
    if (text) sessionStorage.setItem(draftKey(id), text);
    else sessionStorage.removeItem(draftKey(id));
  } catch {
    /* sessionStorage có thể bị chặn */
  }
}

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

const NOUN: Record<string, string> = { TASK: 'việc', EVENT: 'sự kiện', REFERENCE: 'tài liệu' };

export default function ReflectDialog({ state, onClose }: { state: ReflectDialogState; onClose: (reason: 'later' | 'done') => void }) {
  const router = useRouter();
  const toast = useToast();
  const create = useCreateReflection();
  const undo = useUndoReflection();
  const { data: obj } = useObject(state.objectId);
  const { data: info } = useLoopInfo(state.objectId);
  const { data: all } = useObjects();

  const sources = useMemo(() => {
    const list = (info?.experience?.spawnedFrom ?? []).filter((s) => s.object.type === 'NOTE').map((s) => ({ id: s.object.id, title: s.object.title }));
    if (list.length === 0 && state.suggestion.kind === 'APPEND_SOURCE') list.push({ id: state.suggestion.noteId, title: state.suggestion.noteTitle });
    return list;
  }, [info, state.suggestion]);

  const [text, setText] = useState(() => readDraft(state.objectId));
  const [includeNotes, setIncludeNotes] = useState(false);
  const [target, setTarget] = useState<Target>(
    state.suggestion.kind === 'APPEND_SOURCE' ? 'SOURCE' : state.suggestion.kind === 'APPEND_OTHER' ? 'OTHER' : 'NEW',
  );
  const [sourceId, setSourceId] = useState(state.suggestion.kind === 'APPEND_SOURCE' ? state.suggestion.noteId : '');
  const [other, setOther] = useState<{ id: string; title: string } | null>(
    state.suggestion.kind === 'APPEND_OTHER' ? { id: state.suggestion.noteId, title: state.suggestion.noteTitle } : null,
  );
  const [query, setQuery] = useState('');
  const [newTitle, setNewTitle] = useState(
    state.suggestion.kind === 'NEW_NOTE' ? state.suggestion.newNoteTitle : `Bài học: ${state.title}`,
  );
  const [error, setError] = useState('');
  const [placeholder] = useState(() => PLACEHOLDERS[Math.floor(Math.random() * PLACEHOLDERS.length)]);
  const q = useDebounced(query.trim(), 250);

  // Ghi chú gốc xuất hiện sau khi tải xong → chọn sẵn cái đầu nếu chưa chọn
  useEffect(() => {
    if (target === 'SOURCE' && !sourceId && sources[0]) setSourceId(sources[0].id);
  }, [target, sourceId, sources]);

  useEffect(() => writeDraft(state.objectId, text), [state.objectId, text]);

  const { data: found } = useQuery({
    queryKey: ['objects', 'note-search', q],
    queryFn: () => getObjects({ type: 'NOTE', search: q }),
    enabled: target === 'OTHER' && q.length > 0,
  });

  const candidates = useMemo(() => (all ?? []).map((o) => ({ id: o.id, title: o.title, type: o.type })), [all]);
  const noun = NOUN[state.type] ?? 'mục';
  const length = Array.from(text.trim()).length;
  const tooLong = length > LESSON_MAX;
  const noteId = target === 'SOURCE' ? sourceId : target === 'OTHER' ? other?.id : undefined;
  const canSave = length >= 1 && !tooLong && (target === 'NEW' || Boolean(noteId)) && !create.isPending;

  const save = async () => {
    if (!canSave) return;
    setError('');
    try {
      const res = await create.mutateAsync({
        objectId: state.objectId,
        kind: target === 'SOURCE' ? 'APPEND_SOURCE' : target === 'OTHER' ? 'APPEND_OTHER' : 'NEW_NOTE',
        content: text.trim(),
        includeObjectNotes: includeNotes && Boolean(obj?.description),
        source: state.source,
        ...(target === 'NEW' ? { newNoteTitle: newTitle.trim() || undefined } : { noteId }),
      });
      writeDraft(state.objectId, '');
      const cards = res.cards && res.cards.created > 0 ? ` · +${res.cards.created} thẻ ôn` : '';
      const reflectionId = res.reflection.id;
      const noteIdOut = res.note?.id;
      toast.success(`Đã ghi bài học vào «${res.note?.title ?? ''}»${cards}`, {
        undoText: 'Hoàn tác',
        onUndo: async () => {
          try {
            await undo.mutateAsync(reflectionId);
            toast.info('Đã hoàn tác');
          } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Không hoàn tác được');
          }
        },
        secondary: noteIdOut ? { label: 'Mở ghi chú', onClick: () => router.push(`/?open=${noteIdOut}`) } : undefined,
        duration: 9000,
      });
      onClose('done');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không lưu được bài học');
    }
  };

  const skip = async () => {
    setError('');
    try {
      const res = await create.mutateAsync({ objectId: state.objectId, kind: 'SKIPPED', source: state.source });
      writeDraft(state.objectId, '');
      toast.success('Đã bỏ qua — sẽ không hỏi lại việc này', {
        undoText: 'Hoàn tác',
        onUndo: async () => {
          try {
            await undo.mutateAsync(res.reflection.id);
            toast.info('Đã hoàn tác');
          } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Không hoàn tác được');
          }
        },
      });
      onClose('done');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không bỏ qua được');
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      void save();
    }
  };

  const reasonLine = state.reasons.slice(0, 3).map((r) => r.text).join(' · ');

  return (
    <Dialog
      open
      zIndex={1300}
      onClose={() => onClose('later')}
      title="Đúc kết nhanh"
      maxWidth={560}
      className={styles.reflectDialog}
      footer={
        <div className={styles.footerRow}>
          <div className={styles.footerLeft}>
            <Button variant="ghost" onClick={skip} disabled={create.isPending}>
              Bỏ qua
            </Button>
            <Button variant="ghost" onClick={() => onClose('later')} disabled={create.isPending}>
              Để sau
            </Button>
          </div>
          <Button onClick={save} disabled={!canSave} loading={create.isPending}>
            Lưu bài học <kbd className={styles.kbd}>Ctrl+↵</kbd>
          </Button>
        </div>
      }
    >
      <div className={styles.dialogBody} onKeyDown={onKeyDown}>
        <p className={styles.doneLine}>
          {state.type === 'TASK' ? '✅ Đã xong' : state.type === 'EVENT' ? '📅 Sự kiện' : '🔗 Tài liệu'}: <strong>{state.title}</strong>
        </p>
        {reasonLine && (
          <p className={styles.why}>
            <span>Vì sao hỏi:</span> {reasonLine}
          </p>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <label className={styles.question} htmlFor="reflect-text">
            Bạn rút ra được gì?
          </label>
          <AiLessonButton objectId={state.objectId} current={text} onDraft={setText} />
        </div>
        <LinkTextarea
          value={text}
          onChange={setText}
          candidates={candidates}
          selfId={state.objectId}
          className={styles.lessonInput}
          placeholder={placeholder}
        />
        <div className={styles.hintRow}>
          <span>Mẹo: dòng &quot;Câu hỏi :: Trả lời&quot; sẽ thành thẻ ôn · gõ [[ để liên kết</span>
          <span className={tooLong ? styles.counterBad : styles.counter}>
            {length.toLocaleString('vi-VN')} / {LESSON_MAX.toLocaleString('vi-VN')}
          </span>
        </div>

        {obj?.description && (
          <label className={styles.check}>
            <input type="checkbox" checked={includeNotes} onChange={(e) => setIncludeNotes(e.target.checked)} />
            Chép ghi chép của {noun} vào bài học
          </label>
        )}

        <fieldset className={styles.targets}>
          <legend>Ghi vào:</legend>
          <label className={styles.targetRow}>
            <input type="radio" name="reflect-target" checked={target === 'SOURCE'} onChange={() => setTarget('SOURCE')} disabled={sources.length === 0} />
            <span>
              Ghi chú gốc{' '}
              {sources.length > 1 ? (
                <select value={sourceId} onChange={(e) => setSourceId(e.target.value)} className={styles.inlineSelect} disabled={target !== 'SOURCE'}>
                  {sources.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              ) : sources[0] ? (
                <strong>«{sources[0].title}»</strong>
              ) : (
                <em className={styles.muted}>(việc này không sinh từ ghi chú nào)</em>
              )}
            </span>
          </label>
          <label className={styles.targetRow}>
            <input type="radio" name="reflect-target" checked={target === 'OTHER'} onChange={() => setTarget('OTHER')} />
            <span className={styles.grow}>
              Ghi chú khác
              {target === 'OTHER' && (
                <div className={styles.noteSearch}>
                  {other && (
                    <div className={styles.picked}>
                      📝 {other.title}
                      <button type="button" onClick={() => setOther(null)} aria-label="Bỏ chọn ghi chú">
                        ✕
                      </button>
                    </div>
                  )}
                  <input
                    className={styles.searchInput}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Tìm ghi chú theo tên…"
                    aria-label="Tìm ghi chú"
                  />
                  {q && found && (
                    <ul className={styles.results}>
                      {found.slice(0, 10).map((n) => (
                        <li key={n.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setOther({ id: n.id, title: n.title });
                              setQuery('');
                            }}
                          >
                            📝 {n.title}
                          </button>
                        </li>
                      ))}
                      {found.length === 0 && <li className={styles.muted}>Không thấy ghi chú nào</li>}
                    </ul>
                  )}
                </div>
              )}
            </span>
          </label>
          <label className={styles.targetRow}>
            <input type="radio" name="reflect-target" checked={target === 'NEW'} onChange={() => setTarget('NEW')} />
            <span className={styles.grow}>
              Ghi chú mới
              {target === 'NEW' && (
                <input className={styles.searchInput} value={newTitle} onChange={(e) => setNewTitle(e.target.value)} maxLength={255} aria-label="Tiêu đề ghi chú mới" />
              )}
            </span>
          </label>
        </fieldset>

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </div>
    </Dialog>
  );
}
