import { passwordProblem } from './password-policy';

describe('passwordProblem (CD-2)', () => {
  it('chấp nhận mật khẩu chuẩn của test và mật khẩu hợp lệ', () => {
    expect(passwordProblem('Password123!')).toBeNull();
    expect(passwordProblem('MatKhau2026', 'hoan@example.com')).toBeNull();
    // Phần trước @ dưới 4 ký tự không chặn
    expect(passwordProblem('an123456', 'an@example.com')).toBeNull();
  });

  it('chặn dưới 8 ký tự và quá 72 byte UTF-8', () => {
    expect(passwordProblem('Abc1234')).toBe('Mật khẩu phải có ít nhất 8 ký tự');
    expect(passwordProblem('Ab1' + 'ă'.repeat(40))).toBe('Mật khẩu quá dài (tối đa 72 byte)');
  });

  it('bắt buộc có cả chữ và số', () => {
    expect(passwordProblem('12345678')).toBe('Mật khẩu cần có cả chữ và số');
    expect(passwordProblem('abcdefgh')).toBe('Mật khẩu cần có cả chữ và số');
  });

  it('chặn mật khẩu quá phổ biến (không phân biệt hoa thường)', () => {
    expect(passwordProblem('MatKhau123')).toBe('Mật khẩu này quá phổ biến, hãy chọn mật khẩu khác');
    expect(passwordProblem('password1')).toBe('Mật khẩu này quá phổ biến, hãy chọn mật khẩu khác');
  });

  it('chặn mật khẩu chứa phần trước @ của email khi dài từ 4 ký tự', () => {
    expect(passwordProblem('HoanTest99!', 'hoantest@example.com')).toBe('Mật khẩu không nên chứa email');
  });
});
