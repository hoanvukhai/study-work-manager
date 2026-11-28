import { fixMulterName } from './file-name';

describe('fixMulterName', () => {
  it('giải mã lại tên tiếng Việt mà multer đọc theo latin1', () => {
    const latin1 = Buffer.from('Ghi chú.md', 'utf8').toString('latin1');
    expect(fixMulterName(latin1)).toBe('Ghi chú.md');
  });

  it('giữ nguyên tên thuần ASCII', () => {
    expect(fixMulterName('notes.md')).toBe('notes.md');
  });
});
