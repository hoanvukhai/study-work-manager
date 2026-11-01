import { excerptKey, extractTaskTitle, normalizeExcerpt, parseChecklist, syncChecklistLine, truncateAtWord } from './spawn-text';

describe('extractTaskTitle', () => {
  it('U-SP-01 bỏ gạch đầu dòng và ô tick', () => {
    expect(extractTaskTitle('- [ ] Viết Dockerfile cho backend')).toBe('Viết Dockerfile cho backend');
    expect(extractTaskTitle('* [x] Xong rồi')).toBe('Xong rồi');
    expect(extractTaskTitle('+ Mục thường')).toBe('Mục thường');
  });
  it('U-SP-02 bỏ số thứ tự', () => {
    expect(extractTaskTitle('1. Cài đặt')).toBe('Cài đặt');
    expect(extractTaskTitle('2) Cấu hình')).toBe('Cấu hình');
  });
  it('U-SP-03 bỏ tiêu đề markdown', () => {
    expect(extractTaskTitle('### Bước 2: Làm bài tập')).toBe('Bước 2: Làm bài tập');
  });
  it('U-SP-04 [[Tiêu đề]] thành chữ thường', () => {
    expect(extractTaskTitle('1. [[JWT]] là gì')).toBe('JWT là gì');
  });
  it('U-SP-05 chỉ bỏ định dạng khi bao toàn chuỗi', () => {
    expect(extractTaskTitle('- [ ] **Viết Dockerfile** cho backend')).toBe('**Viết Dockerfile** cho backend');
    expect(extractTaskTitle('**Viết Dockerfile**')).toBe('Viết Dockerfile');
    expect(extractTaskTitle('_nghiêng_')).toBe('nghiêng');
  });
  it('U-SP-06 nhiều dòng → dòng đầu có chữ', () => {
    expect(extractTaskTitle('\n\n  Dòng một\nDòng hai')).toBe('Dòng một');
  });
  it('U-SP-07 gộp khoảng trắng; rỗng → chuỗi rỗng', () => {
    expect(extractTaskTitle('a    b\t c')).toBe('a b c');
    expect(extractTaskTitle('   ')).toBe('');
  });
  it('U-SP-08 cắt 255 ở ranh giới từ, thêm …', () => {
    const t = extractTaskTitle(('từ '.repeat(200)).trim());
    expect(Array.from(t).length).toBeLessThanOrEqual(255);
    expect(t.endsWith('…')).toBe(true);
    expect(t.endsWith(' …')).toBe(false);
  });
});

describe('normalizeExcerpt / truncateAtWord', () => {
  it('gộp khoảng trắng, cắt 300, rỗng → null', () => {
    expect(normalizeExcerpt('  a\n\nb  ')).toBe('a b');
    expect(normalizeExcerpt('   ')).toBeNull();
    expect(Array.from(normalizeExcerpt('x'.repeat(500))!).length).toBe(300);
  });
  it('không cắt khi đủ ngắn', () => {
    expect(truncateAtWord('abc', 10)).toBe('abc');
  });
});

describe('parseChecklist / excerptKey (A1)', () => {
  const text = ['Mở đầu', '- [ ] Bước 1', '  * [x] Bước 2 đã xong', '+ [X] Bước 3', '- Không phải checklist', '1. [ ] Không tính'].join('\n');
  it('U-CL-01 nhận đúng dạng, kể cả thụt lề và *, +', () => {
    expect(parseChecklist(text)).toEqual([
      { lineIndex: 1, checked: false, text: 'Bước 1' },
      { lineIndex: 2, checked: true, text: 'Bước 2 đã xong' },
      { lineIndex: 3, checked: true, text: 'Bước 3' },
    ]);
  });
  it('U-CL-02 rỗng/null', () => {
    expect(parseChecklist(null)).toEqual([]);
    expect(parseChecklist('')).toEqual([]);
  });
  it('U-CL-03 khớp đoạn trích không phân biệt hoa thường và bỏ tiền tố', () => {
    expect(excerptKey('- [ ] Viết  DOCKERFILE')).toBe(excerptKey('viết dockerfile'));
  });
});
