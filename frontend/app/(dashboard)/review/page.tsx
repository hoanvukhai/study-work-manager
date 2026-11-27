'use client';

import React, { Suspense } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import StudyScreen from '@/components/screens/StudyScreen';
import DeckList from '@/components/study/DeckList';
import QuizTab from '@/components/study/QuizTab';
import { Skeleton } from '@/components/ui/Skeleton';
import { useStudyStats } from '@/hooks/useStudy';
import { useScope } from '@/lib/scope-context';
import styles from '@/components/study/Study.module.css';

/**
 * Khu Học tập (QD-66): tab «Ôn hôm nay» (ôn mọi bộ, hoặc một bộ với `?deck=<id>`), tab «Bộ thẻ» (`?view=decks`)
 * và tab «Kiểm tra» (`?view=quiz`, QD-88). Trang một bộ: /review/decks/<id>.
 */
function ReviewInner() {
  const { spaceId } = useScope();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { data: stats } = useStudyStats({ spaceId });
  const views = [
    { value: 'today', label: 'Ôn hôm nay', count: stats && stats.dueNow > 0 ? stats.dueNow : undefined },
    { value: 'decks', label: 'Bộ thẻ' },
    { value: 'quiz', label: 'Kiểm tra' },
  ];
  const [view] = useViewParam(views);
  const deckId = params.get('deck') ?? undefined;

  const setView = (v: string) => {
    const next = new URLSearchParams(params.toString());
    next.delete('deck');
    if (v === 'today') next.delete('view');
    else next.set('view', v);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const subText =
    view === 'decks'
      ? 'Mỗi bộ một chủ đề: thêm thẻ, sửa, đảo mặt, dán nhiều dòng.'
      : view === 'quiz'
        ? 'Tự kiểm tra nhanh bằng trắc nghiệm, đúng sai hoặc gõ đáp án; không đổi lịch ôn.'
        : 'Ôn đúng lúc sắp quên; thẻ của ghi chú liên quan việc sắp tới được xếp trước.';

  return (
    <div className={styles.stageRoot}>
      <div className={styles.studyHeaderBand}>
        <div className={styles.headerTopRow}>
          <div className={styles.headerTitleGroup}>
            <h1 className={styles.headerTitle}>Học tập</h1>
            <ViewTabs options={views} value={view} onChange={setView} label="Học tập" />
          </div>
          <p className={styles.headerSub}>{subText}</p>
        </div>
      </div>

      <div className={styles.studyViewport}>
        <div className={styles.studyInner}>
          {view === 'decks' ? (
            <DeckList spaceId={spaceId} />
          ) : view === 'quiz' ? (
            <QuizTab spaceId={spaceId} initialDeckId={deckId} onPickDecks={() => setView('decks')} />
          ) : (
            <StudyScreen embedded deckId={deckId} onPickDecks={() => setView('decks')} />
          )}
        </div>
      </div>
    </div>
  );
}

export default function ReviewPage() {
  return (
    <Suspense fallback={<Skeleton height={300} />}>
      <ReviewInner />
    </Suspense>
  );
}
