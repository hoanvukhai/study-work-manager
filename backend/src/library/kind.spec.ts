import { diagramExcerpt, diagramPlainText, isDiagramMeta, libraryKind } from './kind';

describe('libraryKind', () => {
  it('mọi URL hợp lệ (kể cả YouTube) đều là link; metadata.kind=diagram là diagram; còn lại là other', () => {
    expect(libraryKind('https://youtu.be/abc')).toBe('link');
    expect(libraryKind('https://example.com')).toBe('link');
    expect(libraryKind('https://drive.google.com/file/d/abc/view')).toBe('link');
    expect(libraryKind(null, { kind: 'diagram' })).toBe('diagram');
    expect(libraryKind(null)).toBe('other');
    expect(libraryKind('')).toBe('other');
    expect(isDiagramMeta({ kind: 'diagram' })).toBe(true);
    expect(isDiagramMeta({})).toBe(false);
  });

  it('trích được chữ và đoạn xem trước từ JSON sơ đồ tư duy', () => {
    const body = JSON.stringify({
      root: {
        id: 'r',
        text: 'Đồ án',
        children: [
          { id: '1', text: 'Phân tích', children: [] },
          { id: '2', text: 'Thiết kế', children: [{ id: '3', text: 'Giao diện', children: [] }] },
        ],
      },
    });
    expect(diagramPlainText(body)).toBe('Đồ án · Phân tích · Thiết kế · Giao diện');
    expect(diagramExcerpt(body)).toBe('Đồ án · Phân tích · Thiết kế · Giao diện (3 nhánh)');
    expect(diagramExcerpt('khong-phai-json')).toBe('Sơ đồ tư duy');
  });
});
