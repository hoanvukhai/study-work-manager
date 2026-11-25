'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useObjects, useSetStatusWithUndo } from '@/hooks/useObjects';
import { useLibrary } from '@/hooks/useLibrary';
import { useCalendar } from '@/hooks/useViews';
import { useDecks, useStudyStats } from '@/hooks/useStudy';
import { useKnowledgeGraph } from '@/hooks/useKnowledge';
import { useSpace } from '@/hooks/useSpaces';
import type { ObjectType } from '@/lib/objects-api';
import { useCapture } from '@/components/capture/CaptureProvider';
import { useScope } from '@/lib/scope-context';
import { featureOn } from '@/lib/features';
import { formatDue, relativeDue } from '@/lib/datetime';
import { progressOf } from '@/lib/milestones';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { Skeleton } from '@/components/ui/Skeleton';
import WeekSummary from '@/components/today/WeekSummary';
import { resourceLabel } from '@/lib/link-source';
import styles from './SpaceOverview.module.css';

const MAP_BASE_TYPES: ObjectType[] = ['NOTE', 'TASK', 'EVENT'];
const MAP_WITH_DECKS: ObjectType[] = ['NOTE', 'TASK', 'EVENT', 'DECK'];

/**
 * Tổng quan của một Không gian (spec/10 §7.2): mỗi khu một khối tóm tắt (khu và tính năng nhỏ đang bật), mỗi khối có
 * «Xem tất cả». Thư viện đã gộp vào Ghi chú (QD-61): khối Ghi chú có cả ghi chú có nguồn (liên kết, video), kèm nhãn nguồn.
 * Nút ＋ ở mỗi khối mở đúng cách thêm của loại đó (plan/12 «Thêm theo khu»): Việc, Mốc, Sự kiện mở hộp riêng; Ghi chú mở trang viết mới.
 */
export default function SpaceOverview() {
  const { spaceId, href } = useScope();
  const capture = useCapture();
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: space, isLoading } = useSpace(spaceId ?? '');
  const { data: tasks = [] } = useObjects({ type: 'TASK', plain: true, spaceId });
  const { data: milestones = [] } = useObjects({ type: 'TASK', kind: 'MILESTONE', spaceId });
  const { data: notes } = useLibrary({ spaceId, type: 'NOTE', sort: 'updated', limit: 3 });
  const { data: stats } = useStudyStats({ spaceId });
  const { data: decks = [] } = useDecks(spaceId, { enabled: !!space && featureOn(space.settings, 'enableReview') });
  const mapTypes = React.useMemo(
    () => (space && featureOn(space.settings, 'enableReview') ? MAP_WITH_DECKS : MAP_BASE_TYPES),
    [space],
  );
  const { data: graph } = useKnowledgeGraph(spaceId, mapTypes, undefined, { enabled: !!space });
  const mapStats = React.useMemo(() => {
    const ids = new Set((graph?.nodes ?? []).filter((n) => mapTypes.includes(n.type as ObjectType)).map((n) => n.id));
    const linked = new Set<string>();
    for (const e of graph?.edges ?? []) {
      if (e.relationType === 'RELATES_TO' && ids.has(e.from) && ids.has(e.to)) {
        linked.add(e.from);
        linked.add(e.to);
      }
    }
    return { linked: linked.size, unlinked: ids.size - linked.size, total: ids.size };
  }, [graph, mapTypes]);
  const range = React.useMemo(() => ({ from: new Date().toISOString(), to: new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString() }), []);
  const { data: events = [] } = useCalendar({ ...range, spaceId, expand: true });
  const setStatus = useSetStatusWithUndo();
  const now = Date.now();

  if (isLoading || !space) return <Skeleton height={300} />;
  const on = (k: Parameters<typeof featureOn>[1]) => featureOn(space.settings, k);
  const progress = space.progress && space.progress.total > 0 ? Math.round((space.progress.done / space.progress.total) * 100) : 0;
  const next = tasks.filter((t) => t.status !== 'DONE' && t.status !== 'CANCELLED').sort((a, b) => (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9')).slice(0, 4);
  const openMilestones = milestones
    .filter((m) => m.status !== 'DONE' && m.status !== 'CANCELLED')
    .sort((a, b) => (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9'))
    .slice(0, 4);
  const doneMilestonesCount = milestones.filter((m) => m.status === 'DONE').length;
  const upcoming = events.filter((e) => e.type === 'EVENT' && e.startAt).slice(0, 4);

  return (
    <div>
      <header className={styles.head}>
        <div className={styles.icon} style={{ background: `${space.color}22` }}>
          {space.icon}
        </div>
        <div className={styles.headText}>
          <h1 className={styles.title}>{space.name}</h1>
          {space.goal && <div className={styles.goal}>Mục tiêu: {space.goal}</div>}
          <div className={styles.progress}>
            {on('enableProgress') && (
              <>
                <span className={styles.bar}>
                  <i style={{ width: `${progress}%` }} />
                </span>
                <span>
                  {space.progress?.done ?? 0}/{space.progress?.total ?? 0} việc · {progress}%
                </span>
              </>
            )}
            {space.dueDate && <span className={styles.muted}>· hạn {formatDue(space.dueDate, false)}</span>}
            {space.isPublic && (
              <Link href={href('/space-settings?tab=share')} className={styles.public} title="Ai có liên kết đều xem được (chỉ xem)">
                🌐 Công khai
              </Link>
            )}
          </div>
        </div>
      </header>

      <div className={styles.grid}>
        <section className={styles.card} aria-label="Việc tiếp theo">
          <h2>Việc tiếp theo</h2>
          {next.length === 0 ? (
            <p className={styles.muted}>Không còn việc đang chờ.</p>
          ) : (
            next.map((t) => {
              const overdue = !!t.dueDate && new Date(t.dueDate).getTime() < now;
              return (
                <div key={t.id} className={styles.taskRow}>
                  <button
                    type="button"
                    className={styles.check}
                    aria-label={`Xong «${t.title}»`}
                    onClick={() => void setStatus(t, 'DONE', { toast: true })}
                  />
                  <button type="button" className={styles.row} onClick={() => setOpenId(t.id)}>
                    <span>{t.title}</span>
                    <span className={styles.rowMeta}>
                      {overdue && <span className={styles.overdue}>Quá hạn</span>}
                      <span className={styles.muted}>{formatDue(t.dueDate)}</span>
                    </span>
                  </button>
                </div>
              );
            })
          )}
          <div className={styles.cardFoot}>
            <button type="button" className={styles.textBtn} onClick={() => capture.open({ type: 'TASK', spaceId })}>
              ＋ Thêm việc
            </button>
            <Link href={href('/tasks')} className={styles.link}>
              Xem tất cả →
            </Link>
          </div>
        </section>

        {on('enableMilestones') && (
          <section className={styles.card} aria-label="Mốc">
            <h2>Mốc</h2>
            {openMilestones.length === 0 ? (
              <p className={styles.muted}>{doneMilestonesCount > 0 ? 'Không còn mốc đang mở.' : 'Chưa có mốc nào.'}</p>
            ) : (
              openMilestones.map((m) => {
                const p = progressOf(tasks.filter((t) => t.milestone?.id === m.id));
                const rel = relativeDue(m.dueDate);
                const dueText = m.dueDate ? `Ngày đích ${formatDue(m.dueDate, false)}${rel ? ` · ${rel.text}` : ''}` : '';
                return (
                  <button key={m.id} type="button" className={styles.row} onClick={() => setOpenId(m.id)}>
                    <span>{m.title}</span>
                    <span className={styles.muted}>
                      {dueText ? `${dueText} · ` : ''}
                      {p.done}/{p.total} việc
                    </span>
                  </button>
                );
              })
            )}
            {doneMilestonesCount > 0 && <div className={styles.muted}>{doneMilestonesCount} mốc đã xong</div>}
            <div className={styles.cardFoot}>
              <button type="button" className={styles.textBtn} onClick={() => capture.open({ type: 'TASK', kind: 'MILESTONE', spaceId })}>
                ＋ Thêm mốc
              </button>
              <Link href={href('/tasks?view=milestones')} className={styles.link}>
                Xem tất cả →
              </Link>
            </div>
          </section>
        )}

        {(
          <section className={styles.card} aria-label="Lịch sắp tới">
            <h2>Lịch sắp tới</h2>
            {upcoming.length === 0 ? (
              <p className={styles.muted}>Hai tuần tới chưa có lịch.</p>
            ) : (
              upcoming.map((e) => (
                <button key={e.id} type="button" className={styles.row} onClick={() => setOpenId(e.seriesId ?? e.id)}>
                  <span>{e.title}</span>
                  <span className={styles.muted}>{formatDue(e.startAt)}</span>
                </button>
              ))
            )}
            <div className={styles.cardFoot}>
              <button type="button" className={styles.textBtn} onClick={() => capture.open({ type: 'EVENT', spaceId, fromCalendar: true })}>
                ＋ Sự kiện
              </button>
              <Link href={href('/calendar')} className={styles.link}>
                Xem lịch →
              </Link>
            </div>
          </section>
        )}

        {(
          <section className={styles.card} aria-label="Ghi chú chính">
            <h2>Ghi chú</h2>
            {!notes || notes.items.length === 0 ? (
              <p className={styles.muted}>Chưa có ghi chú.</p>
            ) : (
              notes.items.map((n) => (
                <Link key={n.id} href={href(`/notes/${n.id}`)} className={styles.row}>
                  <span>{n.title}</span>
                  {n.kind ? <span className={styles.muted}>{resourceLabel(n.url)}</span> : n.cards.total > 0 && <span className={styles.muted}>{n.cards.total} thẻ</span>}
                </Link>
              ))
            )}
            <div className={styles.cardFoot}>
              <button type="button" className={styles.textBtn} onClick={() => capture.open({ type: 'NOTE', spaceId })}>
                ＋ Ghi chú mới
              </button>
              <Link href={href('/notes')} className={styles.link}>
                Xem tất cả →
              </Link>
            </div>
          </section>
        )}

        {on('enableFocus') && (
          <section className={styles.card} aria-label="Tập trung">
            <h2>Tập trung</h2>
            <p className={styles.big}>
              <strong>{stats?.minutesWeek ?? 0}</strong> phút trong 7 ngày qua
            </p>
            <div className={styles.cardFoot}>
              <Link href={href('/calendar?view=focus')} className={styles.link}>
                Bấm giờ →
              </Link>
            </div>
          </section>
        )}

        {on('enableReview') && (
          <section className={styles.card} aria-label="Học tập">
            <h2>Học tập</h2>
            {(stats?.dueNow ?? 0) > 0 ? (
              <>
                <p className={styles.big}>
                  <strong>{stats?.dueNow}</strong> thẻ đến hạn
                </p>
                <div className={styles.cardFoot}>
                  <Link href={href('/review')} className={styles.link}>
                    Ôn ngay →
                  </Link>
                </div>
              </>
            ) : (
              <>
                <p className={styles.big}>Không có thẻ đến hạn</p>
                <p className={styles.muted}>{decks.length} bộ thẻ</p>
                <div className={styles.cardFoot}>
                  <Link href={href('/review?view=decks')} className={styles.link}>
                    Bộ thẻ →
                  </Link>
                </div>
              </>
            )}
          </section>
        )}

        <WeekSummary spaceId={spaceId} className={styles.card} />

        <section className={styles.card} aria-label="Bản đồ">
          <h2>Bản đồ</h2>
          {mapStats.total === 0 ? (
            <p className={styles.muted}>Chưa có mục nào trên bản đồ.</p>
          ) : (
            <>
              <p className={styles.big}>
                <strong>{mapStats.linked}</strong> mục đã nối
              </p>
              <p className={styles.muted}>{mapStats.unlinked} mục chưa nối với gì</p>
            </>
          )}
          <div className={styles.cardFoot}>
            <Link href={href('/map')} className={styles.link}>
              Mở bản đồ →
            </Link>
          </div>
        </section>
      </div>
      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={setOpenId} />}
    </div>
  );
}
