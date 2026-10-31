'use client';

import React, { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { useSpaces } from '@/hooks/useSpaces';
import { importMarkdown } from '@/lib/extras-api';

const card: React.CSSProperties = { border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', background: 'var(--surface)', padding: 16 };

/** B7: nhập ghi chú từ các tệp .md hoặc một tệp .zip (ví dụ nén thư mục Obsidian). */
export default function ImportCard() {
  const toast = useToast();
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const { data: spaces = [] } = useSpaces();
  const [spaceId, setSpaceId] = useState('');
  const [busy, setBusy] = useState(false);
  const [skipped, setSkipped] = useState<{ file: string; reason: string }[]>([]);

  const run = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBusy(true);
    setSkipped([]);
    try {
      const r = await importMarkdown(Array.from(files), spaceId || undefined);
      setSkipped(r.skipped);
      toast.success(`Đã nhập ${r.created} ghi chú${r.skipped.length ? `, bỏ qua ${r.skipped.length} tệp` : ''}`);
      for (const k of [['objects'], ['spaces'], ['knowledge'], ['study'], ['dashboard']]) qc.invalidateQueries({ queryKey: k });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không nhập được');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <section style={card}>
      <h3 style={{ margin: '0 0 6px', fontSize: 15 }}>Nhập ghi chú từ Markdown / Obsidian</h3>
      <p style={{ margin: '0 0 10px', fontSize: 13, color: 'var(--text-secondary)' }}>
        Chọn nhiều tệp <code>.md</code> hoặc một tệp <code>.zip</code> (tối đa 5 MB, 500 ghi chú). Tiêu đề lấy từ <code>#</code> đầu tiên hoặc tên tệp; <code>[[liên kết]]</code> và <code>Hỏi :: Đáp</code> được nối/tạo thẻ tự động.
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <select value={spaceId} onChange={(e) => setSpaceId(e.target.value)} aria-label="Không gian nhận ghi chú" style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border-strong)', background: 'var(--surface)', color: 'var(--text-primary)' }}>
          <option value="">Hộp nhận (không gán Không gian)</option>
          {spaces.map((s) => (
            <option key={s.id} value={s.id}>
              {s.icon} {s.name}
            </option>
          ))}
        </select>
        <Button size="sm" onClick={() => input.current?.click()} loading={busy}>
          Chọn tệp để nhập
        </Button>
        <input ref={input} type="file" multiple accept=".md,.zip" hidden onChange={(e) => void run(e.target.files)} />
      </div>
      {skipped.length > 0 && (
        <ul style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 12.5, color: 'var(--text-secondary)' }}>
          {skipped.slice(0, 10).map((s) => (
            <li key={s.file}>
              {s.file}: {s.reason}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
