'use client';

import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, useToast } from '@/components/ui';
import { aiSteps } from '@/lib/extras-api';
import { confirmFirstUse, useAiStatus } from './AiAssist';
import styles from './AiSteps.module.css';

/**
 * ✨ Gợi ý các bước (Y-33, 24/11): AI đọc tên, mô tả và các bước đã có của việc rồi đề xuất 3–6 bước mới.
 * Đề xuất chỉ là bản nháp: bỏ chọn bước không cần rồi bấm «Thêm» mới vào «Các bước». AI chưa bật thì không hiện gì.
 * `beforeAsk`: lưu nốt chữ đang sửa trong khung chi tiết để AI đọc bản mới nhất.
 */
export default function AiStepsSuggest({
  objectId,
  onAdd,
  beforeAsk,
}: {
  objectId: string;
  onAdd: (steps: string[]) => void;
  beforeAsk?: () => Promise<void>;
}) {
  const toast = useToast();
  const qc = useQueryClient();
  const { data: st } = useAiStatus();
  const [draft, setDraft] = useState<string[] | null>(null);
  const [picked, setPicked] = useState<Set<number>>(() => new Set());

  const ask = useMutation({
    mutationFn: async () => {
      await beforeAsk?.();
      return aiSteps(objectId);
    },
    onSuccess: (r) => {
      if (r.steps.length === 0) {
        setDraft(null);
        toast.info('AI không có bước nào mới cho việc này');
        return;
      }
      setDraft(r.steps);
      setPicked(new Set(r.steps.map((_, i) => i)));
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Không lấy được gợi ý'),
    onSettled: () => qc.invalidateQueries({ queryKey: ['ai', 'status'] }),
  });

  if (!st?.enabled) return null;
  const out = st.remainingToday <= 0;
  const start = () => {
    if (confirmFirstUse(st.provider)) ask.mutate();
  };
  const toggle = (i: number) =>
    setPicked((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
  const add = () => {
    if (!draft) return;
    const chosen = draft.filter((_, i) => picked.has(i));
    if (chosen.length === 0) return;
    onAdd(chosen);
    setDraft(null);
    toast.success(`Đã thêm ${chosen.length} bước`);
  };

  if (!draft) {
    return (
      <button
        type="button"
        className={styles.ask}
        disabled={ask.isPending || out}
        onClick={start}
        title={out ? 'Hết lượt AI hôm nay' : `Còn ${st.remainingToday} lượt AI hôm nay`}
      >
        <Sparkles size={14} aria-hidden="true" /> {ask.isPending ? 'Đang gợi ý…' : 'Gợi ý các bước'}
      </button>
    );
  }

  return (
    <div className={styles.panel} role="group" aria-label="Các bước AI gợi ý">
      <p className={styles.head}>
        <Sparkles size={14} aria-hidden="true" /> AI gợi ý. Bỏ chọn bước không cần rồi bấm Thêm.
      </p>
      <ul className={styles.list}>
        {draft.map((s, i) => (
          <li key={i}>
            <label className={styles.item}>
              <input type="checkbox" checked={picked.has(i)} onChange={() => toggle(i)} />
              <span>{s}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className={styles.actions}>
        <Button size="sm" variant="primary" disabled={picked.size === 0} onClick={add}>
          Thêm {picked.size} bước
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setDraft(null)}>
          Bỏ qua
        </Button>
        <button type="button" className={styles.again} disabled={ask.isPending || out} onClick={() => ask.mutate()}>
          {ask.isPending ? 'Đang gợi ý…' : 'Gợi ý khác'}
        </button>
      </div>
    </div>
  );
}
