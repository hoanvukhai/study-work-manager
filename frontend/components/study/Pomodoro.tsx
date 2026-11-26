'use client';

import React from 'react';
import { Pause, Play, Square, Target, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useScope } from '@/lib/scope-context';
import { FOCUS_OPTIONS, formatClock as format, useFocus } from './FocusProvider';
import FocusTargetSelect from './FocusTargetSelect';
import styles from './FocusPage.module.css';

const RING_R = 104;
const RING_C = 2 * Math.PI * RING_R;
const BREAK_SECONDS = 5 * 60;

export default function Pomodoro() {
  const { spaceId } = useScope();
  const f = useFocus();
  const { mode, secondsLeft, running, focusMinutes, objectId, pristine } = f;

  const totalSeconds = mode === 'focus' ? focusMinutes * 60 : BREAK_SECONDS;
  const ratio = totalSeconds > 0 ? Math.min(1, Math.max(0, secondsLeft / totalSeconds)) : 1;
  const dashOffset = RING_C * (1 - ratio);

  const stateText =
    mode === 'break'
      ? running
        ? 'Nghỉ giải lao'
        : 'Sẵn sàng nghỉ 5 phút'
      : running
        ? 'Đang tập trung'
        : pristine
          ? 'Sẵn sàng'
          : 'Đang tạm dừng';

  return (
    <section
      className={`${styles.timerCard} ${running && mode === 'focus' ? styles.timerCardRunning : ''} ${mode === 'break' ? styles.timerCardBreak : ''}`}
      aria-label="Đồng hồ tập trung"
    >
      <div className={styles.timerHead}>
        <span className={`${styles.modeBadge} ${mode === 'break' ? styles.modeBadgeBreak : ''}`}>
          <span className={`${styles.modeDot} ${running ? styles.modeDotPulse : ''}`} aria-hidden="true" />
          {mode === 'focus' ? 'Phiên tập trung' : 'Nghỉ giải lao'}
        </span>

        <label className={styles.soundToggle}>
          <input
            type="checkbox"
            className={styles.soundCheck}
            checked={f.soundEnabled}
            onChange={(e) => f.setSoundEnabled(e.target.checked)}
          />
          {f.soundEnabled ? <Volume2 size={14} aria-hidden="true" /> : <VolumeX size={14} aria-hidden="true" />}
          <span>Âm báo</span>
        </label>
      </div>

      <div className={styles.timerBody}>
        <div className={styles.presets} role="group" aria-label="Thời lượng tập trung">
          {FOCUS_OPTIONS.map((m) => (
            <button
              key={m}
              type="button"
              disabled={running}
              aria-pressed={focusMinutes === m}
              className={`${styles.presetBtn} ${focusMinutes === m ? styles.presetActive : ''}`}
              onClick={() => f.changeFocus(m)}
            >
              {m} phút
            </button>
          ))}
        </div>

        <div className={styles.ringWrap}>
          <svg className={styles.ringSvg} viewBox="0 0 236 236" aria-hidden="true">
            <circle className={styles.ringTrack} cx="118" cy="118" r={RING_R} />
            <circle
              className={`${styles.ringProgress} ${mode === 'break' ? styles.ringProgressBreak : ''}`}
              cx="118"
              cy="118"
              r={RING_R}
              strokeDasharray={RING_C}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <div className={styles.ringCenter}>
            <div className={styles.clockState}>{stateText}</div>
            <div className={`${styles.clock} ${mode === 'break' ? styles.clockBreak : ''}`} role="timer" aria-live="off">
              {format(secondsLeft)}
            </div>
            <div className={styles.clockSub}>{mode === 'focus' ? `Mục tiêu ${focusMinutes} phút` : 'Nghỉ ngắn 5 phút'}</div>
          </div>
        </div>

        <div className={styles.controls}>
          {!running ? (
            <Button variant="primary" size="lg" className={styles.primaryAction} onClick={() => f.start(spaceId)}>
              <Play size={16} aria-hidden="true" />
              {pristine ? 'Bắt đầu' : 'Tiếp tục'}
            </Button>
          ) : (
            <Button variant="outline" size="lg" className={styles.primaryAction} onClick={f.pause}>
              <Pause size={16} aria-hidden="true" />
              Tạm dừng
            </Button>
          )}
          {!pristine && (
            <Button variant="ghost" className={styles.secondaryAction} onClick={f.finishEarly}>
              <Square size={14} aria-hidden="true" />
              {mode === 'focus' ? 'Kết thúc & ghi thời gian' : 'Bỏ qua nghỉ'}
            </Button>
          )}
        </div>
      </div>

      <div className={styles.targetFoot}>
        <label className={styles.targetLabel}>
          <span className={styles.targetTitle}>
            <Target size={14} aria-hidden="true" />
            Đang học / làm gì? (không bắt buộc)
          </span>
          <FocusTargetSelect className={styles.targetSelect} value={objectId} onChange={f.setObjectId} />
        </label>
        <div className={styles.footHint}>Đồng hồ vẫn tiếp tục chạy khi bạn chuyển sang trang khác hoặc tải lại trình duyệt.</div>
      </div>
    </section>
  );
}
