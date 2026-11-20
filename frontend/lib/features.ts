import type { Space } from './spaces-api';

/**
 * Tính năng của Không gian (plan/14 §3.6). Việc, Ghi chú, Lịch, Bảng, Bản đồ luôn có;
 * chỉ Mốc, Ôn tập, Tập trung là tính năng bật tắt. Khoá khớp `SPACE_TOOL_KEYS` ở máy chủ.
 */
export type FeatureKey = 'enableMilestones' | 'enableReview' | 'enableFocus';
export type OptionKey = 'enableProgress';
export type ToolKey = FeatureKey | OptionKey;

export const TOOL_DEFAULTS: Record<ToolKey, boolean> = {
  enableMilestones: false,
  enableReview: false,
  enableFocus: false,
  enableProgress: true,
};

export function featureOn(settings: Record<string, unknown> | undefined | null, key: ToolKey): boolean {
  const v = settings?.[key];
  return typeof v === 'boolean' ? v : TOOL_DEFAULTS[key];
}
/** Tên cũ, giữ cho chỗ đã dùng. */
export const toolOn = featureOn;

export interface FeatureInfo {
  key: FeatureKey;
  id: 'milestones' | 'review' | 'focus';
  label: string;
  tag: 'Công việc' | 'Học tập' | 'Chung';
  hint: string;
  href: string;
}

export const FEATURES: FeatureInfo[] = [
  { key: 'enableMilestones', id: 'milestones', label: 'Mốc', tag: 'Công việc', hint: 'Các mốc lớn kèm tiến độ, gắn việc vào mốc', href: '/milestones' },
  { key: 'enableReview', id: 'review', label: 'Ôn tập', tag: 'Học tập', hint: 'Thẻ ôn đúng lúc sắp quên, tạo từ dòng «Hỏi :: Đáp» trong ghi chú', href: '/review' },
  { key: 'enableFocus', id: 'focus', label: 'Tập trung', tag: 'Chung', hint: 'Đồng hồ Pomodoro và phút tập trung của Không gian', href: '/focus' },
];

export const TOOLS = FEATURES;

export interface NavItem {
  id: string;
  label: string;
  href: string;
  feature?: FeatureKey;
}

/** Menu ngoài: không có tham số Không gian. */
export const OUTSIDE_NAV: NavItem[] = [
  { id: 'home', label: 'Trang chủ', href: '/' },
  { id: 'spaces', label: 'Không gian', href: '/spaces' },
  { id: 'tasks', label: 'Tất cả việc', href: '/tasks' },
  { id: 'calendar', label: 'Lịch', href: '/calendar' },
  { id: 'reports', label: 'Báo cáo tuần', href: '/reports' },
];

/** Phần luôn có của một Không gian. */
export const CORE_NAV: NavItem[] = [
  { id: 'overview', label: 'Tổng quan', href: '/' },
  { id: 'tasks', label: 'Việc', href: '/tasks' },
  { id: 'notes', label: 'Ghi chú', href: '/notes' },
  { id: 'calendar', label: 'Lịch', href: '/calendar' },
];

export function insideFeatures(space: Space | undefined): FeatureInfo[] {
  return FEATURES.filter((f) => featureOn(space?.settings, f.key));
}

/**
 * Danh mục công cụ của một Không gian (plan/12 8.6): một nguồn duy nhất cho thanh biểu tượng (máy tính),
 * menu điện thoại và trang «＋ Tính năng». Thêm công cụ mới, hoặc sau này cho ghim, sắp xếp, ẩn: sửa ở đây.
 */
export interface SpaceTool {
  id: string;
  label: string;
  href: string;
  /** core: luôn có; feature: bật tắt theo Không gian */
  group: 'core' | 'feature';
  feature?: FeatureKey;
}

export const SPACE_TOOLS: SpaceTool[] = [
  ...CORE_NAV.map((n): SpaceTool => ({ id: n.id, label: n.label, href: n.href, group: 'core' })),
  ...FEATURES.map((f): SpaceTool => ({ id: f.id, label: f.label, href: f.href, group: 'feature', feature: f.key })),
];

/** Ba công cụ hiện ở thanh dưới điện thoại khi ở trong Không gian (phần còn lại trong ☰ Menu). */
export const MOBILE_TOOL_IDS = ['overview', 'tasks', 'notes'];

/** Công cụ đang có của Không gian: phần lõi luôn có, tính năng theo cài đặt của Không gian. */
export function spaceTools(space: Space | undefined): SpaceTool[] {
  return SPACE_TOOLS.filter((t) => !t.feature || featureOn(space?.settings, t.feature));
}

/** Các trang chỉ có ở ngoài: nếu đang có `?space` thì bỏ. */
export const OUTSIDE_ONLY = ['/spaces', '/reports', '/settings', '/notifications', '/trash', '/archive', '/admin'];
/** Các trang chỉ có ở trong: ở ngoài thì chuyển về /spaces. */
export const INSIDE_ONLY = ['/milestones', '/review', '/focus', '/space-settings', '/notes'];

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);
export const isOutsideOnly = (path: string) => OUTSIDE_ONLY.some((b) => under(path, b));
export const isInsideOnly = (path: string) => INSIDE_ONLY.some((b) => under(path, b));

/** Tính năng quyết định một đường dẫn hiện hay không. */
export function pageFeature(path: string): FeatureInfo | undefined {
  return FEATURES.find((f) => under(path, f.href));
}
