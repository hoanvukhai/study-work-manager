/** Mẫu ghi chú (G-3) và ghi chú hôm nay (Y-04): tên và nội dung Markdown điền sẵn khi mở trang viết mới. */
export type TemplateId = 'meeting' | 'lecture' | 'outline' | 'daily';

export interface NoteTemplate {
  id: TemplateId;
  label: string;
  /** Tiêu đề gợi ý (có thể kèm ngày). */
  title: (date: string) => string;
  body: string;
}

/** Ngày dd/mm/yyyy theo giờ Việt Nam. */
export function todayVN(now: Date = new Date()): string {
  return now.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' });
}

export const NOTE_TEMPLATES: NoteTemplate[] = [
  {
    id: 'meeting',
    label: 'Biên bản họp',
    title: (d) => `Biên bản họp ${d}`,
    body: '## Thành phần\n\n- \n\n## Nội dung chính\n\n- \n\n## Quyết định\n\n- \n\n## Việc cần làm\n\n- [ ] \n',
  },
  {
    id: 'lecture',
    label: 'Ghi chú bài giảng',
    title: (d) => `Bài giảng ${d}`,
    body: '## Môn và bài\n\n\n## Ý chính\n\n- \n\n## Ví dụ\n\n\n## Câu hỏi còn thắc mắc\n\n- \n',
  },
  {
    id: 'outline',
    label: 'Đề cương',
    title: () => 'Đề cương',
    body: '## Mục tiêu\n\n\n## Các phần\n\n1. \n2. \n3. \n\n## Tài liệu tham khảo\n\n- \n',
  },
  {
    id: 'daily',
    label: 'Ghi chú hôm nay',
    title: (d) => `Ghi chú ngày ${d}`,
    body: '## Hôm nay làm gì\n\n- \n\n## Học được gì\n\n- \n\n## Ngày mai\n\n- [ ] \n',
  },
];

export const templateById = (id: string | null | undefined): NoteTemplate | undefined => NOTE_TEMPLATES.find((t) => t.id === id);
