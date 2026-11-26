'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  Check,
  CheckSquare,
  ChevronDown,
  Compass,
  Copy,
  FileText,
  Globe,
  History,
  Layers,
  ListChecks,
  Pencil,
  RotateCcw,
  Sparkles,
  Square,
  SquarePen,
  Trash2,
  X,
} from 'lucide-react';
import { useScope } from '@/lib/scope-context';
import { useLayout } from '@/lib/layout-context';
import { spaceUrl } from '@/lib/space-url';
import { useItemOpener } from '@/components/objects/ItemOpener';
import { useToast } from '@/components/ui/Toast';
import type { AiSourceRef } from '@/lib/ai-api';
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
    markDraftApplied,
  } = useAi();

  const { spaces } = useScope();
  const { isDesktop } = useLayout();
  const { openItem } = useItemOpener();
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();

  const [input, setInput] = useState('');
  const [showScopeMenu, setShowScopeMenu] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pinnedToBottom, setPinnedToBottom] = useState(true);

  const feedRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const scopeMenuRef = useRef<HTMLDivElement | null>(null);
  const historyRef = useRef<HTMLDivElement | null>(null);

  const liveSpaces = useMemo(() => spaces.filter((s) => !s.archivedAt), [spaces]);
  const activeSpace = useMemo(() => liveSpaces.find((s) => s.id === selectedSpaceId), [liveSpaces, selectedSpaceId]);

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

  // Chống cuộn giật (Smart Auto-scroll): chỉ tự cuộn xuống khi người dùng đang ở gần đáy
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

  // Gợi ý mở đầu động theo phạm vi & trang đang đứng (thay thế hoàn toàn nút bấm mù cũ)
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

  const disabled = !status?.enabled || (status?.remainingToday ?? 0) <= 0;
  const canSend = !disabled && !isStreaming && input.trim().length > 0;

  const submit = () => {
    if (!canSend) return;
    const text = input.trim();
    setInput('');
    setPinnedToBottom(true);
    sendMessage(text);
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
      textareaRef.current?.focus();
    }
  };

  if (!open) return null;

  const savedHistory = sessions.filter((s) => s.messages.length > 0);
  const outOfQuota = !!status?.enabled && status.remainingToday <= 0;

  return (
    <>
      {!isDesktop && <div className={styles.backdrop} onClick={closeAi} aria-hidden="true" />}

      <aside className={styles.panel} role="complementary" aria-label="Trợ lý AI">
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
            {currentSession.messages.length === 0 ? (
              <div className={styles.welcome}>
                <div className={styles.welcomeOrb} aria-hidden="true">
                  <Sparkles size={22} />
                </div>
                <h3 className={styles.welcomeTitle}>
                  {scopeMode === 'global' ? 'Trợ lý Toàn hệ thống' : `Trợ lý cho «${activeSpace?.name || 'Không gian'}»`}
                </h3>
                <p className={styles.welcomeDesc}>
                  {scopeMode === 'global'
                    ? 'Hỏi về tiến độ tuần, thứ tự ưu tiên giữa các Không gian hoặc cách dùng tính năng Orbit.'
                    : 'Hỏi đáp trên ghi chú & sơ đồ, phân tích việc ưu tiên, hoặc nhờ soạn bản nháp việc, bước & thẻ ôn.'}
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
                </div>

                <p className={styles.privacyNote}>
                  AI chỉ đọc phạm vi đang chọn và không bao giờ tự xoá hay tự lưu dữ liệu nếu bạn chưa bấm <strong>Áp dụng</strong>.
                </p>
              </div>
            ) : (
              <div className={styles.messages}>
                {currentSession.messages.map((m, idx) => {
                  const isLast = idx === currentSession.messages.length - 1;
                  if (m.role === 'user') {
                    return (
                      <div key={m.id} className={styles.userRow}>
                        <div className={styles.userBubble}>{m.content}</div>
                      </div>
                    );
                  }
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
                            appliedLabel={m.draftApplied}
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

          {!pinnedToBottom && currentSession.messages.length > 0 && (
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

          <div className={styles.composer}>
            {scopeMode === 'space' && activeObject && includeActiveObject && (
              <div className={styles.activeChipRow}>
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
              </div>
            )}

            <div className={styles.composerRow}>
              <textarea
                ref={textareaRef}
                className={styles.textarea}
                rows={1}
                value={input}
                disabled={disabled}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  !status?.enabled
                    ? 'Trợ lý AI chưa được cấu hình khoá API…'
                    : outOfQuota
                      ? 'Đã hết lượt AI hôm nay…'
                      : scopeMode === 'global'
                        ? 'Hỏi về việc, tiến độ tuần hoặc cách dùng Orbit…'
                        : `Hỏi gì đó về «${activeSpace?.name || 'Không gian này'}»…`
                }
                aria-label="Nhập câu hỏi cho Trợ lý AI"
              />

              {isStreaming ? (
                <button type="button" className={styles.stopBtn} onClick={stopStreaming} aria-label="Dừng phản hồi" title="Dừng phản hồi">
                  <Square size={13} fill="currentColor" />
                </button>
              ) : (
                <button type="button" className={styles.sendBtn} disabled={!canSend} onClick={submit} aria-label="Gửi câu hỏi" title="Gửi (Enter)">
                  <ArrowUp size={16} />
                </button>
              )}
            </div>
          </div>

          <div className={styles.composerFoot}>
            <span>Enter gửi · Shift+Enter xuống dòng · Ctrl+J đóng/mở</span>
          </div>
        </div>
      </aside>
    </>
  );
}
