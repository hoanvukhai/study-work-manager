'use client';

import type { AppObject } from '@/lib/objects-api';
import { useCaptureOptional } from './CaptureProvider';

/** Giá trị của lựa chọn «＋ Thêm mốc…» trong các ô chọn mốc (QD-82). */
export const NEW_MILESTONE = '__new_milestone__';

/**
 * «＋ Thêm mốc…» ngay trong ô chọn mốc (dòng thêm việc, khung chỉnh sửa, chọn nhiều, Bảng tính; QD-82): mở hộp «Mốc mới»,
 * thêm xong thì gọi `then` với mốc vừa tạo để gắn luôn. Trả về null khi không thêm được (ngoài Không gian, không có hộp thêm).
 */
export function useNewMilestone(spaceId?: string | null): ((then: (milestone: AppObject) => void) => void) | null {
  const capture = useCaptureOptional();
  if (!capture || !spaceId) return null;
  return (then) => capture.open({ type: 'TASK', kind: 'MILESTONE', spaceId, onCreated: then });
}
