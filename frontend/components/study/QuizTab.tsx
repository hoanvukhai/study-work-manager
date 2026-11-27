'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useQueries } from '@tanstack/react-query';
import { Check, ChevronDown, Layers } from 'lucide-react';
import { buildQuiz, gradeTyped, uniqueAnswerCount, type AskSide, type QuizCard, type QuizQuestion, type QuizType } from '@/lib/quiz';
import { getDeck } from '@/lib/study-api';
import { STUDY_QUERY_KEY, useDecks } from '@/hooks/useStudy';
import { useScope } from '@/lib/scope-context';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import styles from './Study.module.css';

interface AnswerRecord {
  question: QuizQuestion;
  userAnswer: string;
  correct: boolean;
}

const QUESTION_COUNTS: Array<{ value: number | 'all'; label: string }> = [
  { value: 10, label: '10 câu' },
  { value: 20, label: '20 câu' },
  { value: 'all', label: 'Tất cả' },
];

/** Tab «Kiểm tra» trong khu Học tập (HC-2, QD-88): tự kiểm tra, không chạm lịch ôn SM-2. */
export default function QuizTab({
  spaceId,
  initialDeckId,
  onPickDecks,
}: {
  spaceId?: string;
  initialDeckId?: string;
  onPickDecks: () => void;
}) {
  const { href } = useScope();
  const { data: decks, isLoading: decksLoading } = useDecks(spaceId);
  const eligibleDecks = (decks ?? []).filter((d) => d.total >= 2);

  const [selectedDeckId, setSelectedDeckId] = useState<string>(initialDeckId ?? '');
  const [deckMenuOpen, setDeckMenuOpen] = useState(false);
  const deckAnchorRef = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState<number | 'all'>(10);
  const [types, setTypes] = useState<QuizType[]>(['mcq', 'tf', 'type']);
  const [askSide, setAskSide] = useState<AskSide>('front');

  const [phase, setPhase] = useState<'setup' | 'quiz' | 'result'>('setup');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [outcome, setOutcome] = useState<'right' | 'near' | 'wrong' | null>(null);
  const [pendingUserAnswer, setPendingUserAnswer] = useState('');
  const [typed, setTyped] = useState('');
  const [results, setResults] = useState<AnswerRecord[]>([]);

  useEffect(() => {
    if (!deckMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (deckAnchorRef.current && !deckAnchorRef.current.contains(e.target as Node)) setDeckMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setDeckMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [deckMenuOpen]);

  useEffect(() => {
    if (eligibleDecks.length === 0) return;
    if (initialDeckId && eligibleDecks.some((d) => d.id === initialDeckId)) {
      setSelectedDeckId(initialDeckId);
      return;
    }
    if (!selectedDeckId || (selectedDeckId !== '__all__' && !eligibleDecks.some((d) => d.id === selectedDeckId))) {
      setSelectedDeckId(eligibleDecks[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [decks, initialDeckId]);

  const idsToLoad =
    selectedDeckId === '__all__'
      ? eligibleDecks.slice(0, 20).map((d) => d.id)
      : selectedDeckId
        ? [selectedDeckId]
        : [];

  const deckQueries = useQueries({
    queries: idsToLoad.map((id) => ({
      queryKey: [...STUDY_QUERY_KEY, 'deck', id],
      queryFn: () => getDeck(id),
      enabled: !!id,
    })),
  });

  const cardsLoading = decksLoading || deckQueries.some((q) => q.isLoading);
  const allCards: QuizCard[] = [];
  for (const q of deckQueries) {
    if (q.data?.cards) {
      for (const c of q.data.cards) allCards.push({ id: c.id, front: c.front, back: c.back });
    }
  }

  const distinctAnswers = uniqueAnswerCount(allCards, askSide);
  const canMcq = distinctAnswers >= 4;
  const activeTypes = types.filter((t) => t !== 'mcq' || canMcq);

  const toggleType = (t: QuizType) => {
    setTypes((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]));
  };

  const startQuiz = (pool: QuizCard[], customCount?: number | 'all') => {
    const built = buildQuiz(pool, {
      types: activeTypes,
      askSide,
      count: customCount ?? count,
    });
    if (built.length === 0) return;
    setQuestions(built);
    setIdx(0);
    setOutcome(null);
    setPendingUserAnswer('');
    setTyped('');
    setResults([]);
    setPhase('quiz');
  };

  if (!decksLoading && (!decks || decks.length === 0)) {
    return (
      <EmptyState
        title="Chưa có bộ thẻ nào"
        description="Tạo bộ thẻ và thêm ít nhất 2 thẻ để tự kiểm tra."
        action={
          <Button variant="primary" onClick={onPickDecks}>
            Mở Bộ thẻ
          </Button>
        }
      />
    );
  }

  if (!decksLoading && eligibleDecks.length === 0) {
    return (
      <EmptyState
        title="Chưa đủ thẻ để kiểm tra"
        description="Mỗi bộ thẻ cần có ít nhất 2 thẻ mới tạo được bài kiểm tra."
        action={
          <Button variant="primary" onClick={onPickDecks}>
            Mở Bộ thẻ
          </Button>
        }
      />
    );
  }

  if (phase === 'quiz' && questions[idx]) {
    const q = questions[idx];
    const finalized = outcome === 'right' || outcome === 'wrong';

    const recordAnswer = (verdict: 'right' | 'wrong', userAnswer: string) => {
      setOutcome(verdict);
      setPendingUserAnswer(userAnswer);
      setResults((cur) => [...cur, { question: q, userAnswer, correct: verdict === 'right' }]);
    };

    const pickMcq = (choice: string) => {
      if (outcome !== null) return;
      recordAnswer(choice === q.answer ? 'right' : 'wrong', choice);
    };

    const pickTf = (saidTrue: boolean) => {
      if (outcome !== null) return;
      const right = saidTrue === Boolean(q.isTrue);
      recordAnswer(right ? 'right' : 'wrong', saidTrue ? 'Đúng' : 'Sai');
    };

    const submitTyped = (e: React.FormEvent) => {
      e.preventDefault();
      if (outcome !== null) return;
      const verdict = gradeTyped(typed, q.answer);
      if (verdict === 'near') {
        setOutcome('near');
        setPendingUserAnswer(typed.trim());
      } else {
        recordAnswer(verdict, typed.trim() || '(trống)');
      }
    };

    const resolveNear = (asRight: boolean) => {
      if (outcome !== 'near') return;
      recordAnswer(asRight ? 'right' : 'wrong', pendingUserAnswer);
    };

    const goNext = () => {
      if (idx + 1 >= questions.length) {
        setPhase('result');
        return;
      }
      setIdx((i) => i + 1);
      setOutcome(null);
      setPendingUserAnswer('');
      setTyped('');
    };

    return (
      <div className={styles.quizStage}>
        <div className={styles.quizMeta}>
          <span>
            Câu {idx + 1}/{questions.length}
          </span>
          <Button variant="ghost" size="sm" onClick={() => setPhase('setup')}>
            Thoát
          </Button>
        </div>

        <section className={styles.panel} role="region" aria-label="Câu hỏi">
          <div className={styles.quizPrompt}>
            {q.type === 'tf' ? `${q.prompt} — ${q.shownAnswer}?` : q.prompt}
          </div>

          {q.type === 'mcq' && q.choices && (
            <div className={styles.quizChoices}>
              {q.choices.map((c, i) => {
                const isPicked = outcome !== null && c === pendingUserAnswer;
                const isRight = outcome !== null && c === q.answer;
                return (
                  <button
                    key={`${i}-${c}`}
                    type="button"
                    disabled={outcome !== null}
                    className={`${styles.quizChoice} ${isRight ? styles.quizChoiceRight : isPicked ? styles.quizChoiceWrong : ''}`}
                    onClick={() => pickMcq(c)}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          )}

          {q.type === 'tf' && (
            <div className={styles.quizTf}>
              <Button variant="outline" disabled={outcome !== null} onClick={() => pickTf(true)}>
                Đúng
              </Button>
              <Button variant="outline" disabled={outcome !== null} onClick={() => pickTf(false)}>
                Sai
              </Button>
            </div>
          )}

          {q.type === 'type' && (
            <form className={styles.quizTypeForm} onSubmit={submitTyped}>
              <input
                type="text"
                className={styles.input}
                aria-label="Đáp án của bạn"
                value={typed}
                disabled={outcome !== null}
                autoFocus
                onChange={(e) => setTyped(e.target.value)}
              />
              <Button type="submit" variant="primary" disabled={outcome !== null}>
                Kiểm tra
              </Button>
            </form>
          )}

          {outcome && (
            <div
              role="status"
              className={`${styles.quizStatus} ${
                outcome === 'right' ? styles.quizStatusRight : outcome === 'near' ? styles.quizStatusNear : styles.quizStatusWrong
              }`}
            >
              {outcome === 'right' && <span>Đúng</span>}
              {outcome === 'wrong' && <span>Sai. Đáp án: {q.answer}</span>}
              {outcome === 'near' && (
                <div className={styles.quizNearRow}>
                  <span>Gần đúng (chỉ khác dấu). Đáp án: {q.answer}</span>
                  <div className={styles.quizNearBtns}>
                    <Button size="sm" variant="outline" onClick={() => resolveNear(true)}>
                      Tính là đúng
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => resolveNear(false)}>
                      Tính là sai
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {finalized && (
            <div className={styles.quizActions}>
              <Button variant="primary" onClick={goNext}>
                {idx + 1 < questions.length ? 'Câu tiếp' : 'Xem kết quả'}
              </Button>
            </div>
          )}
        </section>
      </div>
    );
  }

  if (phase === 'result') {
    const rightCount = results.filter((r) => r.correct).length;
    const total = questions.length;
    const pct = total > 0 ? Math.round((rightCount / total) * 100) : 0;
    const wrongItems = results.filter((r) => !r.correct);
    const wrongCardIds = new Set(wrongItems.map((r) => r.question.cardId));

    return (
      <div className={styles.quizStage}>
        <section className={styles.panel} aria-label="Kết quả kiểm tra">
          <h2 className={styles.panelTitle}>
            Đúng {rightCount}/{total} câu ({pct} %)
          </h2>

          {wrongItems.length === 0 ? (
            <p className={styles.hint}>Bạn trả lời đúng tất cả câu hỏi.</p>
          ) : (
            <ul className={styles.quizWrongList}>
              {wrongItems.map((r, i) => (
                <li key={`${r.question.cardId}-${i}`} className={styles.quizWrongRow}>
                  <div className={styles.quizWrongQ}>{r.question.prompt}</div>
                  <div className={styles.quizWrongA}>
                    <span>Đáp án: {r.question.answer}</span>
                    <span className={styles.sessionMuted}>Bạn trả lời: {r.userAnswer}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className={styles.deckActions}>
            {wrongItems.length > 0 && (
              <Button
                variant="primary"
                onClick={() =>
                  startQuiz(
                    allCards.filter((c) => wrongCardIds.has(c.id)),
                    'all',
                  )
                }
              >
                Làm lại câu sai
              </Button>
            )}
            <Button variant="outline" onClick={() => setPhase('setup')}>
              Làm bài mới
            </Button>
            {selectedDeckId && selectedDeckId !== '__all__' && (
              <Link href={href(`/review?deck=${selectedDeckId}`)} className={styles.secondaryLink}>
                Ôn bộ này
              </Link>
            )}
          </div>
        </section>
      </div>
    );
  }

  const activeDeck = eligibleDecks.find((d) => d.id === selectedDeckId);
  const selectedDeckLabel =
    selectedDeckId === '__all__'
      ? `Mọi bộ thẻ (${eligibleDecks.reduce((sum, d) => sum + d.total, 0)} thẻ)`
      : activeDeck
        ? `${activeDeck.title} (${activeDeck.total} thẻ)`
        : 'Chọn bộ thẻ';

  return (
    <div className={styles.quizStage}>
      <section className={styles.panel} aria-label="Thiết lập bài kiểm tra">
        <div className={styles.field}>
          <span className={styles.fieldLabel}>Bộ thẻ</span>
          <div ref={deckAnchorRef} className={styles.popAnchor}>
            <button
              type="button"
              className={`${styles.deckSelectTrigger} ${deckMenuOpen ? styles.deckSelectOpen : ''}`}
              aria-label="Bộ thẻ"
              aria-haspopup="menu"
              aria-expanded={deckMenuOpen}
              onClick={() => setDeckMenuOpen((v) => !v)}
            >
              <Layers size={15} className={styles.deckSelectIcon} aria-hidden="true" />
              <span className={styles.deckSelectText}>{selectedDeckLabel}</span>
              <ChevronDown size={15} className={`${styles.deckSelectCaret} ${deckMenuOpen ? styles.deckSelectCaretOpen : ''}`} aria-hidden="true" />
            </button>

            {deckMenuOpen && (
              <div className={styles.deckPopover} role="menu" aria-label="Chọn bộ thẻ kiểm tra">
                {eligibleDecks.map((d) => {
                  const selected = selectedDeckId === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      className={`${styles.deckOption} ${selected ? styles.deckOptionSelected : ''}`}
                      onClick={() => {
                        setSelectedDeckId(d.id);
                        setDeckMenuOpen(false);
                      }}
                    >
                      <span className={styles.deckOptionTitle}>{d.title}</span>
                      <span className={styles.deckOptionCount}>{d.total} thẻ</span>
                      {selected && <Check size={14} className={styles.deckOptionCheck} aria-hidden="true" />}
                    </button>
                  );
                })}
                {eligibleDecks.length >= 2 && (
                  <>
                    <div className={styles.deckPopoverDivider} />
                    <button
                      type="button"
                      role="menuitemradio"
                      aria-checked={selectedDeckId === '__all__'}
                      className={`${styles.deckOption} ${selectedDeckId === '__all__' ? styles.deckOptionSelected : ''}`}
                      onClick={() => {
                        setSelectedDeckId('__all__');
                        setDeckMenuOpen(false);
                      }}
                    >
                      <span className={styles.deckOptionTitle}>Mọi bộ thẻ</span>
                      <span className={styles.deckOptionCount}>
                        {eligibleDecks.reduce((sum, d) => sum + d.total, 0)} thẻ
                      </span>
                      {selectedDeckId === '__all__' && <Check size={14} className={styles.deckOptionCheck} aria-hidden="true" />}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        <div className={styles.field}>
          <span className={styles.fieldLabel}>Số câu</span>
          <div className={styles.quizChipRow}>
            {QUESTION_COUNTS.map((opt) => (
              <button
                key={String(opt.value)}
                type="button"
                className={`${styles.quizChip} ${count === opt.value ? styles.quizChipActive : ''}`}
                aria-pressed={count === opt.value}
                onClick={() => setCount(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.field}>
          <span className={styles.fieldLabel}>Kiểu câu</span>
          <div className={styles.quizCheckList}>
            <label className={styles.quizCheckLabel}>
              <input
                type="checkbox"
                checked={canMcq && types.includes('mcq')}
                disabled={!canMcq}
                onChange={() => toggleType('mcq')}
              />
              <span>Trắc nghiệm</span>
              {!canMcq && <span className={styles.quizDisabledNote}>Cần ít nhất 4 thẻ có đáp án khác nhau</span>}
            </label>
            <label className={styles.quizCheckLabel}>
              <input type="checkbox" checked={types.includes('tf')} onChange={() => toggleType('tf')} />
              <span>Đúng / Sai</span>
            </label>
            <label className={styles.quizCheckLabel}>
              <input type="checkbox" checked={types.includes('type')} onChange={() => toggleType('type')} />
              <span>Gõ đáp án</span>
            </label>
          </div>
        </div>

        <div className={styles.field}>
          <span className={styles.fieldLabel}>Hỏi bằng</span>
          <div className={styles.quizChipRow}>
            <button
              type="button"
              className={`${styles.quizChip} ${askSide === 'front' ? styles.quizChipActive : ''}`}
              aria-pressed={askSide === 'front'}
              onClick={() => setAskSide('front')}
            >
              Mặt trước
            </button>
            <button
              type="button"
              className={`${styles.quizChip} ${askSide === 'back' ? styles.quizChipActive : ''}`}
              aria-pressed={askSide === 'back'}
              onClick={() => setAskSide('back')}
            >
              Mặt sau
            </button>
          </div>
        </div>

        <div>
          <Button
            variant="primary"
            disabled={cardsLoading || activeTypes.length === 0 || allCards.length < 2}
            onClick={() => startQuiz(allCards)}
          >
            Bắt đầu
          </Button>
        </div>
      </section>
    </div>
  );
}
