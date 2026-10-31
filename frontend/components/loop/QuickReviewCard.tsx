'use client';

import React, { useState } from 'react';
import { Button, Dialog } from '@/components/ui';
import ReviewSession from '@/components/study/ReviewSession';
import styles from './Loop.module.css';

/** "Ôn nhanh trước khi làm": thẻ đến hạn của ghi chú liên quan tới việc sắp hạn (spec L5). */
export default function QuickReviewCard({ noteIds, dueCards, firstNoteTitle }: { noteIds: string[]; dueCards: number; firstNoteTitle: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className={styles.quickReview}>
        <span>
          📚 Ôn nhanh <strong>{dueCards} thẻ</strong> từ «{firstNoteTitle}» trước khi làm
        </span>
        <Button size="sm" onClick={() => setOpen(true)}>
          Ôn ngay
        </Button>
      </div>
      {open && (
        <Dialog open onClose={() => setOpen(false)} title="Ôn nhanh trước khi làm" maxWidth={620} zIndex={1300}>
          <ReviewSession noteIds={noteIds} />
        </Dialog>
      )}
    </>
  );
}
