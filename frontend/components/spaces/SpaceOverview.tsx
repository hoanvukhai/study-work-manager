'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CalendarClock, Globe, Target } from 'lucide-react';
import { useObjects, useSetStatusWithUndo } from '@/hooks/useObjects';
import { useLibrary } from '@/hooks/useLibrary';
import { useDecks, useStudyStats } from '@/hooks/useStudy';
import { useSpace } from '@/hooks/useSpaces';
import { useScope } from '@/lib/scope-context';
import { featureOn } from '@/lib/features';
import { formatDue, relativeDue } from '@/lib/datetime';
import { progressOf } from '@/lib/milestones';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { Skeleton } from '@/components/ui/Skeleton';
import { resourceLabel } from '@/lib/link-source';
import SpaceActivityCard, { useSpaceActivity } from './SpaceActivityCard';
import SpaceMiniCalendar from './SpaceMiniCalendar';
import styles from './SpaceOverview.module.css';

/**
 * Tổng quan Không gian kiểu Bento gọn đẹp, thích ứng mượt với mọi tổ hợp tính năng bật/tắt:
 * - Bỏ tiêu đề & thanh tiến độ bị lặp với thanh trên; chỉ hiện dải ngữ cảnh mảnh nếu có Mục tiêu / Hạn chót / Công khai.
 * - Hàng 1: Tiến độ công việc (Donut + độ gấp, tuân theo `enableProgress`) + Hoạt động 14 ngày (1 màu theo Không gian + bộ lọc loại).
 * - Hàng 2: 3 khối cốt lõi rộng rãi — Việc tiếp theo · Lịch tháng thu nhỏ · Thẻ xem trước Ghi chú.
 * - Hàng 3: Dải tính năng mở rộng (chỉ hiện các tính năng đang bật: Mốc, Tập trung, Học tập — tắt hết thì ẩn luôn).
 */
export default function SpaceOverview() {
  const { spaceId, href } = useScope();
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: space, isLoading } = useSpace(spaceId ?? '');
  const { data: activity } = useSpaceActivity(spaceId ?? '');
  const { data: tasks = [] } = useObjects({ type: 'TASK', plain: true, spaceId });
  const { data: milestones = [] } = useObjects({ type: 'TASK', kind: 'MILESTONE', spaceId });
  const { data: notes } = useLibrary({ spaceId, type: 'NOTE', sort: 'updated', limit: 4 });
  const { data: stats } = useStudyStats({ spaceId });
  const { data: decks = [] } = useDecks(spaceId, { enabled: !!space && featureOn(space.settings, 'enableReview') });
  const setStatus = useSetStatusWithUndo();
  const now = Date.now();

  if (isLoading || !space) return <Skeleton height={300} />;

  const on = (k: Parameters<typeof featureOn>[1]) => featureOn(space.settings, k);
  const showProgress = on('enableProgress');
  const showMilestones = on('enableMilestones');
  const showFocus = on('enableFocus');
  const showReview = on('enableReview');
  const hasMetaStrip = Boolean(space.goal || space.dueDate || space.isPublic);
  const hasBottomStrip = showMilestones || showFocus || showReview;

  const next = tasks
    .filter((t) => t.status !== 'DONE' && t.status !== 'CANCELLED')
    .sort((a, b) => (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9'))
    .slice(0, 6);
  const openMilestones = milestones
    .filter((m) => m.status !== 'DONE' && m.status !== 'CANCELLED')
    .sort((a, b) => (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9'))
    .slice(0, 3);
  const doneMilestonesCount = milestones.filter((m) => m.status === 'DONE').length;

  const bd = activity?.taskBreakdown;
  const bdTotal = bd?.total ?? 0;
  const donePct = bdTotal > 0 ? Math.round((bd!.done / bdTotal) * 100) : 0;
  const radius = 34;
  const circ = 2 * Math.PI * radius;
  const segLen = (count: number) => (bdTotal > 0 ? (count / bdTotal) * circ : 0);
  const doneLen = segLen(bd?.done ?? 0);
  const progLen = segLen(bd?.inProgress ?? 0);
  const overdueLen = segLen(bd?.overdue ?? 0);

  return (
    <div className={styles.overviewRoot}>
      {hasMetaStrip && (
        <div className={styles.metaStrip}>
          {space.goal && (
            <span className={styles.metaItem} title={space.goal}>
              <Target size={14} aria-hidden="true" />
              <span className={styles.metaGoal}>{space.goal}</span>
            </span>
          )}
          <div className={styles.metaRight}>
            {space.dueDate && (
              <span className={styles.dueChip}>
                <CalendarClock size={12} aria-hidden="true" />
                Hạn {formatDue(space.dueDate, false)}
              </span>
            )}
            {space.isPublic && (
              <Link href={href('/space-settings?tab=share')} className={styles.public} title="Ai có liên kết đều xem được (chỉ xem)">
                <Globe size={12} aria-hidden="true" />
                <span>Công khai</span>
              </Link>
            )}
          </div>
        </div>
      )}

      <div className={styles.bento}>
        <div className={showProgress ? styles.rowAnalytics : styles.rowAnalyticsSingle}>
          {showProgress && (
            <section className={`${styles.card} ${styles.healthCard}`} aria-label="Phân tích công việc">
              <div className={styles.cardHead}>
                <h2>Tiến độ công việc</h2>
                {bdTotal > 0 && (
                  <span className={styles.muted}>
                    {bd!.done}/{bdTotal} xong
                  </span>
                )}
              </div>
              <div className={styles.healthBody}>
                <div className={styles.donutWrap} aria-hidden="true">
                  <svg viewBox="0 0 84 84" className={styles.donutSvg}>
                    <circle cx="42" cy="42" r={radius} className={styles.donutTrack} />
                    {doneLen > 0 && (
                      <circle cx="42" cy="42" r={radius} className={styles.donutDone} strokeDasharray={`${doneLen} ${circ}`} strokeDashoffset={0} />
                    )}
                    {progLen > 0 && (
                      <circle cx="42" cy="42" r={radius} className={styles.donutProg} strokeDasharray={`${progLen} ${circ}`} strokeDashoffset={-doneLen} />
                    )}
                    {overdueLen > 0 && (
                      <circle
                        cx="42"
                        cy="42"
                        r={radius}
                        className={styles.donutOverdue}
                        strokeDasharray={`${overdueLen} ${circ}`}
                        strokeDashoffset={-(doneLen + progLen)}
                      />
                    )}
                  </svg>
                  <div className={styles.donutCenter}>
                    <strong>{donePct}%</strong>
                    <span>{bdTotal} việc</span>
                  </div>
                </div>

                <div className={styles.healthDetails}>
                  {bdTotal === 0 ? (
                    <p className={styles.emptyText}>Chưa có công việc nào trong Không gian.</p>
                  ) : (
                    <>
                      <div className={styles.breakdownStats}>
                        <span>
                          <i className={styles.dotDone} /> {bd!.done} xong
                        </span>
                        <span>
                          <i className={styles.dotProg} /> {bd!.inProgress} đang làm
                        </span>
                        <span>
                          <i className={styles.dotTodo} /> {bd!.todo} cần làm
                        </span>
                      </div>
                      <div className={styles.urgencyRow}>
                        {bd!.overdue > 0 && <span className={styles.overdueChip}>{bd!.overdue} quá hạn</span>}
                        <span className={styles.urgencyPill}>Hôm nay: {bd!.dueToday}</span>
                        <span className={styles.urgencyPill}>7 ngày tới: {bd!.dueThisWeek}</span>
                        <span className={styles.urgencyPill}>Để sau: {bd!.laterOrUnscheduled}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </section>
          )}

          <SpaceActivityCard spaceId={space.id} showFocus={showFocus} showReview={showReview} />
        </div>

        <div className={styles.rowCore}>
          <section className={`${styles.card} ${styles.listCard}`} aria-label="Việc tiếp theo">
            <div className={styles.cardHead}>
              <h2>Việc tiếp theo</h2>
              <Link href={href('/tasks')} className={styles.link}>
                Xem tất cả →
              </Link>
            </div>
            <div className={styles.cardBody}>
              {next.length === 0 ? (
                <p className={styles.emptyText}>Không còn việc đang chờ.</p>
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
                        <span className={styles.rowTitle}>{t.title}</span>
                        <span className={styles.rowMeta}>
                          {overdue && <span className={styles.overdue}>Quá hạn</span>}
                          <span className={styles.muted}>{formatDue(t.dueDate)}</span>
                        </span>
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          <SpaceMiniCalendar spaceId={space.id} calendarHref={href('/calendar')} tasks={tasks} onOpenObject={setOpenId} />

          <section className={`${styles.card} ${styles.listCard}`} aria-label="Ghi chú chính">
            <div className={styles.cardHead}>
              <h2>Ghi chú</h2>
              <Link href={href('/notes')} className={styles.link}>
                Xem tất cả →
              </Link>
            </div>
            <div className={styles.cardBody}>
              {!notes || notes.items.length === 0 ? (
                <p className={styles.emptyText}>Chưa có ghi chú.</p>
              ) : (
                <div className={styles.noteCards}>
                  {notes.items.map((n) => (
                    <Link key={n.id} href={href(`/notes/${n.id}`)} className={styles.noteTile}>
                      <div className={styles.noteTileHead}>
                        <span className={styles.noteTileTitle}>{n.title}</span>
                        {n.kind ? (
                          <span className={styles.noteTag}>{resourceLabel(n.url)}</span>
                        ) : (
                          n.cards.total > 0 && <span className={styles.noteTag}>{n.cards.total} thẻ</span>
                        )}
                      </div>
                      <p className={styles.noteExcerpt}>{n.excerpt?.trim() || 'Chưa có nội dung xem trước…'}</p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        {hasBottomStrip && (
          <div className={`${styles.rowBottom} ${showMilestones && (showFocus || showReview) ? styles.rowBottomWeighted : ''}`}>
            {showMilestones && (
              <section className={`${styles.card} ${styles.milestoneCard}`} aria-label="Mốc">
                <div className={styles.cardHead}>
                  <h2>Mốc</h2>
                  <Link href={href('/tasks?view=milestones')} className={styles.link}>
                    Xem tất cả →
                  </Link>
                </div>
                <div className={styles.milestoneBody}>
                  {openMilestones.length === 0 ? (
                    <p className={styles.emptyText}>{doneMilestonesCount > 0 ? 'Không còn mốc đang mở.' : 'Chưa có mốc nào.'}</p>
                  ) : (
                    openMilestones.map((m) => {
                      const p = progressOf(tasks.filter((t) => t.milestone?.id === m.id));
                      const rel = relativeDue(m.dueDate);
                      const dueText = m.dueDate ? `Ngày đích ${formatDue(m.dueDate, false)}${rel ? ` · ${rel.text}` : ''}` : '';
                      return (
                        <button key={m.id} type="button" className={styles.row} onClick={() => setOpenId(m.id)}>
                          <span className={styles.rowTitle}>{m.title}</span>
                          <span className={styles.rowMeta}>
                            <span className={styles.muted}>
                              {dueText ? `${dueText} · ` : ''}
                              {p.done}/{p.total} việc
                            </span>
                          </span>
                        </button>
                      );
                    })
                  )}
                  {doneMilestonesCount > 0 && <span className={styles.muted}>{doneMilestonesCount} mốc đã xong</span>}
                </div>
              </section>
            )}

            {showFocus && (
              <section className={`${styles.card} ${styles.statCard}`} aria-label="Tập trung">
                <div className={styles.cardHead}>
                  <h2>Tập trung</h2>
                  <Link href={href('/calendar?view=focus')} className={styles.link}>
                    Bấm giờ →
                  </Link>
                </div>
                <p className={styles.big}>
                  <strong>{stats?.minutesWeek ?? 0}</strong> phút trong 7 ngày qua
                </p>
                <span className={styles.muted}>Tổng 4 tuần: {activity?.totals.minutes ?? 0} phút</span>
              </section>
            )}

            {showReview && (
              <section className={`${styles.card} ${styles.statCard}`} aria-label="Học tập">
                <div className={styles.cardHead}>
                  <h2>Học tập</h2>
                  <Link href={href((stats?.dueNow ?? 0) > 0 ? '/review' : '/review?view=decks')} className={styles.link}>
                    {(stats?.dueNow ?? 0) > 0 ? 'Ôn ngay →' : 'Bộ thẻ →'}
                  </Link>
                </div>
                {(stats?.dueNow ?? 0) > 0 ? (
                  <>
                    <p className={styles.big}>
                      <strong>{stats?.dueNow}</strong> thẻ đến hạn
                    </p>
                    <span className={styles.muted}>{decks.length} bộ thẻ trong Không gian</span>
                  </>
                ) : (
                  <>
                    <p className={styles.big}>Không có thẻ đến hạn</p>
                    <span className={styles.muted}>{decks.length} bộ thẻ</span>
                  </>
                )}
              </section>
            )}
          </div>
        )}
      </div>

      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={setOpenId} />}
    </div>
  );
}
