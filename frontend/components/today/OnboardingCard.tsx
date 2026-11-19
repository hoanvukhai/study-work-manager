'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, useToast } from '@/components/ui';
import { createSpaceFromTemplate } from '@/lib/spaces-api';
import { useQueryClient } from '@tanstack/react-query';
import styles from '@/components/shared/Shared.module.css';

export const ONBOARDING_KEY = 'onboarding:v2';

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

/** Lần đầu vào Tổng quan: giới thiệu ngắn ba phần chính và cho tạo ngay Không gian mẫu. */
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
      router.push(`/?space=${space.id}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không tạo được Không gian mẫu');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={styles.onboarding} aria-label="Làm quen">
      <h3 className={styles.pendingTitle}>Làm quen trong 30 giây</h3>
      <ol className={styles.onboardingSteps}>
        <li>
          <strong>Trang chủ</strong> (nơi bạn đang đứng) gom việc, lịch và thẻ cần ôn từ mọi Không gian.
        </li>
        <li>
          <strong>Không gian</strong> là một dự án hoặc một chủ đề: bấm vào để vào trong, xem Tổng quan, Việc, Ghi chú, Lịch của riêng nó. Mỗi mục thuộc đúng một Không gian.
        </li>
        <li>
          <strong>Tính năng</strong> (Mốc, Ôn tập, Tập trung) bật riêng cho từng Không gian ở ⚙ Cài đặt Không gian. Dòng «Câu hỏi :: Trả lời» trong ghi chú tự thành thẻ ôn khi bật Ôn tập.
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
