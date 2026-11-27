'use client';

import React, { useRef, useState } from 'react';
import { ExternalLink, Globe, Pencil, Plus, X } from 'lucide-react';
import { resourceLabel } from '@/lib/link-source';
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
 * Dòng «Nguồn» của ghi chú (QD-61, Thư viện gộp vào Ghi chú): liên kết hoặc video mà ghi chú ghi chép về.
 * Có nguồn: nhãn dịch vụ (YouTube, Google Docs…) và tên miền, bấm mở ở tab mới; ✎ sửa, × bỏ (nơi gọi cho hoàn tác).
 * Chưa có: «＋ Liên kết, video» mở ô dán liên kết (Enter lưu, Esc thôi; để trống rồi lưu là bỏ nguồn).
 */
export default function NoteSource({ url, onSave }: { url: string | null; onSave: (url: string | null) => Promise<boolean> }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const start = () => {
    setDraft(url ?? '');
    setErr('');
    setEditing(true);
  };
  // Bỏ chọn ô trước khi gỡ (tránh lỗi removeChild khi có tiện ích trình duyệt bám vào ô đang gõ)
  const close = () => {
    inputRef.current?.blur();
    setEditing(false);
    setErr('');
  };
  const commit = async () => {
    if (busy) return;
    const raw = draft.trim();
    const link = raw ? normalizeUrl(raw) : null;
    if (raw && !link) {
      setErr('Liên kết chưa đúng, ví dụ https://…');
      return;
    }
    if (link === (url ?? null)) return close();
    setBusy(true);
    const ok = await onSave(link);
    setBusy(false);
    if (ok) close();
  };

  return (
    <div className={styles.row} role="group" aria-label="Nguồn">
      <span className={styles.label}>
        <Globe size={14} aria-hidden="true" />
        Nguồn
      </span>
      {editing ? (
        <span className={own.edit}>
          <input
            ref={inputRef}
            autoFocus
            type="url"
            className={own.input}
            value={draft}
            placeholder="Dán liên kết: YouTube, Google Drive, bài viết…"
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
      ) : url ? (
        <span className={`${styles.chip} ${own.source}`}>
          <a href={safeHref(url)} target="_blank" rel="noopener noreferrer" className={own.open} title={url}>
            <ExternalLink size={12} aria-hidden="true" />
            {resourceLabel(url)} · {hostOf(url)}
          </a>
          <button type="button" className={styles.chipRemove} aria-label="Sửa nguồn" title="Sửa nguồn" onClick={start}>
            <Pencil size={12} />
          </button>
          <button type="button" className={styles.chipRemove} aria-label="Bỏ nguồn" title="Bỏ nguồn" onClick={() => void onSave(null)}>
            <X size={12} />
          </button>
        </span>
      ) : (
        <button type="button" className={styles.add} aria-label="Thêm nguồn" onClick={start}>
          <Plus size={14} aria-hidden="true" />
          Liên kết, video
        </button>
      )}
    </div>
  );
}
