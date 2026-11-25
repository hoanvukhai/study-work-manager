'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Timer } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { featureOn } from '@/lib/features';
import { useScope } from '@/lib/scope-context';
import { formatClock, useFocus } from './FocusProvider';
import FocusTargetSelect from './FocusTargetSelect';
import styles from './FocusButton.module.css';

/** Bảng nhỏ khi phiên đang chạy: tạm dừng, kết thúc, chọn việc đang làm, sang trang quản lý. Chỉ tải danh sách việc khi mở. */
function FocusPanel({ onClose }: { onClose: () => void }) {
  const { spaceId, href } = useScope();
  const f = useFocus();
  const modeText = !f.running ? 'Đang tạm dừng' : f.mode === 'focus' ? 'Đang tập trung' : 'Nghỉ giải lao';

  return (
    <div className={styles.pop} role="dialog" aria-label="Đồng hồ tập trung">
      <div className={styles.clock} role="timer" aria-live="off">
        {formatClock(f.secondsLeft)}
      </div>
      <div className={styles.mode}>{modeText}</div>
      <div className={styles.row}>
        {f.running ? (
          <Button variant="outline" size="sm" onClick={f.pause}>
            Tạm dừng
          </Button>
        ) : (
          <Button variant="primary" size="sm" onClick={() => f.start(spaceId)}>
            Tiếp tục
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={async () => {
            await f.finishEarly();
            onClose();
          }}
        >
          {f.mode === 'focus' ? 'Kết thúc' : 'Bỏ qua nghỉ'}
        </Button>
      </div>
      <label className={styles.field}>
        Đang học / làm gì? (không bắt buộc)
        <FocusTargetSelect className={styles.select} value={f.objectId} onChange={f.setObjectId} ariaLabel="Đang học hoặc làm gì" />
      </label>
      <Link href={href('/calendar?view=focus', { spaceId: f.startedInSpace ?? spaceId })} className={styles.manage} onClick={onClose}>
        Quản lý →
      </Link>
    </div>
  );
}

/**
 * Nút đồng hồ Tập trung trên thanh trên (plan/12 9.A). Chỉ hiện ở trong Không gian đã bật Tập trung.
 * Khi `onlyWhenActive` bật (trên `SpaceTopBar`): chỉ hiện viên thuốc đếm ngược khi phiên đang chạy;
 * nút bắt đầu khi nghỉ nằm ở cuối `SpaceRail`.
 */
export default function FocusButton({ className, onlyWhenActive = false }: { className: string; onlyWhenActive?: boolean }) {
  const { space, spaceId, level } = useScope();
  const f = useFocus();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const shown = level === 'inside' && !!space && featureOn(space.settings, 'enableFocus') && (!onlyWhenActive || f.active);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Hết phiên hoặc kết thúc thì đóng bảng
  useEffect(() => {
    if (!f.active) setOpen(false);
  }, [f.active]);

  if (!shown) return null;

  const clock = formatClock(f.secondsLeft);
  const label = f.active ? `Đồng hồ tập trung ${clock}` : 'Bắt đầu tập trung';
  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        type="button"
        className={`${className} ${styles.trigger} ${f.active ? styles.triggerActive : ''} ${f.active && f.mode === 'break' ? styles.triggerBreak : ''}`}
        aria-label={label}
        aria-expanded={f.active ? open : undefined}
        title={f.active ? 'Đồng hồ tập trung đang chạy. Bấm để mở bảng.' : 'Bắt đầu tập trung (đồng hồ chạy ngay)'}
        onClick={() => {
          if (!f.active) f.start(spaceId);
          else setOpen((o) => !o);
        }}
      >
        <Timer size={18} />
        {f.active && <span>{clock}</span>}
      </button>
      {open && f.active && <FocusPanel onClose={() => setOpen(false)} />}
    </div>
  );
}
