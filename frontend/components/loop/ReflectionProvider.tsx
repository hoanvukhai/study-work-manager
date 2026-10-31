'use client';

import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui';
import {
  createReflection,
  getLoopObject,
  ReflectionPrompt,
  ReflectionSource,
  ReflectReason,
  Suggestion,
  undoReflection,
} from '@/lib/loop-api';
import { getObject, ObjectType } from '@/lib/objects-api';
import ReflectDialog from './ReflectDialog';

export interface ReflectDialogState {
  objectId: string;
  title: string;
  type: ObjectType;
  source: ReflectionSource;
  reasons: ReflectReason[];
  suggestion: Suggestion;
  /** Mở tự động sau khi xong việc (đóng không ghi thì báo "để sau"). */
  fromPrompt: boolean;
}

interface ReflectionApi {
  /** Mời đúc kết sau khi PATCH trả `reflection.prompt`. */
  offer(object: { id: string; title: string; type: ObjectType }, payload: ReflectionPrompt, mode?: 'dialog' | 'toast'): void;
  /** Mở khung đúc kết cho một mục bất kỳ (thủ công, hàng chờ, thông báo). */
  openFor(objectId: string, source: ReflectionSource): Promise<void>;
  /** Bỏ qua việc đúc kết (có Hoàn tác). */
  skip(objectId: string, source?: ReflectionSource): Promise<void>;
}

const ReflectionContext = createContext<ReflectionApi | null>(null);

export const useReflection = () => {
  const ctx = useContext(ReflectionContext);
  if (!ctx) throw new Error('useReflection phải được dùng bên trong ReflectionProvider');
  return ctx;
};

/** Dùng ở nơi có thể nằm ngoài Provider (ví dụ hook chung): không báo lỗi. */
export const useReflectionOptional = () => useContext(ReflectionContext);

const OFFER_MS = 8000;
const MAX_OFFERS = 3;

export function ReflectionProvider({ children }: { children: React.ReactNode }) {
  const toast = useToast();
  const router = useRouter();
  const qc = useQueryClient();
  const [dialog, setDialog] = useState<ReflectDialogState | null>(null);
  const dialogRef = useRef<ReflectDialogState | null>(null);
  const offerTimes = useRef<number[]>([]);

  const setDialogBoth = useCallback((d: ReflectDialogState | null) => {
    dialogRef.current = d;
    setDialog(d);
  }, []);

  const refresh = useCallback(() => {
    for (const key of [['loop'], ['objects'], ['reports']]) qc.invalidateQueries({ queryKey: key });
  }, [qc]);

  const skip = useCallback(
    async (objectId: string, source: ReflectionSource = 'PROMPT') => {
      try {
        const res = await createReflection({ objectId, kind: 'SKIPPED', source });
        refresh();
        toast.success('Đã bỏ qua — sẽ không hỏi lại việc này', {
          undoText: 'Hoàn tác',
          onUndo: async () => {
            try {
              await undoReflection(res.reflection.id);
              refresh();
              toast.info('Đã hoàn tác');
            } catch (e) {
              toast.error(e instanceof Error ? e.message : 'Không hoàn tác được');
            }
          },
        });
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Không bỏ qua được');
      }
    },
    [refresh, toast],
  );

  const openFor = useCallback(
    async (objectId: string, source: ReflectionSource) => {
      try {
        const [info, obj] = await Promise.all([
          qc.fetchQuery({ queryKey: ['loop', 'object', objectId], queryFn: () => getLoopObject(objectId), staleTime: 0 }),
          qc.fetchQuery({ queryKey: ['objects', objectId], queryFn: () => getObject(objectId), staleTime: 0 }),
        ]);
        if (!info.experience) {
          toast.error('Ghi chú không có gì để đúc kết — hãy mở Việc, Sự kiện hoặc Tài liệu');
          return;
        }
        setDialogBoth({
          objectId,
          title: obj.title,
          type: obj.type,
          source,
          reasons: info.experience.eligibility.reasons,
          suggestion: info.experience.suggestion,
          fromPrompt: false,
        });
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Không mở được khung đúc kết');
      }
    },
    [qc, setDialogBoth, toast],
  );

  const offer = useCallback<ReflectionApi['offer']>(
    (object, payload, mode = 'dialog') => {
      if (mode === 'dialog' && !dialogRef.current) {
        setDialogBoth({
          objectId: object.id,
          title: object.title,
          type: object.type,
          source: 'PROMPT',
          reasons: payload.reasons,
          suggestion: payload.suggestion,
          fromPrompt: true,
        });
        return;
      }
      // Một lúc chỉ một khung hỏi; lời mời thêm chỉ là toast, nhiều quá thì gộp lại
      const now = Date.now();
      offerTimes.current = offerTimes.current.filter((t) => now - t < OFFER_MS);
      if (offerTimes.current.length >= MAX_OFFERS) {
        toast.show({
          type: 'info',
          message: 'Có nhiều việc vừa xong đang chờ đúc kết',
          undoText: 'Xem',
          onUndo: () => router.push('/reports#duc-ket'),
          duration: OFFER_MS,
        });
        return;
      }
      offerTimes.current.push(now);
      toast.show({
        type: 'success',
        title: `Xong «${object.title}»`,
        message: 'Rút kinh nghiệm luôn?',
        undoText: 'Đúc kết',
        onUndo: () => {
          setDialogBoth({
            objectId: object.id,
            title: object.title,
            type: object.type,
            source: 'PROMPT',
            reasons: payload.reasons,
            suggestion: payload.suggestion,
            fromPrompt: true,
          });
        },
        secondary: { label: 'Bỏ qua', onClick: () => void skip(object.id) },
        duration: OFFER_MS,
      });
    },
    [router, setDialogBoth, skip, toast],
  );

  const api = useMemo<ReflectionApi>(() => ({ offer, openFor, skip }), [offer, openFor, skip]);

  const handleClose = (reason: 'later' | 'done') => {
    const current = dialogRef.current;
    setDialogBoth(null);
    if (reason === 'later' && current?.fromPrompt) {
      toast.info('Đã để sau — xem lại trong Báo cáo tuần');
    }
  };

  return (
    <ReflectionContext.Provider value={api}>
      {children}
      {dialog && <ReflectDialog key={dialog.objectId} state={dialog} onClose={handleClose} />}
    </ReflectionContext.Provider>
  );
}
