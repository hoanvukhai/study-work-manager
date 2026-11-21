'use client';

import React, { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Eye, Paperclip, Trash2 } from 'lucide-react';
import { useToast } from '@/components/ui';
import { deleteAttachment, fetchAttachmentBlob, listAttachments, uploadAttachment } from '@/lib/extras-api';
import styles from '@/components/shared/Shared.module.css';

const size = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1048576).toFixed(1)} MB`);

/** B3: tệp đính kèm của một mục (kéo thả hoặc chọn tệp; ảnh/pdf xem được ngay). */
export default function AttachmentsSection({ objectId, readOnly = false }: { objectId: string; readOnly?: boolean }) {
  const toast = useToast();
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const key = ['attachments', objectId];
  const { data: files = [] } = useQuery({ queryKey: key, queryFn: () => listAttachments(objectId) });

  const add = useMutation({ mutationFn: (f: File) => uploadAttachment(objectId, f), onSuccess: () => qc.invalidateQueries({ queryKey: key }) });
  const del = useMutation({ mutationFn: deleteAttachment, onSuccess: () => qc.invalidateQueries({ queryKey: key }) });

  const send = async (list: FileList | File[]) => {
    for (const f of Array.from(list)) {
      try {
        await add.mutateAsync(f);
      } catch (e) {
        toast.error(`${f.name}: ${e instanceof Error ? e.message : 'không tải lên được'}`);
      }
    }
  };

  const open = async (id: string, mode: 'download' | 'view', name: string) => {
    try {
      const { url, revoke } = await fetchAttachmentBlob(id, mode);
      if (mode === 'view') window.open(url, '_blank', 'noopener');
      else {
        const a = document.createElement('a');
        a.href = url;
        a.download = name;
        a.click();
      }
      setTimeout(revoke, 60000);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không mở được tệp');
    }
  };

  return (
    <div className={styles.section} aria-label="Tệp đính kèm">
      <div className={styles.sectionHead}>
        <h4 className={styles.sectionTitle}>Tệp đính kèm{files.length ? ` (${files.length})` : ''}</h4>
        {!readOnly && (
          <button type="button" className={styles.linkBtn} onClick={() => input.current?.click()}>
            <Paperclip size={13} style={{ verticalAlign: '-2px' }} /> Thêm tệp
          </button>
        )}
      </div>
      {!readOnly && (
        <div
          className={`${styles.dropZone} ${over ? styles.dropZoneOver : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            if (e.dataTransfer.files.length) void send(e.dataTransfer.files);
          }}
        >
          {add.isPending ? 'Đang tải lên…' : 'Kéo tệp vào đây (pdf, ảnh, docx, xlsx, pptx, txt, md, csv, zip — tối đa 10 MB)'}
        </div>
      )}
      <input ref={input} type="file" multiple hidden onChange={(e) => e.target.files && void send(e.target.files)} />
      {files.length > 0 && (
        <ul className={styles.spawnList}>
          {files.map((f) => (
            <li key={f.id} className={styles.spawnItem}>
              <span className={styles.spawnIcon} aria-hidden="true">
                {f.mime.startsWith('image/') ? '' : ''}
              </span>
              <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={f.fileName}>
                {f.fileName}
              </span>
              <span className={styles.spawnMeta}>{size(f.sizeBytes)}</span>
              {f.inline && (
                <button type="button" className={styles.linkBtn} aria-label={`Xem ${f.fileName}`} onClick={() => void open(f.id, 'view', f.fileName)}>
                  <Eye size={14} />
                </button>
              )}
              <button type="button" className={styles.linkBtn} aria-label={`Tải ${f.fileName}`} onClick={() => void open(f.id, 'download', f.fileName)}>
                <Download size={14} />
              </button>
              {!readOnly && f.canDelete !== false && (
                <button type="button" className={styles.linkBtn} aria-label={`Xoá ${f.fileName}`} onClick={() => del.mutate(f.id)}>
                  <Trash2 size={14} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
