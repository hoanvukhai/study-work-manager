'use client';

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import FullCalendar, {
  useCalendarController,
  type DateSelectInfo,
  type DatesSetInfo,
  type EventChangeInfo,
  type EventClickInfo,
  type EventDisplayInfo,
  type EventInput,
} from '@fullcalendar/react';
import themePlugin from '@fullcalendar/react/themes/monarch';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import timeGridPlugin from '@fullcalendar/react/timegrid';
import listPlugin from '@fullcalendar/react/list';
import interactionPlugin from '@fullcalendar/react/interaction';
import viLocale from '@fullcalendar/react/locales/vi';
import '@fullcalendar/react/skeleton.css';
import '@fullcalendar/react/themes/monarch/theme.css';
import './calendar-theme.css';
import { Check, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import type { AppObject } from '@/lib/objects-api';
import { dayToIso, localDateKey } from '@/lib/datetime';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from './TimeCalendar.module.css';

/** Bốn cách xem (QD-64). «Lịch biểu»: danh sách 30 ngày kể từ ngày đang xem, như Google Lịch. */
const VIEWS = [
  { id: 'timeGridDay', label: 'Ngày' },
  { id: 'timeGridWeek', label: 'Tuần' },
  { id: 'dayGridMonth', label: 'Tháng' },
  { id: 'agenda', label: 'Lịch biểu' },
] as const;
type ViewId = (typeof VIEWS)[number]['id'];
const VIEW_KEY = 'orbit.calendar.view';
const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;
const POPOVER_W = 268;

type Kind = 'event' | 'task' | 'block';
const FILTERS: { kind: Kind; label: string }[] = [
  { kind: 'event', label: 'Sự kiện' },
  { kind: 'task', label: 'Việc' },
  { kind: 'block', label: 'Khối giờ' },
];

/** Thay đổi giờ của một mục sau khi kéo trên lịch. */
export interface TimePatch {
  startAt?: string | null;
  endAt?: string | null;
  dueDate?: string | null;
}

interface Props {
  headerTop?: React.ReactNode;
  items: AppObject[];
  /** Ở Lịch ngoài (mọi Không gian): mỗi mục kèm tên Không gian. */
  showSpace?: boolean;
  /** Có thì bấm hoặc kéo chọn ô trống để thêm (chỉ ở trong một Không gian). */
  onAdd?: (at: { date: string; startTime?: string; endTime?: string; allDay?: boolean }) => void;
  onOpen: (id: string) => void;
  onToggleTask: (task: AppObject) => void;
  /** Kéo dời, kéo đổi thời lượng; trả false thì lịch trả mục về chỗ cũ. */
  onMove: (obj: AppObject, patch: TimePatch, what: 'move' | 'resize') => Promise<boolean>;
  /** Khoảng ngày đang hiển thị đổi (khi chuyển Ngày/Tuần/Tháng, Lùi/Sau) để tải sự kiện đúng khoảng (TG-1). */
  onRangeChange?: (r: { from: string; to: string }) => void;
  /** Nút thêm trên thanh (vd «Gợi ý xếp lịch»). */
  tools?: React.ReactNode;
}

const pad = (n: number) => String(n).padStart(2, '0');
/** «tháng 11 năm 2026» → «Tháng 11 năm 2026» */
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const hhmm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const addDaysKey = (key: string, n: number) => {
  const [y, m, d] = key.split('-').map(Number);
  return localDateKey(new Date(y, m - 1, d + n));
};
/** Hạn chỉ có ngày (23:59, hoặc 00:00 của dữ liệu cũ) thì nằm ở hàng «Cả ngày». */
const isDateOnly = (d: Date) => (d.getHours() === 23 && d.getMinutes() === 59) || (d.getHours() === 0 && d.getMinutes() === 0);

function buildMonthCells(year: number, month0: number) {
  const firstOfMonth = new Date(year, month0, 1);
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const startDate = new Date(year, month0, 1 - startOffset);
  const cells: { key: string; day: number; outside: boolean }[] = [];
  for (let i = 0; i < 42; i++) {
    const cur = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
    cells.push({
      key: localDateKey(cur),
      day: cur.getDate(),
      outside: cur.getMonth() !== month0,
    });
  }
  return cells;
}

/**
 * Mục của app → mục của lịch. Sự kiện là khối màu theo thời lượng (cả ngày: 00:00–23:59 thì ở hàng «Cả ngày»); khối giờ
 * do «Gợi ý xếp lịch» tạo (metadata.blockFor) có kiểu riêng; việc có hạn là thẻ có ô tick, có giờ thì đúng giờ, chỉ có
 * ngày thì ở hàng «Cả ngày». Việc đã huỷ không hiện.
 */
function toInput(o: AppObject): EventInput | null {
  if (o.type === 'EVENT' && o.startAt) {
    const s = new Date(o.startAt);
    const e = o.endAt ? new Date(o.endAt) : null;
    const allDay = s.getHours() === 0 && s.getMinutes() === 0 && (!e || (e.getHours() === 23 && e.getMinutes() === 59));
    const block = !!o.metadata?.blockFor;
    return {
      id: o.id,
      title: o.title,
      start: allDay ? localDateKey(s) : o.startAt,
      end: allDay ? addDaysKey(localDateKey(e ?? s), 1) : (o.endAt ?? undefined),
      allDay,
      className: `${block ? styles.evBlock : styles.evEvent}${o.virtual ? ` ${styles.evVirtual}` : ''}`,
      color: block ? 'var(--cal-block)' : 'var(--cal-event)',
      contrastColor: block ? 'var(--cal-block-text)' : 'var(--cal-event-text)',
      ...(o.virtual ? { editable: false, durationEditable: false } : { durationEditable: true }),
      extendedProps: { kind: (block ? 'block' : 'event') as Kind, obj: o },
    };
  }
  if (o.type === 'TASK' && o.dueDate && o.status !== 'CANCELLED') {
    const d = new Date(o.dueDate);
    const dateOnly = isDateOnly(d);
    return {
      id: o.id,
      title: o.title,
      start: dateOnly ? localDateKey(d) : o.dueDate,
      allDay: dateOnly,
      className: `${styles.evTask} ${o.status === 'DONE' ? styles.evDone : ''}`,
      color: 'var(--cal-task)',
      contrastColor: 'var(--cal-task-text)',
      durationEditable: false,
      extendedProps: { kind: 'task' as Kind, obj: o },
    };
  }
  return null;
}

/**
 * Giờ mới của một mục sau khi kéo trên lịch. Việc: kéo vào hàng «Cả ngày» là hạn chỉ có ngày (23:59), vào lưới giờ là
 * hạn đúng giờ. Sự kiện cả ngày: 00:00 ngày đầu đến 23:59 ngày cuối (FullCalendar tính ngày cuối kiểu «không gồm»).
 */
export function timePatch(type: AppObject['type'], ev: { start: Date; end: Date | null; allDay: boolean }): TimePatch {
  if (type === 'TASK') return { dueDate: ev.allDay ? dayToIso(localDateKey(ev.start)) : ev.start.toISOString() };
  if (ev.allDay) {
    const startKey = localDateKey(ev.start);
    const lastKey = ev.end ? addDaysKey(localDateKey(ev.end), -1) : startKey;
    return { startAt: dayToIso(startKey, '00:00'), endAt: dayToIso(lastKey < startKey ? startKey : lastKey, '23:59') };
  }
  const end = ev.end ?? new Date(ev.start.getTime() + 3600000);
  return { startAt: ev.start.toISOString(), endAt: end.toISOString() };
}

function initialView(): ViewId {
  try {
    const saved = window.localStorage.getItem(VIEW_KEY);
    if (saved && VIEWS.some((v) => v.id === saved)) return saved as ViewId;
  } catch {
    /* trình duyệt chặn bộ nhớ: dùng mặc định */
  }
  return window.innerWidth < 768 ? 'agenda' : 'timeGridWeek';
}

export default function TimeCalendar({ headerTop, items, showSpace, onAdd, onOpen, onToggleTask, onMove, onRangeChange, tools }: Props) {
  const controller = useCalendarController();
  const [view, setView] = useState<ViewId | null>(null);
  useEffect(() => setView(initialView()), []);
  const [shown, setShown] = useState<Record<Kind, boolean>>({ event: true, task: true, block: true });

  // Popover chọn ngày kiểu Việt thay thế <input type="date"> trình duyệt
  const [focusDate, setFocusDate] = useState<Date>(() => new Date());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => new Date().getFullYear());
  const [pickerMonth, setPickerMonth] = useState(() => new Date().getMonth());
  const [pickerPos, setPickerPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const titleAnchorRef = useRef<HTMLSpanElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const events = useMemo(
    () =>
      items
        .map(toInput)
        .filter((e): e is EventInput => !!e && shown[(e.extendedProps as { kind: Kind }).kind]),
    [items, shown],
  );

  const scrollTime = useMemo(() => `${pad(Math.max(0, new Date().getHours() - 1))}:00:00`, []);

  const updatePickerPos = useCallback(() => {
    const el = titleAnchorRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const w = Math.min(POPOVER_W, window.innerWidth - 20);
    const left = Math.max(10, Math.min(r.left, window.innerWidth - w - 10));
    setPickerPos({ top: Math.round(r.bottom + 6), left: Math.round(left) });
  }, []);

  useLayoutEffect(() => {
    if (!pickerOpen) return;
    updatePickerPos();
    window.addEventListener('resize', updatePickerPos);
    window.addEventListener('scroll', updatePickerPos, true);
    return () => {
      window.removeEventListener('resize', updatePickerPos);
      window.removeEventListener('scroll', updatePickerPos, true);
    };
  }, [pickerOpen, updatePickerPos]);

  useEffect(() => {
    if (!pickerOpen) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node | null;
      if (t && (titleAnchorRef.current?.contains(t) || popoverRef.current?.contains(t))) return;
      setPickerOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [pickerOpen]);

  const togglePicker = () => {
    if (pickerOpen) {
      setPickerOpen(false);
      return;
    }
    setPickerYear(focusDate.getFullYear());
    setPickerMonth(focusDate.getMonth());
    setPickerOpen(true);
  };

  const shiftPickerMonth = (delta: -1 | 1) => {
    const next = new Date(pickerYear, pickerMonth + delta, 1);
    setPickerYear(next.getFullYear());
    setPickerMonth(next.getMonth());
  };

  const switchView = (id: ViewId) => {
    setView(id);
    controller.changeView(id);
    try {
      window.localStorage.setItem(VIEW_KEY, id);
    } catch {
      /* bỏ qua */
    }
  };

  const renderEvent = (info: EventDisplayInfo) => {
    const { kind, obj } = info.event.extendedProps as { kind?: Kind; obj?: AppObject };
    const space = showSpace ? obj?.spaceObjects?.[0]?.space : undefined;
    const time = info.timeText ? <span className={styles.time}>{info.timeText}</span> : null;
    if (kind === 'task' && obj) {
      const done = obj.status === 'DONE';
      const inList = info.view.type === 'agenda';
      return (
        <span className={`${styles.row} ${inList ? styles.inList : ''}`}>
          <span role="checkbox" aria-checked={done} aria-label={`Xong «${obj.title}»`} data-tick="true" className={`${styles.tick} ${done ? styles.tickOn : ''}`}>
            {done && <Check size={10} strokeWidth={3} />}
          </span>
          {time}
          <span className={styles.title}>{info.event.title}</span>
          {space && <span className={styles.space}>{`${space.icon ?? ''} ${space.name}`.trim()}</span>}
        </span>
      );
    }
    const stack = info.view.type.startsWith('timeGrid') && !info.event.allDay && !info.isShort;
    const repeat =
      obj?.recurrence || obj?.virtual ? (
        <span className={styles.repeatMark} aria-hidden="true" title="Lặp lại">
          ↻{' '}
        </span>
      ) : null;
    const titleEl = (
      <span className={styles.title}>
        {repeat}
        {info.event.title}
      </span>
    );
    return (
      <span className={`${styles.row} ${stack ? styles.stack : ''}`}>
        {stack ? (
          <>
            {titleEl}
            {time}
          </>
        ) : (
          <>
            {time}
            {titleEl}
          </>
        )}
        {space && <span className={styles.space}>{`${space.icon ?? ''} ${space.name}`.trim()}</span>}
      </span>
    );
  };

  const onEventClick = (info: EventClickInfo) => {
    info.jsEvent.preventDefault();
    const obj = (info.event.extendedProps as { obj: AppObject }).obj;
    const target = info.jsEvent.target as HTMLElement | null;
    if (obj.type === 'TASK' && target?.closest('[data-tick]')) onToggleTask(obj);
    else onOpen(obj.seriesId ?? obj.id);
  };

  const onSelect = (info: DateSelectInfo) => {
    info.view.calendar.unselect();
    if (!onAdd) return;
    const date = localDateKey(info.start);
    if (info.allDay) {
      onAdd({ date, allDay: info.view.type !== 'dayGridMonth' });
      return;
    }
    const end = info.end.getTime() - info.start.getTime() <= 30 * 60000 ? new Date(info.start.getTime() + 3600000) : info.end;
    onAdd({ date, startTime: hhmm(info.start), endTime: localDateKey(end) === date ? hhmm(end) : '23:59' });
  };

  const onChange = async (info: EventChangeInfo, what: 'move' | 'resize') => {
    const obj = (info.event.extendedProps as { obj: AppObject }).obj;
    const ev = info.event;
    if (!ev.start) return info.revert();
    const ok = await onMove(obj, timePatch(obj.type, { start: ev.start, end: ev.end, allDay: ev.allDay }), what);
    if (!ok) info.revert();
  };

  const cells = useMemo(() => buildMonthCells(pickerYear, pickerMonth), [pickerYear, pickerMonth]);
  const todayKey = localDateKey(new Date());
  const activeKey = localDateKey(focusDate);

  return (
    <div className={styles.root}>
      <div className={styles.headerBand}>
        {headerTop}
        <div className={styles.toolbar}>
          <div className={styles.nav}>
            <button type="button" className={styles.todayBtn} onClick={() => controller.today()}>
              Hôm nay
            </button>
            <div className={styles.arrowCluster}>
              <button type="button" className={styles.iconBtn} aria-label="Trước" title="Trước" onClick={() => controller.prev()}>
                <ChevronLeft size={17} />
              </button>
              <button type="button" className={styles.iconBtn} aria-label="Sau" title="Sau" onClick={() => controller.next()}>
                <ChevronRight size={17} />
              </button>
            </div>
            <span ref={titleAnchorRef} className={styles.titleWrap}>
              <button
                type="button"
                className={`${styles.titleBtn} ${pickerOpen ? styles.titleBtnOpen : ''}`}
                aria-expanded={pickerOpen}
                aria-haspopup="dialog"
                onClick={togglePicker}
                title="Chọn ngày"
              >
                <span aria-live="polite">{capitalize(controller.view?.title ?? '')}</span>
                <ChevronDown size={15} className={pickerOpen ? styles.caretOpen : ''} aria-hidden="true" />
              </button>
            </span>
          </div>
          <div className={styles.right}>
            <div className={styles.filters} role="group" aria-label="Hiện trên lịch">
              {FILTERS.map((f) => (
                <button
                  key={f.kind}
                  type="button"
                  className={`${styles.filterBtn} ${shown[f.kind] ? styles.filterOn : ''}`}
                  aria-pressed={shown[f.kind]}
                  onClick={() => setShown((s) => ({ ...s, [f.kind]: !s[f.kind] }))}
                >
                  <i className={`${styles.swatch} ${styles[`swatch_${f.kind}`]}`} aria-hidden="true" />
                  {f.label}
                </button>
              ))}
            </div>
            {tools}
            <div className={styles.views} role="group" aria-label="Cách xem lịch">
              {VIEWS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className={`${styles.viewBtn} ${view === v.id ? styles.viewOn : ''}`}
                  aria-pressed={view === v.id}
                  onClick={() => switchView(v.id)}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className={styles.calViewport}>
        <div className={styles.cal}>
          {!view ? (
            <Skeleton height="100%" />
          ) : (
            <FullCalendar
              controller={controller}
              plugins={[themePlugin, dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
              locale={viLocale}
              initialView={view}
              views={{ agenda: { type: 'list', duration: { days: 30 } } }}
              headerToolbar={false}
              height="100%"
              events={events}
              firstDay={1}
              nowIndicator
              allDaySlot
              allDayText="Cả ngày"
              slotDuration="00:30:00"
              scrollTime={scrollTime}
              slotHeaderFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
              eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
              defaultTimedEventDuration="00:30:00"
              dayMaxEvents={3}
              moreLinkText={(n: number) => `+${n} nữa`}
              noEventsContent="Không có gì trong khoảng này"
              selectable={!!onAdd}
              selectMirror
              editable
              eventContent={renderEvent}
              eventClick={onEventClick}
              select={onSelect}
              datesSet={(info: DatesSetInfo) => {
                setFocusDate(info.view.currentStart);
                onRangeChange?.({ from: info.start.toISOString(), to: info.end.toISOString() });
              }}
              eventDrop={(info) => void onChange(info, 'move')}
              eventResize={(info) => void onChange(info, 'resize')}
            />
          )}
        </div>
      </div>

      {pickerOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Chọn ngày trên lịch"
            data-calendar-popover="true"
            className={styles.datePopover}
            style={{
              width: Math.min(POPOVER_W, typeof window !== 'undefined' ? window.innerWidth - 20 : POPOVER_W),
              top: pickerPos.top,
              left: pickerPos.left,
            }}
          >
            <div className={styles.popHeader}>
              <span className={styles.popMonthTitle}>
                Tháng {pickerMonth + 1}, {pickerYear}
              </span>
              <span className={styles.popNav}>
                <button type="button" className={styles.popNavBtn} aria-label="Tháng trước" onClick={() => shiftPickerMonth(-1)}>
                  <ChevronLeft size={15} />
                </button>
                <button type="button" className={styles.popNavBtn} aria-label="Tháng sau" onClick={() => shiftPickerMonth(1)}>
                  <ChevronRight size={15} />
                </button>
              </span>
            </div>

            <div className={styles.popWeekdays} aria-hidden="true">
              {WEEKDAYS.map((w) => (
                <span key={w} className={styles.popWeekday}>
                  {w}
                </span>
              ))}
            </div>

            <div className={styles.popDaysGrid}>
              {cells.map((c) => {
                const isSelected = c.key === activeKey;
                const isToday = c.key === todayKey;
                return (
                  <button
                    key={c.key}
                    type="button"
                    className={`${styles.popDayBtn} ${c.outside ? styles.popDayOutside : ''} ${isToday ? styles.popDayToday : ''} ${
                      isSelected ? styles.popDaySelected : ''
                    }`}
                    onClick={() => {
                      controller.gotoDate(c.key);
                      setPickerOpen(false);
                    }}
                  >
                    {c.day}
                  </button>
                );
              })}
            </div>

            <div className={styles.popFooter}>
              <button
                type="button"
                className={styles.popTodayBtn}
                onClick={() => {
                  controller.today();
                  setPickerOpen(false);
                }}
              >
                Về hôm nay
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
