'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { getSharedSpace, SharedSpaceView } from '@/lib/extras-api';
import MarkdownView from '@/components/knowledge/MarkdownView';
import { APP_NAME } from '@/lib/brand';

const ICON = { TASK: '✓', NOTE: '≡', EVENT: '◷', REFERENCE: '↗', DECK: '▤' } as const;
const STATUS: Record<string, string> = { TODO: 'Cần làm', IN_PROGRESS: 'Đang làm', DONE: 'Xong', CANCELLED: 'Đã huỷ' };
const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('vi-VN') : '');

/** Trang công khai chỉ xem của một Không gian được chia sẻ (không cần đăng nhập). */
export default function SharedSpacePage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<SharedSpaceView | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    // Tiêu đề tab + không cho công cụ tìm kiếm lập chỉ mục
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    getSharedSpace(token).then(setData).catch((e) => setError(e instanceof Error ? e.message : 'Không mở được'));
    return () => meta.remove();
  }, [token]);

  if (error) return <main style={{ maxWidth: 640, margin: '80px auto', padding: 16, textAlign: 'center', fontFamily: 'system-ui' }}><h1>Liên kết không dùng được</h1><p>{error}</p></main>;
  if (!data) return <main style={{ padding: 40, textAlign: 'center', fontFamily: 'system-ui' }}>Đang tải…</main>;

  return (
    <main style={{ maxWidth: 780, margin: '0 auto', padding: '32px 16px', fontFamily: 'system-ui, sans-serif', color: 'var(--text-primary)', background: 'var(--canvas-bg)', minHeight: '100vh' }}>
      <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-muted)' }}>
        {APP_NAME} · Chỉ xem · Được chia sẻ bởi {data.sharedBy}
      </p>
      <h1 style={{ margin: '6px 0' }}>
        {data.space.icon} {data.space.name}
      </h1>
      {data.space.goal && <p style={{ margin: '0 0 4px', color: 'var(--text-secondary)' }}>{data.space.goal}</p>}
      {data.space.dueDate && <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>Hạn: {fmt(data.space.dueDate)}</p>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 20 }}>
        {data.objects.length === 0 && <p>Chưa có mục nào.</p>}
        {data.objects.map((o) => (
          <article key={o.id} style={{ border: '1px solid var(--border-subtle)', borderRadius: 12, padding: 14, background: 'var(--surface)' }}>
            <h2 style={{ margin: 0, fontSize: 16 }}>
              {ICON[o.type]} {o.title}
            </h2>
            <p style={{ margin: '4px 0', fontSize: 12.5, color: 'var(--text-muted)' }}>
              {[o.status && STATUS[o.status], o.dueDate && `hạn ${fmt(o.dueDate)}`, o.startAt && `lúc ${fmt(o.startAt)}`].filter(Boolean).join(' · ')}
            </p>
            {o.url && (
              <a href={o.url} target="_blank" rel="noopener noreferrer nofollow" style={{ fontSize: 13 }}>
                {o.url}
              </a>
            )}
            {o.body && (
              <div style={{ marginTop: 8, fontSize: 14 }}>
                <MarkdownView text={o.body} />
              </div>
            )}
            {o.steps.length > 0 && (
              <ul style={{ margin: '8px 0 0', padding: 0, listStyle: 'none', fontSize: 14, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {o.steps.map((s, i) => (
                  <li key={i} style={{ display: 'flex', gap: 8, color: s.done ? 'var(--text-muted)' : undefined, textDecoration: s.done ? 'line-through' : 'none' }}>
                    <span aria-hidden="true">{s.done ? '☑' : '☐'}</span>
                    <span>{s.text}</span>
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
    </main>
  );
}
