import type { Space } from './spaces-api';

/**
 * Khu và tính năng của Không gian (plan/12 Phần 9, 9.D).
 * - Khu (tính năng lớn): mỗi khu một mục trên thanh biểu tượng và một trang riêng. Công việc, Ghi chú, Thời gian, Bản đồ
 *   luôn có (Bản đồ đi cùng liên kết: ghi chú và việc nối với nhau, QD-58); Học tập bật tắt cả khu.
 *   Thư viện đã gộp vào Ghi chú (QD-61): liên kết, video là ghi chú có nguồn.
 * - Tính năng nhỏ: thuộc đúng một khu, hiện thành tab, trường hoặc nút trong trang của khu, không bao giờ có mục riêng trên thanh.
 *   Hiện có: Mốc (tab của Công việc), Tập trung (tab của Thời gian, kèm nút đồng hồ ở thanh trên), Thanh tiến độ (khối ở Tổng quan).
 * Công tắc nằm ở một chỗ duy nhất: Cài đặt Không gian → Tính năng, xếp theo khu (`KHU_GROUPS`).
 * Khoá khớp `SPACE_TOOL_KEYS` ở máy chủ.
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

export type KhuId = 'tasks' | 'notes' | 'time' | 'map' | 'learn';

export interface FeatureInfo {
  key: FeatureKey;
  id: 'milestones' | 'review' | 'focus';
  label: string;
  /** Nhãn của khu chứa tính năng (hiện cạnh công tắc). */
  tag: string;
  khu: KhuId;
  /** khu: có mục riêng trên thanh biểu tượng; small: tab hoặc nút trong khu. */
  level: 'khu' | 'small';
  hint: string;
  href: string;
}

export const FEATURES: FeatureInfo[] = [
  { key: 'enableMilestones', id: 'milestones', label: 'Mốc', tag: 'Công việc', khu: 'tasks', level: 'small', hint: 'Cột mốc có ngày đích của cả dự án (vd «Nộp chương 3»); gom các việc vào mốc để xem tiến độ (tab Mốc trong Công việc)', href: '/tasks?view=milestones' },
  { key: 'enableFocus', id: 'focus', label: 'Tập trung', tag: 'Thời gian', khu: 'time', level: 'small', hint: 'Đồng hồ Pomodoro trên thanh trên và phút tập trung (tab Tập trung trong Thời gian)', href: '/calendar?view=focus' },
  { key: 'enableReview', id: 'review', label: 'Học tập', tag: 'Học tập', khu: 'learn', level: 'khu', hint: 'Bộ thẻ ôn đúng lúc sắp quên, nối được với ghi chú', href: '/review' },
];

export const TOOLS = FEATURES;

/** Một công tắc trong Cài đặt Không gian → Tính năng. */
export interface SettingRow {
  key: ToolKey;
  label: string;
  hint: string;
}
/** Một khu trong Cài đặt Không gian → Tính năng. `rows` rỗng: khu luôn có và chưa có tính năng nhỏ để bật tắt. */
export interface KhuGroup {
  id: KhuId;
  label: string;
  /** Khu luôn có (không tắt được). */
  always: boolean;
  intro: string;
  rows: SettingRow[];
}

export const KHU_GROUPS: KhuGroup[] = [
  {
    id: 'tasks',
    label: 'Công việc',
    always: true,
    intro: 'Việc cần làm: Danh sách và Bảng.',
    rows: [
      { key: 'enableMilestones', label: 'Mốc', hint: 'Cột mốc có ngày đích của cả dự án (vd «Nộp chương 3»); gom các việc vào mốc để xem tiến độ. Hiện thành tab Mốc.' },
      { key: 'enableProgress', label: 'Thanh tiến độ', hint: 'Hiện thanh tiến độ của Không gian ở Tổng quan.' },
    ],
  },
  { id: 'notes', label: 'Ghi chú', always: true, intro: 'Thứ bạn tự viết, kèm liên kết và video bạn lưu về để ghi chép.', rows: [] },
  {
    id: 'time',
    label: 'Thời gian',
    always: true,
    intro: 'Lịch của việc và sự kiện.',
    rows: [{ key: 'enableFocus', label: 'Tập trung', hint: 'Đồng hồ Pomodoro ở thanh trên và tab Tập trung ghi lại phút tập trung.' }],
  },
  { id: 'map', label: 'Bản đồ', always: true, intro: 'Ghi chú và việc, nối với nhau bằng liên kết bạn tự đặt.', rows: [] },
  {
    id: 'learn',
    label: 'Học tập',
    always: false,
    intro: 'Thẻ ôn đúng lúc sắp quên.',
    rows: [{ key: 'enableReview', label: 'Bật khu Học tập', hint: 'Thẻ ôn tạo từ ghi chú, ôn theo lịch lặp lại ngắt quãng.' }],
  },
];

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

/** Các khu luôn có của một Không gian. */
export const CORE_NAV: NavItem[] = [
  { id: 'overview', label: 'Tổng quan', href: '/' },
  { id: 'tasks', label: 'Công việc', href: '/tasks' },
  { id: 'notes', label: 'Ghi chú', href: '/notes' },
  { id: 'time', label: 'Thời gian', href: '/calendar' },
  { id: 'map', label: 'Bản đồ', href: '/map' },
];

/** Tính năng bật tắt có thật sự đang bật ở Không gian này (cả khu lẫn tính năng nhỏ). */
export function insideFeatures(space: Space | undefined): FeatureInfo[] {
  return FEATURES.filter((f) => featureOn(space?.settings, f.key));
}

/**
 * Danh mục khu của một Không gian (plan/12 8.6): một nguồn duy nhất cho thanh biểu tượng (máy tính),
 * menu điện thoại và tab Tính năng của Cài đặt Không gian. Chỉ có khu, không có tính năng nhỏ.
 */
export interface SpaceTool {
  id: string;
  label: string;
  href: string;
  /** core: luôn có; feature: khu bật tắt theo Không gian */
  group: 'core' | 'feature';
  feature?: FeatureKey;
}

export const SPACE_TOOLS: SpaceTool[] = [
  ...CORE_NAV.map((n): SpaceTool => ({ id: n.id, label: n.label, href: n.href, group: 'core' })),
  ...FEATURES.filter((f) => f.level === 'khu').map((f): SpaceTool => ({ id: f.id, label: f.label, href: f.href, group: 'feature', feature: f.key })),
];

/** Ba công cụ hiện ở thanh dưới điện thoại khi ở trong Không gian (phần còn lại trong ☰ Menu). */
export const MOBILE_TOOL_IDS = ['overview', 'tasks', 'notes'];

/** Khu đang có của Không gian: khu luôn có, khu bật tắt theo cài đặt của Không gian. */
export function spaceTools(space: Space | undefined): SpaceTool[] {
  return SPACE_TOOLS.filter((t) => !t.feature || featureOn(space?.settings, t.feature));
}

/** Các trang chỉ có ở ngoài: nếu đang có `?space` thì bỏ. */
export const OUTSIDE_ONLY = ['/spaces', '/reports', '/settings', '/notifications', '/trash', '/archive', '/admin'];
/** Các trang chỉ có ở trong: ở ngoài thì chuyển về /spaces. */
export const INSIDE_ONLY = ['/review', '/space-settings', '/notes', '/library', '/map'];

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);
export const isOutsideOnly = (path: string) => OUTSIDE_ONLY.some((b) => under(path, b));
export const isInsideOnly = (path: string) => INSIDE_ONLY.some((b) => under(path, b));

/** Khu bật tắt quyết định một đường dẫn hiện hay không (tính năng nhỏ là tab nên tự ẩn trong trang của khu). */
export function pageFeature(path: string): FeatureInfo | undefined {
  return FEATURES.find((f) => f.level === 'khu' && under(path, f.href.split('?')[0]));
}
