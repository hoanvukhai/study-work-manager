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

  it('video thắng tệp; có tệp là tệp; có link là liên kết; không có gì là tệp', () => {
    expect(libraryKind('https://youtu.be/abc', 2)).toBe('video');
    expect(libraryKind('https://example.com', 1)).toBe('file');
    expect(libraryKind('https://example.com', 0)).toBe('link');
    expect(libraryKind(null, 0)).toBe('file');
    expect(libraryKind('', 0)).toBe('file');
  });
});
