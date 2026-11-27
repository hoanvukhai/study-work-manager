import { IsOptional, IsString, MaxLength } from 'class-validator';

export class DeleteAccountDto {
  /** Bắt buộc với tài khoản có mật khẩu. */
  @IsOptional()
  @IsString({ message: 'Vui lòng nhập mật khẩu' })
  @MaxLength(72, { message: 'Mật khẩu tối đa 72 ký tự' })
  password?: string;

  /** Tài khoản chỉ đăng nhập bằng Google (chưa có mật khẩu): gõ lại đúng email để xác nhận (QD-95). */
  @IsOptional()
  @IsString()
  @MaxLength(255)
  confirmEmail?: string;
}
