import { plainExcerpt, stripLessonSection } from './text';

describe('plainExcerpt', () => {
  it('U-TX-01 bỏ mục "Bài học thực hành" còn sót trong dữ liệu cũ nhưng giữ phần sau nó', () => {
    const d = 'Đầu ghi chú.\n\n## Bài học thực hành\n\n### 29/10/2026 · Từ việc: A\nBài học riêng\n\n## Ghi nhớ\nCâu hỏi :: Đáp';
    expect(plainExcerpt(d)).toBe('Đầu ghi chú. Ghi nhớ Câu hỏi :: Đáp');
  });
  it('U-TX-02 bỏ ký hiệu markdown, [[ ]], liên kết, gạch đầu dòng, ô tick', () => {
    expect(plainExcerpt('## Tiêu đề\n- [ ] Việc **đậm** với [[JWT]] và [chữ](http://x.y)\n* mục')).toBe('Tiêu đề Việc đậm với JWT và chữ mục');
  });
  it('U-TX-03 cắt ở giới hạn và thêm …; rỗng/null → chuỗi rỗng', () => {
    const out = plainExcerpt('a '.repeat(300), 50);
    expect(Array.from(out).length).toBeLessThanOrEqual(50);
    expect(out.endsWith('…')).toBe(true);
    expect(plainExcerpt(null)).toBe('');
    expect(plainExcerpt('')).toBe('');
  });
  it('U-TX-03b lọc sạch đường kẻ bảng Markdown và ký tự &nbsp;', () => {
    expect(plainExcerpt('| Cột 1 | Cột 2 |\n| --- | --- |\n| &nbsp; | abc &nbsp; |')).toBe('Cột 1 Cột 2 abc');
  });
});

describe('stripLessonSection', () => {
  it('U-TX-04 không có mục → giữ nguyên; có mục → bỏ đến tiêu đề kế tiếp', () => {
    expect(stripLessonSection('Nội dung')).toBe('Nội dung');
    expect(stripLessonSection('A\n\n## Bài học thực hành\n\nx\n\n## Khác\ny')).toBe('A\n\n## Khác\ny');
  });
  it('U-TX-05 chỉ còn mục bài học → null; null/rỗng giữ nguyên', () => {
    expect(stripLessonSection('## Bài học thực hành\n\nx')).toBeNull();
    expect(stripLessonSection(null)).toBeNull();
    expect(stripLessonSection('')).toBe('');
  });
});
