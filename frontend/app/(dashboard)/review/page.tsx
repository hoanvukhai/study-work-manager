'use client';

import React, { Suspense } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import PageHead from '@/components/layout/PageHead';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import StudyScreen from '@/components/screens/StudyScreen';
import DeckList from '@/components/study/DeckList';
import { Skeleton } from '@/components/ui/Skeleton';
import { useStudyStats } from '@/hooks/useStudy';
import { useScope } from '@/lib/scope-context';

/**
 * Khu Học tập (QD-66): tab «Ôn hôm nay» (ôn mọi bộ, hoặc một bộ với `?deck=<id>`) và tab «Bộ thẻ» (`?view=decks`).
 * Trang một bộ: /review/decks/<id>. Tab «Kiểm tra» làm ở bước sau (QD-68).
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
  ];
  const [view] = useViewParam(views);
  const deckId = params.get('deck') ?? undefined;
  // Đổi tab thì thôi ôn riêng một bộ (bỏ ?deck=)
  const setView = (v: string) => {
    const next = new URLSearchParams(params.toString());
    next.delete('deck');
    if (v === 'today') next.delete('view');
    else next.set('view', v);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  return (
    <div>
      <PageHead
        title="Học tập"
        sub={view === 'decks' ? 'Mỗi bộ một chủ đề: thêm thẻ, sửa, đảo mặt, dán nhiều dòng.' : 'Ôn đúng lúc sắp quên; thẻ của ghi chú liên quan việc sắp tới được xếp trước.'}
      >
        <ViewTabs options={views} value={view} onChange={setView} label="Học tập" />
      </PageHead>
      {view === 'decks' ? <DeckList spaceId={spaceId} /> : <StudyScreen embedded deckId={deckId} onPickDecks={() => setView('decks')} />}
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
