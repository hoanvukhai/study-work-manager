// Mẫu Không gian dựng sẵn: tạo Không gian kèm vài mục khởi đầu để người dùng bắt đầu nhanh.
// Chỉ là điểm khởi đầu — sau khi tạo, mọi thứ sửa / xoá tự do như mục bình thường.

export interface TemplateItem {
  key: string;
  type: 'TASK' | 'NOTE';
  title: string;
  /** Nội dung ghi chú (chỉ mục loại NOTE). */
  body?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  estimatedMinutes?: number;
}

export interface SpaceTemplate {
  id: string;
  name: string;
  /** Một dòng giới thiệu mẫu ở danh sách chọn mẫu (không lưu vào Không gian). */
  summary: string;
  icon: string;
  color: string;
  goal?: string;
  /** Công cụ bật/tắt sẵn (khoá không nêu thì theo mặc định). */
  settings?: Partial<Record<(typeof import('./spaces.service'))['SPACE_TOOL_KEYS'][number], boolean>>;
  /** Thứ tự việc trong mẫu đã là thứ tự nên làm («Đang chờ» giữa các việc đã bỏ, QD-48). */
  items: TemplateItem[];
}

export const SPACE_TEMPLATES: SpaceTemplate[] = [
  {
    id: 'project',
    name: 'Đồ án / Dự án',
    summary: 'Chuỗi công việc từ khảo sát đến báo cáo, xếp theo thứ tự nên làm.',
    icon: '🎓',
    color: '#8b5cf6',
    goal: 'Hoàn thành dự án đúng hạn',
    settings: { enableMilestones: true, enableProgress: true },
    items: [
      { key: 'log', type: 'NOTE', title: 'Nhật ký làm việc', body: 'Ghi lại quyết định, vấn đề gặp phải và cách giải quyết — sẽ rất hữu ích khi viết báo cáo.' },
      { key: 'survey', type: 'TASK', title: 'Khảo sát và xác định yêu cầu', priority: 'HIGH', estimatedMinutes: 480 },
      { key: 'design', type: 'TASK', title: 'Thiết kế hệ thống', priority: 'HIGH', estimatedMinutes: 720 },
      { key: 'build', type: 'TASK', title: 'Cài đặt', priority: 'HIGH', estimatedMinutes: 1800 },
      { key: 'test', type: 'TASK', title: 'Kiểm thử và sửa lỗi', priority: 'MEDIUM', estimatedMinutes: 480 },
      { key: 'report', type: 'TASK', title: 'Viết báo cáo', priority: 'MEDIUM', estimatedMinutes: 720 },
    ],
  },
  {
    id: 'freelance',
    name: 'Khách hàng / Freelance',
    summary: 'Quy trình nhận việc từ chốt yêu cầu đến bàn giao, kèm ghi chú trao đổi.',
    icon: '💼',
    color: '#f59e0b',
    goal: 'Bàn giao đúng hạn và hài lòng khách hàng',
    settings: { enableMilestones: true },
    items: [
      { key: 'chat', type: 'NOTE', title: 'Trao đổi với khách hàng', body: 'Ghi lại yêu cầu, phản hồi và thoả thuận của khách để không bị thất lạc giữa các kênh.' },
      { key: 'scope', type: 'TASK', title: 'Chốt yêu cầu với khách', priority: 'HIGH', estimatedMinutes: 60 },
      { key: 'quote', type: 'TASK', title: 'Báo giá', priority: 'MEDIUM', estimatedMinutes: 45 },
      { key: 'work', type: 'TASK', title: 'Thực hiện', priority: 'HIGH', estimatedMinutes: 600 },
      { key: 'handover', type: 'TASK', title: 'Bàn giao và thu tiền', priority: 'HIGH', estimatedMinutes: 60 },
    ],
  },
  {
    id: 'skill',
    name: 'Học một kỹ năng mới',
    summary: 'Một ghi chú lộ trình và các việc từng bước. Mẹo: tạo bộ thẻ ở khu Học tập để ôn những gì đã học.',
    icon: '🎯',
    color: '#8b5cf6',
    goal: 'Làm được một dự án nhỏ bằng kỹ năng mới',
    settings: { enableProgress: true, enableReview: true, enableFocus: true },
    items: [
      {
        key: 'roadmap',
        type: 'NOTE',
        title: 'Lộ trình',
        body:
          'Mục tiêu: (viết mục tiêu của bạn)\n\n## Lộ trình\n- [ ] Bước 1: Tìm hiểu tổng quan\n- [ ] Bước 2: Làm một bài tập nhỏ\n- [ ] Bước 3: Làm một dự án mini\n\n## Ghi nhớ\n',
      },
      { key: 's1', type: 'TASK', title: 'Bước 1: Tìm hiểu tổng quan', priority: 'MEDIUM', estimatedMinutes: 60 },
      { key: 's2', type: 'TASK', title: 'Bước 2: Làm một bài tập nhỏ', priority: 'MEDIUM', estimatedMinutes: 120 },
      { key: 's3', type: 'TASK', title: 'Bước 3: Làm một dự án mini', priority: 'HIGH', estimatedMinutes: 240 },
    ],
  },
];

export function findTemplate(id: string): SpaceTemplate | undefined {
  return SPACE_TEMPLATES.find((t) => t.id === id);
}
