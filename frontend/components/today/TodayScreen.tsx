'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { useCalendar } from '@/hooks/useViews';
import { useLearning } from '@/hooks/useLearning';
import { useUpdateObject } from '@/hooks/useObjects';
import { useStudyStats } from '@/hooks/useStudy';
import { useLibrary } from '@/hooks/useLoop';
import { useDashboardSummary } from '@/hooks/useViews';
import { useCapture } from '@/components/capture/CaptureProvider';
import { useReflection } from '@/components/loop/ReflectionProvider';
import TodayPlan from '@/components/planning/TodayPlan';
import PendingCard from '@/components/loop/PendingCard';
import OnboardingCard from '@/components/loop/OnboardingCard';
import OpenFromUrl from '@/components/loop/OpenFromUrl';
import InvitesCard, { AssignedToMeCard } from '@/components/spaces/InvitesCard';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import PageHead from '@/components/layout/PageHead';
import { localDateKey } from '@/lib/datetime';
import styles from './Today.module.css';

const WEEKDAY_LONG = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const pad = (n: number) => String(n).padStart(2, '0');

/** "Hôm nay": việc hôm nay, chờ đúc kết, ôn tập, ghi chú đang áp dụng — mỗi khối dẫn tới một hành động (spec/09 §4). */
export default function TodayScreen() {
  const { user } = useAuth();
  const capture = useCapture();
  const reflection = useReflection();
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: summary } = useDashboardSummary();
  const { data: stats } = useStudyStats();
  const { data: applying } = useLibrary({ has: 'applied', sort: 'updated', limit: 4 });
  const update = useUpdateObject();
  const { data: learning = [] } = useLearning({ status: 'open' });

  const now = new Date();
  const today = localDateKey(now);
  // Lấy theo ngày thay vì mọi sự kiện: danh sách mục bị cắt ở 500, mà thời khoá biểu có hàng trăm buổi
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
  const empty = summary && summary.counts.spacesTotal === 0 && summary.counts.tasksTotal === 0;
  const hhmm = (iso: string | null) => (iso ? `${pad(new Date(iso).getHours())}:${pad(new Date(iso).getMinutes())}` : '');

  return (
    <div>
      <PageHead
        title={`Chào ${firstName}`}
        sub={`${WEEKDAY_LONG[now.getDay()]}, ${pad(now.getDate())}/${pad(now.getMonth() + 1)}`}
      />
      <OnboardingCard />
      <OpenFromUrl onOpen={setOpenId} onReflect={(id) => void reflection.openFor(id, 'REMINDER')} />
      <InvitesCard />
      <AssignedToMeCard onOpen={setOpenId} />

      {empty && (
        <div className={styles.empty}>
          <p>Bạn chưa có gì cả. Hãy thêm việc đầu tiên, hoặc tạo một Không gian từ mẫu (Học tập, Đồ án…) ở ô trên cùng của menu.</p>
          <button type="button" className={styles.primary} onClick={() => capture.open({ type: 'TASK' })}>
            ＋ Thêm việc đầu tiên
          </button>
        </div>
      )}

      <div className={styles.grid}>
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
                  <span>{e.title}</span>
                </button>
              ))}
            </section>
          )}
        </div>

        <div className={styles.col}>
          <PendingCard onOpenObject={setOpenId} />

          {learning.length > 0 && (
            <section className={styles.card} aria-label="Cần học">
              <div className={styles.cardHead}>
                <h2>
                  <span className={`${styles.dot} ${styles.dotPurple}`} /> Cần học
                </h2>
                <Link href="/learning" className={styles.link}>
                  Xem tất cả →
                </Link>
              </div>
              {learning.slice(0, 4).map((it) => (
                <div key={it.id} className={styles.slot}>
                  <button type="button" style={{ flex: 1, border: 0, background: 'transparent', textAlign: 'left', padding: 0, cursor: 'pointer', color: 'inherit' }} onClick={() => setOpenId(it.id)}>
                    {it.title}
                    {it.learnFor.length > 0 && <span style={{ color: 'var(--text-secondary)' }}> · để làm: {it.learnFor[0].title}</span>}
                  </button>
                  <button type="button" className={styles.link} style={{ border: 0, background: 'transparent', cursor: 'pointer' }} onClick={() => update.mutate({ id: it.id, payload: { status: 'DONE' } })}>
                    Đã học xong
                  </button>
                </div>
              ))}
            </section>
          )}

          {stats && stats.dueNow > 0 && (
            <section className={styles.card} aria-label="Ôn tập">
              <div className={styles.cardHead}>
                <h2>
                  <span className={`${styles.dot} ${styles.dotBlue}`} /> Ôn tập
                </h2>
              </div>
              <p className={styles.big}>
                <strong>{stats.dueNow}</strong> thẻ đến hạn · khoảng {Math.max(1, Math.round(stats.dueNow * 0.6))} phút
              </p>
              <Link href="/review" className={styles.primary}>
                Ôn ngay
              </Link>
            </section>
          )}

          {applying && applying.items.length > 0 && (
            <section className={styles.card} aria-label="Đang áp dụng">
              <div className={styles.cardHead}>
                <h2>
                  <span className={`${styles.dot} ${styles.dotPurple}`} /> Đang áp dụng
                </h2>
                <Link href="/notes" className={styles.link}>
                  Ghi chú →
                </Link>
              </div>
              {applying.items
                .filter((i) => i.applied.total > 0)
                .map((i) => (
                  <Link key={i.id} href={`/notes/${i.id}`} className={styles.apply}>
                    <span className={styles.applyName}>{i.title}</span>
                    <span className={styles.bar}>
                      <i style={{ width: `${Math.round((i.applied.done / i.applied.total) * 100)}%` }} />
                    </span>
                    <span className={styles.frac}>
                      {i.applied.done}/{i.applied.total}
                    </span>
                  </Link>
                ))}
            </section>
          )}
        </div>
      </div>

      {summary && summary.counts.tasksTotal > 0 && (
        <div className={styles.strip}>
          Đã làm <strong>{summary.counts.done}</strong>/{summary.counts.tasksTotal} việc ({summary.counts.completionRate}%)
          <Link href="/reflect" className={styles.link}>
            Xem Đúc kết →
          </Link>
        </div>
      )}

      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={(id) => setOpenId(id)} />}
    </div>
  );
}
