import { IsOptional, IsString, MaxLength } from 'class-validator';

/** Admin xoá tài khoản người dùng: nhập lại mật khẩu của chính admin (QD-96). */
export class AdminDeleteUserDto {
  @IsOptional()
  @IsString({ message: 'Vui lòng nhập mật khẩu của bạn để xác nhận' })
  @MaxLength(72, { message: 'Mật khẩu tối đa 72 ký tự' })
  password?: string;
}
