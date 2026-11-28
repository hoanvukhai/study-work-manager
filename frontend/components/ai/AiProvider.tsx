'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth-context';
import { useScope } from '@/lib/scope-context';
import { useLayout } from '@/lib/layout-context';
import { AiChatMessagePayload, AiDraft, AiSourceRef, AiStatus, AiUploadedAttachment, getAiStatus, streamAiChat } from '@/lib/ai-api';
import AiChatPanel from './AiChatPanel';

export interface ActiveAiObject {
  id: string;
  type: 'TASK' | 'NOTE' | 'EVENT' | 'DECK';
  title: string;
  /** True nếu mục NOTE đang mở là Sơ đồ tư duy hoặc Bảng vẽ tự do (không hỗ trợ chèn nối văn bản Markdown). */
  isDiagram?: boolean;
}

export interface UiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  attachments?: AiUploadedAttachment[];
  streaming?: boolean;
  statusLabel?: string;
  /** Nguồn thực sự được AI trích dẫn [1], [2] (chỉ hiện thanh «Nguồn» khi khác rỗng). */
  sources?: AiSourceRef[];
  /** Nguồn ngữ cảnh dùng tạm để bấm chip [1] trong lúc đang stream. */
  lookupSources?: AiSourceRef[];
  draft?: AiDraft | null;
  draftApplied?: string;
  decks?: { id: string; title: string }[];
  spaceIdUsed?: string;
  error?: { message: string; retryable: boolean; partial?: boolean };
  createdAt: number;
}

export interface UiChatSession {
  id: string;
  title: string;
  scope: 'global' | 'space';
  spaceId?: string;
  messages: UiChatMessage[];
  updatedAt: number;
}

interface AiContextValue {
  open: boolean;
  openAi: (prefill?: string) => void;
  closeAi: () => void;
  toggleAi: () => void;
  status: AiStatus | undefined;
  /** Mục đang mở (Ghi chú từ URL `/notes/[id]` hoặc khung chi tiết Việc/Sự kiện). */
  activeObject: ActiveAiObject | null;
  setActiveObject: (obj: ActiveAiObject | null) => void;
  /** Quản lý phiên chat & gửi/dừng tin nhắn. */
  sessions: UiChatSession[];
  currentSession: UiChatSession;
  scopeMode: 'global' | 'space';
  selectedSpaceId?: string;
  setScopeSelection: (scope: 'global' | 'space', spaceId?: string) => void;
  includeActiveObject: boolean;
  setIncludeActiveObject: (v: boolean) => void;
  isStreaming: boolean;
  prefillInput: string;
  consumePrefill: () => void;
  sendMessage: (text: string, attachments?: AiUploadedAttachment[]) => void;
  stopStreaming: () => void;
  retryLast: () => void;
  newSession: () => void;
  selectSession: (id: string) => void;
  deleteSession: (id: string) => void;
  updateDraft: (messageId: string, nextDraft: AiDraft) => void;
  markDraftApplied: (messageId: string, label: string) => void;
}

const MAX_SESSIONS = 10;
const storageKey = (userId: string) => `orbit:ai-sessions:v1:${userId}`;
const newId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

function makeEmptySession(scope: 'global' | 'space', spaceId?: string): UiChatSession {
  return {
    id: newId(),
    title: 'Cuộc trò chuyện mới',
    scope,
    spaceId: scope === 'space' ? spaceId : undefined,
    messages: [],
    updatedAt: Date.now(),
  };
}

function loadSessions(userId: string): UiChatSession[] {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_SESSIONS).map((s: UiChatSession) => ({
      ...s,
      messages: (s.messages ?? []).map((m) => ({ ...m, streaming: false, statusLabel: undefined })),
    }));
  } catch {
    return [];
  }
}

function saveSessions(userId: string, list: UiChatSession[]) {
  try {
    const compact = list
      .filter((s) => s.messages.length > 0)
      .slice(0, MAX_SESSIONS)
      .map((s) => ({
        ...s,
        messages: s.messages.slice(-24).map((m) => ({ ...m, streaming: false, statusLabel: undefined })),
      }));
    localStorage.setItem(storageKey(userId), JSON.stringify(compact));
  } catch {
    /* bộ nhớ đầy thì bỏ qua */
  }
}

/**
 * Chuyển danh sách tin nhắn UI sang payload gửi lên máy chủ:
 * - Gắn `attachmentIds` cho các tin nhắn người dùng có tệp đính kèm.
 * - Gắn thẻ `<ban_nhap_hien_tai>` vào tin nhắn AI có bản nháp mới nhất chưa lưu (kể cả phần người dùng vừa sửa tay)
 *   để khi người dùng chat yêu cầu AI chỉnh sửa lại bản nháp, AI nhớ chính xác 100% nội dung đang nháp.
 */
function buildServerHistory(messages: UiChatMessage[]): AiChatMessagePayload[] {
  const valid = messages.filter(
    (m) => !m.error && (m.content.trim().length > 0 || (m.attachments && m.attachments.length > 0)),
  );
  let latestUnappliedDraftMsgId: string | null = null;
  for (let i = valid.length - 1; i >= 0; i--) {
    const m = valid[i];
    if (m.role === 'assistant' && m.draft && !m.draftApplied) {
      latestUnappliedDraftMsgId = m.id;
      break;
    }
  }

  return valid.map((m) => {
    if (m.role === 'user') {
      const attIds = m.attachments?.map((a) => a.id).filter(Boolean);
      return {
        role: 'user',
        content: m.content,
        ...(attIds && attIds.length > 0 ? { attachmentIds: attIds } : {}),
      };
    }
    if (m.id === latestUnappliedDraftMsgId && m.draft) {
      const serializedDraft = JSON.stringify(m.draft).slice(0, 6000);
      return {
        role: 'assistant',
        content: `${m.content}\n\n<ban_nhap_hien_tai>\n${serializedDraft}\n</ban_nhap_hien_tai>`,
      };
    }
    return { role: 'assistant', content: m.content };
  });
}

const Ctx = createContext<AiContextValue | null>(null);

export function useAi() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAi phải dùng bên trong AiProvider');
  return v;
}

export function useAiOptional() {
  return useContext(Ctx);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function AiProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { level, spaceId } = useScope();
  const { isDesktop } = useLayout();
  const pathname = usePathname();
  const qc = useQueryClient();

  const [open, setOpen] = useState(false);
  const [prefillInput, setPrefillInput] = useState('');
  const [drawerObject, setDrawerObject] = useState<ActiveAiObject | null>(null);
  const [includeActiveObject, setIncludeActiveObject] = useState(true);

  // Tự động theo vị trí Ngoài/Trong trừ khi người dùng chủ động ghim phạm vi khác
  const [pinnedScope, setPinnedScope] = useState<{ scope: 'global' | 'space'; spaceId?: string } | null>(null);

  const scopeMode: 'global' | 'space' = pinnedScope ? pinnedScope.scope : level === 'inside' && spaceId ? 'space' : 'global';
  const selectedSpaceId: string | undefined = pinnedScope
    ? pinnedScope.scope === 'space'
      ? pinnedScope.spaceId
      : undefined
    : level === 'inside'
      ? spaceId
      : undefined;

  // Khi chuyển Không gian, chuyển tầng hoặc đổi trang thì nhả ghim & xoá mục tạm nhớ từ khung chi tiết cũ
  const navKey = `${level}:${spaceId ?? ''}:${pathname}`;
  const prevNavRef = useRef(navKey);
  useEffect(() => {
    if (prevNavRef.current !== navKey) {
      const prevScopeKey = prevNavRef.current.split(':').slice(0, 2).join(':');
      const nextScopeKey = `${level}:${spaceId ?? ''}`;
      prevNavRef.current = navKey;
      if (prevScopeKey !== nextScopeKey) setPinnedScope(null);
      setDrawerObject(null);
    }
  }, [navKey, level, spaceId]);

  // Tự phát hiện Ghi chú đang mở theo đường dẫn `/notes/<uuid>`
  const routeNoteObject = useMemo<ActiveAiObject | null>(() => {
    if (!pathname.startsWith('/notes/')) return null;
    const seg = pathname.split('/')[2];
    if (!seg || !UUID_RE.test(seg)) return null;
    return { id: seg, type: 'NOTE', title: 'Ghi chú đang mở' };
  }, [pathname]);

  const activeObject = drawerObject ?? routeNoteObject;

  // Khi đổi mục đang mở thì bật lại chip đính kèm mặc định
  const activeObjId = activeObject?.id ?? null;
  useEffect(() => {
    if (activeObjId) setIncludeActiveObject(true);
  }, [activeObjId]);

  const { data: status } = useQuery({
    queryKey: ['ai', 'status'],
    queryFn: getAiStatus,
    staleTime: 60_000,
    retry: false,
    enabled: !!user,
  });

  // Quản lý danh sách phiên chat lưu trên trình duyệt
  const [sessions, setSessions] = useState<UiChatSession[]>([]);
  const [currentId, setCurrentId] = useState<string>('');
  const loadedUserRef = useRef<string | null>(null);

  useEffect(() => {
    if (!user?.id || loadedUserRef.current === user.id) return;
    loadedUserRef.current = user.id;
    const saved = loadSessions(user.id);
    if (saved.length > 0) {
      setSessions(saved);
      setCurrentId(saved[0].id);
    } else {
      const fresh = makeEmptySession(scopeMode, selectedSpaceId);
      setSessions([fresh]);
      setCurrentId(fresh.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id || loadedUserRef.current !== user.id) return;
    saveSessions(user.id, sessions);
  }, [user?.id, sessions]);

  const currentSession = useMemo(() => {
    return sessions.find((s) => s.id === currentId) ?? sessions[0] ?? makeEmptySession(scopeMode, selectedSpaceId);
  }, [sessions, currentId, scopeMode, selectedSpaceId]);

  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Đồng bộ class `body.ai-open` để màn hình máy tính trượt gọn sang trái
  useEffect(() => {
    const active = open && isDesktop;
    document.body.classList.toggle('ai-open', active);
    return () => {
      document.body.classList.remove('ai-open');
    };
  }, [open, isDesktop]);

  const notifyCloseDetailDrawer = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('orbit:close-detail-drawer', { detail: { keepAiContext: true } }));
    }
  }, []);

  // Phím tắt toàn cục Ctrl + J để đóng/mở Trợ lý AI (nhường chỗ qua lại với Khung chi tiết)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setOpen((v) => {
          if (!v) notifyCloseDetailDrawer();
          return !v;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [notifyCloseDetailDrawer]);

  const openAi = useCallback(
    (prefill?: string) => {
      if (prefill) setPrefillInput(prefill);
      notifyCloseDetailDrawer();
      setOpen(true);
    },
    [notifyCloseDetailDrawer],
  );

  const closeAi = useCallback(() => setOpen(false), []);
  const toggleAi = useCallback(() => {
    setOpen((v) => {
      if (!v) notifyCloseDetailDrawer();
      return !v;
    });
  }, [notifyCloseDetailDrawer]);
  const consumePrefill = useCallback(() => setPrefillInput(''), []);

  const setScopeSelection = useCallback((scope: 'global' | 'space', sid?: string) => {
    setPinnedScope({ scope, spaceId: scope === 'space' ? sid : undefined });
  }, []);

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setSessions((prev) =>
      prev.map((s) =>
        s.id !== currentSession.id
          ? s
          : {
              ...s,
              messages: s.messages.map((m) => (m.streaming ? { ...m, streaming: false, statusLabel: undefined } : m)),
            },
      ),
    );
  }, [currentSession.id]);

  const newSession = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    const fresh = makeEmptySession(scopeMode, selectedSpaceId);
    setSessions((prev) => [fresh, ...prev.filter((s) => s.messages.length > 0)].slice(0, MAX_SESSIONS));
    setCurrentId(fresh.id);
  }, [scopeMode, selectedSpaceId]);

  const selectSession = useCallback((id: string) => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setCurrentId(id);
  }, []);

  const deleteSession = useCallback(
    (id: string) => {
      setSessions((prev) => {
        const rest = prev.filter((s) => s.id !== id);
        if (rest.length === 0) {
          const fresh = makeEmptySession(scopeMode, selectedSpaceId);
          setCurrentId(fresh.id);
          return [fresh];
        }
        if (id === currentId) setCurrentId(rest[0].id);
        return rest;
      });
    },
    [currentId, scopeMode, selectedSpaceId],
  );

  const updateDraft = useCallback(
    (messageId: string, nextDraft: AiDraft) => {
      setSessions((prev) =>
        prev.map((s) =>
          s.id !== currentSession.id
            ? s
            : {
                ...s,
                messages: s.messages.map((m) => (m.id === messageId ? { ...m, draft: nextDraft } : m)),
              },
        ),
      );
    },
    [currentSession.id],
  );

  const markDraftApplied = useCallback(
    (messageId: string, label: string) => {
      setSessions((prev) =>
        prev.map((s) =>
          s.id !== currentSession.id
            ? s
            : {
                ...s,
                messages: s.messages.map((m) => (m.id === messageId ? { ...m, draftApplied: label } : m)),
              },
        ),
      );
    },
    [currentSession.id],
  );

  const runStream = useCallback(
    (sessionId: string, historyForServer: AiChatMessagePayload[], assistantMsgId: string) => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setIsStreaming(true);

      const usedScope = scopeMode;
      const usedSpaceId = scopeMode === 'space' ? selectedSpaceId : undefined;
      const usedActiveId = usedScope === 'space' && includeActiveObject && activeObject ? activeObject.id : undefined;

      const patchAssistant = (updater: (m: UiChatMessage) => UiChatMessage) => {
        setSessions((prev) =>
          prev.map((s) =>
            s.id !== sessionId
              ? s
              : {
                  ...s,
                  updatedAt: Date.now(),
                  messages: s.messages.map((m) => (m.id === assistantMsgId ? updater(m) : m)),
                },
          ),
        );
      };

      void streamAiChat(
        {
          scope: usedScope,
          ...(usedSpaceId ? { spaceId: usedSpaceId } : {}),
          ...(usedActiveId ? { activeObjectId: usedActiveId } : {}),
          messages: historyForServer.slice(-8),
        },
        {
          onStatus: (_stage, label) => {
            patchAssistant((m) => ({ ...m, statusLabel: label }));
          },
          onMeta: (meta) => {
            patchAssistant((m) => ({
              ...m,
              lookupSources: meta.sources,
              decks: meta.decks,
              spaceIdUsed: meta.activeSpaceId,
            }));
          },
          onDelta: (chunk) => {
            patchAssistant((m) => ({
              ...m,
              content: m.content + chunk,
              statusLabel: undefined,
            }));
          },
          onDone: (done) => {
            patchAssistant((m) => ({
              ...m,
              content: done.text || m.content,
              draft: done.draft,
              sources: done.sources,
              lookupSources: undefined,
              streaming: false,
              statusLabel: undefined,
            }));
            setIsStreaming(false);
            abortRef.current = null;
            qc.setQueryData<AiStatus | undefined>(['ai', 'status'], (old) =>
              old ? { ...old, remainingToday: done.remainingToday, usedToday: Math.max(0, old.dailyLimit - done.remainingToday) } : old,
            );
          },
          onError: (err) => {
            patchAssistant((m) => ({
              ...m,
              streaming: false,
              statusLabel: undefined,
              sources: [],
              lookupSources: undefined,
              error: { message: err.message, retryable: err.retryable, partial: err.partial || m.content.trim().length > 0 },
            }));
            setIsStreaming(false);
            abortRef.current = null;
            if (typeof err.remainingToday === 'number') {
              qc.setQueryData<AiStatus | undefined>(['ai', 'status'], (old) =>
                old ? { ...old, remainingToday: err.remainingToday!, usedToday: Math.max(0, old.dailyLimit - err.remainingToday!) } : old,
              );
            }
          },
        },
        ctrl.signal,
      ).finally(() => {
        if (abortRef.current === ctrl) {
          abortRef.current = null;
          setIsStreaming(false);
        }
      });
    },
    [scopeMode, selectedSpaceId, includeActiveObject, activeObject, qc],
  );

  const sendMessage = useCallback(
    (rawText: string, attachments?: AiUploadedAttachment[]) => {
      const text = rawText.trim();
      const atts = attachments && attachments.length > 0 ? attachments.slice(0, 3) : undefined;
      if ((!text && !atts) || isStreaming) return;

      const userMsg: UiChatMessage = {
        id: newId(),
        role: 'user',
        content: text,
        ...(atts ? { attachments: atts } : {}),
        createdAt: Date.now(),
      };
      const assistantMsg: UiChatMessage = {
        id: newId(),
        role: 'assistant',
        content: '',
        streaming: true,
        statusLabel: atts
          ? 'Đang chuẩn bị đọc tệp đính kèm…'
          : scopeMode === 'space'
            ? 'Đang kết nối Không gian…'
            : 'Đang tổng hợp dữ liệu…',
        createdAt: Date.now() + 1,
      };

      const sessId = currentSession.id;
      const historyForServer = buildServerHistory([...currentSession.messages, userMsg]);

      const titleSeed = text || (atts ? `📎 ${atts[0].name}` : 'Cuộc trò chuyện mới');
      const nextTitle =
        currentSession.messages.length === 0
          ? titleSeed.length > 42
            ? `${titleSeed.slice(0, 42)}…`
            : titleSeed
          : currentSession.title;

      setSessions((prev) => {
        const exists = prev.some((s) => s.id === sessId);
        const updated: UiChatSession = {
          ...currentSession,
          title: nextTitle,
          scope: scopeMode,
          spaceId: selectedSpaceId,
          updatedAt: Date.now(),
          messages: [...currentSession.messages, userMsg, assistantMsg],
        };
        if (!exists) return [updated, ...prev].slice(0, MAX_SESSIONS);
        return [updated, ...prev.filter((s) => s.id !== sessId)].slice(0, MAX_SESSIONS);
      });
      setCurrentId(sessId);

      runStream(sessId, historyForServer, assistantMsg.id);
    },
    [isStreaming, currentSession, scopeMode, selectedSpaceId, runStream],
  );

  const retryLast = useCallback(() => {
    if (isStreaming) return;
    const msgs = currentSession.messages;
    if (msgs.length < 2) return;
    const last = msgs[msgs.length - 1];
    const prevUser = msgs[msgs.length - 2];
    if (last.role !== 'assistant' || prevUser.role !== 'user') return;

    const historyForServer = buildServerHistory(msgs.slice(0, -1));

    const newAssistantId = newId();
    const freshAssistant: UiChatMessage = {
      id: newAssistantId,
      role: 'assistant',
      content: '',
      streaming: true,
      statusLabel: 'Đang thử lại…',
      createdAt: Date.now(),
    };

    setSessions((prev) =>
      prev.map((s) => (s.id !== currentSession.id ? s : { ...s, messages: [...s.messages.slice(0, -1), freshAssistant] })),
    );

    runStream(currentSession.id, historyForServer, newAssistantId);
  }, [isStreaming, currentSession, runStream]);

  const value = useMemo<AiContextValue>(
    () => ({
      open,
      openAi,
      closeAi,
      toggleAi,
      status,
      activeObject,
      setActiveObject: setDrawerObject,
      sessions,
      currentSession,
      scopeMode,
      selectedSpaceId,
      setScopeSelection,
      includeActiveObject,
      setIncludeActiveObject,
      isStreaming,
      prefillInput,
      consumePrefill,
      sendMessage,
      stopStreaming,
      retryLast,
      newSession,
      selectSession,
      deleteSession,
      updateDraft,
      markDraftApplied,
    }),
    [
      open,
      openAi,
      closeAi,
      toggleAi,
      status,
      activeObject,
      sessions,
      currentSession,
      scopeMode,
      selectedSpaceId,
      setScopeSelection,
      includeActiveObject,
      isStreaming,
      prefillInput,
      consumePrefill,
      sendMessage,
      stopStreaming,
      retryLast,
      newSession,
      selectSession,
      deleteSession,
      updateDraft,
      markDraftApplied,
    ],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <AiChatPanel />
    </Ctx.Provider>
  );
}
