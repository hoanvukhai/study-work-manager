'use client';

import React, { Suspense } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import PageHead from '@/components/layout/PageHead';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import { useScope } from '@/lib/scope-context';
import { useCapture } from '@/components/capture/CaptureProvider';
import { Button } from '@/components/ui/Button';
import PopMenu from '@/components/ui/PopMenu';
import { CalendarDays, FileStack, GitBranch } from 'lucide-react';
import { getLibrary } from '@/lib/library-api';
import { NOTE_TEMPLATES, templateById, todayVN } from '@/lib/note-templates';
import { useToast } from '@/components/ui/Toast';
import { spaceUrl } from '@/lib/space-url';
import styles from './Notes.module.css';
import { Skeleton } from '@/components/ui/Skeleton';
import LibraryScreen from '@/components/screens/LibraryScreen';
import type { LibraryKind } from '@/lib/library-api';

/** Khu Ghi chú chia rõ: Tất cả · Ghi chú · Liên kết · Sơ đồ (đã bỏ Video). */
const VIEWS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'note', label: 'Ghi chú' },
  { value: 'link', label: 'Liên kết' },
  { value: 'diagram', label: 'Sơ đồ' },
];

/** Khu Ghi chú: ghi chú tự viết, liên kết lưu về và sơ đồ tư duy. Bản đồ là khu riêng. */
function NotesInner() {
  const [view, setView] = useViewParam(VIEWS);
  const capture = useCapture();
  const { spaceId, space } = useScope();
  const canAdd = !!space;
  // «Xem tất cả ghi chú» từ khung việc, sự kiện, bộ thẻ: `?task=<mã>` lọc ghi chú theo mục đó (G-1)
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const linkedTo = params.get('task') || undefined;
  const toast = useToast();
  /** «Hôm nay» (Y-04): đã có ghi chú của hôm nay trong Không gian thì mở, chưa có thì viết mới từ mẫu. */
  const openToday = async () => {
    if (!spaceId) return;
    const title = templateById('daily')!.title(todayVN());
    try {
      const res = await getLibrary({ spaceId, search: title, limit: 20 });
      const hit = res.items.find((n) => n.title === title);
      router.push(spaceUrl(spaceId, hit ? `/notes/${hit.id}` : '/notes/new?tpl=daily'));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không mở được ghi chú hôm nay');
    }
  };
  const clearLinked = () => {
    const next = new URLSearchParams(params.toString());
    next.delete('task');
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  return (
    <div>
      <PageHead title="Ghi chú" sub="Ghi chú tự viết, liên kết lưu về và sơ đồ tư duy. Tệp thì để ở Google Drive, OneDrive… rồi dán liên kết.">
        <ViewTabs options={VIEWS} value={view} onChange={setView} label="Phân loại ghi chú" />
        {canAdd && (
          <Button variant="secondary" onClick={() => capture.open({ type: 'LINK', spaceId })}>
            ＋ Từ liên kết
          </Button>
        )}
        {canAdd && (
          <PopMenu
            label="＋ Sơ đồ"
            className={styles.tplBtn}
            width={230}
            icon={
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '0 6px', fontSize: 13.5, fontWeight: 500 }}>
                <GitBranch size={14} aria-hidden="true" /> ＋ Sơ đồ
              </span>
            }
            items={[
              { heading: 'Chọn loại sơ đồ' },
              {
                label: 'Sơ đồ tư duy (Mindmap)',
                onSelect: () => router.push(spaceUrl(spaceId!, '/notes/new?kind=diagram&mode=mindmap')),
              },
              {
                label: 'Bảng vẽ tự do (Whiteboard)',
                onSelect: () => router.push(spaceUrl(spaceId!, '/notes/new?kind=diagram&mode=whiteboard')),
              },
            ]}
          />
        )}
        {canAdd && (
          <Button variant="secondary" onClick={() => void openToday()} title="Mở ghi chú của hôm nay, chưa có thì tạo">
            <CalendarDays size={14} aria-hidden="true" /> Hôm nay
          </Button>
        )}
        {canAdd && (
          <PopMenu
            label="Ghi chú từ mẫu"
            className={styles.tplBtn}
            width={220}
            icon={<FileStack size={16} />}
            items={[{ heading: 'Viết từ mẫu' }, ...NOTE_TEMPLATES.map((t) => ({ label: t.label, onSelect: () => router.push(spaceUrl(spaceId!, `/notes/new?tpl=${t.id}`)) }))]}
          />
        )}
        {canAdd && (
          <Button variant="primary" onClick={() => capture.open({ type: 'NOTE', spaceId })}>
            ＋ Ghi chú mới
          </Button>
        )}
      </PageHead>
      <LibraryScreen embedded kind={view === 'all' ? undefined : (view as LibraryKind)} linkedTo={linkedTo} onClearLinked={clearLinked} />
    </div>
  );
}

export default function NotesPage() {
  return (
    <Suspense fallback={<Skeleton height={300} />}>
      <NotesInner />
    </Suspense>
  );
}
