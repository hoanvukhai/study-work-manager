'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Globe } from 'lucide-react';
import { useObjects, useSetStatusWithUndo } from '@/hooks/useObjects';
import { useLibrary } from '@/hooks/useLibrary';
import { useCalendar } from '@/hooks/useViews';
import { useDecks, useStudyStats } from '@/hooks/useStudy';
import { useKnowledgeGraph } from '@/hooks/useKnowledge';
import { useSpace } from '@/hooks/useSpaces';
import type { ObjectType } from '@/lib/objects-api';
import { useScope } from '@/lib/scope-context';
import { featureOn } from '@/lib/features';
import { formatDue, relativeDue } from '@/lib/datetime';
import { progressOf } from '@/lib/milestones';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { Skeleton } from '@/components/ui/Skeleton';
import { resourceLabel } from '@/lib/link-source';
import SpaceActivityCard, { useSpaceActivity } from './SpaceActivityCard';
import styles from './SpaceOverview.module.css';

const MAP_BASE_TYPES: ObjectType[] = ['NOTE', 'TASK', 'EVENT'];
const MAP_WITH_DECKS: ObjectType[] = ['NOTE', 'TASK', 'EVENT', 'DECK'];

/**
 * Tổng quan Không gian hướng «Chỉ huy dự án» (Bento vừa khung nhìn máy tính, không cuộn trang):
 * - Hàng 1: Sức khỏe công việc (biểu đồ vòng tròn Donut + phân bố độ gấp) + Hoạt động 14 ngày (cột xếp chồng đủ Việc/Ghi chú/Tập trung/Thẻ).
 * - Hàng 2: Việc tiếp theo, [Mốc], Lịch sắp tới, Ghi chú.
 * - Hàng 3: Bản đồ tri thức + [Tập trung] + [Học tập].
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
  const showMilestones = on('enableMilestones');
  const showFocus = on('enableFocus');
  const showReview = on('enableReview');
  const progress = space.progress && space.progress.total > 0 ? Math.round((space.progress.done / space.progress.total) * 100) : 0;

  const next = tasks
    .filter((t) => t.status !== 'DONE' && t.status !== 'CANCELLED')
    .sort((a, b) => (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9'))
    .slice(0, 4);
  const openMilestones = milestones
    .filter((m) => m.status !== 'DONE' && m.status !== 'CANCELLED')
    .sort((a, b) => (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9'))
    .slice(0, 4);
  const doneMilestonesCount = milestones.filter((m) => m.status === 'DONE').length;
  const upcoming = events.filter((e) => e.type === 'EVENT' && e.startAt).slice(0, 4);

  const bd = activity?.taskBreakdown;
  const bdTotal = bd?.total ?? 0;
  const donePct = bdTotal > 0 ? Math.round((bd!.done / bdTotal) * 100) : 0;
  const radius = 34;
  const circ = 2 * Math.PI * radius;
  const segLen = (count: number) => (bdTotal > 0 ? (count / bdTotal) * circ : 0);
  const doneLen = segLen(bd?.done ?? 0);
  const progLen = segLen(bd?.inProgress ?? 0);
  const overdueLen = segLen(bd?.overdue ?? 0);
  const mapLinkedPct = mapStats.total > 0 ? Math.round((mapStats.linked / mapStats.total) * 100) : 0;
  const singleBottom = !showFocus && !showReview;

  return (
    <div className={styles.overviewRoot}>
      <header className={styles.head}>
        <div className={styles.headLeft}>
          <div className={styles.icon} style={{ background: `${space.color}20`, borderColor: `${space.color}55` }}>
            {space.icon}
          </div>
          <div className={styles.headText}>
            <div className={styles.titleLine}>
              <h1 className={styles.title}>{space.name}</h1>
              {space.dueDate && <span className={styles.dueChip}>Hạn {formatDue(space.dueDate, false)}</span>}
              {space.isPublic && (
                <Link href={href('/space-settings?tab=share')} className={styles.public} title="Ai có liên kết đều xem được (chỉ xem)">
                  <Globe size={12} aria-hidden="true" />
                  <span>Công khai</span>
                </Link>
              )}
            </div>
            {space.goal && (
              <div className={styles.goal} title={space.goal}>
                {space.goal}
              </div>
            )}
          </div>
        </div>
        {on('enableProgress') && (
          <div className={styles.progressBox} aria-label="Tiến độ Không gian">
            <div className={styles.progressMeta}>
              <span className={styles.muted}>Tiến độ việc</span>
              <strong>
                {space.progress?.done ?? 0}/{space.progress?.total ?? 0} việc · {progress}%
              </strong>
            </div>
            <span className={styles.bar}>
              <i style={{ width: `${progress}%` }} />
            </span>
          </div>
        )}
      </header>

      <div className={styles.bento}>
        <div className={styles.rowAnalytics}>
          <section className={`${styles.card} ${styles.healthCard}`} aria-label="Phân tích công việc">
            <div className={styles.cardHead}>
              <h2>Sức khỏe công việc</h2>
              <Link href={href('/tasks')} className={styles.link}>
                Chi tiết →
              </Link>
            </div>
            <div className={styles.healthBody}>
              <div className={styles.donutWrap} aria-hidden="true">
                <svg viewBox="0 0 84 84" className={styles.donutSvg}>
                  <circle cx="42" cy="42" r={radius} className={styles.donutTrack} />
                  {doneLen > 0 && (
                    <circle
                      cx="42"
                      cy="42"
                      r={radius}
                      className={styles.donutDone}
                      strokeDasharray={`${doneLen} ${circ}`}
                      strokeDashoffset={0}
                    />
                  )}
                  {progLen > 0 && (
                    <circle
                      cx="42"
                      cy="42"
                      r={radius}
                      className={styles.donutProg}
                      strokeDasharray={`${progLen} ${circ}`}
                      strokeDashoffset={-doneLen}
                    />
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

          <SpaceActivityCard spaceId={space.id} />
        </div>

        <div className={`${styles.rowLists} ${showMilestones ? styles.rowListsFour : styles.rowListsThree}`}>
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

          {showMilestones && (
            <section className={`${styles.card} ${styles.listCard}`} aria-label="Mốc">
              <div className={styles.cardHead}>
                <h2>Mốc</h2>
                <Link href={href('/tasks?view=milestones')} className={styles.link}>
                  Xem tất cả →
                </Link>
              </div>
              <div className={styles.cardBody}>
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
                {doneMilestonesCount > 0 && <div className={styles.subNote}>{doneMilestonesCount} mốc đã xong</div>}
              </div>
            </section>
          )}

          <section className={`${styles.card} ${styles.listCard}`} aria-label="Lịch sắp tới">
            <div className={styles.cardHead}>
              <h2>Lịch sắp tới</h2>
              <Link href={href('/calendar')} className={styles.link}>
                Xem lịch →
              </Link>
            </div>
            <div className={styles.cardBody}>
              {upcoming.length === 0 ? (
                <p className={styles.emptyText}>Hai tuần tới chưa có lịch.</p>
              ) : (
                upcoming.map((e) => (
                  <button key={e.id} type="button" className={styles.row} onClick={() => setOpenId(e.seriesId ?? e.id)}>
                    <span className={styles.rowTitle}>{e.title}</span>
                    <span className={styles.rowMeta}>
                      <span className={styles.muted}>{formatDue(e.startAt)}</span>
                    </span>
                  </button>
                ))
              )}
            </div>
          </section>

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
                notes.items.map((n) => (
                  <Link key={n.id} href={href(`/notes/${n.id}`)} className={styles.row}>
                    <span className={styles.rowTitle}>{n.title}</span>
                    <span className={styles.rowMeta}>
                      {n.kind ? (
                        <span className={styles.muted}>{resourceLabel(n.url)}</span>
                      ) : (
                        n.cards.total > 0 && <span className={styles.muted}>{n.cards.total} thẻ</span>
                      )}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </section>
        </div>

        <div className={singleBottom ? styles.rowBottomSingle : styles.rowBottom}>
          <section className={`${styles.card} ${singleBottom ? styles.stripCard : styles.statCard}`} aria-label="Bản đồ">
            {singleBottom ? (
              <>
                <div className={styles.stripLeft}>
                  <h2>Bản đồ</h2>
                  {mapStats.total === 0 ? (
                    <span className={styles.muted}>Chưa có mục nào trên bản đồ.</span>
                  ) : (
                    <>
                      <span className={styles.stripStat}>
                        <strong>{mapStats.linked}</strong> mục đã nối
                      </span>
                      <span className={styles.muted}>· {mapStats.unlinked} mục chưa nối với gì</span>
                      <span className={styles.miniMeter} aria-hidden="true">
                        <i style={{ width: `${mapLinkedPct}%` }} />
                      </span>
                    </>
                  )}
                </div>
                <Link href={href('/map')} className={styles.link}>
                  Mở bản đồ →
                </Link>
              </>
            ) : (
              <>
                <div className={styles.cardHead}>
                  <h2>Bản đồ</h2>
                  <Link href={href('/map')} className={styles.link}>
                    Mở bản đồ →
                  </Link>
                </div>
                {mapStats.total === 0 ? (
                  <p className={styles.emptyText}>Chưa có mục nào trên bản đồ.</p>
                ) : (
                  <>
                    <p className={styles.big}>
                      <strong>{mapStats.linked}</strong> mục đã nối
                    </p>
                    <div className={styles.statFootRow}>
                      <span className={styles.muted}>{mapStats.unlinked} mục chưa nối với gì</span>
                      <span className={styles.miniMeter} aria-hidden="true">
                        <i style={{ width: `${mapLinkedPct}%` }} />
                      </span>
                    </div>
                  </>
                )}
              </>
            )}
          </section>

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
      </div>

      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={setOpenId} />}
    </div>
  );
}
