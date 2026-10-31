'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui';
import { useLoopInfo } from '@/hooks/useLoop';
import { useUpdateObject } from '@/hooks/useObjects';
import type { AppObject, ObjectType } from '@/lib/objects-api';
import type { ReflectPref } from '@/lib/loop-api';
import { useToast } from '@/components/ui';
import { useReflection } from './ReflectionProvider';
import LoopStateChip from './LoopStateChip';
import QuickReviewCard from './QuickReviewCard';
import BatchSpawnDialog from './BatchSpawnDialog';
import { excerptKey, parseChecklist } from '@/lib/loop-text';
import styles from './Loop.module.css';

const ICON: Record<ObjectType, string> = { TASK: '✅', NOTE: '📝', EVENT: '📅', REFERENCE: '🔗' };

const PREF_LABEL: Record<ReflectPref, string> = { AUTO: 'Tự động', ALWAYS: 'Luôn hỏi', NEVER: 'Không hỏi' };
const PREF_HINT =
  'Tự động: hỏi khi việc lớn, có việc con, sinh từ ghi chú, liên kết ghi chú, hoặc Không gian bật nhắc.';

const fmtShort = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' }) : '';

function spawnedIcon(o: { type: ObjectType; status?: string | null; endAt?: string | null; startAt?: string | null }): string {
  if (o.type === 'EVENT') {
    const end = o.endAt ?? (o.startAt ? new Date(new Date(o.startAt).getTime() + 3600000).toISOString() : null);
    return end && new Date(end).getTime() <= Date.now() ? '✓' : '📅';
  }
  if (o.status === 'DONE') return '✓';
  if (o.status === 'IN_PROGRESS') return '◐';
  if (o.status === 'CANCELLED') return '✕';
  return '○';
}

interface Props {
  object: AppObject;
  onSelectObject?: (id: string) => void;
  /** Mở hộp thoại "Tạo việc từ ghi chú" (chỉ dùng cho Ghi chú / Tài liệu). */
  onSpawn?: () => void;
  /** 'experience' = phần Vòng Tri–Hành của Việc/Sự kiện/Tài liệu; 'knowledge' = Áp dụng + Bài học của Ghi chú/Tài liệu. */
  part?: 'experience' | 'knowledge' | 'all';
}

/** Khối "Vòng Tri–Hành" trong khung chi tiết: phía trải nghiệm (Việc/Sự kiện/Tài liệu) và phía tri thức (Ghi chú/Tài liệu). */
export default function LoopSection({ object, onSelectObject, onSpawn, part = 'all' }: Props) {
  const { data: info } = useLoopInfo(object.id, object.lifecycle !== 'TRASH');
  const reflection = useReflection();
  const update = useUpdateObject({ reflectionMode: 'none' });
  const toast = useToast();
  const open = (id: string) => onSelectObject?.(id);
  const [showBatch, setShowBatch] = useState(false);

  if (!info) return null;
  const exp = part === 'knowledge' ? undefined : info.experience;
  const know = part === 'experience' ? undefined : info.knowledge;
  const canPref = object.type === 'TASK' || object.type === 'EVENT';
  const spawnLabel = object.type === 'REFERENCE' ? 'Tạo việc từ tài liệu' : 'Tạo việc từ ghi chú';
  // A1: các dòng `- [ ]` chưa tick và chưa có việc khớp (so theo đoạn trích đã lưu)
  const doneKeys = new Set((know?.spawned ?? []).map((s) => excerptKey(s.label ?? '')).filter(Boolean));
  const openLines = know ? parseChecklist(object.description).filter((l) => !l.checked && !doneKeys.has(excerptKey(l.text))) : [];

  const changePref = async (pref: ReflectPref) => {
    try {
      await update.mutateAsync({ id: object.id, payload: { reflectPref: pref } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không đổi được tuỳ chọn');
    }
  };

  return (
    <>
      {exp && (
        <div className={styles.section} aria-label="Vòng Tri–Hành">
          <div className={styles.sectionHead}>
            <h4 className={styles.sectionTitle}>Vòng Tri–Hành</h4>
            <LoopStateChip state={exp.state} lessons={exp.lessons.length} />
          </div>

          {exp.spawnedFrom.map((s) => (
            <div key={s.relationId} className={styles.sourceLine}>
              <span>↳ Sinh từ</span>
              <button type="button" className={styles.linkBtn} onClick={() => open(s.object.id)}>
                {ICON[s.object.type]} {s.object.title}
              </button>
              {s.label && <span className={styles.excerpt}>— &quot;{s.label}&quot;</span>}
            </div>
          ))}

          {exp.quickReview && <QuickReviewCard {...exp.quickReview} />}

          {exp.lessons.length > 0 && (
            <ul className={styles.lessonList}>
              {exp.lessons.map((l) => (
                <li key={l.reflectionId} className={styles.lessonItem}>
                  • {fmtShort(l.createdAt)} →{' '}
                  {l.note ? (
                    <button type="button" className={styles.linkBtn} onClick={() => open(l.note!.id)}>
                      {l.note.title}
                    </button>
                  ) : (
                    <em>ghi chú đã bị xoá</em>
                  )}
                  : {l.excerpt}
                </li>
              ))}
            </ul>
          )}

          <div className={styles.rowActions}>
            <Button size="sm" variant="outline" onClick={() => void reflection.openFor(object.id, 'MANUAL')}>
              ＋ {exp.lessons.length > 0 ? 'Đúc kết thêm' : 'Đúc kết'}
            </Button>
            {canPref && (
              <label className={styles.prefLabel} title={PREF_HINT}>
                Nhắc đúc kết khi xong:
                <select
                  className={styles.prefSelect}
                  value={exp.reflectPref}
                  onChange={(e) => void changePref(e.target.value as ReflectPref)}
                  aria-label="Nhắc đúc kết khi xong"
                >
                  {(Object.keys(PREF_LABEL) as ReflectPref[]).map((p) => (
                    <option key={p} value={p}>
                      {PREF_LABEL[p]}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>
      )}

      {know && (
        <>
          <div className={styles.section} aria-label="Áp dụng">
            <div className={styles.sectionHead}>
              <h4 className={styles.sectionTitle}>Áp dụng</h4>
              {know.applied.total > 0 && (
                <span className={`${styles.chip} ${styles.chipApplied}`}>
                  Đã áp dụng {know.applied.done}/{know.applied.total}
                </span>
              )}
            </div>
            {know.applied.total > 0 && (
              <div className={styles.progressTrack} role="progressbar" aria-valuemin={0} aria-valuemax={know.applied.total} aria-valuenow={know.applied.done}>
                <div className={styles.progressFill} style={{ width: `${Math.round((know.applied.done / know.applied.total) * 100)}%` }} />
              </div>
            )}
            {know.spawned.length > 0 ? (
              <ul className={styles.spawnList}>
                {know.spawned.map((s) => (
                  <li key={s.relationId} className={`${styles.spawnItem} ${s.object.status === 'CANCELLED' ? styles.dim : ''}`}>
                    <span className={styles.spawnIcon} aria-hidden="true">
                      {spawnedIcon(s.object)}
                    </span>
                    <button type="button" className={styles.linkBtn} onClick={() => open(s.object.id)}>
                      {s.object.title}
                    </button>
                    {(s.object.dueDate || s.object.startAt) && (
                      <span className={styles.spawnMeta}>· {fmtShort(s.object.dueDate ?? s.object.startAt)}</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.emptyHint}>
                Chưa có việc nào từ {object.type === 'REFERENCE' ? 'tài liệu' : 'ghi chú'} này. Bôi đen một dòng rồi bấm «＋ Tạo việc» để biến kiến thức thành hành động.
              </p>
            )}
            {onSpawn && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Button size="sm" variant="outline" onClick={onSpawn}>
                  ＋ {spawnLabel}
                </Button>
                {openLines.length > 0 && (
                  <Button size="sm" variant="outline" onClick={() => setShowBatch(true)} title="Biến cả danh sách - [ ] thành việc trong một lần">
                    ＋ Tạo việc từ {openLines.length} dòng - [ ]
                  </Button>
                )}
              </div>
            )}
            {showBatch && (
              <BatchSpawnDialog
                sourceId={object.id}
                sourceTitle={object.title}
                lines={openLines}
                defaultSpaceIds={(object.spaceObjects ?? []).map((so) => so.spaceId)}
                onClose={() => setShowBatch(false)}
              />
            )}
          </div>

          <div className={styles.section} aria-label="Bài học">
            <div className={styles.sectionHead}>
              <h4 className={styles.sectionTitle}>Bài học{know.lessonCount > 0 ? ` (${know.lessonCount})` : ''}</h4>
            </div>
            {know.learnedFrom.length > 0 ? (
              <div className={styles.sourceLine}>
                <span>rút ra từ:</span>
                {know.learnedFrom.map((l) => (
                  <button key={l.object.id} type="button" className={styles.linkBtn} onClick={() => open(l.object.id)}>
                    {ICON[l.object.type]} {l.object.title} ({l.lessons})
                  </button>
                ))}
              </div>
            ) : (
              <p className={styles.emptyHint}>Chưa có bài học nào. Khi xong một việc sinh từ ghi chú này, bài học sẽ được ghi vào đây.</p>
            )}
          </div>
        </>
      )}
    </>
  );
}
