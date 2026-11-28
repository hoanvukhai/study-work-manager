import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

/** Mã 6 số từ ứng dụng xác thực, hoặc mã khôi phục «abcde-fghij» (QD-97). */
export class TwoFactorCodeDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập mã xác thực' })
  @MaxLength(32, { message: 'Mã xác thực không hợp lệ' })
  code: string;
}

/** Bước hai khi đăng nhập: vé tạm (5 phút) nhận ở bước một + mã. */
export class TwoFactorLoginDto extends TwoFactorCodeDto {
  @IsString()
  @IsNotEmpty({ message: 'Phiên đăng nhập đã hết hạn, hãy đăng nhập lại' })
  @MaxLength(2048)
  ticket: string;
}

/** Tắt xác thực hai lớp: mã + mật khẩu hiện tại (tài khoản chỉ có Google thì không cần mật khẩu, phải vừa đăng nhập). */
export class TwoFactorDisableDto extends TwoFactorCodeDto {
  @IsOptional()
  @IsString()
  @MaxLength(72, { message: 'Mật khẩu tối đa 72 ký tự' })
  password?: string;
}
