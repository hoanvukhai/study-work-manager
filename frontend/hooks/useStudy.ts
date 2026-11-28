'use client';

import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addCards,
  createStudySession,
  getFocusOf,
  deleteCard,
  getDeck,
  getDecks,
  getDueBySpace,
  getDueCards,
  getSessions,
  getStudyStats,
  restoreCard,
  reviewCard,
  updateCard,
  type DeckCard,
  type Grade,
  type StudyScope,
} from '@/lib/study-api';
import { useToast } from '@/components/ui/Toast';
import { shortTitle, useUndo } from '@/components/undo/UndoProvider';

export const STUDY_QUERY_KEY = ['study'];

export function useDecks(spaceId?: string, opts?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...STUDY_QUERY_KEY, 'decks', spaceId ?? null],
    queryFn: () => getDecks(spaceId),
    enabled: opts?.enabled ?? true,
  });
}

export function useDeck(id: string | null | undefined) {
  return useQuery({ queryKey: [...STUDY_QUERY_KEY, 'deck', id], queryFn: () => getDeck(id as string), enabled: !!id });
}

export function useDueCards(limit = 20, scope?: StudyScope) {
  return useQuery({
    queryKey: [...STUDY_QUERY_KEY, 'due', limit, scope?.spaceId ?? null, scope?.deckId ?? null],
    queryFn: () => getDueCards(limit, scope),
  });
}

export function useStudyStats(scope?: StudyScope) {
  return useQuery({ queryKey: [...STUDY_QUERY_KEY, 'stats', scope?.spaceId ?? null], queryFn: () => getStudyStats(scope) });
}

export function useDueBySpace() {
  return useQuery({ queryKey: [...STUDY_QUERY_KEY, 'due-by-space'], queryFn: getDueBySpace });
}

/** Thêm một hoặc nhiều thẻ vào bộ; thêm nhiều thì có «Hoàn tác» (bỏ các thẻ vừa thêm). */
export function useAddCards(deckId: string) {
  const qc = useQueryClient();
  const toast = useToast();
  const history = useUndo();
  return useCallback(
    async (cards: { front: string; back: string; noteId?: string }[]) => {
      try {
        const res = await addCards(deckId, cards);
        void qc.invalidateQueries({ queryKey: STUDY_QUERY_KEY });
        if (res.created > 1) {
          const ids = res.cards.map((c) => c.id);
          const entryId = history?.push({
            label: `Thêm ${res.created} thẻ`,
            undo: () => Promise.all(ids.map((id) => deleteCard(id))),
            redo: () => Promise.all(ids.map((id) => restoreCard(id))),
          });
          toast.success(`Đã thêm ${res.created} thẻ`, {
            undoText: 'Hoàn tác',
            onUndo: () =>
              void (history && entryId !== undefined
                ? history.undoEntry(entryId)
                : Promise.all(ids.map((id) => deleteCard(id))).then(() => qc.invalidateQueries({ queryKey: STUDY_QUERY_KEY }))),
            duration: 8000,
          });
        }
        return res;
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Không thêm được thẻ');
        return null;
      }
    },
    [deckId, qc, toast, history],
  );
}

/** Sửa hai mặt (đảo mặt là gửi hai mặt đổi chỗ). */
export function useUpdateCard() {
  const qc = useQueryClient();
  const toast = useToast();
  return useCallback(
    async (id: string, patch: { front?: string; back?: string }) => {
      try {
        const res = await updateCard(id, patch);
        void qc.invalidateQueries({ queryKey: STUDY_QUERY_KEY });
        return res;
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Không sửa được thẻ');
        return null;
      }
    },
    [qc, toast],
  );
}

/** Xoá một thẻ, có «Hoàn tác» (thẻ về đúng chỗ, giữ lịch ôn). */
export function useDeleteCard() {
  const qc = useQueryClient();
  const toast = useToast();
  const history = useUndo();
  return useCallback(
    async (card: DeckCard) => {
      try {
        await deleteCard(card.id);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Không xoá được thẻ');
        return;
      }
      void qc.invalidateQueries({ queryKey: STUDY_QUERY_KEY });
      const name = shortTitle(card.front);
      const entryId = history?.push({ label: `Xoá thẻ «${name}»`, undo: () => restoreCard(card.id), redo: () => deleteCard(card.id) });
      toast.success(`Đã xoá thẻ «${name}»`, {
        undoText: 'Hoàn tác',
        onUndo: () =>
          void (history && entryId !== undefined
            ? history.undoEntry(entryId)
            : restoreCard(card.id).then(() => qc.invalidateQueries({ queryKey: STUDY_QUERY_KEY }))),
        duration: 8000,
      });
    },
    [qc, toast, history],
  );
}

export function useReviewCard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, grade }: { id: string; grade: Grade }) => reviewCard(id, grade),
    // Không làm mới danh sách ôn ngay: phiên ôn đang chạy trên hàng đợi đã tải về
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: [...STUDY_QUERY_KEY, 'stats'] });
      void qc.invalidateQueries({ queryKey: [...STUDY_QUERY_KEY, 'decks'] });
      void qc.invalidateQueries({ queryKey: [...STUDY_QUERY_KEY, 'deck'] });
    },
  });
}

export function useCreateSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ minutes, objectId, spaceId }: { minutes: number; objectId?: string; spaceId?: string }) =>
      createStudySession(minutes, objectId, spaceId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: STUDY_QUERY_KEY });
    },
  });
}

/** Danh sách phiên tập trung hôm nay (hoặc theo khoảng from/to, TG-4). */
export function useSessions(scope?: { spaceId?: string; from?: string; to?: string }) {
  return useQuery({
    queryKey: [...STUDY_QUERY_KEY, 'sessions', scope?.spaceId ?? 'all', scope?.from ?? '', scope?.to ?? ''],
    queryFn: () => getSessions(scope),
  });
}

/** Thời gian tập trung đã gắn với một việc (khung chi tiết, 24/11). */
export function useFocusOf(objectId: string | null | undefined) {
  return useQuery({ queryKey: [...STUDY_QUERY_KEY, 'focus', objectId], queryFn: () => getFocusOf(objectId as string), enabled: !!objectId });
}
