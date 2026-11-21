'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useObjects } from '@/hooks/useObjects';
import { useLibrary } from '@/hooks/useLibrary';
import { useActivity } from '@/hooks/useCollab';
import { useCalendar } from '@/hooks/useViews';
import { useStudyStats } from '@/hooks/useStudy';
import { useSpace } from '@/hooks/useSpaces';
import { useCapture } from '@/components/capture/CaptureProvider';
import { useScope } from '@/lib/scope-context';
import { featureOn } from '@/lib/features';
import { describeActivity } from '@/lib/collab-api';
import { formatDue } from '@/lib/datetime';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { Skeleton } from '@/components/ui/Skeleton';
import WeekSummary from '@/components/today/WeekSummary';
import styles from './SpaceOverview.module.css';

/**
 * Tổng quan của một Không gian (spec/10 §7.2): mỗi khu một khối tóm tắt (khu và tính năng nhỏ đang bật), mỗi khối có
 * «Xem tất cả». Ghi chú và Thư viện tách riêng như hai khu (plan/12 9.B). Nút ＋ ở mỗi khối mở đúng cách thêm của loại đó
 * (plan/12 «Thêm theo khu»): Việc, Mốc, Sự kiện, Tài liệu mở hộp riêng; Ghi chú mở trang viết mới.
 */
export default function SpaceOverview() {
  const { spaceId, href } = useScope();
  const capture = useCapture();
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: space, isLoading } = useSpace(spaceId ?? '');
  const shared = !!space && (space.isShared || (space.role && space.role !== 'OWNER'));
  const { data: tasks = [] } = useObjects({ type: 'TASK', plain: true, spaceId }, { refetchInterval: shared ? 30_000 : false });
  const { data: milestones = [] } = useObjects({ type: 'TASK', kind: 'MILESTONE', spaceId });
  const { data: notes } = useLibrary({ spaceId, type: 'NOTE', sort: 'updated', limit: 3 });
  const { data: docs } = useLibrary({ spaceId, type: 'REFERENCE', sort: 'updated', limit: 3 });
  const { data: activity = [] } = useActivity(shared ? (spaceId ?? '') : '');
  const { data: stats } = useStudyStats({ spaceId });
  const range = React.useMemo(() => ({ from: new Date().toISOString(), to: new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString() }), []);
  const { data: events = [] } = useCalendar({ ...range, spaceId });

  if (isLoading || !space) return <Skeleton height={300} />;
  const on = (k: Parameters<typeof featureOn>[1]) => featureOn(space.settings, k);
  const canAdd = space.role !== 'VIEWER';
  const progress = space.progress && space.progress.total > 0 ? Math.round((space.progress.done / space.progress.total) * 100) : 0;
  const next = tasks.filter((t) => t.status !== 'DONE' && t.status !== 'CANCELLED').sort((a, b) => (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9')).slice(0, 4);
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
            {shared && <span className={styles.shared}>Chung{space.role && space.role !== 'OWNER' ? ` · của ${space.ownerName ?? '—'}` : ''}</span>}
          </div>
        </div>
      </header>

      <div className={styles.grid}>
        <section className={styles.card} aria-label="Việc tiếp theo">
          <h2>Việc tiếp theo</h2>
          {next.length === 0 ? (
            <p className={styles.muted}>Không còn việc đang chờ.</p>
          ) : (
            next.map((t) => (
              <button key={t.id} type="button" className={styles.row} onClick={() => setOpenId(t.id)}>
                <span>{t.title}</span>
                <span className={styles.muted}>{formatDue(t.dueDate)}</span>
              </button>
            ))
          )}
          <div className={styles.cardFoot}>
            {canAdd && (
              <button type="button" className={styles.textBtn} onClick={() => capture.open({ type: 'TASK', spaceId })}>
                ＋ Thêm việc
              </button>
            )}
            <Link href={href('/tasks')} className={styles.link}>
              Xem tất cả →
            </Link>
          </div>
        </section>

        {on('enableMilestones') && (
          <section className={styles.card} aria-label="Mốc">
            <h2>Mốc</h2>
            {milestones.length === 0 ? (
              <p className={styles.muted}>Chưa có mốc nào.</p>
            ) : (
              milestones.slice(0, 4).map((m) => (
                <button key={m.id} type="button" className={styles.row} onClick={() => setOpenId(m.id)}>
                  <span>{m.title}</span>
                  <span className={styles.muted}>{formatDue(m.dueDate)}</span>
                </button>
              ))
            )}
            <div className={styles.cardFoot}>
              {canAdd && (
                <button type="button" className={styles.textBtn} onClick={() => capture.open({ type: 'TASK', kind: 'MILESTONE', spaceId })}>
                  ＋ Thêm mốc
                </button>
              )}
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
                <button key={e.id} type="button" className={styles.row} onClick={() => setOpenId(e.id)}>
                  <span>{e.title}</span>
                  <span className={styles.muted}>{formatDue(e.startAt)}</span>
                </button>
              ))
            )}
            <div className={styles.cardFoot}>
              {canAdd && (
                <button type="button" className={styles.textBtn} onClick={() => capture.open({ type: 'EVENT', spaceId, fromCalendar: true })}>
                  ＋ Sự kiện
                </button>
              )}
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
                  {n.cards.total > 0 && <span className={styles.muted}>{n.cards.total} thẻ</span>}
                </Link>
              ))
            )}
            <div className={styles.cardFoot}>
              {canAdd && (
                <button type="button" className={styles.textBtn} onClick={() => capture.open({ type: 'NOTE', spaceId })}>
                  ＋ Ghi chú mới
                </button>
              )}
              <Link href={href('/notes')} className={styles.link}>
                Xem tất cả →
              </Link>
            </div>
          </section>
        )}

        <section className={styles.card} aria-label="Thư viện">
          <h2>Thư viện</h2>
          {!docs || docs.items.length === 0 ? (
            <p className={styles.muted}>Chưa có tài liệu.</p>
          ) : (
            docs.items.map((d) => (
              <button key={d.id} type="button" className={styles.row} onClick={() => setOpenId(d.id)}>
                <span>{d.title}</span>
                {d.kind && <span className={styles.muted}>{d.kind === 'file' ? 'Tệp' : d.kind === 'video' ? 'Video' : 'Liên kết'}</span>}
              </button>
            ))
          )}
          <div className={styles.cardFoot}>
            {canAdd && (
              <button type="button" className={styles.textBtn} onClick={() => capture.open({ type: 'REFERENCE', spaceId })}>
                ＋ Thêm tài liệu
              </button>
            )}
            <Link href={href('/library')} className={styles.link}>
              Xem tất cả →
            </Link>
          </div>
        </section>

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

        {on('enableReview') && (stats?.dueNow ?? 0) > 0 && (
          <section className={styles.card} aria-label="Học tập">
            <h2>Học tập</h2>
            <p className={styles.big}>
              <strong>{stats?.dueNow}</strong> thẻ đến hạn
            </p>
            <div className={styles.cardFoot}>
              <Link href={href('/review')} className={styles.link}>
                Ôn ngay →
              </Link>
            </div>
          </section>
        )}

        <WeekSummary spaceId={spaceId} className={styles.card} />

        {shared && (
          <section className={styles.card} aria-label="Hoạt động gần đây">
            <h2>Hoạt động gần đây</h2>
            {activity.length === 0 ? (
              <p className={styles.muted}>Chưa có hoạt động.</p>
            ) : (
              activity.slice(0, 5).map((a) => (
                <div key={a.id} className={styles.act}>
                  {describeActivity(a)}
                </div>
              ))
            )}
          </section>
        )}
      </div>
      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={setOpenId} />}
    </div>
  );
}
