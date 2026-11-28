'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  Calendar,
  Check,
  CheckSquare,
  ChevronDown,
  Compass,
  Copy,
  FileSpreadsheet,
  FileText,
  Globe,
  History,
  Image as ImageIcon,
  Layers,
  ListChecks,
  Loader2,
  Paperclip,
  Pencil,
  RotateCcw,
  Sparkles,
  Square,
  SquarePen,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { useScope } from '@/lib/scope-context';
import { useLayout } from '@/lib/layout-context';
import { spaceUrl } from '@/lib/space-url';
import { useItemOpener } from '@/components/objects/ItemOpener';
import { useToast } from '@/components/ui/Toast';
import {
  uploadAiAttachments,
  type AiSourceRef,
  type AiUploadedAttachment,
} from '@/lib/ai-api';
import { useAi } from './AiProvider';
import AiMarkdown from './AiMarkdown';
import AiDraftCard from './AiDraftCard';
import styles from './AiChatPanel.module.css';

interface StarterPrompt {
  icon: React.ReactNode;
  tone: 'blue' | 'violet' | 'amber' | 'green';
  title: string;
  prompt: string;
}

const ACCEPTED_FILES = '.png,.jpg,.jpeg,.webp,.pdf,.docx,.md,.txt,.csv';
const MAX_CHAT_CHARS = 4000;
const MAX_ATTACHMENTS = 3;

const FILE_QUICK_ACTIONS: Array<{ icon: React.ReactNode; label: string; prompt: string }> = [
  {
    icon: <Calendar size={12} />,
    label: 'Tách Lịch / TKB',
    prompt: 'Hãy đọc kỹ tệp đính kèm và tách toàn bộ lịch học / lịch họp thành bản nháp Sự kiện theo đúng ngày giờ.',
  },
  {
    icon: <CheckSquare size={12} />,
    label: 'Tách Việc cần làm',
    prompt: 'Hãy đọc tệp đính kèm và bóc tách các đầu việc cần làm thành bản nháp Công việc kèm độ ưu tiên và hạn chót nếu có.',
  },
  {
    icon: <Layers size={12} />,
    label: 'Tạo Flashcard',
    prompt: 'Hãy đọc kỹ tệp đính kèm và tạo các thẻ ôn tập (Flashcard) ngắn gọn, trọng tâm nhất.',
  },
  {
    icon: <FileText size={12} />,
    label: 'Tóm tắt thành Ghi chú',
    prompt: 'Hãy đọc kỹ tệp đính kèm và tóm tắt có cấu trúc rõ ràng thành bản nháp Ghi chú Markdown.',
  },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fileBadgeOf(att: AiUploadedAttachment): { label: string; tone: string } {
  if (att.kind === 'pdf') return { label: 'PDF', tone: styles.attBadgePdf };
  if (att.name.toLowerCase().endsWith('.docx')) return { label: 'DOCX', tone: styles.attBadgeDoc };
  if (att.name.toLowerCase().endsWith('.csv')) return { label: 'CSV', tone: styles.attBadgeCsv };
  if (att.kind === 'image') return { label: 'IMG', tone: styles.attBadgeImg };
  return { label: 'TXT', tone: styles.attBadgeTxt };
}

export default function AiChatPanel() {
  const {
    open,
    closeAi,
    status,
    activeObject,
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
  } = useAi();

  const { spaces } = useScope();
  const { isDesktop } = useLayout();
  const { openItem } = useItemOpener();
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();

  const [input, setInput] = useState('');
  const [pendingFiles, setPendingFiles] = useState<AiUploadedAttachment[]>([]);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [showScopeMenu, setShowScopeMenu] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pinnedToBottom, setPinnedToBottom] = useState(true);

  const feedRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scopeMenuRef = useRef<HTMLDivElement | null>(null);
  const historyRef = useRef<HTMLDivElement | null>(null);
  const dragDepthRef = useRef(0);

  const liveSpaces = useMemo(() => spaces.filter((s) => !s.archivedAt), [spaces]);
  const activeSpace = useMemo(() => liveSpaces.find((s) => s.id === selectedSpaceId), [liveSpaces, selectedSpaceId]);
  const activeNoteForDraft =
    scopeMode === 'space' && includeActiveObject && activeObject?.type === 'NOTE' && !activeObject.isDiagram ? activeObject : null;

  // Điền sẵn câu hỏi khi mở từ lối gọi ngoài
  useEffect(() => {
    if (prefillInput) {
      setInput(prefillInput);
      consumePrefill();
      setTimeout(() => textareaRef.current?.focus(), 40);
    }
  }, [prefillInput, consumePrefill]);

  // Focus ô nhập khi mở ngăn
  useEffect(() => {
    if (open) {
      setTimeout(() => textareaRef.current?.focus(), 80);
    } else {
      setShowScopeMenu(false);
      setShowHistory(false);
      setDragOver(false);
      dragDepthRef.current = 0;
    }
  }, [open]);

  // Đóng menu thả xuống khi bấm ra ngoài
  useEffect(() => {
    if (!showScopeMenu && !showHistory) return;
    const onDown = (e: MouseEvent) => {
      if (showScopeMenu && scopeMenuRef.current && !scopeMenuRef.current.contains(e.target as Node)) {
        setShowScopeMenu(false);
      }
      if (showHistory && historyRef.current && !historyRef.current.contains(e.target as Node)) {
        setShowHistory(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [showScopeMenu, showHistory]);

  // Tự chỉnh chiều cao ô nhập (tối đa 140px)
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(140, Math.max(40, el.scrollHeight))}px`;
  }, [input, open]);

  // Chống cuộn giật (Smart Auto-scroll)
  const lastContentLen = currentSession.messages[currentSession.messages.length - 1]?.content.length ?? 0;
  useEffect(() => {
    if (!open || !pinnedToBottom || !feedRef.current) return;
    feedRef.current.scrollTop = feedRef.current.scrollHeight;
  }, [open, pinnedToBottom, currentSession.messages.length, lastContentLen]);

  const handleFeedScroll = () => {
    const el = feedRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setPinnedToBottom(distFromBottom < 64);
  };

  const scrollToBottom = () => {
    setPinnedToBottom(true);
    if (feedRef.current) {
      feedRef.current.scrollTo({ top: feedRef.current.scrollHeight, behavior: 'smooth' });
    }
  };

  const starters = useMemo<StarterPrompt[]>(() => {
    if (scopeMode === 'global') {
      return [
        {
          icon: <BarChart3 size={15} />,
          tone: 'blue',
          title: 'Nhận xét tiến độ tuần này',
          prompt: 'Nhận xét tiến độ tuần này của tôi: Không gian nào làm tốt, Không gian nào đang trễ và gợi ý 2 việc cần ưu tiên tuần tới?',
        },
        {
          icon: <CheckSquare size={15} />,
          tone: 'amber',
          title: 'Hôm nay nên làm việc gì trước?',
          prompt: 'Dựa trên các việc quá hạn và sắp đến hạn ở tất cả các Không gian, hôm nay tôi nên làm 3 việc nào trước?',
        },
        {
          icon: <Compass size={15} />,
          tone: 'violet',
          title: 'Hướng dẫn dùng Bản đồ & Sơ đồ',
          prompt: 'Hướng dẫn tôi cách tận dụng Ghi chú, Sơ đồ tư duy và Bản đồ trong Orbit để học tập hiệu quả nhất.',
        },
      ];
    }

    if (includeActiveObject && activeObject?.type === 'NOTE') {
      return [
        {
          icon: <FileText size={15} />,
          tone: 'blue',
          title: 'Tóm tắt ngắn gọn ghi chú này',
          prompt: 'Hãy tóm tắt ghi chú tôi đang mở thành các ý cốt lõi ngắn gọn, dễ nhớ.',
        },
        {
          icon: <Layers size={15} />,
          tone: 'violet',
          title: 'Tạo 5 thẻ ôn từ ghi chú này',
          prompt: 'Tạo giúp tôi 5 thẻ ôn tập ngắn gọn, trọng tâm từ ghi chú tôi đang mở.',
        },
        {
          icon: <Sparkles size={15} />,
          tone: 'green',
          title: 'Kiểm tra mức độ hiểu bài của tôi',
          prompt: 'Đặt cho tôi 3 câu hỏi kiểm tra hiểu bài từ ghi chú đang mở (chưa lộ đáp án để tôi tự trả lời).',
        },
      ];
    }

    if (includeActiveObject && activeObject?.type === 'TASK') {
      return [
        {
          icon: <ListChecks size={15} />,
          tone: 'blue',
          title: 'Chia nhỏ việc đang mở thành các bước',
          prompt: 'Dựa trên việc tôi đang mở và các ghi chú liên quan, hãy đề xuất 4 đến 6 bước thực hiện cụ thể, làm được ngay.',
        },
        {
          icon: <CheckSquare size={15} />,
          tone: 'amber',
          title: 'Rà soát rủi ro & điểm cần làm trước',
          prompt: 'Phân tích việc tôi đang mở: phần nào dễ tốn thời gian nhất và tôi nên bắt đầu từ đâu?',
        },
      ];
    }

    if (pathname.startsWith('/notes')) {
      return [
        {
          icon: <FileText size={15} />,
          tone: 'blue',
          title: 'Tổng hợp chủ đề ghi chú hiện có',
          prompt: 'Tổng hợp nhanh các ghi chú và sơ đồ hiện có trong Không gian này, chỉ ra phần nào tôi nên ôn lại trước.',
        },
        {
          icon: <Layers size={15} />,
          tone: 'violet',
          title: 'Soạn thẻ ôn từ kiến thức chính',
          prompt: 'Dựa trên các ghi chú trong Không gian này, tạo giúp tôi 5 thẻ ôn tập về các khái niệm quan trọng nhất.',
        },
      ];
    }

    return [
      {
        icon: <CheckSquare size={15} />,
        tone: 'blue',
        title: 'Sắp xếp thứ tự ưu tiên tuần này',
        prompt: 'Phân tích các việc đang mở trong Không gian này và gợi ý thứ tự làm hợp lý nhất trong tuần.',
      },
      {
        icon: <ListChecks size={15} />,
        tone: 'amber',
        title: 'Đề xuất danh sách việc cần làm',
        prompt: 'Dựa trên mục tiêu và tiến độ hiện tại của Không gian này, hãy đề xuất 3 việc cụ thể tôi nên tạo thêm.',
      },
      {
        icon: <BarChart3 size={15} />,
        tone: 'green',
        title: 'Tổng quan nhanh Không gian này',
        prompt: 'Tóm tắt nhanh tình hình Không gian này: việc nào cần chú ý, lịch sắp tới và điểm nghẽn nếu có.',
      },
    ];
  }, [scopeMode, activeObject, includeActiveObject, pathname]);

  const disabled = !status?.enabled || (status?.remainingToday ?? 0) <= 0;

  const handleIncomingFiles = async (rawFiles: FileList | File[] | null) => {
    if (!rawFiles || disabled || isStreaming) return;
    const list = Array.from(rawFiles);
    if (list.length === 0) return;

    const slotsLeft = MAX_ATTACHMENTS - pendingFiles.length;
    if (slotsLeft <= 0) {
      toast.info(`Mỗi tin nhắn chỉ đính kèm tối đa ${MAX_ATTACHMENTS} tệp`);
      return;
    }
    const accepted = list.slice(0, slotsLeft);
    if (list.length > slotsLeft) {
      toast.info(`Chỉ lấy ${slotsLeft} tệp đầu tiên (tối đa ${MAX_ATTACHMENTS} tệp mỗi lượt)`);
    }

    setUploadingCount((c) => c + accepted.length);
    try {
      const uploaded = await uploadAiAttachments(accepted);
      setPendingFiles((prev) => [...prev, ...uploaded].slice(0, MAX_ATTACHMENTS));
      textareaRef.current?.focus();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không tải được tệp lên');
    } finally {
      setUploadingCount((c) => Math.max(0, c - accepted.length));
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = Array.from(e.clipboardData?.items ?? []);
    const fileItems = items.filter((it) => it.kind === 'file');
    if (fileItems.length === 0) return;
    const files: File[] = [];
    for (const it of fileItems) {
      const f = it.getAsFile();
      if (!f) continue;
      if (!f.name || f.name === 'image.png') {
        const stamp = new Date().toTimeString().slice(0, 8).replace(/:/g, '');
        const ext = f.type === 'image/jpeg' ? 'jpg' : f.type === 'image/webp' ? 'webp' : 'png';
        files.push(new File([f], `anh-chup-${stamp}.${ext}`, { type: f.type || 'image/png' }));
      } else {
        files.push(f);
      }
    }
    if (files.length > 0) {
      e.preventDefault();
      void handleIncomingFiles(files);
    }
  };

  const handleDragEnter = (e: React.DragEvent<HTMLElement>) => {
    if (!e.dataTransfer?.types?.includes('Files')) return;
    e.preventDefault();
    dragDepthRef.current += 1;
    if (!disabled) setDragOver(true);
  };

  const handleDragOver = (e: React.DragEvent<HTMLElement>) => {
    if (!e.dataTransfer?.types?.includes('Files')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDragLeave = (e: React.DragEvent<HTMLElement>) => {
    if (!e.dataTransfer?.types?.includes('Files')) return;
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    dragDepthRef.current = 0;
    setDragOver(false);
    if (e.dataTransfer?.files?.length) {
      void handleIncomingFiles(e.dataTransfer.files);
    }
  };

  const removePendingFile = (id: string) => {
    setPendingFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleOpenSource = (src: AiSourceRef) => {
    if (src.type === 'NOTE') {
      router.push(spaceUrl(src.spaceId ?? undefined, `/notes/${src.id}`));
      return;
    }
    if (src.type === 'DECK') {
      router.push(spaceUrl(src.spaceId ?? undefined, `/review/decks/${src.id}`));
      return;
    }
    openItem(src.id);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
    } catch {
      toast.error('Không sao chép được');
    }
  };

  const canSend =
    !disabled &&
    !isStreaming &&
    uploadingCount === 0 &&
    (input.trim().length > 0 || pendingFiles.length > 0);

  const submit = (overridePrompt?: string) => {
    if (disabled || isStreaming || uploadingCount > 0) return;
    const text = (overridePrompt ?? input).trim();
    if (!text && pendingFiles.length === 0) return;
    const filesToSend = pendingFiles.length > 0 ? [...pendingFiles] : undefined;
    setInput('');
    setPendingFiles([]);
    setPinnedToBottom(true);
    sendMessage(text, filesToSend);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    } else if (e.key === 'Escape') {
      closeAi();
    }
  };

  const handleEditLastUser = () => {
    const msgs = currentSession.messages;
    const lastUser = [...msgs].reverse().find((m) => m.role === 'user');
    if (lastUser) {
      setInput(lastUser.content);
      if (lastUser.attachments?.length) {
        setPendingFiles(lastUser.attachments);
      }
      textareaRef.current?.focus();
    }
  };

  if (!open) return null;

  const savedHistory = sessions.filter((s) => s.messages.length > 0);
  const outOfQuota = !!status?.enabled && status.remainingToday <= 0;
  const allMessages = currentSession.messages;

  return (
    <>
      {!isDesktop && <div className={styles.backdrop} onClick={closeAi} aria-hidden="true" />}

      <aside
        className={styles.panel}
        role="complementary"
        aria-label="Trợ lý AI"
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {dragOver && (
          <div className={styles.dropOverlay} aria-hidden="true">
            <div className={styles.dropOverlayBox}>
              <UploadCloud size={28} />
              <strong>Thả tệp vào đây để AI đọc</strong>
              <span>Hỗ trợ Ảnh (PNG, JPG, WEBP), PDF, Word (.docx), .md, .txt, .csv</span>
            </div>
          </div>
        )}

        {/* Thanh tiêu đề trên cùng */}
        <header className={styles.header}>
          <div className={styles.brand}>
            <span className={styles.brandOrb} aria-hidden="true">
              <Sparkles size={15} />
            </span>
            <div className={styles.brandMeta}>
              <h2 className={styles.title}>Trợ lý AI</h2>
              <span className={styles.subtitle}>
                {status?.enabled ? `Còn ${status.remainingToday}/${status.dailyLimit} lượt hôm nay` : 'Chưa kết nối khóa API'}
              </span>
            </div>
          </div>

          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.iconBtn}
              onClick={newSession}
              aria-label="Cuộc trò chuyện mới"
              title="Cuộc trò chuyện mới"
            >
              <SquarePen size={16} />
            </button>

            <div className={styles.popoverWrap} ref={historyRef}>
              <button
                type="button"
                className={`${styles.iconBtn} ${showHistory ? styles.iconBtnActive : ''}`}
                onClick={() => setShowHistory((v) => !v)}
                aria-label="Lịch sử phiên gần đây"
                title="Lịch sử phiên gần đây"
              >
                <History size={16} />
              </button>
              {showHistory && (
                <div className={styles.popover} role="menu" aria-label="Phiên trò chuyện gần đây">
                  <div className={styles.popoverHead}>
                    <span>Phiên gần đây (lưu trên máy)</span>
                    <button
                      type="button"
                      className={styles.popoverNewBtn}
                      onClick={() => {
                        newSession();
                        setShowHistory(false);
                      }}
                    >
                      ＋ Mới
                    </button>
                  </div>
                  {savedHistory.length === 0 ? (
                    <div className={styles.popoverEmpty}>Chưa có cuộc trò chuyện nào.</div>
                  ) : (
                    <ul className={styles.historyList}>
                      {savedHistory.map((s) => (
                        <li key={s.id} className={`${styles.historyItem} ${s.id === currentSession.id ? styles.historyItemActive : ''}`}>
                          <button
                            type="button"
                            className={styles.historySelect}
                            onClick={() => {
                              selectSession(s.id);
                              setShowHistory(false);
                            }}
                          >
                            <span className={styles.historyTitle}>{s.title}</span>
                            <span className={styles.historySub}>{s.messages.length} tin nhắn</span>
                          </button>
                          <button
                            type="button"
                            className={styles.historyDel}
                            onClick={() => deleteSession(s.id)}
                            aria-label="Xoá phiên này"
                            title="Xoá phiên này"
                          >
                            <Trash2 size={13} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <button type="button" className={styles.iconBtn} onClick={closeAi} aria-label="Đóng Trợ lý AI" title="Đóng (Ctrl+J)">
              <X size={17} />
            </button>
          </div>
        </header>

        {/* Thanh chọn phạm vi dữ liệu AI được đọc */}
        <div className={styles.scopeBar}>
          <div className={styles.popoverWrap} ref={scopeMenuRef}>
            <button
              type="button"
              className={styles.scopePill}
              onClick={() => setShowScopeMenu((v) => !v)}
              aria-expanded={showScopeMenu}
              aria-label="Chọn phạm vi dữ liệu AI"
            >
              {scopeMode === 'global' ? (
                <>
                  <Globe size={13} className={styles.scopeIconGlobal} />
                  <span>Toàn hệ thống</span>
                </>
              ) : (
                <>
                  <span className={styles.scopeEmoji}>{activeSpace?.icon || '📁'}</span>
                  <span className={styles.scopeName}>{activeSpace?.name || 'Không gian'}</span>
                </>
              )}
              <ChevronDown size={13} className={styles.scopeChevron} />
            </button>

            {showScopeMenu && (
              <div className={`${styles.popover} ${styles.scopePopover}`} role="menu" aria-label="Chọn phạm vi AI">
                <button
                  type="button"
                  role="menuitem"
                  className={`${styles.scopeOption} ${scopeMode === 'global' ? styles.scopeOptionActive : ''}`}
                  onClick={() => {
                    setScopeSelection('global');
                    setShowScopeMenu(false);
                  }}
                >
                  <Globe size={14} />
                  <div className={styles.scopeOptionText}>
                    <strong>Toàn hệ thống</strong>
                    <span>Số liệu, việc & lịch mọi Không gian · hỏi đáp Orbit</span>
                  </div>
                  {scopeMode === 'global' && <Check size={14} />}
                </button>

                {liveSpaces.length > 0 && <div className={styles.scopeDivider}>Trong Không gian</div>}
                {liveSpaces.map((sp) => {
                  const selected = scopeMode === 'space' && selectedSpaceId === sp.id;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      role="menuitem"
                      className={`${styles.scopeOption} ${selected ? styles.scopeOptionActive : ''}`}
                      onClick={() => {
                        setScopeSelection('space', sp.id);
                        setShowScopeMenu(false);
                      }}
                    >
                      <span className={styles.scopeEmoji}>{sp.icon || '📁'}</span>
                      <div className={styles.scopeOptionText}>
                        <strong>{sp.name}</strong>
                        <span>Đọc ghi chú, sơ đồ, việc & thẻ của Không gian này</span>
                      </div>
                      {selected && <Check size={14} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <span className={styles.scopeHint}>
            {scopeMode === 'global' ? 'Chỉ số liệu & hạn việc' : 'Đọc dữ liệu Không gian này'}
          </span>
        </div>

        {/* Luồng hội thoại */}
        <div className={styles.feedWrap}>
          <div className={styles.feed} ref={feedRef} onScroll={handleFeedScroll}>
            {allMessages.length === 0 ? (
              <div className={styles.welcome}>
                <div className={styles.welcomeOrb} aria-hidden="true">
                  <Sparkles size={22} />
                </div>
                <h3 className={styles.welcomeTitle}>
                  {scopeMode === 'global' ? 'Trợ lý Toàn hệ thống' : `Trợ lý cho «${activeSpace?.name || 'Không gian'}»`}
                </h3>
                <p className={styles.welcomeDesc}>
                  {scopeMode === 'global'
                    ? 'Hỏi về tiến độ tuần, gửi ảnh Thời khoá biểu / tài liệu để bóc tách lịch & việc, hoặc tra cứu tính năng Orbit.'
                    : 'Hỏi đáp trên ghi chú & sơ đồ, hoặc gửi Ảnh / PDF / Word để tóm tắt, tách việc, lịch & thẻ ôn tập.'}
                </p>

                {status && !status.enabled && (
                  <div className={styles.setupBanner} role="status">
                    <AlertCircle size={15} className={styles.setupIcon} />
                    <div>
                      <strong>AI đang tắt trên máy chủ</strong>
                      <p>
                        Đặt <code>AI_PROVIDER=gemini</code> (hoặc <code>anthropic</code>) và <code>AI_API_KEY</code> trong môi trường backend để bật trò chuyện trực tiếp.
                      </p>
                    </div>
                  </div>
                )}

                <div className={styles.starterGrid}>
                  {starters.map((st, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={styles.starterCard}
                      disabled={disabled}
                      onClick={() => {
                        if (disabled) return;
                        setPinnedToBottom(true);
                        sendMessage(st.prompt);
                      }}
                    >
                      <span className={`${styles.starterIcon} ${styles[`tone_${st.tone}`]}`}>{st.icon}</span>
                      <span className={styles.starterText}>{st.title}</span>
                    </button>
                  ))}

                  <button
                    type="button"
                    className={styles.starterCard}
                    disabled={disabled}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <span className={`${styles.starterIcon} ${styles.tone_green}`}>
                      <Paperclip size={15} />
                    </span>
                    <span className={styles.starterText}>Đính kèm Ảnh TKB, PDF hoặc Word để đọc & tách dữ liệu</span>
                  </button>
                </div>

                <p className={styles.privacyNote}>
                  Hỗ trợ <strong>Ảnh, PDF, .docx, .md, .txt, .csv</strong> (tối đa 3 tệp/lượt). AI không bao giờ tự xoá hay sửa đè dữ liệu thật khi bạn chưa bấm <strong>Áp dụng</strong>.
                </p>
              </div>
            ) : (
              <div className={styles.messages}>
                {allMessages.map((m, idx) => {
                  const isLast = idx === allMessages.length - 1;
                  if (m.role === 'user') {
                    return (
                      <div key={m.id} className={styles.userRow}>
                        <div className={styles.userMsgStack}>
                          {m.attachments && m.attachments.length > 0 && (
                            <div className={styles.userAttList}>
                              {m.attachments.map((att) => {
                                const badge = fileBadgeOf(att);
                                return (
                                  <div key={att.id} className={styles.userAttChip} title={`${att.name} (${formatFileSize(att.size)})`}>
                                    {att.previewDataUrl ? (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img src={att.previewDataUrl} alt={att.name} className={styles.userAttThumb} />
                                    ) : (
                                      <span className={`${styles.attBadge} ${badge.tone}`}>{badge.label}</span>
                                    )}
                                    <span className={styles.userAttName}>{att.name}</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                          {m.content && <div className={styles.userBubble}>{m.content}</div>}
                        </div>
                      </div>
                    );
                  }

                  const superseded =
                    Boolean(m.draft) &&
                    !m.draftApplied &&
                    allMessages
                      .slice(idx + 1)
                      .some((later) => later.role === 'assistant' && !later.streaming && later.draft?.kind === m.draft?.kind);

                  return (
                    <div key={m.id} className={styles.assistantRow}>
                      <div className={styles.assistantAvatar} aria-hidden="true">
                        <Sparkles size={13} />
                      </div>
                      <div className={styles.assistantBody}>
                        {m.statusLabel && !m.content && (
                          <div className={styles.stageRow}>
                            <span className={styles.stageDot} />
                            <span>{m.statusLabel}</span>
                          </div>
                        )}

                        {m.content && (
                          <AiMarkdown
                            text={m.content}
                            streaming={m.streaming}
                            sources={m.streaming ? m.lookupSources : m.sources}
                            onOpenSource={handleOpenSource}
                          />
                        )}

                        {!m.streaming && !m.error && m.sources && m.sources.length > 0 && (
                          <div className={styles.sourcesWrap}>
                            <span className={styles.sourcesLabel}>Nguồn:</span>
                            {m.sources.map((src) => (
                              <button
                                key={src.id}
                                type="button"
                                className={styles.sourcePill}
                                onClick={() => handleOpenSource(src)}
                                title={`Mở ${src.title}`}
                              >
                                <span className={styles.sourceNum}>{src.ref}</span>
                                <span className={styles.sourceTitle}>{src.title}</span>
                              </button>
                            ))}
                          </div>
                        )}

                        {!m.streaming && m.draft && (
                          <AiDraftCard
                            draft={m.draft}
                            defaultSpaceId={m.spaceIdUsed ?? selectedSpaceId}
                            decks={m.decks}
                            activeNote={activeNoteForDraft}
                            superseded={superseded}
                            appliedLabel={m.draftApplied}
                            onDraftChange={(next) => updateDraft(m.id, next)}
                            onApplied={(label) => markDraftApplied(m.id, label)}
                          />
                        )}

                        {m.error && (
                          <div className={styles.errorBox} role="alert">
                            <div className={styles.errorText}>
                              <AlertCircle size={14} />
                              <span>
                                {m.error.partial ? `Ngắt giữa chừng: ${m.error.message}` : m.error.message}
                              </span>
                            </div>
                            <div className={styles.errorActions}>
                              {m.error.retryable && isLast && (
                                <button type="button" className={styles.errorBtn} onClick={retryLast}>
                                  <RotateCcw size={12} /> Thử lại
                                </button>
                              )}
                              {isLast && (
                                <button type="button" className={styles.errorBtnGhost} onClick={handleEditLastUser}>
                                  <Pencil size={12} /> Sửa câu hỏi
                                </button>
                              )}
                            </div>
                          </div>
                        )}

                        {!m.streaming && m.content && !m.error && (
                          <div className={styles.msgActions}>
                            <button
                              type="button"
                              className={styles.msgActionBtn}
                              onClick={() => handleCopy(m.id, m.content)}
                              title="Sao chép câu trả lời"
                            >
                              {copiedId === m.id ? <Check size={12} /> : <Copy size={12} />}
                              <span>{copiedId === m.id ? 'Đã chép' : 'Sao chép'}</span>
                            </button>
                            {isLast && (
                              <button type="button" className={styles.msgActionBtn} onClick={retryLast} title="Tạo lại câu trả lời">
                                <RotateCcw size={12} />
                                <span>Tạo lại</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {!pinnedToBottom && allMessages.length > 0 && (
            <button type="button" className={styles.jumpDownBtn} onClick={scrollToBottom} aria-label="Cuộn xuống cuối">
              <ArrowDown size={15} />
            </button>
          )}
        </div>

        {/* Ô soạn câu hỏi dính đáy */}
        <div className={styles.composerWrap}>
          {outOfQuota && (
            <div className={styles.quotaBanner}>
              Bạn đã dùng hết {status.dailyLimit} lượt AI hôm nay (tự làm mới lúc 00:00).
            </div>
          )}

          {pendingFiles.length > 0 && uploadingCount === 0 && (
            <div className={styles.fileQuickRow} aria-label="Gợi ý thao tác nhanh với tệp">
              {FILE_QUICK_ACTIONS.map((act, i) => (
                <button
                  key={i}
                  type="button"
                  className={styles.fileQuickChip}
                  disabled={disabled || isStreaming}
                  onClick={() => submit(act.prompt)}
                >
                  {act.icon}
                  <span>{act.label}</span>
                </button>
              ))}
            </div>
          )}

          <div className={styles.composer}>
            {((scopeMode === 'space' && activeObject && includeActiveObject) ||
              pendingFiles.length > 0 ||
              uploadingCount > 0) && (
              <div className={styles.activeChipRow}>
                {scopeMode === 'space' && activeObject && includeActiveObject && (
                  <span className={styles.activeChip}>
                    <FileText size={12} />
                    <span className={styles.activeChipText}>Đang xem: {activeObject.title}</span>
                    <button
                      type="button"
                      className={styles.activeChipClose}
                      onClick={() => setIncludeActiveObject(false)}
                      aria-label="Gỡ ngữ cảnh mục đang mở"
                      title="Gỡ mục này khỏi ngữ cảnh"
                    >
                      <X size={11} />
                    </button>
                  </span>
                )}

                {pendingFiles.map((att) => {
                  const badge = fileBadgeOf(att);
                  return (
                    <span key={att.id} className={styles.pendingFileChip}>
                      {att.previewDataUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={att.previewDataUrl} alt={att.name} className={styles.pendingThumb} />
                      ) : att.kind === 'image' ? (
                        <ImageIcon size={13} className={styles.pendingIcon} />
                      ) : att.name.toLowerCase().endsWith('.csv') ? (
                        <FileSpreadsheet size={13} className={styles.pendingIcon} />
                      ) : (
                        <span className={`${styles.attBadge} ${badge.tone}`}>{badge.label}</span>
                      )}
                      <span className={styles.pendingFileMeta}>
                        <span className={styles.pendingFileName}>{att.name}</span>
                        <span className={styles.pendingFileSize}>{formatFileSize(att.size)}</span>
                      </span>
                      <button
                        type="button"
                        className={styles.pendingFileRemove}
                        onClick={() => removePendingFile(att.id)}
                        aria-label={`Gỡ tệp ${att.name}`}
                        title="Gỡ tệp này"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  );
                })}

                {uploadingCount > 0 && (
                  <span className={styles.uploadingPill}>
                    <Loader2 size={12} className={styles.spinIcon} />
                    <span>Đang chuẩn bị {uploadingCount} tệp…</span>
                  </span>
                )}
              </div>
            )}

            <div className={styles.composerRow}>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={ACCEPTED_FILES}
                hidden
                aria-label="Chọn tệp đính kèm cho Trợ lý AI"
                onChange={(e) => void handleIncomingFiles(e.target.files)}
              />
              <button
                type="button"
                className={styles.attachBtn}
                disabled={disabled || isStreaming || pendingFiles.length >= MAX_ATTACHMENTS}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Đính kèm ảnh hoặc tài liệu"
                title="Đính kèm Ảnh, PDF, Word, Markdown, TXT, CSV (hoặc dán ảnh Ctrl+V)"
              >
                <Paperclip size={16} />
              </button>

              <textarea
                ref={textareaRef}
                className={styles.textarea}
                rows={1}
                maxLength={MAX_CHAT_CHARS}
                value={input}
                disabled={disabled}
                onPaste={handlePaste}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  !status?.enabled
                    ? 'Trợ lý AI chưa được cấu hình khoá API…'
                    : outOfQuota
                      ? 'Đã hết lượt AI hôm nay…'
                      : pendingFiles.length > 0
                        ? 'Nhập yêu cầu cho tệp đính kèm (hoặc bấm Enter để tóm tắt)…'
                        : scopeMode === 'global'
                          ? 'Hỏi về việc, dán ảnh TKB hoặc gửi tài liệu…'
                          : `Hỏi hoặc gửi Ảnh/PDF vào «${activeSpace?.name || 'Không gian này'}»…`
                }
                aria-label="Nhập câu hỏi cho Trợ lý AI"
              />

              {isStreaming ? (
                <button type="button" className={styles.stopBtn} onClick={stopStreaming} aria-label="Dừng phản hồi" title="Dừng phản hồi">
                  <Square size={13} fill="currentColor" />
                </button>
              ) : (
                <button type="button" className={styles.sendBtn} disabled={!canSend} onClick={() => submit()} aria-label="Gửi câu hỏi" title="Gửi (Enter)">
                  <ArrowUp size={16} />
                </button>
              )}
            </div>
          </div>

          <div className={styles.composerFoot}>
            <span>Enter gửi · Ctrl+V dán ảnh · Kéo thả PDF/Word</span>
            {input.length >= 3200 && (
              <span className={`${styles.charCounter} ${input.length >= 3900 ? styles.charCounterWarn : ''}`}>
                {input.length.toLocaleString('vi-VN')}/{MAX_CHAT_CHARS.toLocaleString('vi-VN')}
              </span>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
