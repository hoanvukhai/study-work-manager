'use client';

import React, { useState } from 'react';
import { Button, useToast } from '@/components/ui';
import { useAddComment, useComments, useDeleteComment, useEditComment, useMembers } from '@/hooks/useCollab';
import { useUpdateObject } from '@/hooks/useObjects';
import type { AppObject } from '@/lib/objects-api';
import styles from '@/components/spaces/Collab.module.css';

/** Mục thuộc Không gian chung nào (nếu có) — dùng để quyết định có hiện phần cộng tác không. */
export function sharedSpaceOf(object: AppObject, sharedIds: Set<string>): string | null {
  return object.spaceObjects?.find((s) => sharedIds.has(s.spaceId))?.spaceId ?? null;
}

/** Chọn người được giao: chỉ thành viên của Không gian chung chứa việc. */
export function AssigneePicker({ object, spaceId, readOnly }: { object: AppObject; spaceId: string; readOnly: boolean }) {
  const toast = useToast();
  const { data } = useMembers(spaceId);
  const update = useUpdateObject();
  if (object.type !== 'TASK' || !data) return null;
  const change = (value: string) =>
    update.mutate(
      { id: object.id, payload: { assigneeId: value || null } },
      { onError: (e) => toast.error(e instanceof Error ? e.message : 'Không giao được việc') },
    );
  return (
    <div className={styles.row} style={{ margin: '8px 0' }}>
      <label className={styles.sectionTitle} htmlFor={`assignee-${object.id}`}>
        Người được giao
      </label>
      <select id={`assignee-${object.id}`} className={styles.select} value={object.assignee?.id ?? ''} disabled={readOnly || update.isPending} onChange={(e) => change(e.target.value)}>
        <option value="">Chưa giao</option>
        {data.members.map((m) => (
          <option key={m.userId} value={m.userId}>
            {m.fullName}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Bình luận của nhóm quanh một mục (chỉ ở mục thuộc Không gian chung). */
export function CommentsSection({ objectId, myId }: { objectId: string; myId?: string }) {
  const toast = useToast();
  const { data = [] } = useComments(objectId);
  const add = useAddComment(objectId);
  const edit = useEditComment(objectId);
  const del = useDeleteComment(objectId);
  const [text, setText] = useState('');
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);

  const send = async () => {
    try {
      await add.mutateAsync(text);
      setText('');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không gửi được bình luận');
    }
  };

  return (
    <section className={styles.commentBox} aria-label="Bình luận">
      <h4 className={styles.sectionTitle}>Bình luận ({data.length})</h4>
      {data.length === 0 && <p className={styles.hint}>Chưa có bình luận. Gõ @Tên để nhắc một thành viên.</p>}
      {data.map((c) => (
        <div className={styles.comment} key={c.id}>
          <span className={styles.avatar} aria-hidden>
            {c.author.fullName.trim().charAt(0).toUpperCase()}
          </span>
          <div className={styles.commentBody}>
            <div className={styles.commentMeta}>
              <strong>{c.author.fullName}</strong> · {new Date(c.createdAt).toLocaleString('vi-VN')}
              {c.editedAt ? ' (đã sửa)' : ''}
              {(c.mine || c.author.id === myId) && editing?.id !== c.id && (
                <>
                  {' '}
                  <button type="button" className={styles.linkBtn} onClick={() => setEditing({ id: c.id, text: c.content })}>
                    Sửa
                  </button>
                  <button type="button" className={`${styles.linkBtn} ${styles.danger}`} onClick={() => del.mutate(c.id)}>
                    Xoá
                  </button>
                </>
              )}
            </div>
            {editing?.id === c.id ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                <textarea className={styles.textarea} value={editing.text} onChange={(e) => setEditing({ id: c.id, text: e.target.value })} aria-label="Sửa bình luận" />
                <div className={styles.row}>
                  <Button size="sm" onClick={() => edit.mutate({ id: c.id, content: editing.text }, { onSuccess: () => setEditing(null) })} disabled={!editing.text.trim()}>
                    Lưu
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                    Huỷ
                  </Button>
                </div>
              </div>
            ) : (
              <p className={styles.commentText}>{c.content}</p>
            )}
          </div>
        </div>
      ))}
      <textarea className={styles.textarea} value={text} placeholder="Viết bình luận…" onChange={(e) => setText(e.target.value)} aria-label="Viết bình luận" maxLength={5000} />
      <div>
        <Button size="sm" onClick={send} loading={add.isPending} disabled={!text.trim()}>
          Gửi
        </Button>
      </div>
    </section>
  );
}
