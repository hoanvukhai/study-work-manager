'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { useCalendar } from '@/hooks/useViews';
import { useDueBySpace } from '@/hooks/useStudy';
import { useDashboardSummary } from '@/hooks/useViews';
import TodayPlan from '@/components/planning/TodayPlan';
import OnboardingCard from '@/components/today/OnboardingCard';
import OpenFromUrl from '@/components/layout/OpenFromUrl';
import InvitesCard, { AssignedToMeCard } from '@/components/spaces/InvitesCard';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import PageHead from '@/components/layout/PageHead';
import { localDateKey } from '@/lib/datetime';
import styles from './Today.module.css';

const WEEKDAY_LONG = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const pad = (n: number) => String(n).padStart(2, '0');

/** "Hôm nay": việc và lịch hôm nay, thẻ cần ôn — mỗi khối dẫn tới một hành động. */
export default function TodayScreen() {
  const { user } = useAuth();
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: summary } = useDashboardSummary();
  const { data: dueSpaces = [] } = useDueBySpace();

  const now = new Date();
  const today = localDateKey(now);
  // Lấy theo ngày thay vì mọi sự kiện: danh sách mục bị cắt ở 500
  const day = useMemo(() => {
    const s = new Date();
    s.setHours(0, 0, 0, 0);
    return { from: s.toISOString(), to: new Date(s.getTime() + 24 * 3600 * 1000 - 1).toISOString() };
  }, []);
  const { data: events = [] } = useCalendar(day);
  const todayEvents = useMemo(
    () =>
      events
        .filter((e) => e.type === 'EVENT' && e.startAt && localDateKey(new Date(e.startAt)) === today)
        .sort((a, b) => (a.startAt ?? '').localeCompare(b.startAt ?? '')),
    [events, today],
  );
  const firstName = (user?.fullName ?? '').trim().split(/\s+/).pop() ?? '';
  // Không có gì để vẽ ở cột phải thì cột trái rộng hết khung
  const hasSide = dueSpaces.length > 0;
  const hhmm = (iso: string | null) => (iso ? `${pad(new Date(iso).getHours())}:${pad(new Date(iso).getMinutes())}` : '');

  return (
    <div>
      <PageHead
        title={`Chào ${firstName}`}
        sub={`${WEEKDAY_LONG[now.getDay()]}, ${pad(now.getDate())}/${pad(now.getMonth() + 1)}`}
      />
      <div className={styles.stack}>
        <OnboardingCard />
        <OpenFromUrl onOpen={setOpenId} />
        <InvitesCard />
        <AssignedToMeCard onOpen={setOpenId} />
      </div>

      <div className={`${styles.grid} ${hasSide ? '' : styles.gridSingle}`}>
        <div className={styles.col}>
          <TodayPlan onSelect={setOpenId} />
          {todayEvents.length > 0 && (
            <section className={styles.card} aria-label="Lịch hôm nay">
              <div className={styles.cardHead}>
                <h2>Lịch hôm nay</h2>
                <Link href="/calendar" className={styles.link}>
                  Xem lịch tuần →
                </Link>
              </div>
              {todayEvents.map((e) => (
                <button key={e.id} type="button" className={styles.slot} onClick={() => setOpenId(e.id)}>
                  <span className={styles.time}>
                    {hhmm(e.startAt)}
                    {e.endAt ? `–${hhmm(e.endAt)}` : ''}
                  </span>
                  <span>
                    {e.title}
                    {e.spaceObjects?.[0]?.space && (
                      <span className={styles.chip}>
                        {e.spaceObjects[0].space.icon} {e.spaceObjects[0].space.name}
                      </span>
                    )}
                  </span>
                </button>
              ))}
            </section>
          )}
        </div>

        {hasSide && (
        <div className={styles.col}>
          {dueSpaces.length > 0 && (
            <section className={styles.card} aria-label="Ôn tập theo Không gian">
              <div className={styles.cardHead}>
                <h2>
                  <span className={`${styles.dot} ${styles.dotBlue}`} /> Ôn tập
                </h2>
              </div>
              {dueSpaces.map((d) => (
                <Link key={d.spaceId} href={`/review?space=${d.spaceId}`} className={styles.dueRow}>
                  <span>
                    {d.icon} {d.name}
                  </span>
                  <span>
                    <strong>{d.dueNow}</strong> thẻ
                  </span>
                </Link>
              ))}
            </section>
          )}
        </div>
        )}
      </div>

      <div className={styles.strip}>
        {summary && summary.counts.tasksTotal > 0 && (
          <span>
            Đã làm <strong>{summary.counts.done}</strong>/{summary.counts.tasksTotal} việc ({summary.counts.completionRate}%)
          </span>
        )}
        <Link href="/tasks" className={styles.link}>
          Xem tất cả việc →
        </Link>
        <Link href="/reports" className={styles.link}>
          Xem báo cáo tuần →
        </Link>
      </div>

      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={(id) => setOpenId(id)} />}
    </div>
  );
}
