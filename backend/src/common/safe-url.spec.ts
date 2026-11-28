import { isSafeHttpUrl, MAX_URL_LENGTH } from './safe-url';

describe('isSafeHttpUrl (S-1)', () => {
  it('nhận http, https', () => {
    expect(isSafeHttpUrl('https://example.com/a?b=1#c')).toBe(true);
    expect(isSafeHttpUrl('http://example.com')).toBe(true);
    expect(isSafeHttpUrl('https://youtu.be/abc')).toBe(true);
    expect(isSafeHttpUrl('https://vi.wikipedia.org/wiki/Hà_Nội')).toBe(true);
  });

  it('chặn scheme chạy mã hoặc nhúng dữ liệu', () => {
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('JavaScript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('java\tscript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeHttpUrl('vbscript:msgbox(1)')).toBe(false);
    expect(isSafeHttpUrl('file:///etc/passwd')).toBe(false);
    expect(isSafeHttpUrl('mailto:a@b.c')).toBe(false);
  });

  it('chặn chuỗi không phải URL, rỗng, quá dài', () => {
    expect(isSafeHttpUrl('khong-phai-url')).toBe(false);
    expect(isSafeHttpUrl('')).toBe(false);
    expect(isSafeHttpUrl('https://a.com/' + 'x'.repeat(MAX_URL_LENGTH))).toBe(false);
  });
});
