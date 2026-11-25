import { IsString, MaxLength } from 'class-validator';

export class DeleteAccountDto {
  @IsString({ message: 'Vui lòng nhập mật khẩu' })
  @MaxLength(72, { message: 'Mật khẩu tối đa 72 ký tự' })
  password: string;
}
