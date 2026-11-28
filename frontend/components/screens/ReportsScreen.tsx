'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useScope } from '@/lib/scope-context';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  Search,
  BarChart3,
  CheckCircle2,
  Clock,
  Layers,
  Brain,
  Timer,
  CalendarCheck2,
  AlertCircle,
} from 'lucide-react';
import { getWeeklyReport } from '@/lib/reports-api';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from './Reports.module.css';

const WEEKDAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const weekdayOf = (key: string) => WEEKDAY[new Date(`${key}T12:00:00.000Z`).getUTCDay()];
const fmt = (key: string) => key.split('-').reverse().slice(0, 2).join('/');

function normVi(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function Delta({ value, unit = '' }: { value: number; unit?: string }) {
  if (value === 0) return <div className={`${styles.delta} ${styles.flat}`}>Bằng tuần trước</div>;
  const up = value > 0;
  return (
    <div className={`${styles.delta} ${up ? styles.up : styles.down}`}>
      {up ? '▲' : '▼'} {Math.abs(value)}
      {unit} so với tuần trước
    </div>
  );
}

function Bars({ title, values, dates, className }: { title: string; values: number[]; dates: string[]; className?: string }) {
  const max = Math.max(1, ...values);
  const total = values.reduce((sum, x) => sum + x, 0);
  return (
    <div className={styles.chartBox}>
      <div className={styles.chartHead}>
        <span className={styles.chartLabel}>{title}</span>
        <span className={styles.chartTotal}>{total}</span>
      </div>
      <div className={styles.bars}>
        {values.map((v, i) => (
          <div key={dates[i]} className={styles.barCol} title={`${dates[i]}: ${v}`}>
            <span className={styles.barValue}>{v || ''}</span>
            <div className={styles.barTrack}>
              <div
                className={`${styles.bar} ${className ?? ''} ${v === 0 ? styles.barEmpty : ''}`}
                style={{ height: `${v === 0 ? 4 : Math.max(10, (v / max) * 100)}%` }}
              />
            </div>
            <span className={styles.barDay}>{weekdayOf(dates[i])}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ReportsScreen({ embedded = false }: { embedded?: boolean }) {
  const [offset, setOffset] = useState(0);
  const [spaceMenuOpen, setSpaceMenuOpen] = useState(false);
  const [spaceQuery, setSpaceQuery] = useState('');
  const spaceWrapRef = useRef<HTMLDivElement>(null);

  // Lọc theo Không gian bằng ?only= (không dùng ?space= vì đó là chuyển vào trong Không gian)
  const router = useRouter();
  const params = useSearchParams();
  const { spaces } = useScope();
  const only = params.get('only') || undefined;

  const activeSpaces = useMemo(() => spaces.filter((s) => !s.archivedAt), [spaces]);
  const selectedSpace = useMemo(() => activeSpaces.find((s) => s.id === only) ?? null, [activeSpaces, only]);
  const filteredSpaces = useMemo(() => {
    const q = normVi(spaceQuery.trim());
    if (!q) return activeSpaces;
    return activeSpaces.filter((s) => normVi(s.name).includes(q));
  }, [activeSpaces, spaceQuery]);

  useEffect(() => {
    if (!spaceMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (spaceWrapRef.current && !spaceWrapRef.current.contains(e.target as Node)) {
        setSpaceMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSpaceMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [spaceMenuOpen]);

  const setOnly = (id: string) => {
    const next = new URLSearchParams(params.toString());
    if (id) next.set('only', id);
    else next.delete('only');
    router.replace(next.toString() ? `/reports?${next}` : '/reports', { scroll: false });
    setSpaceMenuOpen(false);
    setSpaceQuery('');
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: ['reports', 'weekly', offset, only ?? null],
    queryFn: () => getWeeklyReport(offset, only),
  });

  const maxTopSpace = useMemo(
    () => Math.max(1, ...(data?.topSpaces.map((s) => s.completed) ?? [1])),
    [data?.topSpaces],
  );

  const controls = (
    <div className={styles.nav}>
      <div className={styles.pickerWrap} ref={spaceWrapRef}>
        <button
          type="button"
          className={styles.pickerTrigger}
          aria-label="Lọc theo Không gian"
          aria-haspopup="menu"
          aria-expanded={spaceMenuOpen}
          onClick={() => setSpaceMenuOpen((v) => !v)}
        >
          <span className={styles.pickerIcon} aria-hidden>
            {selectedSpace ? selectedSpace.icon || '📁' : '🌐'}
          </span>
          <span className={styles.pickerLabel}>{selectedSpace ? selectedSpace.name : 'Mọi Không gian'}</span>
          <ChevronDown size={14} className={styles.pickerCaret} />
        </button>

        {spaceMenuOpen && (
          <div className={styles.pickerPopover} role="menu" aria-label="Chọn Không gian lọc báo cáo">
            {activeSpaces.length >= 6 && (
              <div className={styles.pickerSearchRow}>
                <Search size={14} className={styles.pickerSearchIcon} />
                <input
                  type="text"
                  value={spaceQuery}
                  onChange={(e) => setSpaceQuery(e.target.value)}
                  placeholder="Tìm Không gian..."
                  className={styles.pickerSearchInput}
                  autoFocus
                />
              </div>
            )}
            <div className={styles.pickerList}>
              <button
                type="button"
                role="menuitemradio"
                aria-checked={!only}
                className={`${styles.pickerOption} ${!only ? styles.pickerOptionActive : ''}`}
                onClick={() => setOnly('')}
              >
                <span aria-hidden>🌐</span>
                <span className={styles.pickerOptionName}>Mọi Không gian</span>
                {!only && <Check size={14} className={styles.pickerCheck} />}
              </button>
              {filteredSpaces.map((s) => {
                const checked = only === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={checked}
                    className={`${styles.pickerOption} ${checked ? styles.pickerOptionActive : ''}`}
                    onClick={() => setOnly(s.id)}
                  >
                    <span aria-hidden>{s.icon || '📁'}</span>
                    <span className={styles.pickerOptionName}>{s.name}</span>
                    {checked && <Check size={14} className={styles.pickerCheck} />}
                  </button>
                );
              })}
              {filteredSpaces.length === 0 && (
                <div className={styles.pickerEmpty}>Không tìm thấy Không gian phù hợp.</div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className={styles.weekNavGroup}>
        <button
          type="button"
          className={styles.weekArrowBtn}
          onClick={() => setOffset((o) => o + 1)}
          aria-label="Tuần trước"
          title="Tuần trước"
        >
          <ChevronLeft size={16} />
        </button>
        <span className={styles.rangePill}>
          {data
            ? `${fmt(data.weekStart)} – ${fmt(data.weekEnd)}${data.isCurrentWeek ? ' · tuần này' : offset === 1 ? ' · tuần trước' : ''}`
            : 'Đang tải...'}
        </span>
        <button
          type="button"
          className={styles.weekArrowBtn}
          disabled={offset === 0}
          onClick={() => setOffset((o) => Math.max(0, o - 1))}
          aria-label="Tuần sau"
          title="Tuần sau"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {offset !== 0 && (
        <Button variant="ghost" size="sm" onClick={() => setOffset(0)}>
          Về tuần này
        </Button>
      )}
    </div>
  );

  const body = (
    <div className={styles.contentStack}>
      {isLoading && <Skeleton height={280} />}
      {isError && <div className={styles.emptyCard}>Không tải được báo cáo.</div>}

      {data && (
        <>
          <div className={styles.cards}>
            <div className={styles.card}>
              <div className={styles.cardTop}>
                <span className={styles.label}>Việc đã hoàn thành</span>
                <span className={`${styles.kpiBadge} ${styles.kpiGreen}`} aria-hidden>
                  <CheckCircle2 size={15} />
                </span>
              </div>
              <div className={styles.value}>{data.tasks.completed}</div>
              <Delta value={data.vsPreviousWeek.tasksCompleted} />
            </div>

            <div className={styles.card}>
              <div className={styles.cardTop}>
                <span className={styles.label}>Xong đúng hạn</span>
                <span className={`${styles.kpiBadge} ${styles.kpiBlue}`} aria-hidden>
                  <Clock size={15} />
                </span>
              </div>
              <div className={styles.value}>{data.tasks.onTimeRate === null ? '—' : `${data.tasks.onTimeRate}%`}</div>
              <div className={`${styles.delta} ${styles.flat}`}>
                {data.tasks.dueInWeek > 0 ? `${data.tasks.dueAndDone}/${data.tasks.dueInWeek} việc đến hạn đã xong` : 'Không có việc đến hạn'}
              </div>
            </div>

            <div className={styles.card}>
              <div className={styles.cardTop}>
                <span className={styles.label}>Lượt ôn thẻ</span>
                <span className={`${styles.kpiBadge} ${styles.kpiIndigo}`} aria-hidden>
                  <Layers size={15} />
                </span>
              </div>
              <div className={styles.value}>{data.study.reviews}</div>
              <Delta value={data.vsPreviousWeek.reviews} />
            </div>

            <div className={styles.card}>
              <div className={styles.cardTop}>
                <span className={styles.label}>Tỉ lệ nhớ khi ôn</span>
                <span className={`${styles.kpiBadge} ${styles.kpiPurple}`} aria-hidden>
                  <Brain size={15} />
                </span>
              </div>
              <div className={styles.value}>{data.study.retentionRate === null ? '—' : `${data.study.retentionRate}%`}</div>
              <div className={`${styles.delta} ${styles.flat}`}>Dựa trên các lượt đánh giá thẻ</div>
            </div>

            <div className={styles.card}>
              <div className={styles.cardTop}>
                <span className={styles.label}>Phút tập trung</span>
                <span className={`${styles.kpiBadge} ${styles.kpiAmber}`} aria-hidden>
                  <Timer size={15} />
                </span>
              </div>
              <div className={styles.value}>{data.study.minutes}</div>
              <Delta value={data.vsPreviousWeek.minutes} unit=" phút" />
            </div>

            <div className={styles.card}>
              <div className={styles.cardTop}>
                <span className={styles.label}>Ngày có học</span>
                <span className={`${styles.kpiBadge} ${styles.kpiTeal}`} aria-hidden>
                  <CalendarCheck2 size={15} />
                </span>
              </div>
              <div className={styles.value}>{data.study.activeDays}/7</div>
              <div className={`${styles.delta} ${styles.flat}`}>Nhịp duy trì trong tuần</div>
            </div>
          </div>

          <div className={styles.panel}>
            <div className={styles.panelHeader}>
              <h2 className={styles.panelTitle}>Theo từng ngày</h2>
              <span className={styles.panelSub}>Phân bổ nhịp làm việc từ Thứ 2 đến Chủ nhật</span>
            </div>
            <div className={styles.charts}>
              <Bars
                title="Việc hoàn thành"
                values={data.days.map((d) => d.tasksCompleted)}
                dates={data.days.map((d) => d.date)}
                className={styles.barGreen}
              />
              <Bars title="Lượt ôn thẻ" values={data.days.map((d) => d.reviews)} dates={data.days.map((d) => d.date)} />
              <Bars
                title="Phút tập trung"
                values={data.days.map((d) => d.minutes)}
                dates={data.days.map((d) => d.date)}
                className={styles.barAmber}
              />
            </div>
          </div>

          <div className={styles.panel}>
            <div className={styles.panelHeader}>
              <h2 className={styles.panelTitle}>Không gian làm được nhiều nhất</h2>
              <span className={styles.panelSub}>Xếp theo số công việc hoàn thành trong tuần</span>
            </div>
            {data.topSpaces.length === 0 ? (
              <div className={styles.empty}>Chưa có việc hoàn thành thuộc Không gian nào trong tuần này.</div>
            ) : (
              <div className={styles.list}>
                {data.topSpaces.map((s) => (
                  <div key={s.id} className={styles.row}>
                    <div className={styles.rowInfo}>
                      <span className={styles.rowIcon} aria-hidden>
                        {s.icon || '📁'}
                      </span>
                      <span className={styles.rowName}>{s.name}</span>
                    </div>
                    <div className={styles.rowRight}>
                      <div className={styles.rowProgressTrack} aria-hidden>
                        <div
                          className={styles.rowProgressFill}
                          style={{ width: `${Math.max(8, Math.round((s.completed / maxTopSpace) * 100))}%` }}
                        />
                      </div>
                      <span className={styles.rowCount}>{s.completed} việc</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {data.tasks.dueNotDone > 0 && (
              <div className={styles.dueAlert}>
                <AlertCircle size={15} />
                <span>Còn {data.tasks.dueNotDone} việc có hạn trong tuần này chưa xong.</span>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );

  if (embedded) {
    return (
      <div className={styles.embeddedWrap}>
        <div className={styles.embeddedHead}>{controls}</div>
        {body}
      </div>
    );
  }

  return (
    <div className={styles.pageShell}>
      <header className={styles.headerBand}>
        <div className={styles.headerInner}>
          <div className={styles.titleBlock}>
            <h1 className={styles.title}>
              <span className={styles.titleBadge} aria-hidden>
                <BarChart3 size={20} />
              </span>
              Báo cáo tuần
            </h1>
            <p className={styles.subtitle}>Nhìn lại việc đã xong, thẻ đã ôn và thời gian tập trung trong tuần.</p>
          </div>
          {controls}
        </div>
      </header>

      <div className={styles.stageViewport}>
        <div className={styles.stageInner}>{body}</div>
      </div>
    </div>
  );
}
