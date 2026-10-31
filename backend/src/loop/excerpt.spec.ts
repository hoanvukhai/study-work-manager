import { plainExcerpt } from './excerpt';

describe('plainExcerpt (Kho tri thức)', () => {
  it('U-LB-01 bỏ mục "Bài học thực hành" nhưng giữ phần sau nó', () => {
    const d = 'Đầu ghi chú.\n\n## Bài học thực hành\n\n### 29/10/2026 · Từ việc: A\nBài học riêng\n\n## Ghi nhớ\nCâu hỏi :: Đáp';
    expect(plainExcerpt(d)).toBe('Đầu ghi chú. Ghi nhớ Câu hỏi :: Đáp');
  });
  it('U-LB-02 bỏ ký hiệu markdown, [[ ]], liên kết, gạch đầu dòng, ô tick', () => {
    expect(plainExcerpt('## Tiêu đề\n- [ ] Việc **đậm** với [[JWT]] và [chữ](http://x.y)\n* mục')).toBe('Tiêu đề Việc đậm với JWT và chữ mục');
  });
  it('U-LB-03 cắt ở giới hạn và thêm …; rỗng/null → chuỗi rỗng', () => {
    const out = plainExcerpt('a '.repeat(300), 50);
    expect(Array.from(out).length).toBeLessThanOrEqual(50);
    expect(out.endsWith('…')).toBe(true);
    expect(plainExcerpt(null)).toBe('');
    expect(plainExcerpt('')).toBe('');
  });
});
