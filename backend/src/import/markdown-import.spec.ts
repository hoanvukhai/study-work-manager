import { decodeNoteText, parseMarkdownNote, safeNoteFileName, stripFrontMatter } from './markdown-import';

describe('Nhập Markdown (B7)', () => {
  it('U-IM-01 bỏ front-matter YAML', () => {
    expect(stripFrontMatter('---\ntags: [a]\n---\nNội dung')).toBe('Nội dung');
    expect(stripFrontMatter('Không có\n---\nx')).toBe('Không có\n---\nx');
  });
  it('U-IM-02 tiêu đề từ H1 đầu tiên (bỏ dòng đó); không có thì lấy tên tệp', () => {
    expect(parseMarkdownNote('a.md', '# Docker\nDòng 1')).toEqual({ title: 'Docker', body: 'Dòng 1' });
    expect(parseMarkdownNote('folder/Ghi chú hay.md', 'Chỉ có chữ')).toEqual({ title: 'Ghi chú hay', body: 'Chỉ có chữ' });
    // H1 không ở đầu tệp thì không dùng làm tiêu đề
    expect(parseMarkdownNote('x.md', 'Mở đầu\n# H1 sau')?.title).toBe('x');
  });
  it('U-IM-03 chống zip slip và tệp ẩn; chỉ nhận .md, .txt (QD-100)', () => {
    expect(safeNoteFileName('notes/a.md')).toBe(true);
    expect(safeNoteFileName('../a.md')).toBe(false);
    expect(safeNoteFileName('a/../../b.md')).toBe(false);
    expect(safeNoteFileName('a\\..\\b.md')).toBe(false);
    expect(safeNoteFileName('/etc/a.md')).toBe(false);
    expect(safeNoteFileName('C:\\x\\a.md')).toBe(false);
    expect(safeNoteFileName('.obsidian/config.md')).toBe(false);
    expect(safeNoteFileName('ghi-chu/a.TXT')).toBe(true);
    expect(safeNoteFileName('a.docx')).toBe(false);
    expect(safeNoteFileName('anh.png')).toBe(false);
    expect(safeNoteFileName('../a.txt')).toBe(false);
  });
  it('U-IM-04 tệp rỗng vẫn có tiêu đề theo tên tệp; tiêu đề dài bị cắt 255', () => {
    expect(parseMarkdownNote('trống.md', '')?.title).toBe('trống');
    expect(Array.from(parseMarkdownNote('x.md', '# ' + 'a'.repeat(400))!.title).length).toBe(255);
  });

  it('U-IM-05 .txt: tiêu đề theo tên tệp; đọc được UTF-8 có / không BOM và UTF-16 của Notepad (QD-100)', () => {
    expect(parseMarkdownNote('việc cần nhớ.txt', 'Mua sách\nGọi thầy')).toEqual({ title: 'việc cần nhớ', body: 'Mua sách\nGọi thầy' });
    const text = 'Ghi chú tiếng Việt: ắ ầ ữ';
    expect(decodeNoteText(Buffer.from(text, 'utf8'))).toBe(text);
    expect(stripFrontMatter(decodeNoteText(Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(text, 'utf8')])))).toBe(text);
    expect(decodeNoteText(Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text, 'utf16le')]))).toBe(text);
    expect(decodeNoteText(Buffer.concat([Buffer.from([0xfe, 0xff]), Buffer.from(text, 'utf16le').swap16()]))).toBe(text);
  });
});
