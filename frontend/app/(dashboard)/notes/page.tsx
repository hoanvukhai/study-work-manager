'use client';

import React, { Suspense, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import { useScope } from '@/lib/scope-context';
import { useCapture } from '@/components/capture/CaptureProvider';
import { useObjects } from '@/hooks/useObjects';
import PopMenu from '@/components/ui/PopMenu';
import { CalendarDays, FileStack, GitBranch, Link2, Plus, Trash2 } from 'lucide-react';
import { getLibrary } from '@/lib/library-api';
import { NOTE_TEMPLATES, templateById, todayVN } from '@/lib/note-templates';
import { useToast } from '@/components/ui/Toast';
import { spaceUrl } from '@/lib/space-url';
import styles from './Notes.module.css';
import { Skeleton } from '@/components/ui/Skeleton';
import LibraryScreen from '@/components/screens/LibraryScreen';
import NotesTrashDialog from '@/components/notes/NotesTrashDialog';
import type { LibraryKind } from '@/lib/library-api';

/** Khu Ghi chú chia rõ: Tất cả · Ghi chú · Liên kết · Sơ đồ. */
const VIEWS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'note', label: 'Ghi chú' },
  { value: 'link', label: 'Liên kết' },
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
  const linkedTo = params.get('task') || undefined;
  const toast = useToast();
  const [trashOpen, setTrashOpen] = useState(false);
  const { data: trashedNotes = [] } = useObjects(
    { lifecycle: 'TRASH', type: 'NOTE', spaceId },
    { enabled: Boolean(spaceId) },
  );
  const trashCount = trashedNotes.filter((o) => o.type === 'NOTE').length;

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

      {canAdd && (
        <div className={styles.actionsCluster}>
          <button
            type="button"
            className={styles.toolBtn}
            onClick={() => void openToday()}
            title="Mở ghi chú của hôm nay, chưa có thì tạo"
          >
            <CalendarDays size={14} aria-hidden="true" />
            <span>Hôm nay</span>
          </button>

          <PopMenu
            label="Ghi chú từ mẫu"
            className={styles.toolBtn}
            width={224}
            icon={
              <span className={styles.popTriggerInner}>
                <FileStack size={14} aria-hidden="true" />
                <span>Mẫu</span>
              </span>
            }
            items={[
              { heading: 'Viết từ mẫu' },
              ...NOTE_TEMPLATES.map((t) => ({
                label: t.label,
                onSelect: () => router.push(spaceUrl(spaceId!, `/notes/new?tpl=${t.id}`)),
              })),
            ]}
          />

          <button
            type="button"
            className={styles.toolBtn}
            onClick={() => capture.open({ type: 'LINK', spaceId })}
          >
            <Link2 size={14} aria-hidden="true" />
            <span>＋ Từ liên kết</span>
          </button>

          <PopMenu
            label="＋ Sơ đồ"
            className={styles.toolBtn}
            width={236}
            icon={
              <span className={styles.popTriggerInner}>
                <GitBranch size={14} aria-hidden="true" />
                <span>＋ Sơ đồ</span>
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

          <button
            type="button"
            className={`${styles.toolBtn} ${trashCount > 0 ? styles.trashBtnHasItems : ''}`}
            onClick={() => setTrashOpen(true)}
            aria-label={trashCount > 0 ? `Thùng rác Ghi chú (${trashCount})` : 'Thùng rác Ghi chú'}
            title="Xem và khôi phục Ghi chú, Liên kết, Sơ đồ đã xoá"
          >
            <Trash2 size={14} aria-hidden="true" />
            <span>Thùng rác</span>
            {trashCount > 0 && <span className={styles.trashBadge}>{trashCount}</span>}
          </button>

          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => capture.open({ type: 'NOTE', spaceId })}
          >
            <Plus size={15} aria-hidden="true" />
            <span>＋ Ghi chú mới</span>
          </button>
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
