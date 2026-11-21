'use client';

import React, { Suspense, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import PageHead from '@/components/layout/PageHead';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import { useCapture } from '@/components/capture/CaptureProvider';
import { fileTitle } from '@/components/capture/AddForms';
import captureStyles from '@/components/capture/Capture.module.css';
import { useCreateObject } from '@/hooks/useObjects';
import { uploadAttachment } from '@/lib/extras-api';
import { useScope } from '@/lib/scope-context';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { Skeleton } from '@/components/ui/Skeleton';
import LibraryScreen from '@/components/screens/LibraryScreen';
import type { LibraryKind } from '@/lib/library-api';

const VIEWS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'file', label: 'Tệp' },
  { value: 'video', label: 'Video' },
  { value: 'link', label: 'Liên kết' },
];

const hasFiles = (e: React.DragEvent) => Array.from(e.dataTransfer.types ?? []).includes('Files');

/**
 * Khu Thư viện (plan/12 9.B): thứ lấy từ ngoài vào, gồm tệp, video (YouTube) và liên kết web. Luôn có.
 * Thêm: nút «＋ Tài liệu» (dán liên kết hoặc tải tệp), hoặc kéo thả tệp vào trang: mỗi tệp thành một tài liệu.
 */
function LibraryInner() {
  const [view, setView] = useViewParam(VIEWS);
  const capture = useCapture();
  const toast = useToast();
  const qc = useQueryClient();
  const create = useCreateObject();
  const { spaceId, space } = useScope();
  const canAdd = !!space && space.role !== 'VIEWER';
  const [dragging, setDragging] = useState(false);
  const depth = useRef(0);

  const addFiles = async (files: File[]) => {
    if (!spaceId) return;
    let added = 0;
    let lastTitle = '';
    for (const f of files) {
      try {
        const created = await create.mutateAsync({ type: 'REFERENCE', title: fileTitle(f.name), spaceId });
        try {
          await uploadAttachment(created.id, f);
          added += 1;
          lastTitle = created.title;
        } catch (e) {
          toast.error(`Đã tạo «${created.title}» nhưng chưa tải được tệp${e instanceof Error ? `: ${e.message}` : ''}`);
        }
      } catch (e) {
        toast.error(`Không thêm được «${f.name}»${e instanceof Error ? `: ${e.message}` : ''}`);
      }
    }
    qc.invalidateQueries({ queryKey: ['library'] });
    if (added === 1) toast.success(`Đã thêm «${lastTitle}»`);
    else if (added > 1) toast.success(`Đã thêm ${added} tài liệu`);
  };

  const drop = canAdd
    ? {
        onDragEnter: (e: React.DragEvent) => {
          if (!hasFiles(e)) return;
          depth.current += 1;
          setDragging(true);
        },
        onDragOver: (e: React.DragEvent) => {
          if (hasFiles(e)) e.preventDefault();
        },
        onDragLeave: (e: React.DragEvent) => {
          if (!hasFiles(e)) return;
          depth.current = Math.max(0, depth.current - 1);
          if (depth.current === 0) setDragging(false);
        },
        onDrop: (e: React.DragEvent) => {
          if (!hasFiles(e)) return;
          e.preventDefault();
          depth.current = 0;
          setDragging(false);
          const files = Array.from(e.dataTransfer.files ?? []);
          if (files.length) void addFiles(files);
        },
      }
    : {};

  return (
    <div className={captureStyles.dropArea} {...drop}>
      {dragging && <div className={captureStyles.dropOverlay}>Thả tệp để thêm vào Thư viện</div>}
      <PageHead
        title="Thư viện"
        sub={canAdd ? 'Thứ bạn lấy từ ngoài vào: tệp, video và liên kết. Kéo thả tệp vào trang này để thêm nhanh.' : 'Thứ bạn lấy từ ngoài vào: tệp, video và liên kết.'}
      >
        <ViewTabs options={VIEWS} value={view} onChange={setView} label="Loại tài liệu" />
        {canAdd && (
          <Button variant="primary" onClick={() => capture.open({ type: 'REFERENCE', spaceId })}>
            ＋ Tài liệu
          </Button>
        )}
      </PageHead>
      <LibraryScreen embedded only="REFERENCE" kind={view === 'all' ? undefined : (view as LibraryKind)} />
    </div>
  );
}

export default function LibraryPage() {
  return (
    <Suspense fallback={<Skeleton height={300} />}>
      <LibraryInner />
    </Suspense>
  );
}
