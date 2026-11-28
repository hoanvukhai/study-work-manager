import { IsOptional, IsString, IsUrl, MaxLength, ValidateIf } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString({ message: 'Họ và tên phải là chuỗi ký tự' })
  @MaxLength(100, { message: 'Họ và tên tối đa 100 ký tự' })
  fullName?: string;

  /** Chuỗi rỗng = xoá ảnh đại diện (plan/11 A8). */
  @IsOptional()
  @IsString({ message: 'Ảnh đại diện phải là chuỗi ký tự' })
  @ValidateIf((o: UpdateProfileDto) => o.avatarUrl !== '')
  @IsUrl({ protocols: ['https'], require_protocol: true }, { message: 'Ảnh đại diện phải là địa chỉ https://' })
  @MaxLength(500, { message: 'Địa chỉ ảnh tối đa 500 ký tự' })
  avatarUrl?: string;
}
