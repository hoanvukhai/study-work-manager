'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, useToast } from '@/components/ui';
import { createSpaceFromTemplate } from '@/lib/spaces-api';
import { useQueryClient } from '@tanstack/react-query';
import { APP_NAME } from '@/lib/brand';
import styles from './Loop.module.css';

export const ONBOARDING_KEY = 'onboarding:v1';

function read(): string | null {
  try {
    return localStorage.getItem(ONBOARDING_KEY);
  } catch {
    return null;
  }
}
function write(value: string) {
  try {
    localStorage.setItem(ONBOARDING_KEY, value);
  } catch {
    /* localStorage có thể bị chặn */
  }
}

/** Xoá cờ "đã xem" để hướng dẫn hiện lại (dùng ở trang Hồ sơ). */
export function resetOnboarding() {
  try {
    localStorage.removeItem(ONBOARDING_KEY);
  } catch {
    /* bỏ qua */
  }
}

/** A6: lần đầu vào Tổng quan, giải thích vòng Tri–Hành trong 3 bước và cho tạo ngay Không gian mẫu. */
export default function OnboardingCard() {
  const router = useRouter();
  const toast = useToast();
  const qc = useQueryClient();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setVisible(read() === null);
  }, []);
  if (!visible) return null;

  const hide = (forever: boolean) => {
    if (forever) write('done');
    setVisible(false);
  };

  const makeSample = async () => {
    setBusy(true);
    try {
      const space = await createSpaceFromTemplate({ templateId: 'skill' });
      write('done');
      qc.invalidateQueries({ queryKey: ['spaces'] });
      qc.invalidateQueries({ queryKey: ['objects'] });
      toast.success('Đã tạo Không gian «Học một kỹ năng mới» — mở ghi chú Lộ trình để bắt đầu');
      setVisible(false);
      router.push(`/spaces/${space.id}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không tạo được Không gian mẫu');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={styles.onboarding} aria-label={`Làm quen với ${APP_NAME}`}>
      <h3 className={styles.pendingTitle}>Làm quen với {APP_NAME} trong 30 giây</h3>
      <ol className={styles.onboardingSteps}>
        <li>
          <strong>Ghi chú → Tạo việc.</strong> Bôi đen một dòng trong ghi chú rồi bấm «＋ Tạo việc» để biến kiến thức thành hành động.
        </li>
        <li>
          <strong>Xong việc → Đúc kết.</strong> Hệ thống hỏi «Bạn rút ra gì?» và ghi bài học vào chính ghi chú đã sinh ra việc đó.
        </li>
        <li>
          <strong>Ôn đúng lúc.</strong> Dòng «Câu hỏi :: Trả lời» thành thẻ ôn, và được nhắc trước khi bạn làm việc liên quan.
        </li>
      </ol>
      <div className={styles.footerLeft} style={{ flexWrap: 'wrap' }}>
        <Button size="sm" onClick={makeSample} loading={busy}>
          Tạo Không gian mẫu «Học một kỹ năng mới»
        </Button>
        <Button size="sm" variant="ghost" onClick={() => hide(false)}>
          Để sau
        </Button>
        <Button size="sm" variant="ghost" onClick={() => hide(true)}>
          Không hiện lại
        </Button>
      </div>
    </section>
  );
}
