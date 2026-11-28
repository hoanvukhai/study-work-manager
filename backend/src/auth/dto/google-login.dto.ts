import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

/** ID token (JWT) Google Identity Services trả về ở trình duyệt (QD-95). */
export class GoogleLoginDto {
  @IsString()
  @IsNotEmpty({ message: 'Thiếu thông tin đăng nhập Google' })
  @MaxLength(4096, { message: 'Thông tin đăng nhập Google không hợp lệ' })
  credential: string;
}
