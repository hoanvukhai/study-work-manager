'use client';

import React from 'react';
import Link from 'next/link';
import { BarChart3, Clock, Flame, History, Sparkles } from 'lucide-react';
import Pomodoro from '@/components/study/Pomodoro';
import { useSessions, useStudyStats } from '@/hooks/useStudy';
import { useScope } from '@/lib/scope-context';
import { useItemOpener } from '@/components/objects/ItemOpener';
import styles from './FocusPage.module.css';

function formatTimeRange(createdAt: string, minutes: number): string {
  const end = new Date(createdAt);
  if (Number.isNaN(end.getTime())) return '';
  const start = new Date(end.getTime() - minutes * 60_000);
  const fmt = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return `${fmt(start)}–${fmt(end)}`;
}

const WEEKDAY_VN = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
function shortDayLabel(dateIso: string, isLast: boolean): string {
  if (isLast) return 'Nay';
  const d = new Date(`${dateIso}T12:00:00+07:00`);
  return Number.isNaN(d.getTime()) ? dateIso.slice(5) : WEEKDAY_VN[d.getDay()];
}

/** Trang «Tập trung»: đồng hồ vòng tiến độ bên trái, thống kê + nhịp 7 ngày + phiên hôm nay bên phải. */
export default function FocusTab() {
  const { spaceId, href } = useScope();
  const { openItem } = useItemOpener();
  const { data: stats } = useStudyStats({ spaceId });
  const { data: sessions } = useSessions({ spaceId });

  const todayMinutes = (sessions ?? []).reduce((sum, s) => sum + s.minutes, 0);
  const sessionCount = sessions?.length ?? 0;
  const days = stats?.last7Days ?? [];
  const maxDayMin = Math.max(1, ...days.map((d) => d.minutes));

  return (
    <div className={styles.wrap}>
      <Pomodoro />

      <div className={styles.sideCol}>
        <div className={styles.kpiGrid}>
          <div className={styles.kpiCard}>
            <div className={styles.kpiHead}>
              <Clock size={13} aria-hidden="true" />
              <span>Hôm nay</span>
            </div>
            <div className={styles.kpiValue}>{sessions ? `${todayMinutes} phút` : '–'}</div>
            <div className={styles.kpiSub}>{sessions ? `${sessionCount} phiên` : 'Đang tải…'}</div>
          </div>

          <div className={styles.kpiCard}>
            <div className={styles.kpiHead}>
              <BarChart3 size={13} aria-hidden="true" />
              <span>7 ngày qua</span>
            </div>
            <div className={styles.kpiValue}>{stats ? stats.minutesWeek : '–'}</div>
            <div className={styles.kpiSub}>Phút tập trung</div>
          </div>

          <div className={styles.kpiCard}>
            <div className={styles.kpiHead}>
              <Flame size={13} aria-hidden="true" />
              <span>Chuỗi</span>
            </div>
            <div className={styles.kpiValue}>{stats ? `${stats.streakDays} ngày` : '–'}</div>
            <div className={styles.kpiSub}>Duy trì liên tiếp</div>
          </div>
        </div>

        <section className={styles.sideCard} aria-label="Nhịp tập trung 7 ngày qua">
          <div className={styles.sideHead}>
            <h2 className={styles.sideTitle}>
              <BarChart3 size={15} aria-hidden="true" />
              7 ngày gần đây
            </h2>
            <span className={styles.sideBadge}>Phút mỗi ngày</span>
          </div>

          <div className={styles.weekChart}>
            {(days.length > 0 ? days : Array.from({ length: 7 }, (_, i) => ({ date: `${i}`, reviews: 0, minutes: 0 }))).map((d, idx, arr) => {
              const isToday = idx === arr.length - 1;
              const pct = d.minutes > 0 ? Math.max(14, Math.round((d.minutes / maxDayMin) * 100)) : 0;
              return (
                <div
                  key={d.date}
                  className={`${styles.dayCol} ${isToday ? styles.dayColToday : ''}`}
                  title={days.length > 0 ? `${d.date}: ${d.minutes} phút tập trung` : undefined}
                >
                  <div className={styles.dayStage}>
                    {pct > 0 ? <div className={styles.dayBar} style={{ height: `${pct}%` }} /> : <span className={styles.dayTick} />}
                  </div>
                  <span className={styles.dayLabel}>{days.length > 0 ? shortDayLabel(d.date, isToday) : '–'}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className={styles.sideCard} aria-label="Phiên hôm nay">
          <div className={styles.sideHead}>
            <h2 className={styles.sideTitle}>
              <History size={15} aria-hidden="true" />
              Phiên hôm nay
            </h2>
          </div>

          {!sessions || sessions.length === 0 ? (
            <div className={styles.emptyBox}>
              <Sparkles size={18} aria-hidden="true" />
              <span>{sessions ? 'Chưa có phiên nào hôm nay. Bấm «Bắt đầu» để ghi phiên đầu tiên.' : 'Đang tải…'}</span>
            </div>
          ) : (
            <ul className={styles.sessionList}>
              {sessions.map((s) => (
                <li key={s.id} className={styles.sessionRow}>
                  <span className={styles.sessionTime}>{formatTimeRange(s.createdAt, s.minutes)}</span>
                  <span className={styles.sessionTarget}>
                    {!s.object ? (
                      <span className={styles.sessionMuted}>Không gắn mục</span>
                    ) : s.object.type === 'NOTE' ? (
                      <Link className={styles.sessionLink} href={href(`/notes/${s.object.id}`)}>
                        {s.object.title}
                      </Link>
                    ) : s.object.type === 'DECK' ? (
                      <Link className={styles.sessionLink} href={href(`/review/decks/${s.object.id}`)}>
                        {s.object.title}
                      </Link>
                    ) : (
                      <button type="button" className={styles.sessionLink} onClick={() => openItem(s.object!.id)}>
                        {s.object.title}
                      </button>
                    )}
                  </span>
                  <span className={styles.sessionDuration}>{s.minutes} phút</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
