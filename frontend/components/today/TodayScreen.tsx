'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Calendar as CalendarIcon, CheckSquare, FileText, FolderKanban, Layers } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useScope } from '@/lib/scope-context';
import { useCalendar, useDashboardSummary } from '@/hooks/useViews';
import { useDueBySpace } from '@/hooks/useStudy';
import { usePlanOverview } from '@/hooks/usePlanning';
import { useSetStatusWithUndo } from '@/hooks/useObjects';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { localDateKey, timeOfItem } from '@/lib/datetime';
import type { AppObject, ObjectType } from '@/lib/objects-api';
import WeekSummary from './WeekSummary';
import RescheduleMenu from '@/components/tasks/RescheduleMenu';
import styles from './Today.module.css';
import { spaceUrl } from '@/lib/space-url';
import VerifyEmailNotice from '@/components/auth/VerifyEmailNotice';

const WEEKDAY_LONG = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const DAY = 24 * 3600 * 1000;
const pad = (n: number) => String(n).padStart(2, '0');
const hhmm = (iso: string) => `${pad(new Date(iso).getHours())}:${pad(new Date(iso).getMinutes())}`;
const ddmm = (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;

const TYPE_ICON: Record<ObjectType, React.ReactNode> = {
  TASK: <CheckSquare size={15} />,
  NOTE: <FileText size={15} />,
  EVENT: <CalendarIcon size={15} />,
  DECK: <Layers size={15} />,
};

function ago(iso: string): string {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return 'Vừa xong';
  if (min < 60) return `${min} phút`;
  if (min < 24 * 60) return `${Math.round(min / 60)} giờ`;
  if (min < 48 * 60) return 'Hôm qua';
  return ddmm(new Date(iso));
}

function dueLabel(iso: string | null, todayKey: string, tomorrowKey: string): { text: string; late: boolean } {
  if (!iso) return { text: '', late: false };
  const d = new Date(iso);
  if (d.getTime() < Date.now()) return { text: 'Quá hạn', late: true };
  const key = localDateKey(d);
  if (key === todayKey) return { text: hhmm(iso), late: false };
  if (key === tomorrowKey) return { text: 'Mai', late: false };
  return { text: ddmm(d), late: false };
}

/**
 * Trang chủ (plan/12 7.5): các khối tóm tắt của mọi Không gian, đồng bộ Thanh đầu trang + Mặt bàn xám đá dịu.
 */
export default function TodayScreen() {
  const { user } = useAuth();
  const { defaultSpace } = useScope();
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: summary } = useDashboardSummary();
  const { data: plan, isLoading: planLoading } = usePlanOverview();
  const { data: dueSpaces = [] } = useDueBySpace();
  const setStatus = useSetStatusWithUndo();

  const now = new Date();
  const range = useMemo(() => {
    const s = new Date();
    s.setHours(0, 0, 0, 0);
    return { from: new Date(s.getTime() - DAY).toISOString(), to: new Date(s.getTime() + 2 * DAY - 1).toISOString() };
  }, []);
  const { data: items = [] } = useCalendar({ ...range, expand: true });
  const days = useMemo(() => {
    const base = new Date();
    base.setHours(0, 0, 0, 0);
    return [-1, 0, 1].map((off) => {
      const key = localDateKey(new Date(base.getTime() + off * DAY));
      const list: { o: AppObject; at: string; time: string | null }[] = [];
      for (const o of items) {
        if (o.status === 'CANCELLED') continue;
        const at = o.type === 'EVENT' ? o.startAt : o.dueDate;
        if (at && localDateKey(new Date(at)) === key) list.push({ o, at, time: timeOfItem(o) });
      }
      list.sort((x, y) => Number(x.time !== null) - Number(y.time !== null) || x.at.localeCompare(y.at));
      return { key, label: off === -1 ? 'Hôm qua' : off === 0 ? 'Hôm nay' : 'Ngày mai', today: off === 0, list };
    });
  }, [items]);

  const todayKey = days[1].key;
  const tomorrowKey = days[2].key;
  const suggestions = (plan?.suggestions ?? []).slice(0, 5);
  const dueMap = new Map(dueSpaces.map((d) => [d.spaceId, d.dueNow]));
  const recentSpaces = (summary?.recentSpaces ?? []).slice(0, 4);
  const recentItems = summary?.recentItems ?? [];
  const noTasksAtAll = !!summary && summary.counts.tasksTotal === 0;
  const firstName = (user?.fullName ?? '').trim().split(/\s+/).pop() ?? '';

  return (
    <div className={styles.stageRoot}>
      <div className={styles.headerBand}>
        <div className={styles.topRow}>
          <div className={styles.titleGroup}>
            <h1 className={styles.pageTitle}>{`Chào ${firstName}`}</h1>
            <span className={styles.datePill}>{`${WEEKDAY_LONG[now.getDay()]}, ${ddmm(now)}`}</span>
          </div>
          <Link href="/spaces" className={styles.headerToolLink}>
            <FolderKanban size={14} aria-hidden="true" />
            <span>Mọi Không gian</span>
          </Link>
        </div>
      </div>

      <div className={styles.stageViewport}>
        <VerifyEmailNotice variant="card" />
        <div className={styles.home}>
          <section className={styles.card} aria-label="Hôm nay">
            <div className={styles.cardHead}>
              <h2>Hôm nay</h2>
              <Link href="/tasks" className={styles.link}>
                Tất cả việc →
              </Link>
            </div>
            {planLoading && <div className={styles.muted}>Đang tải…</div>}
            {!planLoading && suggestions.length === 0 && (
              <div className={styles.muted}>
                {noTasksAtAll ? 'Chưa có việc nào. Việc được thêm bên trong từng Không gian. ' : 'Không còn việc nào cần làm. Bạn có thể nghỉ ngơi.'}
                {noTasksAtAll && defaultSpace && (
                  <Link href={spaceUrl(defaultSpace.id)} className={styles.link}>
                    Vào {defaultSpace.name} →
                  </Link>
                )}
              </div>
            )}
            {suggestions.map((s) => {
              const due = dueLabel(s.dueDate, todayKey, tomorrowKey);
              return (
                <div key={s.id} className={styles.row}>
                  <button type="button" className={styles.tick} onClick={() => void setStatus(s, 'DONE')} aria-label={`Đánh dấu xong «${s.title}»`} title="Đánh dấu xong" />
                  <button type="button" className={styles.rowMain} onClick={() => setOpenId(s.id)} title={s.reasons.length ? `Vì: ${s.reasons.join(' · ')}` : undefined}>
                    <span className={styles.rowTitle}>{s.title}</span>
                    {s.space && (
                      <span className={styles.chip} title={s.space.name}>
                        {s.space.icon} {s.space.name}
                      </span>
                    )}
                  </button>
                  {due.late && <RescheduleMenu task={{ id: s.id, title: s.title, dueDate: s.dueDate, recurring: !!s.recurring }} className={styles.moveBtn} />}
                  {due.text && <span className={`${styles.meta} ${due.late ? styles.late : ''}`}>{due.text}</span>}
                </div>
              );
            })}
            {plan?.workload.overloaded && (
              <div className={styles.warn}>
                <AlertTriangle size={13} /> 7 ngày tới đang quá tải.
                <Link href="/tasks" className={styles.link}>
                  Xem tất cả việc →
                </Link>
              </div>
            )}
          </section>

          <section className={styles.card} aria-label="Lịch ba ngày">
            <div className={styles.cardHead}>
              <h2>Lịch</h2>
              <Link href="/calendar" className={styles.link}>
                Mở lịch →
              </Link>
            </div>
            <div className={styles.days}>
              {days.map((d) => (
                <div key={d.key} className={`${styles.day} ${d.today ? styles.dayToday : ''}`}>
                  <div className={styles.dayHead}>{d.label}</div>
                  {d.list.length === 0 && <div className={styles.dayEmpty}>Trống</div>}
                  {d.list.slice(0, 3).map(({ o, time }) => (
                    <button key={o.id} type="button" className={`${styles.dayItem} ${o.status === 'DONE' ? styles.done : ''}`} onClick={() => setOpenId(o.seriesId ?? o.id)} title={o.spaceObjects?.[0]?.space?.name}>
                      <span className={styles.dayTime}>{time ?? 'Cả ngày'}</span>
                      <span className={styles.dayTitle}>{o.title}</span>
                    </button>
                  ))}
                  {d.list.length > 3 && (
                    <Link href="/calendar" className={styles.more}>
                      +{d.list.length - 3} mục
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className={styles.card} aria-label="Không gian gần đây">
            <div className={styles.cardHead}>
              <h2>Không gian gần đây</h2>
              <Link href="/spaces" className={styles.link}>
                Tất cả →
              </Link>
            </div>
            <div className={styles.tiles}>
              {recentSpaces.map((sp) => {
                const cards = dueMap.get(sp.id) ?? 0;
                const sub = cards > 0 ? `${cards} thẻ cần ôn` : sp.dueSoon ? `${sp.dueSoon} việc sắp hạn` : `${sp._count?.spaceObjects ?? 0} mục`;
                return (
                  <Link key={sp.id} href={spaceUrl(sp.id)} className={styles.tile}>
                    <span className={styles.tileName}>
                      <span aria-hidden>{sp.icon || '📁'}</span> {sp.name}
                    </span>
                    <span className={styles.tileSub}>{sub}</span>
                  </Link>
                );
              })}
            </div>
          </section>

          {recentItems.length > 0 && (
            <section className={styles.card} aria-label="Mới sửa gần đây">
              <div className={styles.cardHead}>
                <h2>Mới sửa gần đây</h2>
              </div>
              {recentItems.map((it) => {
                const body = (
                  <>
                    <span className={styles.typeIcon}>{TYPE_ICON[it.type]}</span>
                    <span className={styles.rowTitle}>{it.title}</span>
                    {it.space && (
                      <span className={styles.chip} title={it.space.name}>
                        {it.space.icon} {it.space.name}
                      </span>
                    )}
                    <span className={styles.meta}>{ago(it.updatedAt)}</span>
                  </>
                );
                return it.type === 'NOTE' ? (
                  <Link key={it.id} href={`/notes/${it.id}`} className={styles.recent}>
                    {body}
                  </Link>
                ) : it.type === 'DECK' ? (
                  <Link key={it.id} href={spaceUrl(it.space?.id, `/review/decks/${it.id}`)} className={styles.recent}>
                    {body}
                  </Link>
                ) : (
                  <button key={it.id} type="button" className={styles.recent} onClick={() => setOpenId(it.id)}>
                    {body}
                  </button>
                );
              })}
            </section>
          )}

          <WeekSummary />

          {dueSpaces.length > 0 && (
            <section className={styles.card} aria-label="Học tập theo Không gian">
              <div className={styles.cardHead}>
                <h2>Học tập</h2>
              </div>
              {dueSpaces.map((d) => (
                <Link key={d.spaceId} href={spaceUrl(d.spaceId, '/review')} className={styles.dueRow}>
                  <span>
                    {d.icon} {d.name}
                  </span>
                  <span className={styles.dueBadge}>
                    <strong>{d.dueNow}</strong> thẻ
                  </span>
                </Link>
              ))}
            </section>
          )}
        </div>
      </div>

      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={(id) => setOpenId(id)} />}
    </div>
  );
}
