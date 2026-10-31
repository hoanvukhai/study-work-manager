import { parseMarkdownNote, safeMarkdownName, stripFrontMatter } from './markdown-import';

describe('Nhập Markdown (B7)', () => {
  it('U-IM-01 bỏ front-matter YAML', () => {
    expect(stripFrontMatter('---\ntags: [a]\n---\nNội dung')).toBe('Nội dung');
    expect(stripFrontMatter('Không có\n---\nx')).toBe('Không có\n---\nx');
  });
  it('U-IM-02 tiêu đề từ H1 đầu tiên (bỏ dòng đó); không có thì lấy tên tệp', () => {
    expect(parseMarkdownNote('a.md', '# Docker\nDòng 1')).toEqual({ title: 'Docker', description: 'Dòng 1' });
    expect(parseMarkdownNote('folder/Ghi chú hay.md', 'Chỉ có chữ')).toEqual({ title: 'Ghi chú hay', description: 'Chỉ có chữ' });
    // H1 không ở đầu tệp thì không dùng làm tiêu đề
    expect(parseMarkdownNote('x.md', 'Mở đầu\n# H1 sau')?.title).toBe('x');
  });
  it('U-IM-03 chống zip slip và tệp ẩn; chỉ nhận .md', () => {
    expect(safeMarkdownName('notes/a.md')).toBe(true);
    expect(safeMarkdownName('../a.md')).toBe(false);
    expect(safeMarkdownName('a/../../b.md')).toBe(false);
    expect(safeMarkdownName('a\\..\\b.md')).toBe(false);
    expect(safeMarkdownName('/etc/a.md')).toBe(false);
    expect(safeMarkdownName('C:\\x\\a.md')).toBe(false);
    expect(safeMarkdownName('.obsidian/config.md')).toBe(false);
    expect(safeMarkdownName('a.txt')).toBe(false);
  });
  it('U-IM-04 tệp rỗng vẫn có tiêu đề theo tên tệp; tiêu đề dài bị cắt 255', () => {
    expect(parseMarkdownNote('trống.md', '')?.title).toBe('trống');
    expect(Array.from(parseMarkdownNote('x.md', '# ' + 'a'.repeat(400))!.title).length).toBe(255);
  });
});
