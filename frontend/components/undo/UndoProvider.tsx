'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/Toast';
import { useScope } from '@/lib/scope-context';

/** Phân khu độc lập cho chồng Hoàn tác/Làm lại: thao tác ở khu nào chỉ hoàn tác trong khu đó, không lẫn sang nhau. */
function zoneOf(pathname: string): string {
  if (pathname === '/tasks' || pathname.startsWith('/tasks/')) return 'tasks';
  if (pathname === '/notes' || pathname.startsWith('/notes/')) return 'notes';
  if (pathname === '/calendar' || pathname.startsWith('/focus')) return 'calendar';
  if (pathname === '/map') return 'map';
  if (pathname === '/review' || pathname.startsWith('/review/')) return 'review';
  return 'other';
}

/**
 * Hoàn tác / Làm lại trong phiên (plan/12 «Xoá, hoàn tác và chia sẻ», QD-44): nút ↶ ↷ ở thanh trên của Không gian,
 * Ctrl+Z, Ctrl+Shift+Z (Ctrl+Y). Chỉ giữ trong bộ nhớ: tải lại trang là hết, không có lịch sử phiên bản.
 * Mỗi Không gian (và tầng ngoài) một chồng riêng: ↶ trong «Đồ án» chỉ hoàn tác việc vừa làm trong «Đồ án».
 * Thao tác ghi vào: thêm, xoá, tick xong / mở lại, kéo thẻ sang cột khác.
 */
export interface UndoEntry {
  /** Mô tả ngắn, hiện trên nút và trong thông báo, ví dụ «Xoá «Viết chương 3»». */
  label: string;
  undo: () => Promise<unknown>;
  redo: () => Promise<unknown>;
}

interface Stored extends UndoEntry {
  id: number;
}

interface Stack {
  past: Stored[];
  future: Stored[];
}

interface UndoContextType {
  /** Ghi một thao tác vừa làm xong; trả về mã để hoàn tác đúng nó (khu Ghi chú dùng Thùng rác riêng nên trả undefined). */
  push: (entry: UndoEntry) => number | undefined;
  undo: () => Promise<void>;
  redo: () => Promise<void>;
  /** Hoàn tác đúng một thao tác, kể cả khi sau nó đã có thao tác khác hoặc đã sang Không gian khác. */
  undoEntry: (id: number) => Promise<void>;
  canUndo: boolean;
  canRedo: boolean;
  undoLabel?: string;
  redoLabel?: string;
  busy: boolean;
}

/** Giữ tối đa ngần này thao tác mỗi chồng. */
const LIMIT = 30;
/** Hoàn tác xong thì làm mới mọi danh sách có thể đã đổi. */
const KEYS = [['objects'], ['library'], ['dashboard'], ['planning'], ['knowledge'], ['kanban'], ['calendar'], ['spaces'], ['relations'], ['study']];

const UndoContext = createContext<UndoContextType | null>(null);

/** Ô đang gõ chữ: để trình duyệt tự hoàn tác chữ, không đụng tới thao tác của ứng dụng. */
function isTyping(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag !== 'INPUT') return false;
  const type = (el as HTMLInputElement).type;
  return !['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'file'].includes(type);
}

export function UndoProvider({ children }: { children: React.ReactNode }) {
  const toast = useToast();
  const qc = useQueryClient();
  const { spaceId } = useScope();
  const pathname = usePathname();
  const scope = `${spaceId ?? ''}::${zoneOf(pathname)}`;
  const scopeRef = useRef(scope);
  scopeRef.current = scope;
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;
  const stacks = useRef(new Map<string, Stack>());
  const seq = useRef(0);
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [, bump] = useReducer((x: number) => x + 1, 0);

  const stackOf = useCallback((key: string) => {
    let st = stacks.current.get(key);
    if (!st) {
      st = { past: [], future: [] };
      stacks.current.set(key, st);
    }
    return st;
  }, []);

  const push = useCallback(
    (entry: UndoEntry): number | undefined => {
      // Khu Ghi chú (/notes & /notes/[id]) quản lý xoá qua Thùng rác riêng + Toast Hoàn tác trực tiếp, không ghi chồng ↶ ↷ ngoài
      if (zoneOf(pathnameRef.current) === 'notes') return undefined;
      const id = ++seq.current;
      const st = stackOf(scopeRef.current);
      st.past.push({ ...entry, id });
      if (st.past.length > LIMIT) st.past.shift();
      st.future = [];
      bump();
      return id;
    },
    [stackOf],
  );

  const run = useCallback(
    async (key: string, kind: 'undo' | 'redo', id?: number) => {
      if (busyRef.current) return;
      const st = stackOf(key);
      const from = kind === 'undo' ? st.past : st.future;
      const idx = id === undefined ? from.length - 1 : from.findIndex((e) => e.id === id);
      if (idx < 0) return;
      const entry = from[idx];
      busyRef.current = true;
      setBusy(true);
      try {
        await entry[kind]();
        from.splice(idx, 1);
        (kind === 'undo' ? st.future : st.past).push(entry);
        toast.info(`${kind === 'undo' ? 'Đã hoàn tác' : 'Đã làm lại'}: ${entry.label}`, 2500);
      } catch (e) {
        // Không làm được nữa (mục đã xoá hẳn, đã đổi chỗ khác…): bỏ khỏi lịch sử để lần sau không vấp lại
        from.splice(idx, 1);
        const why = e instanceof Error && e.message ? `: ${e.message}` : '';
        toast.error(`Không ${kind === 'undo' ? 'hoàn tác' : 'làm lại'} được «${entry.label}»${why}`);
      } finally {
        busyRef.current = false;
        setBusy(false);
        for (const k of KEYS) void qc.invalidateQueries({ queryKey: k });
        bump();
      }
    },
    [qc, stackOf, toast],
  );

  const undo = useCallback(() => run(scopeRef.current, 'undo'), [run]);
  const redo = useCallback(() => run(scopeRef.current, 'redo'), [run]);
  const undoEntry = useCallback(
    async (id: number) => {
      for (const [key, st] of Array.from(stacks.current.entries())) {
        if (st.past.some((e) => e.id === id)) return run(key, 'undo', id);
      }
    },
    [run],
  );

  // Phím tắt: Ctrl/⌘+Z hoàn tác; Ctrl/⌘+Shift+Z hoặc Ctrl+Y làm lại. Bỏ qua khi đang gõ chữ hoặc có hộp thoại đang mở.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const k = e.key.toLowerCase();
      const isUndo = k === 'z' && !e.shiftKey;
      const isRedo = (k === 'z' && e.shiftKey) || (k === 'y' && !e.shiftKey && !e.metaKey);
      if (!isUndo && !isRedo) return;
      // Khu Ghi chú (/notes & /notes/[id]): bỏ qua hoàn tác toàn cục, nhường hoàn toàn Ctrl+Z / Ctrl+Y cho từng trình soạn bên trong
      if (zoneOf(pathnameRef.current) === 'notes') return;
      if (isTyping(e.target) || isTyping(document.activeElement)) return;
      if (document.querySelector('[data-modal-dialog="true"], [role="alertdialog"]')) return;
      const st = stacks.current.get(scopeRef.current);
      if (!st || (isUndo ? st.past : st.future).length === 0) return;
      e.preventDefault();
      void (isUndo ? undo() : redo());
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  const current = stacks.current.get(scope);
  const top = current?.past[current.past.length - 1];
  const next = current?.future[current.future.length - 1];
  const value = useMemo<UndoContextType>(
    () => ({ push, undo, redo, undoEntry, canUndo: !!top, canRedo: !!next, undoLabel: top?.label, redoLabel: next?.label, busy }),
    [push, undo, redo, undoEntry, top, next, busy],
  );

  return <UndoContext.Provider value={value}>{children}</UndoContext.Provider>;
}

/** null khi không nằm trong UndoProvider (ví dụ trang công khai): nơi gọi tự làm theo cách cũ. */
export function useUndo(): UndoContextType | null {
  return useContext(UndoContext);
}

/** Tên ngắn trong nhãn và thông báo. */
export const shortTitle = (title: string) => (title.length > 40 ? `${title.slice(0, 40)}…` : title);
