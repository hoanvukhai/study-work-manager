import { CalendarClock, CheckCircle2, FileText, LayoutDashboard, Library, RefreshCw, Waypoints, type LucideIcon } from 'lucide-react';

/** Biểu tượng của từng khu Không gian (plan/12 8.6), dùng chung cho thanh biểu tượng, thanh trái điện thoại và menu dưới. */
export const SPACE_TOOL_ICONS: Record<string, LucideIcon> = {
  overview: LayoutDashboard,
  tasks: CheckCircle2,
  notes: FileText,
  library: Library,
  time: CalendarClock,
  map: Waypoints,
  review: RefreshCw,
};
