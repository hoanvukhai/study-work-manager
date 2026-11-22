import { isVideoUrl, libraryKind } from './kind';

describe('libraryKind', () => {
  it('nhận link YouTube các dạng là video', () => {
    expect(isVideoUrl('https://www.youtube.com/watch?v=abc')).toBe(true);
    expect(isVideoUrl('https://youtu.be/abc')).toBe(true);
    expect(isVideoUrl('https://m.youtube.com/watch?v=abc')).toBe(true);
    expect(isVideoUrl('https://www.youtube-nocookie.com/embed/abc')).toBe(true);
  });

  it('không nhận tên miền giả hoặc link khác là video', () => {
    expect(isVideoUrl('https://youtube.com.evil.com/watch')).toBe(false);
    expect(isVideoUrl('https://evil.com/youtube.com')).toBe(false);
    expect(isVideoUrl('https://example.com')).toBe(false);
    expect(isVideoUrl('khong-phai-url')).toBe(false);
    expect(isVideoUrl(null)).toBe(false);
  });

  it('link YouTube là video; link khác là liên kết; chưa có link là khác', () => {
    expect(libraryKind('https://youtu.be/abc')).toBe('video');
    expect(libraryKind('https://example.com')).toBe('link');
    expect(libraryKind('https://drive.google.com/file/d/abc/view')).toBe('link');
    expect(libraryKind(null)).toBe('other');
    expect(libraryKind('')).toBe('other');
  });
});
