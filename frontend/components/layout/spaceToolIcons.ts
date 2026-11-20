import { Calendar, CheckCircle2, FileText, Flag, LayoutDashboard, RefreshCw, Timer, type LucideIcon } from 'lucide-react';

/** Biểu tượng của từng công cụ Không gian (plan/12 8.6), dùng chung cho thanh biểu tượng, thanh trái điện thoại và menu dưới. */
export const SPACE_TOOL_ICONS: Record<string, LucideIcon> = {
  overview: LayoutDashboard,
  tasks: CheckCircle2,
  notes: FileText,
  calendar: Calendar,
  milestones: Flag,
  review: RefreshCw,
  focus: Timer,
};
