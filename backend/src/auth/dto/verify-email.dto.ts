import { IsString, Length, Matches } from 'class-validator';

/** Token trong liên kết xác thực email (QD-94): 32 byte ngẫu nhiên dạng hex. */
export class VerifyEmailDto {
  @IsString()
  @Length(64, 64, { message: 'Liên kết xác thực không hợp lệ' })
  @Matches(/^[0-9a-f]+$/, { message: 'Liên kết xác thực không hợp lệ' })
  token: string;
}
