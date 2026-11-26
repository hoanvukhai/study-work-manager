'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Check, CheckSquare, FileText, Layers, ListChecks, Sparkles } from 'lucide-react';
import type { AiDraft, DraftPriority } from '@/lib/ai-api';
import { createObject, getObject, updateObject } from '@/lib/objects-api';
import { addCards } from '@/lib/study-api';
import { useScope } from '@/lib/scope-context';
import { spaceUrl } from '@/lib/space-url';
import { useToast } from '@/components/ui/Toast';
import styles from './AiChatPanel.module.css';

interface Props {
  draft: AiDraft;
  defaultSpaceId?: string;
  decks?: { id: string; title: string }[];
  appliedLabel?: string;
  onApplied: (label: string) => void;
}

const PRIORITY_LABEL: Record<DraftPriority, string> = {
  LOW: 'Thấp',
  MEDIUM: 'Trung bình',
  HIGH: 'Cao',
  URGENT: 'Gấp',
};

/**
 * Thẻ Bản nháp tương tác ngay dưới tin nhắn AI (QD-77 mới):
 * AI chỉ soạn nháp; người dùng bỏ chọn dòng thừa, chọn đích (Không gian / Bộ thẻ) rồi bấm Áp dụng.
 */
export default function AiDraftCard({ draft, defaultSpaceId, decks = [], appliedLabel, onApplied }: Props) {
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();
  const { spaces, defaultSpace } = useScope();

  const liveSpaces = useMemo(() => spaces.filter((s) => !s.archivedAt), [spaces]);
  const [targetSpaceId, setTargetSpaceId] = useState<string>(defaultSpaceId || defaultSpace?.id || liveSpaces[0]?.id || '');
  const [targetDeckId, setTargetDeckId] = useState<string>(decks[0]?.id || '__new__');
  const [newDeckTitle, setNewDeckTitle] = useState<string>('Bộ thẻ từ Trợ lý AI');

  const count = draft.kind === 'note' ? 1 : draft.items.length;
  const [picked, setPicked] = useState<Set<number>>(() => new Set(Array.from({ length: count }, (_, i) => i)));
  const [saving, setSaving] = useState(false);
  const [createdNoteId, setCreatedNoteId] = useState<string | null>(null);

  const toggle = (idx: number) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });

  if (appliedLabel) {
    return (
      <div className={`${styles.draftCard} ${styles.draftApplied}`}>
        <div className={styles.draftAppliedRow}>
          <span className={styles.draftAppliedBadge}>
            <Check size={14} aria-hidden="true" />
            <span>{appliedLabel}</span>
          </span>
          {createdNoteId && (
            <button
              type="button"
              className={styles.draftLinkBtn}
              onClick={() => router.push(spaceUrl(targetSpaceId || undefined, `/notes/${createdNoteId}`))}
            >
              Mở ghi chú ↗
            </button>
          )}
        </div>
      </div>
    );
  }

  const handleApply = async () => {
    setSaving(true);
    try {
      if (draft.kind === 'tasks') {
        const chosen = draft.items.filter((_, i) => picked.has(i));
        if (chosen.length === 0) return;
        for (const t of chosen) {
          await createObject({
            type: 'TASK',
            title: t.title,
            status: 'TODO',
            priority: t.priority ?? 'MEDIUM',
            ...(t.dueDate ? { dueDate: new Date(`${t.dueDate}T23:59:00`).toISOString() } : {}),
            ...(targetSpaceId ? { spaceId: targetSpaceId } : {}),
          });
        }
        await qc.invalidateQueries({ queryKey: ['objects'] });
        await qc.invalidateQueries({ queryKey: ['spaces'] });
        const msg = `Đã thêm ${chosen.length} việc mới`;
        onApplied(msg);
        toast.success(msg);
        return;
      }

      if (draft.kind === 'steps') {
        const chosen = draft.items.filter((_, i) => picked.has(i));
        if (chosen.length === 0) return;
        if (!draft.targetTaskId) {
          toast.error('Hãy mở một Công việc cụ thể để thêm các bước vào việc đó');
          return;
        }
        const task = await getObject(draft.targetTaskId);
        const existing = Array.isArray(task.steps) ? task.steps : [];
        await updateObject(task.id, {
          steps: [...existing, ...chosen.map((text) => ({ text, done: false }))],
        });
        await qc.invalidateQueries({ queryKey: ['objects'] });
        await qc.invalidateQueries({ queryKey: ['object', task.id] });
        const msg = `Đã thêm ${chosen.length} bước vào «${task.title}»`;
        onApplied(msg);
        toast.success(msg);
        return;
      }

      if (draft.kind === 'cards') {
        const chosen = draft.items.filter((_, i) => picked.has(i));
        if (chosen.length === 0) return;
        let deckId = targetDeckId;
        if (!deckId || deckId === '__new__') {
          const title = newDeckTitle.trim() || 'Bộ thẻ từ Trợ lý AI';
          const created = await createObject({
            type: 'DECK',
            title,
            ...(targetSpaceId ? { spaceId: targetSpaceId } : {}),
          });
          deckId = created.id;
        }
        await addCards(deckId, chosen);
        await qc.invalidateQueries({ queryKey: ['study'] });
        await qc.invalidateQueries({ queryKey: ['objects'] });
        const msg = `Đã thêm ${chosen.length} thẻ ôn tập`;
        onApplied(msg);
        toast.success(msg);
        return;
      }

      if (draft.kind === 'note') {
        const created = await createObject({
          type: 'NOTE',
          title: draft.title,
          body: draft.body,
          ...(targetSpaceId ? { spaceId: targetSpaceId } : {}),
        });
        setCreatedNoteId(created.id);
        await qc.invalidateQueries({ queryKey: ['objects'] });
        await qc.invalidateQueries({ queryKey: ['library'] });
        const msg = `Đã tạo ghi chú «${created.title}»`;
        onApplied(msg);
        toast.success(msg);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không thể lưu bản nháp');
    } finally {
      setSaving(false);
    }
  };

  const titleIcon =
    draft.kind === 'tasks' ? (
      <CheckSquare size={14} />
    ) : draft.kind === 'steps' ? (
      <ListChecks size={14} />
    ) : draft.kind === 'cards' ? (
      <Layers size={14} />
    ) : (
      <FileText size={14} />
    );

  const heading =
    draft.kind === 'tasks'
      ? `Bản nháp ${draft.items.length} việc cần làm`
      : draft.kind === 'steps'
        ? `Bản nháp ${draft.items.length} bước thực hiện`
        : draft.kind === 'cards'
          ? `Bản nháp ${draft.items.length} thẻ ôn tập`
          : 'Bản nháp Ghi chú mới';

  return (
    <div className={styles.draftCard} role="region" aria-label={heading}>
      <div className={styles.draftHead}>
        <span className={styles.draftTitle}>
          <Sparkles size={13} className={styles.draftSpark} aria-hidden="true" />
          {titleIcon}
          <span>{heading}</span>
        </span>
      </div>

      {draft.kind === 'tasks' && (
        <ul className={styles.draftList}>
          {draft.items.map((t, i) => (
            <li key={i}>
              <label className={styles.draftItem}>
                <input type="checkbox" checked={picked.has(i)} onChange={() => toggle(i)} />
                <span className={styles.draftItemText}>
                  <span>{t.title}</span>
                  {(t.priority || t.dueDate) && (
                    <span className={styles.draftMeta}>
                      {t.priority && <span className={styles.draftTag}>{PRIORITY_LABEL[t.priority]}</span>}
                      {t.dueDate && <span className={styles.draftTag}>{t.dueDate}</span>}
                    </span>
                  )}
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}

      {draft.kind === 'steps' && (
        <ul className={styles.draftList}>
          {draft.items.map((s, i) => (
            <li key={i}>
              <label className={styles.draftItem}>
                <input type="checkbox" checked={picked.has(i)} onChange={() => toggle(i)} />
                <span className={styles.draftItemText}>{s}</span>
              </label>
            </li>
          ))}
        </ul>
      )}

      {draft.kind === 'cards' && (
        <ul className={styles.draftList}>
          {draft.items.map((c, i) => (
            <li key={i}>
              <label className={styles.draftItem}>
                <input type="checkbox" checked={picked.has(i)} onChange={() => toggle(i)} />
                <span className={styles.draftCardPreview}>
                  <strong>{c.front}</strong>
                  <span>{c.back}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}

      {draft.kind === 'note' && (
        <div className={styles.draftNotePreview}>
          <div className={styles.draftNoteTitle}>{draft.title}</div>
          <div className={styles.draftNoteBody}>{draft.body.length > 260 ? `${draft.body.slice(0, 260)}…` : draft.body}</div>
        </div>
      )}

      <div className={styles.draftFooter}>
        {(draft.kind === 'tasks' || draft.kind === 'note' || (draft.kind === 'cards' && targetDeckId === '__new__')) && liveSpaces.length > 0 && (
          <select
            className={styles.draftSelect}
            value={targetSpaceId}
            onChange={(e) => setTargetSpaceId(e.target.value)}
            aria-label="Chọn Không gian lưu"
          >
            {liveSpaces.map((s) => (
              <option key={s.id} value={s.id}>
                {s.icon || '📁'} {s.name}
              </option>
            ))}
          </select>
        )}

        {draft.kind === 'cards' && (
          <div className={styles.draftDeckRow}>
            <select
              className={styles.draftSelect}
              value={targetDeckId}
              onChange={(e) => setTargetDeckId(e.target.value)}
              aria-label="Chọn Bộ thẻ lưu"
            >
              {decks.map((d) => (
                <option key={d.id} value={d.id}>
                  🗂 {d.title}
                </option>
              ))}
              <option value="__new__">＋ Tạo bộ thẻ mới…</option>
            </select>
            {targetDeckId === '__new__' && (
              <input
                type="text"
                className={styles.draftInput}
                value={newDeckTitle}
                onChange={(e) => setNewDeckTitle(e.target.value)}
                placeholder="Tên bộ thẻ mới"
              />
            )}
          </div>
        )}

        <button
          type="button"
          className={styles.draftApplyBtn}
          disabled={saving || (draft.kind !== 'note' && picked.size === 0) || (draft.kind === 'steps' && !draft.targetTaskId)}
          onClick={handleApply}
        >
          {saving
            ? 'Đang lưu…'
            : draft.kind === 'note'
              ? 'Tạo Ghi chú'
              : draft.kind === 'tasks'
                ? `Thêm ${picked.size} việc`
                : draft.kind === 'steps'
                  ? draft.targetTaskId
                    ? `Thêm ${picked.size} bước`
                    : 'Mở 1 việc để thêm'
                  : `Thêm ${picked.size} thẻ`}
        </button>
      </div>
    </div>
  );
}
