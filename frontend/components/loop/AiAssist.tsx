'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, useToast } from '@/components/ui';
import { aiCards, aiLessonDraft, aiWeeklySummary, getAiStatus } from '@/lib/extras-api';
import { getObject, updateObject } from '@/lib/objects-api';
import { syncNoteCards } from '@/lib/study-api';
import styles from './Loop.module.css';

const AI_NOTICE_KEY = 'ai:notice-seen';

/** Trạng thái AI (bật/tắt, số lượt còn lại). Tắt thì mọi nút AI bị ẩn. */
export function useAiStatus() {
  return useQuery({ queryKey: ['ai', 'status'], queryFn: getAiStatus, staleTime: 60000, retry: false });
}

/** Thông báo lần đầu: nội dung nào được gửi đi. Trả false nếu người dùng không đồng ý. */
function confirmFirstUse(provider: string | null): boolean {
  try {
    if (localStorage.getItem(AI_NOTICE_KEY)) return true;
    const ok = window.confirm(`Nội dung bạn chọn sẽ được gửi tới dịch vụ AI (${provider ?? 'bên thứ ba'}) để tạo gợi ý. Không có gì được lưu nếu bạn không bấm Lưu. Tiếp tục?`);
    if (ok) localStorage.setItem(AI_NOTICE_KEY, '1');
    return ok;
  } catch {
    return true;
  }
}

/** ✨ Gợi ý bài học (trong khung Đúc kết). AI chỉ soạn nháp; người dùng sửa rồi mới lưu. */
export function AiLessonButton({ objectId, current, onDraft }: { objectId: string; current: string; onDraft: (text: string) => void }) {
  const toast = useToast();
  const { data: st } = useAiStatus();
  const draft = useMutation({
    mutationFn: () => aiLessonDraft(objectId),
    onSuccess: (r) => {
      onDraft(current.trim() ? `${current.trim()}\n\n${r.draft}` : r.draft);
      toast.info('Đây là bản nháp do AI soạn — hãy đọc và sửa trước khi lưu.');
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Không lấy được gợi ý'),
  });
  if (!st?.enabled) return null;
  return (
    <Button
      size="sm"
      variant="ghost"
      type="button"
      loading={draft.isPending}
      disabled={st.remainingToday <= 0}
      title={st.remainingToday > 0 ? `Còn ${st.remainingToday} lượt AI hôm nay` : 'Hết lượt AI hôm nay'}
      onClick={() => confirmFirstUse(st.provider) && draft.mutate()}
    >
      ✨ Gợi ý
    </Button>
  );
}

/** ✨ Đề xuất thẻ ôn từ nội dung ghi chú; người dùng chọn thẻ rồi mới thêm vào ghi chú. */
export function AiCardsSuggest({ noteId, dirty }: { noteId: string; dirty: boolean }) {
  const toast = useToast();
  const qc = useQueryClient();
  const { data: st } = useAiStatus();
  const [cards, setCards] = useState<{ front: string; back: string }[] | null>(null);
  const [picked, setPicked] = useState<Set<number>>(new Set());

  const ask = useMutation({
    mutationFn: () => aiCards(noteId),
    onSuccess: (r) => {
      setCards(r.cards);
      setPicked(new Set(r.cards.map((_, i) => i)));
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Không lấy được đề xuất'),
  });
  const add = useMutation({
    mutationFn: async () => {
      const note = await getObject(noteId);
      const lines = cards!.filter((_, i) => picked.has(i)).map((c) => `${c.front} :: ${c.back}`).join('\n');
      const text = (note.description ?? '').replace(/\s+$/, '');
      // Nối vào cuối mục "## Ghi nhớ" nếu có, không thì tạo mục mới ở cuối
      const next = /^## Ghi nhớ\s*$/m.test(text) ? `${text}\n${lines}` : `${text}${text ? '\n\n' : ''}## Ghi nhớ\n${lines}`;
      await updateObject(noteId, { description: next });
      return syncNoteCards(noteId);
    },
    onSuccess: (r) => {
      toast.success(`Đã thêm vào ghi chú (${r.total} thẻ ôn)`);
      setCards(null);
      for (const k of [['objects'], ['study'], ['loop']]) qc.invalidateQueries({ queryKey: k });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Không thêm được'),
  });

  if (!st?.enabled) return null;
  return (
    <div style={{ marginTop: 8 }}>
      <Button size="sm" variant="outline" loading={ask.isPending} disabled={dirty || st.remainingToday <= 0} onClick={() => confirmFirstUse(st.provider) && ask.mutate()}>
        ✨ Đề xuất thẻ ôn
      </Button>
      {dirty && <span className={styles.muted}> Hãy lưu thay đổi trước.</span>}
      {cards && (
        <div className={styles.section} style={{ marginTop: 8 }}>
          <p className={styles.emptyHint}>Bản nháp do AI soạn — bỏ chọn thẻ nào bạn không muốn.</p>
          <ul className={styles.spawnList}>
            {cards.map((c, i) => (
              <li key={i}>
                <label className={styles.check}>
                  <input
                    type="checkbox"
                    checked={picked.has(i)}
                    onChange={() =>
                      setPicked((cur) => {
                        const n = new Set(cur);
                        if (n.has(i)) n.delete(i);
                        else n.add(i);
                        return n;
                      })
                    }
                  />
                  <span>
                    <strong>{c.front}</strong> → {c.back}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <div className={styles.footerLeft}>
            <Button size="sm" onClick={() => add.mutate()} disabled={picked.size === 0} loading={add.isPending}>
              Thêm {picked.size} thẻ vào ghi chú
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setCards(null)}>
              Bỏ
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** ✨ Tóm tắt tuần (Báo cáo tuần). */
export function AiWeeklySummary({ offset }: { offset: number }) {
  const toast = useToast();
  const { data: st } = useAiStatus();
  const [text, setText] = useState('');
  const ask = useMutation({
    mutationFn: () => aiWeeklySummary(offset),
    onSuccess: (r) => setText(r.paragraph),
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Không lấy được tóm tắt'),
  });
  if (!st?.enabled) return null;
  return (
    <div className={styles.section}>
      <div className={styles.sectionHead}>
        <h4 className={styles.sectionTitle}>Tóm tắt tuần bằng AI</h4>
        <Button size="sm" variant="outline" loading={ask.isPending} disabled={st.remainingToday <= 0} onClick={() => confirmFirstUse(st.provider) && ask.mutate()}>
          ✨ Tóm tắt
        </Button>
      </div>
      {text ? <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6 }}>{text}</p> : <p className={styles.emptyHint}>Chỉ số liệu của tuần được gửi đi, không gửi nội dung bài học hay tiêu đề.</p>}
    </div>
  );
}
