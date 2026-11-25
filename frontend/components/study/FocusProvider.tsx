'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useCreateSession } from '@/hooks/useStudy';
import { useToast } from '@/components/ui/Toast';

type Mode = 'focus' | 'break';

export const FOCUS_OPTIONS = [15, 25, 45, 60];
const BREAK_MINUTES = 5;

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

interface FocusValue {
  focusMinutes: number;
  mode: Mode;
  secondsLeft: number;
  running: boolean;
  objectId: string;
  /** Không gian đã bấm «Bắt đầu» (để nút đồng hồ dẫn về đúng chỗ). */
  startedInSpace?: string;
  /** Có phiên đang chạy hoặc tạm dừng giữa chừng (để nút đồng hồ hiện số phút). */
  active: boolean;
  pristine: boolean;
  start: (spaceId?: string) => void;
  pause: () => void;
  finishEarly: () => Promise<void>;
  changeFocus: (m: number) => void;
  setObjectId: (id: string) => void;
}

const Ctx = createContext<FocusValue | null>(null);

export function useFocus(): FocusValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useFocus phải nằm trong FocusProvider');
  return v;
}

/** Giữ đồng hồ Tập trung ở khung ngoài để đổi trang vẫn chạy tiếp (plan/14 §3.4). Tải lại trang thì mất. */
export function FocusProvider({ children }: { children: React.ReactNode }) {
  const toast = useToast();
  const sessionMutation = useCreateSession();

  const [focusMinutes, setFocusMinutes] = useState(25);
  const [mode, setMode] = useState<Mode>('focus');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  // Đã bấm Bắt đầu trong phiên này (dù tạm dừng ngay < 500ms khiến secondsLeft làm tròn về ban đầu, P23)
  const [started, setStarted] = useState(false);
  const [objectId, setObjectId] = useState('');
  // Đọc qua ref: đổi «đang làm gì» khi đồng hồ đang chạy vẫn được ghi đúng lúc hết giờ
  const objectIdRef = useRef('');
  objectIdRef.current = objectId;
  const [startedInSpace, setStartedInSpace] = useState<string | undefined>();
  const startedInSpaceRef = useRef<string | undefined>(undefined);
  startedInSpaceRef.current = startedInSpace;

  // Mốc kết thúc tuyệt đối → đồng hồ không bị trôi khi tab bị trình duyệt làm chậm
  const endAtRef = useRef<number>(0);

  const saveSession = useCallback(
    async (minutes: number) => {
      if (minutes < 1) return;
      try {
        await sessionMutation.mutateAsync({
          minutes,
          objectId: objectIdRef.current || undefined,
          spaceId: startedInSpaceRef.current,
        });
        toast.success(`Đã ghi ${minutes} phút tập trung`);
      } catch {
        toast.error('Không lưu được phiên tập trung');
      }
    },
    [sessionMutation, toast],
  );

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const left = Math.round((endAtRef.current - Date.now()) / 1000);
      if (left > 0) {
        setSecondsLeft(left);
        return;
      }
      setRunning(false);
      if (mode === 'focus') {
        void saveSession(focusMinutes);
        setMode('break');
        setSecondsLeft(BREAK_MINUTES * 60);
        toast.info('Hết giờ tập trung. Nghỉ 5 phút nhé!');
      } else {
        setMode('focus');
        setSecondsLeft(focusMinutes * 60);
        setStarted(false);
        toast.info('Hết giờ nghỉ. Sẵn sàng phiên mới!');
      }
    }, 500);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, mode, focusMinutes]);

  const start = useCallback(
    (spaceId?: string) => {
      endAtRef.current = Date.now() + secondsLeft * 1000;
      setStartedInSpace((cur) => (cur && !(secondsLeft === focusMinutes * 60 && mode === 'focus') ? cur : spaceId));
      setStarted(true);
      setRunning(true);
    },
    [secondsLeft, focusMinutes, mode],
  );

  const pause = useCallback(() => {
    setSecondsLeft(Math.max(0, Math.round((endAtRef.current - Date.now()) / 1000)));
    setRunning(false);
  }, []);

  /** Kết thúc sớm: nếu đã tập trung ≥ 1 phút thì vẫn ghi lại thời gian thật. */
  const finishEarly = useCallback(async () => {
    const left = Math.max(0, Math.round((endAtRef.current - Date.now()) / 1000));
    const elapsedMin = mode === 'focus' ? Math.floor((focusMinutes * 60 - (running ? left : secondsLeft)) / 60) : 0;
    setRunning(false);
    setStarted(false);
    if (mode === 'focus' && elapsedMin >= 1) await saveSession(Math.min(elapsedMin, focusMinutes));
    setMode('focus');
    setSecondsLeft(focusMinutes * 60);
    setStartedInSpace(undefined);
  }, [mode, focusMinutes, running, secondsLeft, saveSession]);

  const changeFocus = useCallback(
    (m: number) => {
      setFocusMinutes(m);
      if (!running && mode === 'focus') {
        setSecondsLeft(m * 60);
        setStarted(false);
      }
    },
    [running, mode],
  );

  const pristine = !running && !started && mode === 'focus' && secondsLeft === focusMinutes * 60;

  const value = useMemo<FocusValue>(
    () => ({ focusMinutes, mode, secondsLeft, running, objectId, startedInSpace, active: running || !pristine, pristine, start, pause, finishEarly, changeFocus, setObjectId }),
    [focusMinutes, mode, secondsLeft, running, objectId, startedInSpace, pristine, start, pause, finishEarly, changeFocus],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
