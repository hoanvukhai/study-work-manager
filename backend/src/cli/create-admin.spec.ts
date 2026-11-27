import { parseCreateAdminArgs } from './create-admin-args';

describe('create-admin: đọc tham số (S-4)', () => {
  it('email (chữ thường), họ tên, --promote', () => {
    expect(parseCreateAdminArgs(['Admin@Orbit.id.vn', '--name', 'Hoàn', '--promote'])).toEqual({
      email: 'admin@orbit.id.vn',
      name: 'Hoàn',
      promote: true,
      resetTwoFactor: false,
    });
    expect(parseCreateAdminArgs(['a@b.vn'])).toEqual({ email: 'a@b.vn', name: 'Quản trị viên', promote: false, resetTwoFactor: false });
    expect(parseCreateAdminArgs(['a@b.vn', '--reset-2fa'])).toMatchObject({ resetTwoFactor: true });
  });
  it('thiếu hoặc sai tham số thì trả lỗi', () => {
    expect(typeof parseCreateAdminArgs([])).toBe('string');
    expect(parseCreateAdminArgs(['khong-phai-email'])).toMatch(/Email không hợp lệ/);
    expect(parseCreateAdminArgs(['a@b.vn', '--name'])).toMatch(/Thiếu họ tên/);
    expect(parseCreateAdminArgs(['a@b.vn', '--force'])).toMatch(/Không hiểu tham số/);
    expect(parseCreateAdminArgs(['a@b.vn', 'c@d.vn'])).toMatch(/Thừa tham số/);
  });
});
