import type { Space } from './spaces-api';

/** Chức năng bật tắt theo từng Không gian (spec/10 §5). Khoá khớp `SPACE_TOOL_KEYS` ở máy chủ. */
export type ToolKey =
  | 'enableKanban'
  | 'enableCalendar'
  | 'enableNotes'
  | 'enableMilestones'
  | 'enableProgress'
  | 'enableReflect'
  | 'enableCourses'
  | 'enableLearning'
  | 'enableTimetable'
  | 'enableReview'
  | 'enableGrades';

/** Mặc định khi Không gian chưa đặt khoá đó (TL2: chức năng học mặc định tắt). */
export const TOOL_DEFAULTS: Record<ToolKey, boolean> = {
  enableKanban: true,
  enableCalendar: true,
  enableNotes: true,
  enableMilestones: false,
  enableProgress: true,
  enableReflect: false,
  enableCourses: false,
  enableLearning: false,
  enableTimetable: false,
  enableReview: false,
  enableGrades: false,
};

export function toolOn(settings: Record<string, unknown> | undefined | null, key: ToolKey): boolean {
  const v = settings?.[key];
  return typeof v === 'boolean' ? v : TOOL_DEFAULTS[key];
}

export interface ToolInfo {
  key: ToolKey;
  label: string;
  hint: string;
  group: 'work' | 'study' | 'common';
  /** Cần chức năng khác bật trước (TL3). */
  requires?: ToolKey;
  /** Chức năng luôn có, không tắt được. */
  always?: boolean;
}

export const TOOLS: ToolInfo[] = [
  { key: 'enableKanban', label: 'Bảng', hint: 'Xem việc theo cột trạng thái trong trang Việc', group: 'work' },
  { key: 'enableCalendar', label: 'Lịch', hint: 'Lịch tuần và gợi ý xếp lịch', group: 'work' },
  { key: 'enableNotes', label: 'Ghi chú', hint: 'Ghi chú, tài liệu, bản đồ liên kết', group: 'work' },
  { key: 'enableMilestones', label: 'Mốc', hint: 'Các mốc lớn kèm tiến độ', group: 'work' },
  { key: 'enableCourses', label: 'Môn học', hint: 'Nhiều môn trong một Không gian', group: 'study' },
  { key: 'enableLearning', label: 'Cần học', hint: 'Những thứ cần học cho việc đang làm', group: 'study' },
  { key: 'enableTimetable', label: 'Thời khoá biểu', hint: 'Buổi học và lịch thi', group: 'study', requires: 'enableCourses' },
  { key: 'enableReview', label: 'Ôn tập', hint: 'Thẻ ôn đúng lúc sắp quên', group: 'study' },
  { key: 'enableGrades', label: 'Điểm', hint: 'Thành phần điểm, mục tiêu, trung bình', group: 'study', requires: 'enableCourses' },
  { key: 'enableProgress', label: 'Thanh tiến độ', hint: 'Hiện phần trăm việc đã xong trong Tổng quan', group: 'common' },
  { key: 'enableReflect', label: 'Nhắc đúc kết', hint: 'Hỏi "Bạn rút ra gì?" khi xong việc hoặc sự kiện', group: 'common' },
];

export interface NavItem {
  id: string;
  label: string;
  href: string;
  group: 'work' | 'study';
  /** Chức năng quyết định mục này hiện hay không (không có = luôn hiện). */
  tool?: ToolKey;
}

export const WORK_NAV: NavItem[] = [
  { id: 'tasks', label: 'Việc', href: '/tasks', group: 'work' },
  { id: 'calendar', label: 'Lịch', href: '/calendar', group: 'work', tool: 'enableCalendar' },
  { id: 'notes', label: 'Ghi chú', href: '/notes', group: 'work', tool: 'enableNotes' },
  { id: 'milestones', label: 'Mốc', href: '/milestones', group: 'work', tool: 'enableMilestones' },
];

export const STUDY_NAV: NavItem[] = [
  { id: 'study', label: 'Học hôm nay', href: '/study', group: 'study' },
  { id: 'courses', label: 'Môn học', href: '/courses', group: 'study', tool: 'enableCourses' },
  { id: 'learning', label: 'Cần học', href: '/learning', group: 'study', tool: 'enableLearning' },
  { id: 'timetable', label: 'Thời khoá biểu', href: '/timetable', group: 'study', tool: 'enableTimetable' },
  { id: 'review', label: 'Ôn tập', href: '/review', group: 'study', tool: 'enableReview' },
  { id: 'grades', label: 'Điểm', href: '/grades', group: 'study', tool: 'enableGrades' },
];

export const STUDY_TOOLS: ToolKey[] = ['enableCourses', 'enableLearning', 'enableTimetable', 'enableReview', 'enableGrades'];

/** Việc, Lịch, Ghi chú luôn hiện ở "Tất cả" (TL6). */
const ALWAYS_AT_ALL = new Set(['tasks', 'calendar', 'notes']);

/**
 * Các mục menu đang hiện (spec/10 §5, TL1–TL6).
 * - Trong một Không gian: theo công tắc của Không gian đó.
 * - Ở Tất cả: hiện nếu bật ở ít nhất một Không gian; riêng Ôn tập hiện thêm khi đã có thẻ.
 */
export function visibleNav(spaces: Space[], scopeSpace: Space | undefined, hasCards: boolean): { work: NavItem[]; study: NavItem[] } {
  const on = (tool: ToolKey | undefined, id: string): boolean => {
    if (!tool && id !== 'study') return true;
    if (scopeSpace) return anyStudyOrTool(scopeSpace, tool, id);
    if (ALWAYS_AT_ALL.has(id)) return true;
    if (id === 'review' && hasCards) return true;
    return spaces.some((s) => anyStudyOrTool(s, tool, id));
  };
  return {
    work: WORK_NAV.filter((n) => on(n.tool, n.id)),
    study: STUDY_NAV.filter((n) => on(n.tool, n.id)),
  };
}

function anyStudyOrTool(space: Space, tool: ToolKey | undefined, id: string): boolean {
  const s = space.settings;
  if (id === 'study') return STUDY_TOOLS.some((k) => toolOn(s, k));
  if (!tool) return true;
  const info = TOOLS.find((t) => t.key === tool);
  if (info?.requires && !toolOn(s, info.requires)) return false;
  return toolOn(s, tool);
}

/** Đường dẫn có đang thuộc một mục menu không (để biết mục đó còn hiện hay không sau khi đổi phạm vi). */
export function navForPath(pathname: string): NavItem | undefined {
  return [...WORK_NAV, ...STUDY_NAV].find((n) => pathname === n.href || pathname.startsWith(`${n.href}/`));
}
