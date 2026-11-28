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

  it('trích được chữ và đoạn xem trước từ JSON bảng vẽ tự do (whiteboard)', () => {
    const wb = JSON.stringify({
      v: 1,
      shapes: [
        { id: '1', kind: 'rect', text: 'Khởi tạo', x: 0, y: 0, w: 100, h: 50, color: '#1a73e8' },
        { id: '2', kind: 'arrow', x: 100, y: 25, w: 50, h: 0, color: '#334155' },
        { id: '3', kind: 'diamond', text: 'Hợp lệ?', x: 150, y: 0, w: 100, h: 60, color: '#f59e0b' },
      ],
    });
    expect(diagramPlainText(wb)).toBe('Khởi tạo · Hợp lệ?');
    expect(diagramExcerpt(wb)).toBe('Khởi tạo · Hợp lệ? (3 hình)');
  });
});
