'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useUpdateWithUndo } from '@/hooks/useObjects';
import StepsCard from '@/components/objects/StepsCard';
import type { AppObject } from '@/lib/objects-api';
import type { StepItem } from '@/lib/steps';
import StepsChip from './StepsChip';
import styles from './TaskStepsMenu.module.css';

const GAP = 6;
const MARGIN = 8;
const WIDTH = 340;

type Pos = { left: number; width: number; maxHeight: number; top?: number; bottom?: number };

/**
 * Các bước của một việc ngay ở Danh sách (QD-80): bấm nhãn x/y mở khung nổi (dropdown) ngay dưới nhãn, danh sách không xê dịch.
 * Cùng khối «Các bước» với khung chi tiết: mở ra là chế độ tick (bấm đâu trên dòng cũng tick) để xem nhanh, tick nhanh;
 * nút gạt ☑ | ✎ ở đầu khung để sang chế độ sửa cả khối (sửa chữ, đổi thứ tự, xoá, thêm).
 * Bấm ra ngoài hoặc Esc thì đóng (đang sửa thì Esc về chế độ tick trước); mở lại luôn ở chế độ tick.
 * Mỗi lần đổi lưu ngay, hiện ngay không chờ máy chủ, có Hoàn tác (↶, Ctrl+Z).
 * Khung nằm ngoài danh sách (portal, vị trí cố định) như menu ⋯, nên không bị khung cuộn cắt.
 */
export default function TaskStepsMenu({
  task,
  disabled = false,
  onFinish,
}: {
  task: AppObject;
  /** Đang «Chọn nhiều»: nhãn chỉ để xem. */
  disabled?: boolean;
  /** Có thì khi xong mọi bước hiện «Đánh dấu xong việc». */
  onFinish?: () => void;
}) {
  const update = useUpdateWithUndo();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<Pos | null>(null);
  const anchorRef = useRef<HTMLSpanElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  // Các bước đang hiện: đổi ngay khi bấm. Còn lần lưu chưa xong thì không lấy bản của máy chủ (tránh nháy về bản cũ).
  const [steps, setSteps] = useState<StepItem[]>(task.steps ?? []);
  const pending = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const serverSig = JSON.stringify(task.steps ?? []);
  useEffect(() => {
    if (pending.current === 0) setSteps(task.steps ?? []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverSig]);

  const change = (next: StepItem[]) => {
    const prev = steps;
    setSteps(next);
    pending.current += 1;
    // Lưu lần lượt theo thứ tự bấm; Hoàn tác trả đúng về bản ngay trước lần đổi này
    queue.current = queue.current.then(async () => {
      const ok = await update({ ...task, steps: prev }, { steps: next }).catch(() => false);
      pending.current -= 1;
      if (!ok) setSteps(prev);
    });
  };

  /** Đặt khung ngay dưới nhãn, canh phải theo nhãn; thiếu chỗ bên dưới thì mở lên trên (khung lớn dần lên trên). */
  const place = useCallback(() => {
    const r = anchorRef.current?.getBoundingClientRect();
    if (!r) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(WIDTH, vw - 2 * MARGIN);
    const left = Math.max(MARGIN, Math.min(r.right - width, vw - width - MARGIN));
    const below = vh - r.bottom - GAP - MARGIN;
    const above = r.top - GAP - MARGIN;
    setPos(
      below < 240 && above > below
        ? { left, width, bottom: vh - r.top + GAP, maxHeight: above }
        : { left, width, top: r.bottom + GAP, maxHeight: below },
    );
  }, []);

  const close = useCallback((refocus: boolean) => {
    // Bỏ chọn ô đang gõ trước khi gỡ khung: lưu nốt chữ đang sửa, và không gỡ một ô đang được chọn
    const el = document.activeElement;
    if (el instanceof HTMLElement && popRef.current?.contains(el)) el.blur();
    setOpen(false);
    setPos(null);
    if (refocus) anchorRef.current?.querySelector('button')?.focus();
  }, []);

  // Khung chỉ hiện khi đã có vị trí, nên không bao giờ nháy ở chỗ sai
  useEffect(() => {
    if (open) place();
  }, [open, place]);

  // Vừa mở: đưa con trỏ vào khung để Esc, Tab dùng được ngay
  const shown = open && pos !== null;
  useEffect(() => {
    if (shown) popRef.current?.focus({ preventScroll: true });
  }, [shown]);

  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      const t = e.target as Node;
      if (popRef.current?.contains(t) || anchorRef.current?.contains(t)) return;
      close(false);
    };
    // Cuộn trang, đổi cỡ cửa sổ: khung đi theo nhãn. Không đóng: trên điện thoại bàn phím hiện ra làm cửa sổ đổi cỡ khi đang gõ.
    const follow = (e: Event) => {
      if (e.target instanceof Node && popRef.current?.contains(e.target)) return;
      place();
    };
    document.addEventListener('pointerdown', outside);
    window.addEventListener('scroll', follow, true);
    window.addEventListener('resize', follow);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('scroll', follow, true);
      window.removeEventListener('resize', follow);
    };
  }, [open, close, place]);

  const done = steps.filter((s) => s.done).length;

  return (
    <span ref={anchorRef} className={styles.anchor}>
      <StepsChip steps={steps} expanded={open} onClick={disabled ? undefined : () => (open ? close(false) : setOpen(true))} />
      {open &&
        pos &&
        createPortal(
          <div
            ref={popRef}
            role="dialog"
            aria-label={`Các bước của «${task.title}»`}
            tabIndex={-1}
            className={styles.pop}
            style={{ left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxHeight }}
            onKeyDown={(e) => {
              // Đang sửa thì khối Các bước đã dùng Esc để về chế độ tick (không tới đây); còn lại Esc là đóng khung
              if (e.key === 'Escape') {
                e.stopPropagation();
                close(true);
              }
            }}
          >
            <StepsCard
              steps={steps}
              onChange={change}
              onFinish={
                onFinish &&
                (() => {
                  close(false);
                  onFinish();
                })
              }
              header={
                <>
                  <span className={styles.title}>Các bước</span>
                  {steps.length > 0 && (
                    <span className={`${styles.count} ${done === steps.length ? styles.countDone : ''}`}>
                      {done}/{steps.length}
                    </span>
                  )}
                </>
              }
            />
          </div>,
          document.body,
        )}
    </span>
  );
}
