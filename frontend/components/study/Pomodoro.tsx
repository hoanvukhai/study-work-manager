'use client';

import React from 'react';
import { Timer } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useScope } from '@/lib/scope-context';
import { FOCUS_OPTIONS, formatClock as format, useFocus } from './FocusProvider';
import FocusTargetSelect from './FocusTargetSelect';
import styles from './Study.module.css';

export default function Pomodoro() {
  const { spaceId } = useScope();
  const f = useFocus();
  const { mode, secondsLeft, running, focusMinutes, objectId, pristine } = f;

  return (
    <section className={styles.panel} aria-label="Đồng hồ tập trung">
      <div className={styles.panelTitle}>
        <Timer size={18} color="var(--primary-blue)" />
        Tập trung (Pomodoro)
      </div>

      <div className={`${styles.timer} ${mode === 'break' ? styles.timerBreak : ''}`} role="timer" aria-live="off">
        {format(secondsLeft)}
      </div>
      <div className={styles.timerMode}>{mode === 'focus' ? 'Đang tập trung' : 'Nghỉ giải lao'}</div>

      <div className={styles.controls}>
        {!running ? (
          <Button variant="primary" onClick={() => f.start(spaceId)}>
            {pristine ? 'Bắt đầu' : 'Tiếp tục'}
          </Button>
        ) : (
          <Button variant="outline" onClick={f.pause}>
            Tạm dừng
          </Button>
        )}
        {!pristine && (
          <Button variant="ghost" onClick={f.finishEarly}>
            {mode === 'focus' ? 'Kết thúc & ghi thời gian' : 'Bỏ qua nghỉ'}
          </Button>
        )}
      </div>

      <label className={styles.field}>
        Thời lượng tập trung
        <select
          className={styles.select}
          value={focusMinutes}
          disabled={running}
          onChange={(e) => f.changeFocus(Number(e.target.value))}
        >
          {FOCUS_OPTIONS.map((m) => (
            <option key={m} value={m}>
              {m} phút
            </option>
          ))}
        </select>
      </label>

      <label className={styles.field}>
        Đang học / làm gì? (không bắt buộc)
        <FocusTargetSelect className={styles.select} value={objectId} onChange={f.setObjectId} />
      </label>

      <label className={styles.soundToggle}>
        <input type="checkbox" checked={f.soundEnabled} onChange={(e) => f.setSoundEnabled(e.target.checked)} />
        <span>Âm báo</span>
      </label>

      <div className={styles.hint}>Đồng hồ vẫn chạy khi bạn sang trang khác hoặc tải lại trang.</div>
    </section>
  );
}
