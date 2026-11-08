'use client';

import React, { useMemo, useState } from 'react';
import { Download, NotebookPen } from 'lucide-react';
import { useReflectionHistory } from '@/hooks/useLoop';
import { useSpaces } from '@/hooks/useSpaces';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import MarkdownView from '@/components/knowledge/MarkdownView';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { downloadReflectionsMarkdown } from '@/lib/loop-api';
import styles from '@/components/loop/Loop.module.css';

const dayKey = (iso: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
const dmy = (key: string) => key.split('-').reverse().join('/');
const NOUN: Record<string, string> = { TASK: 'việc', EVENT: 'sự kiện', REFERENCE: 'tài liệu' };

function isoDaysAgo(n: number): string {
  return dayKey(new Date(Date.now() - n * 86400000).toISOString());
}

/** Nhật ký bài học: mọi bài học đã đúc kết theo dòng thời gian, có thể xuất ra Markdown. */
export default function ReflectionsScreen({ embedded = false }: { embedded?: boolean }) {
  const toast = useToast();
  const { data: spaces = [] } = useSpaces();
  const [from, setFrom] = useState(isoDaysAgo(30));
  const [to, setTo] = useState(isoDaysAgo(0));
  const [spaceId, setSpaceId] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const { data, isLoading } = useReflectionHistory({ from, to, spaceId: spaceId || undefined, limit: 200 });

  const groups = useMemo(() => {
    const map = new Map<string, NonNullable<typeof data>['items']>();
    for (const it of data?.items ?? []) {
      const k = dayKey(it.createdAt);
      map.set(k, [...(map.get(k) ?? []), it]);
    }
    return Array.from(map.entries());
  }, [data]);

  const exportMd = async () => {
    try {
      await downloadReflectionsMarkdown(from, to);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không tải được tệp');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
{!embedded && (
      <div>
        <h1 style={{ margin: 0, fontSize: 24 }}>
          <NotebookPen size={22} style={{ verticalAlign: '-3px', marginRight: 8 }} color="var(--loop-learn)" />
          Nhật ký bài học
        </h1>
        <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 14 }}>Những điều bạn rút ra sau mỗi việc, buổi học, buổi họp — theo từng ngày.</p>
      </div>
)}

      <div className={styles.libraryBar}>
        <label className={styles.fieldLabel} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          Từ
          <input type="date" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} />
        </label>
        <label className={styles.fieldLabel} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          đến
          <input type="date" value={to} min={from} onChange={(e) => e.target.value && setTo(e.target.value)} />
        </label>
        <select value={spaceId} onChange={(e) => setSpaceId(e.target.value)} aria-label="Lọc theo Không gian">
          <option value="">Mọi Không gian</option>
          {spaces.map((s) => (
            <option key={s.id} value={s.id}>
              {s.icon} {s.name}
            </option>
          ))}
        </select>
        <Button variant="outline" size="sm" onClick={exportMd} icon={<Download size={14} />}>
          Xuất Markdown
        </Button>
      </div>

      {isLoading && <Skeleton height={200} />}
      {data && data.items.length === 0 && (
        <EmptyState icon={<NotebookPen size={32} />} title="Chưa có bài học nào trong khoảng này" description="Làm xong một việc lớn, hệ thống sẽ hỏi bạn rút ra gì. Bài học sẽ hiện ở đây." />
      )}

      {groups.map(([key, items]) => (
        <section key={key}>
          <h2 style={{ fontSize: 15, margin: '0 0 8px', color: 'var(--text-secondary)' }}>{dmy(key)}</h2>
          <div className={styles.historyList}>
            {items.map((h) => (
              <div key={h.id} className={styles.historyItem}>
                <div className={styles.historyMeta}>
                  Từ {NOUN[h.object.type] ?? 'mục'} «
                  <button type="button" className={styles.linkBtn} onClick={() => setOpenId(h.object.id)}>
                    {h.object.title}
                  </button>
                  »
                  {h.note && (
                    <>
                      {' '}
                      → ghi chú{' '}
                      <button type="button" className={styles.linkBtn} onClick={() => setOpenId(h.note!.id)}>
                        {h.note.title}
                      </button>
                    </>
                  )}
                </div>
                <div className={styles.historyBody} style={{ maxHeight: 'none' }}>
                  <MarkdownView text={h.content ?? ''} />
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}

      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={setOpenId} />}
    </div>
  );
}
