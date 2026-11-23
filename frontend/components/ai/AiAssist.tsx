'use client';

import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button, useToast } from '@/components/ui';
import { aiWeeklySummary, getAiStatus } from '@/lib/extras-api';
import styles from '@/components/shared/Shared.module.css';

const AI_NOTICE_KEY = 'ai:notice-seen';

/** Trạng thái AI (bật/tắt, số lượt còn lại). Tắt thì mọi nút AI bị ẩn. */
export function useAiStatus() {
  return useQuery({ queryKey: ['ai', 'status'], queryFn: getAiStatus, staleTime: 60000, retry: false });
}

/** Thông báo lần đầu: nội dung nào được gửi đi. Trả false nếu người dùng không đồng ý. */
export function confirmFirstUse(provider: string | null): boolean {
  try {
    if (localStorage.getItem(AI_NOTICE_KEY)) return true;
    const ok = window.confirm(`Nội dung bạn chọn sẽ được gửi tới dịch vụ AI (${provider ?? 'bên thứ ba'}) để tạo gợi ý. Không có gì được lưu nếu bạn không bấm Lưu. Tiếp tục?`);
    if (ok) localStorage.setItem(AI_NOTICE_KEY, '1');
    return ok;
  } catch {
    return true;
  }
}

/** ✨ Tóm tắt tuần (Báo cáo tuần). */
export function AiWeeklySummary({ offset }: { offset: number }) {
  const toast = useToast();
  const { data: st } = useAiStatus();
  const [text, setText] = useState('');
  const ask = useMutation({
    mutationFn: () => aiWeeklySummary(offset),
    onSuccess: (r) => setText(r.paragraph),
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Không lấy được tóm tắt'),
  });
  if (!st?.enabled) return null;
  return (
    <div className={styles.section}>
      <div className={styles.sectionHead}>
        <h4 className={styles.sectionTitle}>Tóm tắt tuần bằng AI</h4>
        <Button size="sm" variant="outline" loading={ask.isPending} disabled={st.remainingToday <= 0} onClick={() => confirmFirstUse(st.provider) && ask.mutate()}>
          Tóm tắt
        </Button>
      </div>
      {text ? <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6 }}>{text}</p> : <p className={styles.emptyHint}>Chỉ số liệu của tuần được gửi đi, không gửi nội dung hay tiêu đề.</p>}
    </div>
  );
}
