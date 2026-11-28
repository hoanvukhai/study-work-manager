'use client';

import React, { useRef, useState } from 'react';
import { ExternalLink, Globe, Pencil, Plus, X } from 'lucide-react';
import { resourceLabel } from '@/lib/link-source';
import { MAX_NOTE_SOURCES } from '@/lib/note-sources';
import { normalizeUrl } from '@/components/capture/AddForms';
import styles from './NoteLinks.module.css';
import { safeHref } from '@/lib/safe-url';
import own from './NoteSource.module.css';

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

/**
 * Dòng «Nguồn» của ghi chú (hỗ trợ tối đa 10 liên kết tham khảo: YouTube, Google Docs, Drive, GitHub, bài viết…).
 * - Hiển thị từng nguồn thành chip: bấm mở tab mới, ✎ sửa tại chỗ, × gỡ bỏ (có Hoàn tác ở trang gọi).
 * - Chưa chạm ngưỡng 10 nguồn thì hiện nút «＋ Thêm» («＋ Liên kết, video» khi chưa có nguồn nào).
 */
export default function NoteSource({
  sources,
  onSave,
}: {
  sources: string[];
  onSave: (nextSources: string[]) => Promise<boolean>;
}) {
  const [editingTarget, setEditingTarget] = useState<'new' | number | null>(null);
  const [draft, setDraft] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const startAdd = () => {
    setDraft('');
    setErr('');
    setEditingTarget('new');
  };

  const startEdit = (idx: number) => {
    setDraft(sources[idx] ?? '');
    setErr('');
    setEditingTarget(idx);
  };

  // Bỏ chọn ô trước khi gỡ (tránh lỗi removeChild khi có tiện ích trình duyệt bám vào ô đang gõ)
  const close = () => {
    inputRef.current?.blur();
    setEditingTarget(null);
    setErr('');
  };

  const commit = async () => {
    if (busy || editingTarget === null) return;
    const raw = draft.trim();
    if (!raw) {
      if (editingTarget === 'new') return close();
      const next = sources.filter((_, i) => i !== editingTarget);
      setBusy(true);
      const ok = await onSave(next);
      setBusy(false);
      if (ok) close();
      return;
    }

    const link = normalizeUrl(raw);
    if (!link) {
      setErr('Liên kết chưa đúng, ví dụ https://…');
      return;
    }

    const dupIdx = sources.findIndex((u, i) => u === link && i !== editingTarget);
    if (dupIdx !== -1) {
      setErr('Liên kết này đã có trong danh sách nguồn');
      return;
    }

    if (editingTarget !== 'new' && sources[editingTarget] === link) {
      return close();
    }

    const next =
      editingTarget === 'new'
        ? [...sources, link].slice(0, MAX_NOTE_SOURCES)
        : sources.map((u, i) => (i === editingTarget ? link : u));

    setBusy(true);
    const ok = await onSave(next);
    setBusy(false);
    if (ok) close();
  };

  const single = sources.length === 1;

  return (
    <div className={styles.row} role="group" aria-label="Nguồn">
      <span className={styles.label}>
        <Globe size={14} aria-hidden="true" />
        Nguồn
      </span>

      {sources.map((u, idx) => {
        if (editingTarget === idx) return null;
        const label = resourceLabel(u);
        return (
          <span key={u} className={`${styles.chip} ${own.source}`}>
            <a href={safeHref(u)} target="_blank" rel="noopener noreferrer" className={own.open} title={u}>
              <ExternalLink size={12} aria-hidden="true" />
              {label} · {hostOf(u)}
            </a>
            <button
              type="button"
              className={styles.chipRemove}
              aria-label={single ? 'Sửa nguồn' : `Sửa nguồn ${label}`}
              title="Sửa nguồn"
              onClick={() => startEdit(idx)}
            >
              <Pencil size={12} />
            </button>
            <button
              type="button"
              className={styles.chipRemove}
              aria-label={single ? 'Bỏ nguồn' : `Bỏ nguồn ${label}`}
              title="Bỏ nguồn"
              onClick={() => void onSave(sources.filter((_, i) => i !== idx))}
            >
              <X size={12} />
            </button>
          </span>
        );
      })}

      {editingTarget !== null ? (
        <span className={own.edit}>
          <input
            ref={inputRef}
            autoFocus
            type="url"
            className={own.input}
            value={draft}
            placeholder="Dán liên kết: YouTube, Google Drive, GitHub, bài viết…"
            aria-label="Liên kết nguồn"
            onChange={(e) => {
              setDraft(e.target.value);
              setErr('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void commit();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                close();
              }
            }}
          />
          <button type="button" className={own.save} disabled={busy} onClick={() => void commit()}>
            Lưu
          </button>
          <button type="button" className={own.cancel} onClick={close}>
            Thôi
          </button>
          {err && (
            <span className={own.err} role="alert">
              {err}
            </span>
          )}
        </span>
      ) : (
        sources.length < MAX_NOTE_SOURCES && (
          <button type="button" className={styles.add} aria-label="Thêm nguồn" onClick={startAdd}>
            <Plus size={14} aria-hidden="true" />
            {sources.length === 0 ? 'Liên kết, video' : 'Thêm'}
          </button>
        )
      )}
    </div>
  );
}
