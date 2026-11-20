import { isOutsideOnly } from './features';

/**
 * Đường dẫn vào bên trong Không gian (plan/12 8.8). Mọi link vào trong đi qua đây (scope-context cũng dùng),
 * để sau này đổi sang dạng /s/<id>/… chỉ phải sửa ở một chỗ.
 */
export const SPACE_PARAM = 'space';

/**
 * `path` có thể kèm ?query. `spaceId` rỗng hoặc null = bỏ Không gian (ra ngoài).
 * Trang chỉ có ở ngoài (Thông báo, Cài đặt…) thì luôn bỏ Không gian.
 */
export function spaceUrl(spaceId: string | null | undefined, path = '/'): string {
  const [base, query = ''] = path.split('?');
  const q = new URLSearchParams(query);
  q.delete(SPACE_PARAM);
  q.delete('course');
  if (spaceId && !isOutsideOnly(base)) q.set(SPACE_PARAM, spaceId);
  const qs = q.toString();
  return qs ? `${base}?${qs}` : base;
}

/** Đọc Không gian đang đứng từ tham số đường dẫn. */
export function spaceIdFrom(params: { get(name: string): string | null }): string | undefined {
  return params.get(SPACE_PARAM) || undefined;
}
