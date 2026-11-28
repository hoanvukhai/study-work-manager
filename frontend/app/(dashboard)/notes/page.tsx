'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import { useScope } from '@/lib/scope-context';
import { useCapture } from '@/components/capture/CaptureProvider';
import { useObjects } from '@/hooks/useObjects';
import PopMenu from '@/components/ui/PopMenu';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import { getLibrary } from '@/lib/library-api';
import { NOTE_TEMPLATES, templateById, todayVN } from '@/lib/note-templates';
import { useToast } from '@/components/ui/Toast';
import { spaceUrl } from '@/lib/space-url';
import styles from './Notes.module.css';
import { Skeleton } from '@/components/ui/Skeleton';
import LibraryScreen from '@/components/screens/LibraryScreen';
import NotesTrashDialog from '@/components/notes/NotesTrashDialog';
import type { LibraryKind } from '@/lib/library-api';

/** Khu Ghi chú gộp gọn 2 thực thể cốt lõi: Ghi chú (kể cả có gắn nguồn URL) và Sơ đồ (Mindmap / Whiteboard). */
const VIEWS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'note', label: 'Ghi chú' },
  { value: 'diagram', label: 'Sơ đồ' },
];

function NotesInner() {
  const [view, setView] = useViewParam(VIEWS);
  const capture = useCapture();
  const { spaceId, space } = useScope();
  const canAdd = !!space;
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const rawView = params.get('view');
  const linkedTo = params.get('task') || undefined;
  const toast = useToast();
  const [trashOpen, setTrashOpen] = useState(false);
  const { data: trashedNotes = [] } = useObjects(
    { lifecycle: 'TRASH', type: 'NOTE', spaceId },
    { enabled: Boolean(spaceId) },
  );
  const trashCount = trashedNotes.filter((o) => o.type === 'NOTE').length;

  // Chuyển mượt đường dẫn cũ (?view=link hoặc ?view=video) về tab «Ghi chú»
  useEffect(() => {
    if (rawView === 'link' || rawView === 'video') {
      setView('note');
    }
  }, [rawView, setView]);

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

  const headerTop = (
    <div className={styles.topRow}>
      <div className={styles.titleGroup}>
        <h1 className={styles.pageTitle}>Ghi chú</h1>
        <ViewTabs options={VIEWS} value={view} onChange={setView} label="Phân loại ghi chú" />
      </div>

      {canAdd && spaceId && (
        <div className={styles.actionsCluster}>
          <button
            type="button"
            className={`${styles.toolBtn} ${trashCount > 0 ? styles.trashBtnHasItems : ''}`}
            onClick={() => setTrashOpen(true)}
            aria-label={trashCount > 0 ? `Thùng rác Ghi chú (${trashCount})` : 'Thùng rác Ghi chú'}
            title="Xem và khôi phục Ghi chú, Sơ đồ đã xoá"
          >
            <Trash2 size={14} aria-hidden="true" />
            <span>Thùng rác</span>
            {trashCount > 0 && <span className={styles.trashBadge}>{trashCount}</span>}
          </button>

          <div className={styles.primarySplit} role="group" aria-label="Tạo mới trong khu Ghi chú">
            <button
              type="button"
              className={styles.primarySplitMain}
              aria-label="＋ Ghi chú mới"
              onClick={() => capture.open({ type: 'NOTE', spaceId })}
            >
              <Plus size={15} aria-hidden="true" />
              <span>Ghi chú mới</span>
            </button>

            <PopMenu
              label="Tuỳ chọn tạo mới"
              className={styles.primarySplitMore}
              width={248}
              icon={<ChevronDown size={14} aria-hidden="true" />}
              items={[
                { heading: 'Ghi chú' },
                {
                  label: 'Ghi chú trống',
                  onSelect: () => capture.open({ type: 'NOTE', spaceId }),
                },
                {
                  label: 'Ghi chú hôm nay',
                  onSelect: () => void openToday(),
                },
                {
                  label: 'Ghi chú kèm nguồn (URL)…',
                  onSelect: () => capture.open({ type: 'LINK', spaceId }),
                },
                { heading: 'Viết từ mẫu', dividerBefore: true },
                ...NOTE_TEMPLATES.map((t) => ({
                  label: t.label,
                  onSelect: () => router.push(spaceUrl(spaceId, `/notes/new?tpl=${t.id}`)),
                })),
                { heading: 'Sơ đồ trực quan', dividerBefore: true },
                {
                  label: 'Sơ đồ tư duy (Mindmap)',
                  onSelect: () => router.push(spaceUrl(spaceId, '/notes/new?kind=diagram&mode=mindmap')),
                },
                {
                  label: 'Bảng vẽ tự do (Whiteboard)',
                  onSelect: () => router.push(spaceUrl(spaceId, '/notes/new?kind=diagram&mode=whiteboard')),
                },
              ]}
            />
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className={styles.page}>
      <LibraryScreen
        embedded
        headerTop={headerTop}
        kind={view === 'all' ? undefined : (view as LibraryKind)}
        linkedTo={linkedTo}
        onClearLinked={clearLinked}
      />
      {spaceId && (
        <NotesTrashDialog
          open={trashOpen}
          onClose={() => setTrashOpen(false)}
          spaceId={spaceId}
          spaceName={space?.name ?? 'Không gian'}
        />
      )}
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
