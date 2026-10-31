import { stripLessonSection, appendLesson, buildLessonBody, buildLessonEntry, demoteHeadings, removeLessonBlock } from './lesson';

const entry = (title = 'Việc A', body = 'Bài học 1') => buildLessonEntry({ dateText: '31/10/2026', type: 'TASK', title, body });

describe('buildLessonEntry / buildLessonBody', () => {
  it('U-LS-01 định dạng tiêu đề, nhãn theo loại, bỏ [[ ]]', () => {
    expect(entry('Sửa [[JWT]] lỗi')).toBe('### 31/10/2026 · Từ việc: Sửa [JWT] lỗi\nBài học 1');
    expect(buildLessonEntry({ dateText: '01/11/2026', type: 'EVENT', title: 'Họp', body: 'x' })).toContain('Từ sự kiện: Họp');
    expect(buildLessonEntry({ dateText: '01/11/2026', type: 'REFERENCE', title: 'RFC', body: 'x' })).toContain('Từ tài liệu: RFC');
  });
  it('U-LS-10 hạ tiêu đề và thêm ghi chép kèm theo đúng nhãn', () => {
    expect(demoteHeadings('# A\n## B\n### C\n#### D')).toBe('#### A\n#### B\n#### C\n#### D');
    expect(buildLessonBody('# Ý chính', 'ghi chú\n## phụ', 'TASK')).toBe('#### Ý chính\n\n**Ghi chép khi làm:**\nghi chú\n#### phụ');
    expect(buildLessonBody('x', 'y', 'EVENT')).toContain('**Ghi chép trong buổi:**');
    expect(buildLessonBody('x', 'y', 'REFERENCE')).toContain('**Ghi chép khi đọc:**');
    expect(buildLessonBody('x', null, 'TASK')).toBe('x');
  });
});

describe('appendLesson', () => {
  it('U-LS-02 mô tả rỗng', () => {
    expect(appendLesson(null, entry())).toBe(`## Bài học thực hành\n\n${entry()}`);
  });
  it('U-LS-03 chưa có mục → nối vào cuối', () => {
    expect(appendLesson('Nội dung\n', entry())).toBe(`Nội dung\n\n## Bài học thực hành\n\n${entry()}`);
  });
  it('U-LS-04 mục ở cuối → thêm vào cuối', () => {
    const first = appendLesson('Nội dung', entry('A', 'm1'));
    const second = appendLesson(first, entry('B', 'm2'));
    expect(second).toBe(`Nội dung\n\n## Bài học thực hành\n\n${entry('A', 'm1')}\n\n${entry('B', 'm2')}`);
  });
  it('U-LS-05 mục ở giữa → chèn trước tiêu đề kế tiếp', () => {
    const desc = `Lý thuyết\n\n## Bài học thực hành\n\n${entry('A', 'm1')}\n\n## Ghi nhớ\nQ :: A`;
    expect(appendLesson(desc, entry('B', 'm2'))).toBe(
      `Lý thuyết\n\n## Bài học thực hành\n\n${entry('A', 'm1')}\n\n${entry('B', 'm2')}\n\n## Ghi nhớ\nQ :: A`,
    );
  });
  it('U-LS-09 chuẩn hoá \\r\\n, không xuống dòng cuối', () => {
    const out = appendLesson('a\r\nb\r\n\r\n', entry());
    expect(out).not.toContain('\r');
    expect(out.endsWith('\n')).toBe(false);
  });
});

describe('stripLessonSection (chia sẻ công khai)', () => {
  it('U-LS-11 bỏ cả mục bài học, giữ phần trước và sau', () => {
    const d = `Đầu\n\n## Bài học thực hành\n\n${entry('A', 'bí mật')}\n\n## Ghi nhớ\nQ :: A`;
    expect(stripLessonSection(d)).toBe('Đầu\n\n## Ghi nhớ\nQ :: A');
    expect(stripLessonSection(`Đầu\n\n## Bài học thực hành\n\n${entry()}`)).toBe('Đầu');
    expect(stripLessonSection('Không có mục')).toBe('Không có mục');
    expect(stripLessonSection(null)).toBeNull();
    expect(stripLessonSection(`## Bài học thực hành\n\n${entry()}`)).toBeNull();
  });
});

describe('removeLessonBlock', () => {
  it('U-LS-06 gỡ đúng khối, giữ khối khác', () => {
    const desc = appendLesson(appendLesson('Nội dung', entry('A', 'm1')), entry('B', 'm2'));
    const r = removeLessonBlock(desc, 'm2');
    expect(r.removed).toBe(true);
    expect(r.text).toBe(`Nội dung\n\n## Bài học thực hành\n\n${entry('A', 'm1')}`);
  });
  it('U-LS-07 gỡ khối cuối cùng → xoá luôn tiêu đề mục', () => {
    const desc = appendLesson('Nội dung', entry('A', 'm1'));
    expect(removeLessonBlock(desc, 'm1')).toEqual({ text: 'Nội dung', removed: true });
  });
  it('U-LS-07b gỡ khối cuối cùng khi sau đó còn mục khác', () => {
    const desc = `Đầu\n\n## Bài học thực hành\n\n${entry('A', 'm1')}\n\n## Ghi nhớ\nQ :: A`;
    expect(removeLessonBlock(desc, 'm1').text).toBe('Đầu\n\n## Ghi nhớ\nQ :: A');
  });
  it('U-LS-08 thân bài học đã bị sửa → removed=false, văn bản giữ nguyên', () => {
    const desc = appendLesson('Nội dung', entry('A', 'm1 đã sửa'));
    expect(removeLessonBlock(desc, 'm1')).toEqual({ text: desc, removed: false });
  });
  it('thân nhiều dòng có ký tự đặc biệt regex vẫn gỡ được', () => {
    const body = 'Dòng (1) [x] $a.b*\nQ? :: A+';
    const desc = appendLesson('N', entry('A', body));
    expect(removeLessonBlock(desc, body)).toEqual({ text: 'N', removed: true });
  });
});
