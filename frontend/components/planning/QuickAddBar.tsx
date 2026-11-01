'use client';

import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { quickAddCreate, quickAddPreview } from '@/lib/planning-api';
import styles from '@/app/(dashboard)/overview-old/Dashboard.module.css';

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

const chip: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  padding: '2px 8px',
  fontSize: 12,
  borderRadius: 999,
  background: 'var(--primary-blue-subtle)',
  color: 'var(--primary-blue)',
  fontWeight: 600,
};

/**
 * Thêm nhanh bằng câu thường: "Nộp chương 2 thứ 6 17h !cao @Đồ_án ~2h".
 * Thuật toán phân tích nằm ở máy chủ (backend/src/planning/quick-add.ts, có unit test); ô này chỉ xem trước và gửi.
 */
export default function QuickAddBar() {
  const toast = useToast();
  const qc = useQueryClient();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const q = useDebounced(text.trim(), 250);

  const { data: preview } = useQuery({
    queryKey: ['planning', 'quick-add-preview', q],
    queryFn: () => quickAddPreview(q),
    enabled: q.length > 0,
    placeholderData: (prev) => prev,
  });
  const shown = text.trim() ? preview : undefined;
  const r = shown?.recognized;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      const created = await quickAddCreate(text.trim());
      setText('');
      for (const key of [['objects'], ['dashboard'], ['planning'], ['kanban'], ['calendar'], ['spaces']]) qc.invalidateQueries({ queryKey: key });
      const when = created.parsed.recognized.date ? ` · ${created.parsed.recognized.date}${created.parsed.recognized.time ? ` ${created.parsed.recognized.time}` : ''}` : '';
      toast.success(`Đã thêm «${created.title}»${when}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể tạo việc nhanh');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <form onSubmit={submit} className={styles.quickAddCard}>
        <input
          type="text"
          className={styles.quickAddInput}
          placeholder="Thêm nhanh: Nộp chương 2 thứ 6 17h !cao @Đồ_án ~2h (Enter để tạo)"
          value={text}
          maxLength={500}
          onChange={(e) => setText(e.target.value)}
          aria-label="Thêm nhanh việc cần làm"
        />
        <Button type="submit" variant="primary" size="sm" disabled={!shown?.title || busy} loading={busy}>
          <Plus size={16} /> Thêm việc
        </Button>
      </form>
      {shown && text.trim() && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', padding: '6px 4px 0' }} aria-live="polite">
          {shown.title ? (
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Việc: <strong style={{ color: 'var(--text-primary)' }}>{shown.title}</strong>
            </span>
          ) : (
            <span style={{ fontSize: 13, color: 'var(--danger)' }}>Hãy gõ tên việc (ngoài ngày, giờ, ưu tiên…)</span>
          )}
          {r?.date && <span style={chip}>📅 {r.date}{r.time ? ` ${r.time}` : ' (cuối ngày)'}</span>}
          {!r?.date && r?.time && <span style={chip}>🕒 {r.time}</span>}
          {r?.priority && <span style={chip}>❗ {r.priority}</span>}
          {r?.space && <span style={chip}>📁 {r.space}</span>}
          {r?.estimate && <span style={chip}>⏱ {r.estimate}</span>}
        </div>
      )}
    </div>
  );
}
