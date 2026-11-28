'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CalendarClock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { acceptScheduleBlocks, getScheduleSuggestions, ScheduleResult } from '@/lib/extras-api';
import styles from '@/components/shared/Shared.module.css';

const when = (iso: string) =>
  new Date(iso).toLocaleString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });
const mins = (a: string, b: string) => Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000);

/** B4: gợi ý khung giờ làm cho các việc có ước lượng của Không gian này; người dùng nhận từng khối hoặc tất cả. */
/**
 * `inDialog` (QD-64): đặt trong hộp «Gợi ý xếp lịch» mở từ nút trên thanh của lịch: tự gợi ý ngay khi mở, không lặp tên
 * (hộp đã có), nhận xong thì gọi `onDone` để đóng hộp.
 */
export default function ScheduleSuggestions({ spaceId, inDialog, onDone }: { spaceId?: string; inDialog?: boolean; onDone?: () => void }) {
  const toast = useToast();
  const qc = useQueryClient();
  const [result, setResult] = useState<ScheduleResult | null>(null);
  const [picked, setPicked] = useState<Set<number>>(new Set());

  const load = useMutation({
    mutationFn: () => getScheduleSuggestions(7, spaceId),
    onSuccess: (r) => {
      setResult(r);
      setPicked(new Set(r.blocks.map((_, i) => i)));
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Không lấy được gợi ý'),
  });
  const accept = useMutation({
    mutationFn: (indexes: number[]) => acceptScheduleBlocks(indexes.map((i) => ({ taskId: result!.blocks[i].taskId, start: result!.blocks[i].start, end: result!.blocks[i].end }))),
    onSuccess: (r) => {
      toast.success(`Đã đặt ${r.created.length} khối giờ vào lịch`);
      setResult(null);
      for (const k of [['calendar'], ['objects'], ['dashboard'], ['planning']]) qc.invalidateQueries({ queryKey: k });
      onDone?.();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Không đặt được lịch'),
  });

  // Trong hộp: người dùng vừa bấm «Gợi ý xếp lịch» nên gợi ý luôn, không bắt bấm thêm lần nữa
  const started = useRef(false);
  useEffect(() => {
    if (inDialog && !started.current) {
      started.current = true;
      load.mutate();
    }
  }, [inDialog, load]);

  return (
    <div className={styles.section} style={{ marginBottom: inDialog ? 0 : 12 }}>
      <div className={styles.sectionHead}>
        {!inDialog && (
          <h4 className={styles.sectionTitle}>
            <CalendarClock size={14} style={{ verticalAlign: '-2px' }} /> Gợi ý xếp lịch
          </h4>
        )}
        <Button size="sm" variant="outline" onClick={() => load.mutate()} loading={load.isPending}>
          {inDialog && result ? 'Gợi ý lại' : 'Gợi ý cho 7 ngày tới'}
        </Button>
      </div>
      {!result && <p className={styles.emptyHint}>Hệ thống tìm chỗ trống trong lịch (08:00–22:00) để đặt các việc có ước lượng thời gian, trước hạn chót của chúng.</p>}
      {result && (
        <>
          {result.blocks.length === 0 && <p className={styles.emptyHint}>Không có việc nào cần xếp (cần việc chưa xong, có ước lượng thời gian, không bị chặn).</p>}
          <ul className={styles.spawnList}>
            {result.blocks.map((b, i) => (
              <li key={`${b.taskId}-${b.start}`} className={styles.spawnItem}>
                <input
                  type="checkbox"
                  checked={picked.has(i)}
                  aria-label={`Chọn khối ${b.title}`}
                  onChange={() =>
                    setPicked((cur) => {
                      const n = new Set(cur);
                      if (n.has(i)) n.delete(i);
                      else n.add(i);
                      return n;
                    })
                  }
                />
                <span style={{ flex: 1 }}>
                  <strong>{b.title}</strong> · {when(b.start)} ({mins(b.start, b.end)} phút)
                  <span className={styles.spawnMeta}> — {b.reason}</span>
                </span>
              </li>
            ))}
          </ul>
          {result.unplaced.length > 0 && (
            <p className={styles.emptyHint}>
              Chưa xếp được: {result.unplaced.map((u) => `${u.title} (còn ${u.minutesLeft} phút — ${u.reason})`).join('; ')}
            </p>
          )}
          {result.blocks.length > 0 && (
            <div className={styles.footerLeft}>
              <Button size="sm" onClick={() => accept.mutate(Array.from(picked))} disabled={picked.size === 0} loading={accept.isPending}>
                Nhận {picked.size} khối
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setResult(null)}>
                Bỏ
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
