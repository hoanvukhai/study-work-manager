'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Check, ChevronDown, Clock } from 'lucide-react';
import { useNotificationSettings, useUpdateNotificationSettings } from '@/hooks/useNotifications';
import { useToast } from '@/components/ui/Toast';
import { parseTime } from '@/lib/datetime';
import type { NotificationSettings } from '@/lib/notifications-api';
import profileStyles from '@/components/settings/Profile.module.css';
import styles from './Notifications.module.css';
import { useAuth } from '@/lib/auth-context';
import VerifyEmailNotice from '@/components/auth/VerifyEmailNotice';

const REMIND_OPTIONS = [
  { value: 15, label: '15 phút' },
  { value: 60, label: '1 giờ' },
  { value: 180, label: '3 giờ' },
  { value: 1440, label: '1 ngày' },
  { value: 4320, label: '3 ngày' },
];

const TOGGLES: { key: keyof NotificationSettings; label: string }[] = [
  { key: 'enableDeadline', label: 'Việc sắp đến hạn' },
  { key: 'enableOverdue', label: 'Việc đã quá hạn' },
  { key: 'enableEvent', label: 'Sự kiện sắp diễn ra' },
  { key: 'enableDigest', label: 'Bản tin buổi sáng (07:00)' },
  { key: 'enableStudy', label: 'Đến lúc ôn tập' },
  { key: 'emailDigest', label: 'Gửi bản tin buổi sáng qua email (cần máy chủ đã cấu hình SMTP)' },
  { key: 'emailWeekly', label: 'Gửi nhắc tổng kết tuần qua email' },
];

const toTime = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
const fromTime = (value: string) => {
  const [h, m] = value.split(':').map(Number);
  return h * 60 + m;
};

export default function NotificationSettingsCard() {
  const { user } = useAuth();
  const { data: s } = useNotificationSettings();
  const update = useUpdateNotificationSettings();
  const toast = useToast();

  const [remindOpen, setRemindOpen] = useState(false);
  const remindRef = useRef<HTMLDivElement>(null);
  const [startText, setStartText] = useState('22:00');
  const [endText, setEndText] = useState('07:00');

  useEffect(() => {
    if (!s) return;
    setStartText(toTime(s.quietStartMinute));
    setEndText(toTime(s.quietEndMinute));
  }, [s]);

  useEffect(() => {
    if (!remindOpen) return;
    const onDown = (e: MouseEvent) => {
      if (remindRef.current && !remindRef.current.contains(e.target as Node)) setRemindOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setRemindOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [remindOpen]);

  const options = useMemo(() => {
    if (!s) return REMIND_OPTIONS;
    if (REMIND_OPTIONS.some((o) => o.value === s.remindBeforeMinutes)) return REMIND_OPTIONS;
    return [...REMIND_OPTIONS, { value: s.remindBeforeMinutes, label: `${s.remindBeforeMinutes} phút` }];
  }, [s]);

  const save = (patch: Partial<NotificationSettings>) =>
    update.mutate(patch, { onError: (e) => toast.error(e instanceof Error ? e.message : 'Không lưu được cài đặt') });

  const commitStart = () => {
    if (!s) return;
    const parsed = parseTime(startText);
    if (!parsed) {
      setStartText(toTime(s.quietStartMinute));
      return;
    }
    setStartText(parsed);
    const nextMin = fromTime(parsed);
    if (nextMin !== s.quietStartMinute) save({ quietStartMinute: nextMin });
  };

  const commitEnd = () => {
    if (!s) return;
    const parsed = parseTime(endText);
    if (!parsed) {
      setEndText(toTime(s.quietEndMinute));
      return;
    }
    setEndText(parsed);
    const nextMin = fromTime(parsed);
    if (nextMin !== s.quietEndMinute) save({ quietEndMinute: nextMin });
  };

  const currentRemindLabel = s
    ? options.find((o) => o.value === s.remindBeforeMinutes)?.label ?? `${s.remindBeforeMinutes} phút`
    : '';

  return (
    <div className={profileStyles.card}>
      <div className={profileStyles.cardHeader}>
        <Bell size={18} style={{ color: 'var(--primary-blue)' }} />
        <h2 className={profileStyles.cardTitle}>Thông báo</h2>
      </div>

      {!s ? (
        <div className={styles.rowHint}>Đang tải...</div>
      ) : (
        <div className={styles.settingsGrid}>
          <div className={styles.row}>
            <div>
              <div className={styles.rowLabel}>Nhắc trước khi đến hạn</div>
              <div className={styles.rowHint}>Áp dụng cho việc có hạn chót và sự kiện</div>
            </div>
            <div className={profileStyles.pickerWrap} ref={remindRef}>
              <button
                type="button"
                className={profileStyles.pickerTrigger}
                aria-label="Nhắc trước khi đến hạn"
                aria-haspopup="menu"
                aria-expanded={remindOpen}
                onClick={() => setRemindOpen((v) => !v)}
              >
                <span className={profileStyles.pickerLabel}>{currentRemindLabel}</span>
                <ChevronDown size={14} className={profileStyles.pickerCaret} />
              </button>
              {remindOpen && (
                <div className={profileStyles.pickerPopover} role="menu" aria-label="Chọn thời gian nhắc trước">
                  {options.map((o) => {
                    const checked = o.value === s.remindBeforeMinutes;
                    return (
                      <button
                        key={o.value}
                        type="button"
                        role="menuitemradio"
                        aria-checked={checked}
                        className={`${profileStyles.pickerOption} ${checked ? profileStyles.pickerOptionActive : ''}`}
                        onClick={() => {
                          save({ remindBeforeMinutes: o.value });
                          setRemindOpen(false);
                        }}
                      >
                        <span className={profileStyles.pickerOptionName}>{o.label}</span>
                        {checked && <Check size={14} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className={styles.checks}>
            {TOGGLES.map((t) => (
              <label key={t.key} className={styles.check}>
                <input type="checkbox" checked={Boolean(s[t.key])} onChange={(e) => save({ [t.key]: e.target.checked })} />
                {t.label}
              </label>
            ))}
          </div>
          {user?.emailVerified === false && (
            <div className={styles.rowHint}>
              Thư qua email chỉ gửi tới địa chỉ đã xác thực.
              <VerifyEmailNotice variant="inline" />
            </div>
          )}

          <div className={styles.row}>
            <label className={styles.check}>
              <input type="checkbox" checked={s.quietHoursEnabled} onChange={(e) => save({ quietHoursEnabled: e.target.checked })} />
              Giờ yên lặng (không tạo thông báo mới)
            </label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <label className={`${profileStyles.timeField} ${!s.quietHoursEnabled ? profileStyles.timeFieldDisabled : ''}`}>
                <Clock size={13} className={profileStyles.timeIcon} />
                <input
                  type="text"
                  inputMode="numeric"
                  className={profileStyles.timeInput}
                  disabled={!s.quietHoursEnabled}
                  aria-label="Giờ bắt đầu yên lặng"
                  placeholder="22:00"
                  value={startText}
                  onChange={(e) => setStartText(e.target.value)}
                  onBlur={commitStart}
                  onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget.blur(), e.preventDefault())}
                />
              </label>
              <span className={styles.rowHint}>đến</span>
              <label className={`${profileStyles.timeField} ${!s.quietHoursEnabled ? profileStyles.timeFieldDisabled : ''}`}>
                <Clock size={13} className={profileStyles.timeIcon} />
                <input
                  type="text"
                  inputMode="numeric"
                  className={profileStyles.timeInput}
                  disabled={!s.quietHoursEnabled}
                  aria-label="Giờ kết thúc yên lặng"
                  placeholder="07:00"
                  value={endText}
                  onChange={(e) => setEndText(e.target.value)}
                  onBlur={commitEnd}
                  onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget.blur(), e.preventDefault())}
                />
              </label>
            </div>
          </div>
          <div className={styles.rowHint}>
            Giờ theo định dạng 24 giờ (VD: 22:00 đến 07:00, múi giờ Việt Nam). Thông báo bị bỏ lỡ trong giờ yên lặng sẽ được tạo ngay khi hết giờ yên lặng nếu vẫn còn phù hợp.
          </div>
        </div>
      )}
    </div>
  );
}
