import type { Space } from './spaces-api';

/** Công cụ bật tắt theo từng Không gian. Khoá khớp `SPACE_TOOL_KEYS` ở máy chủ. */
export type ToolKey =
  | 'enableKanban'
  | 'enableCalendar'
  | 'enableNotes'
  | 'enableMilestones'
  | 'enableReview'
  | 'enableProgress';

/** Mặc định khi Không gian chưa đặt khoá đó. */
export const TOOL_DEFAULTS: Record<ToolKey, boolean> = {
  enableKanban: true,
  enableCalendar: true,
  enableNotes: true,
  enableMilestones: false,
  enableReview: false,
  enableProgress: true,
};

export function toolOn(settings: Record<string, unknown> | undefined | null, key: ToolKey): boolean {
  const v = settings?.[key];
  return typeof v === 'boolean' ? v : TOOL_DEFAULTS[key];
}

export interface ToolInfo {
  key: ToolKey;
  label: string;
  hint: string;
  /** `work`: công cụ bên Làm; `learn`: công cụ bên Học; `option`: tuỳ chọn hiển thị. */
  group: 'work' | 'learn' | 'option';
  /** Cần chức năng khác bật trước. */
  requires?: ToolKey;
}

export const TOOLS: ToolInfo[] = [
  { key: 'enableKanban', label: 'Bảng Kanban', hint: 'Xem việc theo cột trạng thái trong trang Việc', group: 'work' },
  { key: 'enableCalendar', label: 'Lịch', hint: 'Lịch tuần và gợi ý xếp lịch', group: 'work' },
  { key: 'enableMilestones', label: 'Mốc', hint: 'Các mốc lớn kèm tiến độ', group: 'work' },
  { key: 'enableNotes', label: 'Ghi chú', hint: 'Ghi chú, tài liệu, bản đồ liên kết', group: 'learn' },
  { key: 'enableReview', label: 'Ôn tập', hint: 'Thẻ ôn đúng lúc sắp quên', group: 'learn' },
  { key: 'enableProgress', label: 'Thanh tiến độ', hint: 'Hiện phần trăm việc đã xong trong Tổng quan', group: 'option' },
];

export interface NavItem {
  id: string;
  label: string;
  href: string;
  /** Bên Làm hay bên Học trên menu. */
  group: 'work' | 'learn';
  /** Công cụ quyết định mục này hiện hay không (không có = luôn hiện). */
  tool?: ToolKey;
}

/** Menu phẳng của một Không gian, theo thứ tự hiện. */
export const NAV: NavItem[] = [
  { id: 'tasks', label: 'Việc', href: '/tasks', group: 'work' },
  { id: 'calendar', label: 'Lịch', href: '/calendar', group: 'work', tool: 'enableCalendar' },
  { id: 'milestones', label: 'Mốc', href: '/milestones', group: 'work', tool: 'enableMilestones' },
  { id: 'notes', label: 'Ghi chú', href: '/notes', group: 'learn', tool: 'enableNotes' },
  { id: 'review', label: 'Ôn tập', href: '/review', group: 'learn', tool: 'enableReview' },
  { id: 'focus', label: 'Tập trung', href: '/focus', group: 'learn' },
];

/** Việc, Lịch, Ghi chú luôn hiện ở "Tất cả". */
const ALWAYS_AT_ALL = new Set(['tasks', 'calendar', 'notes']);

/**
 * Các mục menu đang hiện.
 * - Trong một Không gian: theo công tắc của Không gian đó.
 * - Ở Tất cả: hiện nếu bật ở ít nhất một Không gian; riêng Ôn tập hiện thêm khi đã có thẻ.
 */
export function visibleNav(spaces: Space[], scopeSpace: Space | undefined, hasCards: boolean): NavItem[] {
  return NAV.filter((n) => {
    if (!n.tool) return true;
    const tool = n.tool;
    if (scopeSpace) return toolOn(scopeSpace.settings, tool);
    if (ALWAYS_AT_ALL.has(n.id)) return true;
    if (n.id === 'review' && hasCards) return true;
    return spaces.some((s) => toolOn(s.settings, tool));
  });
}

/** Đường dẫn có đang thuộc một mục menu không (để biết mục đó còn hiện hay không sau khi đổi phạm vi). */
export function navForPath(pathname: string): NavItem | undefined {
  return NAV.find((n) => pathname === n.href || pathname.startsWith(`${n.href}/`));
}
