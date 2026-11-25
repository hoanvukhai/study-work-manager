'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useCreateSession } from '@/hooks/useStudy';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/lib/auth-context';

type Mode = 'focus' | 'break';

export const FOCUS_OPTIONS = [15, 25, 45, 60];
const BREAK_MINUTES = 5;
const STORAGE_PREFIX = 'orbit.focus.';
const SOUND_KEY = 'orbit.focus.sound';
const DONE_TITLE_PREFIX = '⏰ Hết giờ · ';
const storageKey = (userId: string) => `${STORAGE_PREFIX}${userId}`;

/** Đọc tuỳ chọn âm báo hết giờ (mặc định bật). */
function readSoundPref(): boolean {
  try {
    const v = localStorage.getItem(SOUND_KEY);
    return v !== '0' && v !== 'false';
  } catch {
    return true;
  }
}

/** Tiếng «ting» ngắn (880 Hz, ~0,2s) bằng Web Audio, bỏ qua nếu trình duyệt chặn phát tự động. */
function playChime() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      void ctx.close().catch(() => undefined);
    };
    osc.start();
    osc.stop(ctx.currentTime + 0.22);
  } catch {
    // Trình duyệt có thể chặn AudioContext khi chưa tương tác
  }
}

interface PersistedFocus {
  v: 1;
  focusMinutes: number;
  mode: Mode;
  running: boolean;
  endAt: number;
  secondsLeft: number;
  objectId: string;
  startedInSpace?: string;
  savedEndAt?: number;
}

function readFocus(userId: string): PersistedFocus | null {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<PersistedFocus>;
    if (p?.v !== 1) return null;
    if (typeof p.focusMinutes !== 'number' || !Number.isFinite(p.focusMinutes) || p.focusMinutes <= 0) return null;
    if (p.mode !== 'focus' && p.mode !== 'break') return null;
    if (typeof p.running !== 'boolean') return null;
    if (typeof p.endAt !== 'number' || !Number.isFinite(p.endAt)) return null;
    if (typeof p.secondsLeft !== 'number' || !Number.isFinite(p.secondsLeft)) return null;
    return {
      v: 1,
      focusMinutes: p.focusMinutes,
      mode: p.mode,
      running: p.running,
      endAt: p.endAt,
      secondsLeft: Math.max(0, Math.round(p.secondsLeft)),
      objectId: typeof p.objectId === 'string' ? p.objectId : '',
      startedInSpace: typeof p.startedInSpace === 'string' ? p.startedInSpace : undefined,
      savedEndAt: typeof p.savedEndAt === 'number' && Number.isFinite(p.savedEndAt) ? p.savedEndAt : undefined,
    };
  } catch {
    return null;
  }
}

function writeFocus(userId: string, data: PersistedFocus) {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(data));
  } catch {
    // Bỏ qua nếu trình duyệt chặn lưu cục bộ
  }
}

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
  soundEnabled: boolean;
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
  setSoundEnabled: (enabled: boolean) => void;
}

const Ctx = createContext<FocusValue | null>(null);

export function useFocus(): FocusValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useFocus phải nằm trong FocusProvider');
  return v;
}

/** Giữ đồng hồ Tập trung ở khung ngoài và lưu theo người dùng trên localStorage để tải lại trang vẫn chạy (QD-87). */
export function FocusProvider({ children }: { children: React.ReactNode }) {
  const toast = useToast();
  const { user } = useAuth();
  const userId = user?.id;
  const userIdRef = useRef<string | undefined>(undefined);
  userIdRef.current = userId;

  const sessionMutation = useCreateSession();

  const [focusMinutes, setFocusMinutes] = useState(25);
  const [mode, setMode] = useState<Mode>('focus');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  // Tách khỏi `secondsLeft` để effect lưu localStorage chỉ chạy khi bấm/chuyển trạng thái, không ghi mỗi giây
  const [pausedSeconds, setPausedSeconds] = useState(25 * 60);
  const [endAt, setEndAt] = useState(0);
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
  const [savedEndAt, setSavedEndAt] = useState<number | undefined>();
  const savedEndAtRef = useRef<number | undefined>(undefined);
  savedEndAtRef.current = savedEndAt;

  // Mốc kết thúc tuyệt đối → đồng hồ không bị trôi khi tab bị trình duyệt làm chậm
  const endAtRef = useRef<number>(0);
  // Dùng state thay ref để effect lưu không chạy với state cũ trước khi commit kết quả đọc từ localStorage (kể cả StrictMode)
  const [hydratedUser, setHydratedUser] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabledState] = useState(true);
  const soundEnabledRef = useRef(true);
  soundEnabledRef.current = soundEnabled;
  const origTitleRef = useRef<string | null>(null);

  useEffect(() => {
    const pref = readSoundPref();
    soundEnabledRef.current = pref;
    setSoundEnabledState(pref);
  }, []);

  const setSoundEnabled = useCallback((enabled: boolean) => {
    soundEnabledRef.current = enabled;
    setSoundEnabledState(enabled);
    try {
      localStorage.setItem(SOUND_KEY, enabled ? '1' : '0');
    } catch {
      // Bỏ qua nếu trình duyệt chặn lưu cục bộ
    }
  }, []);

  const restoreTitle = useCallback(() => {
    if (origTitleRef.current === null) return;
    if (typeof document !== 'undefined' && document.title.startsWith(DONE_TITLE_PREFIX)) {
      document.title = origTitleRef.current;
    }
    origTitleRef.current = null;
  }, []);

  useEffect(() => {
    const onVisible = () => {
      if (!document.hidden) restoreTitle();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      restoreTitle();
    };
  }, [restoreTitle]);

  const notifyTimerDone = useCallback((finishedMode: Mode) => {
    if (soundEnabledRef.current) playChime();
    if (typeof document !== 'undefined' && !document.title.startsWith(DONE_TITLE_PREFIX)) {
      origTitleRef.current = document.title;
      document.title = `${DONE_TITLE_PREFIX}${origTitleRef.current}`;
    }
    // Chỉ dùng quyền đã được cấp sẵn ở Cài đặt (không gọi requestPermission mới)
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        if (finishedMode === 'focus') {
          new Notification('Hết giờ tập trung', { body: 'Nghỉ 5 phút nhé.' });
        } else {
          new Notification('Hết giờ nghỉ', { body: 'Sẵn sàng phiên mới.' });
        }
      } catch {
        // Trình duyệt có thể chặn Notification khởi tạo trực tiếp
      }
    }
  }, []);

  const saveSession = useCallback(
    async (minutes: number, override?: { objectId?: string; spaceId?: string }) => {
      if (minutes < 1) return;
      try {
        await sessionMutation.mutateAsync({
          minutes,
          objectId: override ? override.objectId : objectIdRef.current || undefined,
          spaceId: override ? override.spaceId : startedInSpaceRef.current,
        });
        toast.success(`Đã ghi ${minutes} phút tập trung`);
      } catch {
        toast.error('Không lưu được phiên tập trung');
      }
    },
    [sessionMutation, toast],
  );

  // Đọc lại trạng thái khi gắn vào trang hoặc đổi người dùng; xử lý phiên hết giờ khi trang đang đóng
  const prevUidRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    const prevUid = prevUidRef.current;
    prevUidRef.current = userId;
    if (!userId) {
      if (prevUid) {
        setHydratedUser(null);
        endAtRef.current = 0;
        savedEndAtRef.current = undefined;
        setFocusMinutes(25);
        setMode('focus');
        setSecondsLeft(25 * 60);
        setPausedSeconds(25 * 60);
        setEndAt(0);
        setRunning(false);
        setStarted(false);
        setObjectId('');
        setStartedInSpace(undefined);
        setSavedEndAt(undefined);
      }
      return;
    }

    const data = readFocus(userId);
    if (!data) {
      setHydratedUser(userId);
      return;
    }

    const now = Date.now();
    if (data.running && data.endAt > now) {
      const left = Math.max(1, Math.round((data.endAt - now) / 1000));
      endAtRef.current = data.endAt;
      objectIdRef.current = data.objectId;
      startedInSpaceRef.current = data.startedInSpace;
      savedEndAtRef.current = data.savedEndAt;
      setFocusMinutes(data.focusMinutes);
      setMode(data.mode);
      setSecondsLeft(left);
      setPausedSeconds(data.secondsLeft);
      setEndAt(data.endAt);
      setRunning(true);
      setStarted(true);
      setObjectId(data.objectId);
      setStartedInSpace(data.startedInSpace);
      setSavedEndAt(data.savedEndAt);
    } else if (data.running && data.endAt <= now && data.mode === 'focus') {
      const alreadySaved = data.savedEndAt === data.endAt;
      const breakEnd = data.endAt + BREAK_MINUTES * 60_000;
      const breakLeftMs = breakEnd - now;
      const breakActive = breakLeftMs > 0;
      const next: PersistedFocus = breakActive
        ? {
            v: 1,
            focusMinutes: data.focusMinutes,
            mode: 'break',
            running: true,
            endAt: breakEnd,
            secondsLeft: Math.ceil(breakLeftMs / 1000),
            objectId: data.objectId,
            startedInSpace: data.startedInSpace,
            savedEndAt: data.endAt,
          }
        : {
            v: 1,
            focusMinutes: data.focusMinutes,
            mode: 'focus',
            running: false,
            endAt: 0,
            secondsLeft: data.focusMinutes * 60,
            objectId: data.objectId,
            startedInSpace: undefined,
            savedEndAt: data.endAt,
          };
      // Ghi savedEndAt xuống localStorage trước khi gọi API để tải lại nhanh hoặc StrictMode không ghi trùng
      writeFocus(userId, next);
      endAtRef.current = next.endAt;
      objectIdRef.current = next.objectId;
      startedInSpaceRef.current = next.startedInSpace;
      savedEndAtRef.current = data.endAt;
      setFocusMinutes(next.focusMinutes);
      setMode(next.mode);
      setSecondsLeft(next.secondsLeft);
      setPausedSeconds(next.secondsLeft);
      setEndAt(next.endAt);
      setRunning(next.running);
      setStarted(breakActive);
      setObjectId(next.objectId);
      setStartedInSpace(next.startedInSpace);
      setSavedEndAt(data.endAt);
      if (!alreadySaved) {
        void saveSession(data.focusMinutes, { objectId: data.objectId || undefined, spaceId: data.startedInSpace });
      }
    } else if (data.running && data.endAt <= now && data.mode === 'break') {
      const next: PersistedFocus = {
        v: 1,
        focusMinutes: data.focusMinutes,
        mode: 'focus',
        running: false,
        endAt: 0,
        secondsLeft: data.focusMinutes * 60,
        objectId: data.objectId,
        startedInSpace: undefined,
        savedEndAt: data.savedEndAt,
      };
      writeFocus(userId, next);
      endAtRef.current = 0;
      objectIdRef.current = next.objectId;
      startedInSpaceRef.current = undefined;
      savedEndAtRef.current = data.savedEndAt;
      setFocusMinutes(next.focusMinutes);
      setMode('focus');
      setSecondsLeft(next.secondsLeft);
      setPausedSeconds(next.secondsLeft);
      setEndAt(0);
      setRunning(false);
      setStarted(false);
      setObjectId(next.objectId);
      setStartedInSpace(undefined);
      setSavedEndAt(data.savedEndAt);
    } else {
      const wasStarted = data.mode === 'break' || data.secondsLeft < data.focusMinutes * 60 || Boolean(data.startedInSpace);
      endAtRef.current = 0;
      objectIdRef.current = data.objectId;
      startedInSpaceRef.current = data.startedInSpace;
      savedEndAtRef.current = data.savedEndAt;
      setFocusMinutes(data.focusMinutes);
      setMode(data.mode);
      setSecondsLeft(data.secondsLeft);
      setPausedSeconds(data.secondsLeft);
      setEndAt(0);
      setRunning(false);
      setStarted(wasStarted);
      setObjectId(data.objectId);
      setStartedInSpace(data.startedInSpace);
      setSavedEndAt(data.savedEndAt);
    }

    setHydratedUser(userId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // Lưu mỗi khi cài đặt hoặc trạng thái chạy đổi; không chạy mỗi giây
  useEffect(() => {
    if (!userId || hydratedUser !== userId) return;
    writeFocus(userId, {
      v: 1,
      focusMinutes,
      mode,
      running,
      endAt,
      secondsLeft: pausedSeconds,
      objectId,
      startedInSpace,
      savedEndAt,
    });
  }, [userId, hydratedUser, focusMinutes, mode, running, endAt, pausedSeconds, objectId, startedInSpace, savedEndAt]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const left = Math.round((endAtRef.current - Date.now()) / 1000);
      if (left > 0) {
        setSecondsLeft(left);
        return;
      }
      const finishedEndAt = endAtRef.current;
      endAtRef.current = 0;
      setRunning(false);
      setEndAt(0);
      if (mode === 'focus') {
        if (finishedEndAt && savedEndAtRef.current !== finishedEndAt) {
          savedEndAtRef.current = finishedEndAt;
          setSavedEndAt(finishedEndAt);
          if (userIdRef.current) {
            writeFocus(userIdRef.current, {
              v: 1,
              focusMinutes,
              mode: 'break',
              running: false,
              endAt: 0,
              secondsLeft: BREAK_MINUTES * 60,
              objectId: objectIdRef.current,
              startedInSpace: startedInSpaceRef.current,
              savedEndAt: finishedEndAt,
            });
          }
          void saveSession(focusMinutes);
        }
        setMode('break');
        setSecondsLeft(BREAK_MINUTES * 60);
        setPausedSeconds(BREAK_MINUTES * 60);
        toast.info('Hết giờ tập trung. Nghỉ 5 phút nhé!');
        notifyTimerDone('focus');
      } else {
        setMode('focus');
        setSecondsLeft(focusMinutes * 60);
        setPausedSeconds(focusMinutes * 60);
        setStarted(false);
        setStartedInSpace(undefined);
        toast.info('Hết giờ nghỉ. Sẵn sàng phiên mới!');
        notifyTimerDone('break');
      }
    }, 500);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, mode, focusMinutes]);

  const start = useCallback(
    (spaceId?: string) => {
      restoreTitle();
      const target = Date.now() + secondsLeft * 1000;
      endAtRef.current = target;
      savedEndAtRef.current = undefined;
      setEndAt(target);
      setPausedSeconds(secondsLeft);
      setSavedEndAt(undefined);
      setStartedInSpace((cur) => (cur && !(secondsLeft === focusMinutes * 60 && mode === 'focus') ? cur : spaceId));
      setStarted(true);
      setRunning(true);
    },
    [secondsLeft, focusMinutes, mode, restoreTitle],
  );

  const pause = useCallback(() => {
    const left = Math.max(0, Math.round((endAtRef.current - Date.now()) / 1000));
    endAtRef.current = 0;
    setSecondsLeft(left);
    setPausedSeconds(left);
    setEndAt(0);
    setRunning(false);
  }, []);

  /** Kết thúc sớm: nếu đã tập trung ≥ 1 phút thì vẫn ghi lại thời gian thật. */
  const finishEarly = useCallback(async () => {
    const left = Math.max(0, Math.round((endAtRef.current - Date.now()) / 1000));
    const elapsedMin = mode === 'focus' ? Math.floor((focusMinutes * 60 - (running ? left : secondsLeft)) / 60) : 0;
    endAtRef.current = 0;
    setRunning(false);
    setEndAt(0);
    setStarted(false);
    if (mode === 'focus' && elapsedMin >= 1) await saveSession(Math.min(elapsedMin, focusMinutes));
    setMode('focus');
    setSecondsLeft(focusMinutes * 60);
    setPausedSeconds(focusMinutes * 60);
    setStartedInSpace(undefined);
  }, [mode, focusMinutes, running, secondsLeft, saveSession]);

  const changeFocus = useCallback(
    (m: number) => {
      setFocusMinutes(m);
      if (!running && mode === 'focus') {
        setSecondsLeft(m * 60);
        setPausedSeconds(m * 60);
        setStarted(false);
      }
    },
    [running, mode],
  );

  const pristine = !running && !started && mode === 'focus' && secondsLeft === focusMinutes * 60;

  const value = useMemo<FocusValue>(
    () => ({
      focusMinutes,
      mode,
      secondsLeft,
      running,
      objectId,
      soundEnabled,
      startedInSpace,
      active: running || !pristine,
      pristine,
      start,
      pause,
      finishEarly,
      changeFocus,
      setObjectId,
      setSoundEnabled,
    }),
    [focusMinutes, mode, secondsLeft, running, objectId, soundEnabled, startedInSpace, pristine, start, pause, finishEarly, changeFocus, setSoundEnabled],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
