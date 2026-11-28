'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Check, ChevronDown, FileUp } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { useSpaces } from '@/hooks/useSpaces';
import { importMarkdown } from '@/lib/extras-api';
import profileStyles from '@/components/settings/Profile.module.css';

/** B7: nhập ghi chú từ các tệp .md, .txt hoặc một tệp .zip (ví dụ nén thư mục Obsidian; QD-100). */
export default function ImportCard() {
  const toast = useToast();
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const { data: spaces = [] } = useSpaces();
  const activeSpaces = useMemo(() => spaces.filter((s) => !s.archivedAt), [spaces]);
  const [spaceId, setSpaceId] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [skipped, setSkipped] = useState<{ file: string; reason: string }[]>([]);

  const effectiveSpaceId = spaceId || activeSpaces[0]?.id || '';
  const selectedSpace = useMemo(
    () => activeSpaces.find((s) => s.id === effectiveSpaceId) ?? null,
    [activeSpaces, effectiveSpaceId],
  );

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const run = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBusy(true);
    setSkipped([]);
    try {
      const r = await importMarkdown(Array.from(files), effectiveSpaceId || undefined);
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
    <section className={profileStyles.card}>
      <div className={profileStyles.cardHeader}>
        <FileUp size={18} style={{ color: 'var(--primary-blue)' }} />
        <h3 className={profileStyles.cardTitle}>Nhập ghi chú từ Markdown / Obsidian</h3>
      </div>
      <p className={profileStyles.cardDesc}>
        Chọn nhiều tệp <code>.md</code>, <code>.txt</code> hoặc một tệp <code>.zip</code> (mỗi lần tối đa 25 MB, tệp zip tối đa 5 MB, 500 ghi chú). Tiêu đề lấy từ <code>#</code> đầu tiên hoặc tên tệp; <code>[[liên kết]]</code> được nối tự động; các dòng <code>Hỏi :: Đáp</code> thành một bộ thẻ nối với ghi chú đó.
      </p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        {activeSpaces.length > 0 && (
          <div className={profileStyles.pickerWrap} ref={pickerRef}>
            <button
              type="button"
              className={profileStyles.pickerTrigger}
              aria-label="Không gian nhận ghi chú"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <span aria-hidden>{selectedSpace?.icon || '📁'}</span>
              <span className={profileStyles.pickerLabel}>{selectedSpace?.name || 'Chọn Không gian'}</span>
              <ChevronDown size={14} className={profileStyles.pickerCaret} />
            </button>
            {menuOpen && (
              <div
                className={`${profileStyles.pickerPopover} ${profileStyles.pickerPopoverLeft}`}
                role="menu"
                aria-label="Chọn Không gian nhận ghi chú"
              >
                {activeSpaces.map((s) => {
                  const checked = s.id === effectiveSpaceId;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={checked}
                      className={`${profileStyles.pickerOption} ${checked ? profileStyles.pickerOptionActive : ''}`}
                      onClick={() => {
                        setSpaceId(s.id);
                        setMenuOpen(false);
                      }}
                    >
                      <span aria-hidden>{s.icon || '📁'}</span>
                      <span className={profileStyles.pickerOptionName}>{s.name}</span>
                      {checked && <Check size={14} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
        <Button size="sm" onClick={() => input.current?.click()} loading={busy}>
          Chọn tệp để nhập
        </Button>
        <input ref={input} type="file" multiple accept=".md,.txt,.zip" hidden onChange={(e) => void run(e.target.files)} />
      </div>
      {skipped.length > 0 && (
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: 'var(--text-secondary)' }}>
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
